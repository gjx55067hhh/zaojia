const express = require('express');
const multer = require('multer');
const ExcelJS = require('exceljs');
const { db } = require('../db/connection');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const okExt = /\.xlsx$/i.test(file.originalname);
    if (!okExt) return cb(new Error('仅支持 .xlsx 文件'));
    cb(null, true);
  },
});

const PERIOD_RE = /^\d{4}-\d{2}$/;

function toPositiveNumber(v) {
  const n = typeof v === 'object' && v !== null && 'result' in v ? v.result : v;
  const num = Number(n);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function cellText(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object' && 'result' in v) return String(v.result).trim();
  if (typeof v === 'object' && v.text) return String(v.text).trim();
  return String(v).trim();
}

function parseMaterialSheet(sheet, defaultPeriod) {
  const items = [];
  const warnings = [];
  if (!sheet) return { items, warnings };

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return; // header
    const category = cellText(row.getCell(1).value);
    const name = cellText(row.getCell(2).value);
    const spec = cellText(row.getCell(3).value);
    const unit = cellText(row.getCell(4).value);
    const price = toPositiveNumber(row.getCell(5).value);
    const priceDate = cellText(row.getCell(6).value) || defaultPeriod;

    if (!name && !unit && price === null) return; // 空行跳过

    if (!name || !unit || price === null) {
      warnings.push(`材料表第${rowNumber}行:缺少材料名称/单位,或单价不是正数,已跳过`);
      return;
    }
    items.push({ category, name, spec, unit, price, priceDate });
  });

  return { items, warnings };
}

function parseLaborSheet(sheet, defaultPeriod) {
  const items = [];
  const warnings = [];
  if (!sheet) return { items, warnings };

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const tradeType = cellText(row.getCell(1).value);
    const unit = cellText(row.getCell(2).value);
    const price = toPositiveNumber(row.getCell(3).value);
    const priceDate = cellText(row.getCell(4).value) || defaultPeriod;

    if (!tradeType && !unit && price === null) return;

    if (!tradeType || !unit || price === null) {
      warnings.push(`人工费表第${rowNumber}行:缺少工种/单位,或单价不是正数,已跳过`);
      return;
    }
    items.push({ tradeType, unit, price, priceDate });
  });

  return { items, warnings };
}

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const regionId = Number(req.body.region_id);
    const period = String(req.body.period || '').trim();
    const sourceName = String(req.body.source_name || '').trim();
    const sourceUrl = req.body.source_url ? String(req.body.source_url).trim() : null;

    if (!regionId) return res.status(400).json({ error: '缺少 region_id' });
    if (!PERIOD_RE.test(period)) return res.status(400).json({ error: 'period 格式应为 YYYY-MM,如 2026-06' });
    if (!sourceName) return res.status(400).json({ error: '缺少 source_name(官方来源期刊名称)' });
    if (!req.file) return res.status(400).json({ error: '缺少上传文件' });

    // multer/busboy 默认按 latin1 解析 multipart 文件名,中文文件名需要手动纠正编码
    const originalFileName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');

    const region = db.prepare('SELECT id FROM regions WHERE id = ?').get(regionId);
    if (!region) return res.status(404).json({ error: `地区 id=${regionId} 不存在` });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);

    const materialSheet = workbook.getWorksheet('材料');
    const laborSheet = workbook.getWorksheet('人工费');

    if (!materialSheet && !laborSheet) {
      return res.status(400).json({
        error: 'Excel文件中未找到"材料"或"人工费"工作表,请使用 sample-data 中的导入模板',
      });
    }

    const { items: materialItems, warnings: materialWarnings } = parseMaterialSheet(materialSheet, period);
    const { items: laborItems, warnings: laborWarnings } = parseLaborSheet(laborSheet, period);

    if (materialItems.length === 0 && laborItems.length === 0) {
      return res.status(400).json({
        error: '没有解析到任何有效数据行',
        warnings: [...materialWarnings, ...laborWarnings],
      });
    }

    db.exec('BEGIN');
    try {
      const batchInfo = db
        .prepare(
          `INSERT INTO import_batches (region_id, period, source_name, source_url, file_name)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(regionId, period, sourceName, sourceUrl, originalFileName);
      const batchId = Number(batchInfo.lastInsertRowid);

      const insertMaterial = db.prepare(
        `INSERT INTO materials (batch_id, region_id, category, name, spec, unit, price, price_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const m of materialItems) {
        insertMaterial.run(batchId, regionId, m.category, m.name, m.spec, m.unit, m.price, m.priceDate);
      }

      const insertLabor = db.prepare(
        `INSERT INTO labor_costs (batch_id, region_id, trade_type, unit, price, price_date)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const l of laborItems) {
        insertLabor.run(batchId, regionId, l.tradeType, l.unit, l.price, l.priceDate);
      }

      db.exec('COMMIT');

      res.status(201).json({
        batch_id: batchId,
        material_count: materialItems.length,
        labor_count: laborItems.length,
        warnings: [...materialWarnings, ...laborWarnings],
      });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
