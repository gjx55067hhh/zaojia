// 生成导入模板与示例数据文件到 sample-data/。
// 用法: node scripts/gen-templates.js
const path = require('path');
const ExcelJS = require('exceljs');

const OUT_DIR = path.join(__dirname, '..', '..', 'sample-data');

const MATERIAL_HEADERS = ['类别', '材料名称', '规格型号', '单位', '单价(元)', '计价月份'];
const LABOR_HEADERS = ['工种', '单位', '单价(元)', '计价月份'];

function addInstructionSheet(workbook) {
  const sheet = workbook.addWorksheet('说明');
  sheet.columns = [{ width: 100 }];
  const lines = [
    '造价数据导入模板使用说明',
    '',
    '1. 本文件包含两个数据工作表:"材料"和"人工费",工作表名称不可修改,否则系统无法识别。',
    '2. 每个工作表第1行为固定表头,不可删除或调整顺序;数据从第2行开始填写。',
    '3. "计价月份"列格式为 YYYY-MM(如 2026-06);留空时将使用导入表单中填写的计价期。',
    '4. "单价(元)"必须是大于0的数字。',
    '5. 同一次导入(同一份文件)对应同一个地区+同一个计价期+同一个官方来源期刊,请勿把不同地区或不同期数的数据混在一个文件里。',
    '6. 导入前请确认数据来自当地官方发布的工程造价信息价期刊,并在导入表单的"来源期刊名称"中如实填写(如"北京市2026年6月工程造价信息价"),以便追溯。',
  ];
  lines.forEach((line, i) => {
    sheet.getCell(`A${i + 1}`).value = line;
  });
  sheet.getCell('A1').font = { bold: true, size: 13 };
}

function addMaterialSheet(workbook, rows) {
  const sheet = workbook.addWorksheet('材料');
  sheet.columns = MATERIAL_HEADERS.map((h) => ({ width: 18 }));
  sheet.addRow(MATERIAL_HEADERS);
  sheet.getRow(1).font = { bold: true };
  for (const r of rows) sheet.addRow(r);
  return sheet;
}

function addLaborSheet(workbook, rows) {
  const sheet = workbook.addWorksheet('人工费');
  sheet.columns = LABOR_HEADERS.map((h) => ({ width: 18 }));
  sheet.addRow(LABOR_HEADERS);
  sheet.getRow(1).font = { bold: true };
  for (const r of rows) sheet.addRow(r);
  return sheet;
}

async function buildBlankTemplate() {
  const workbook = new ExcelJS.Workbook();
  addInstructionSheet(workbook);
  addMaterialSheet(workbook, []);
  addLaborSheet(workbook, []);
  const file = path.join(OUT_DIR, '造价数据_导入模板.xlsx');
  await workbook.xlsx.writeFile(file);
  console.log('已生成', file);
}

async function buildSampleData() {
  const workbook = new ExcelJS.Workbook();
  addInstructionSheet(workbook);
  addMaterialSheet(workbook, [
    ['钢材', '[示例数据-非真实价格] HRB400螺纹钢', 'φ12', '吨', 999.00, ''],
    ['钢材', '[示例数据-非真实价格] HRB400螺纹钢', 'φ25', '吨', 988.00, ''],
    ['混凝土', '[示例数据-非真实价格] 预拌混凝土', 'C30', 'm³', 111.00, ''],
    ['砌筑材料', '[示例数据-非真实价格] 蒸压加气混凝土砌块', '600×250×200', 'm³', 222.00, ''],
    ['防水材料', '[示例数据-非真实价格] SBS改性沥青防水卷材', '3mm厚', 'm²', 33.00, ''],
  ]);
  addLaborSheet(workbook, [
    ['[示例]砌筑工', '工日', 199.00, ''],
    ['[示例]钢筋工', '工日', 219.00, ''],
    ['[示例]混凝土工', '工日', 209.00, ''],
    ['[示例]电工', '工日', 229.00, ''],
    ['[示例]木工', '工日', 205.00, ''],
  ]);
  const file = path.join(OUT_DIR, '示例_北京_2026-06.xlsx');
  await workbook.xlsx.writeFile(file);
  console.log('已生成', file, '(仅用于验证导入/查询流程,价格非真实数据)');
}

(async () => {
  await buildBlankTemplate();
  await buildSampleData();
})();
