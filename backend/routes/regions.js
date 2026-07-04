const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, level, parent_id FROM regions ORDER BY name').all();
  res.json(rows);
});

// 新增地区:架构不限制地区范围,可随时补充省/市
router.post('/', (req, res) => {
  const { name, level, parent_id } = req.body || {};
  if (!name || !level) {
    return res.status(400).json({ error: '缺少必填字段: name, level' });
  }
  if (level !== '省' && level !== '市') {
    return res.status(400).json({ error: 'level 必须是 "省" 或 "市"' });
  }
  try {
    const stmt = db.prepare('INSERT INTO regions (name, level, parent_id) VALUES (?, ?, ?)');
    const info = stmt.run(name, level, parent_id ?? null);
    res.status(201).json({ id: Number(info.lastInsertRowid), name, level, parent_id: parent_id ?? null });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: `地区 "${name}" 已存在` });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
