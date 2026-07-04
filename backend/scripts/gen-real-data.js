// 生成湖北(武汉)/宁夏(银川)的真实公开数据Excel,用于通过 /api/import 导入。
// 数据来源见各常量下方注释,均为官方公开发布、无需登录/付费即可获取的期刊/通知。
const path = require('path');
const ExcelJS = require('exceljs');

const OUT_DIR = path.join(__dirname, '..', '..', 'sample-data', 'real-data');

const MATERIAL_HEADERS = ['类别', '材料名称', '规格型号', '单位', '单价(元)', '计价月份'];
const LABOR_HEADERS = ['工种', '单位', '单价(元)', '计价月份'];

function sheetWithData(workbook, sheetName, headers, rows) {
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = headers.map(() => ({ width: 20 }));
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  for (const r of rows) sheet.addRow(r);
}

// 来源: 武汉市市政工程招标设计造价服务中心
// 《2025年12月主要建筑材料价格监测情况简报》(〔2025〕092号), 2025-12-31发布
// https://zgj.wuhan.gov.cn/xxgk/xxgkml/sjfb/zyjzcljgjc/202512/t20251231_2705149.shtml
const WUHAN_MATERIALS = [
  ['钢材', '热轧Ⅲ级螺纹钢', 'HRB400', '吨', 3561, '2025-12'],
  ['水泥', '普通硅酸盐水泥(散装)', 'P.O 42.5', '吨', 323, '2025-12'],
  ['砂石', '机制砂(综合)', '', 'm³', 97, '2025-12'],
  ['砂石', '天然砂(中粗,不过筛)', '', 'm³', 162, '2025-12'],
  ['砂石', '碎石', '15mm', 'm³', 112, '2025-12'],
  ['混凝土', '商品混凝土(普通)', 'C30', 'm³', 394, '2025-12'],
  ['砂浆', '干混砌筑砂浆(散装)', 'DMM7.5', '吨', 276, '2025-12'],
  ['燃料', '汽油(批发)', '92号', '吨', 7900, '2025-12'],
  ['沥青', '重交道路沥青', 'AH-70', '吨', 3770, '2025-12'],
  ['有色金属', '铜材(铜锭,现货)', '', '吨', 92100, '2025-12'],
  ['电缆', '电线电缆', 'WDZA-YJY-0.6/1KV-3×50mm²', '米', 154, '2025-12'],
  ['有色金属', '铝材(铝锭,现货)', '', '吨', 21900, '2025-12'],
  ['装配式构件', '装配式PC构件(实心剪力墙外墙板)', '', 'm³', 3228, '2025-12'],
];

// 来源: 湖北省住房和城乡建设厅《关于调整我省现行建设工程计价依据定额人工单价的通知》
// (厅头〔2021〕2263号,2022-01-04发布,2021-12-31成文,2022-01-01起执行)
// https://zjt.hubei.gov.cn/zfxxgk/zc/qtzdgkwj/202201/t20220104_3950134.shtml
// 注意: 这是2018版定额人工单价,不分地区、全省统一,时效较早(非最新市场价)
const HUBEI_LABOR = [
  ['普工(2018版定额人工单价,全省统一)', '工日', 104, '2022-01'],
  ['技工(2018版定额人工单价,全省统一)', '工日', 160, '2022-01'],
  ['高级技工(2018版定额人工单价,全省统一)', '工日', 241, '2022-01'],
];

// 来源: 《宁夏工程造价》2026年第1期(总第163期)
// 宁夏回族自治区住房和城乡建设厅主管、自治区建设工程造价管理站编制
// 宁建(科)发〔2026〕21号, 2026-03-20发布, 银川市材料价
// https://jst.nx.gov.cn/ztzl/gczj/202603/P020260327306253009287.pdf
const YINCHUAN_MATERIALS = [
  ['水泥', '普通硅酸盐水泥(散装)', 'P·O 42.5R', '吨', 261.06, '2026-01'],
  ['砂石', '中粗砂', '', 'm³', 93.20, '2026-01'],
  ['砂石', '碎石', '1.0~2.0cm', 'm³', 80.58, '2026-01'],
  ['砌筑材料', '烧结普通砖(煤矸石页岩)', 'Mu20 240×115×53', '千块', 637.17, '2026-01'],
  ['钢材', '螺纹钢', 'HRB400E φ12~φ14(2026年1-2月综合价)', '吨', 3008.39, '2026-01'],
  ['混凝土', '普通预拌混凝土', 'C30', 'm³', 334.00, '2026-01'],
  ['燃料', '汽油', '92号', '升', 6.05, '2026-01'],
  ['燃料', '柴油', '0号', '升', 5.72, '2026-01'],
];

// 同刊: 建筑工程各工种人工市场参考价格(全区通用)。原文公布为区间,此处取区间中值,
// 工种名称中保留原始区间以便追溯,不作为单一精确市场价使用。
const NINGXIA_LABOR_RANGES = [
  ['普工', 190, 230],
  ['木工(模板工)', 350, 400],
  ['钢筋工', 300, 380],
  ['混凝土工', 280, 350],
  ['架子工', 360, 440],
  ['砌筑工(砖瓦工)', 300, 360],
  ['电工', 290, 360],
  ['电焊工', 330, 400],
];
const NINGXIA_LABOR = NINGXIA_LABOR_RANGES.map(([trade, lo, hi]) => [
  `${trade}(官方公布区间${lo}~${hi}元/工日,此处取中值)`,
  '工日',
  (lo + hi) / 2,
  '2026-01',
]);

async function writeMaterialWorkbook(fileName, rows) {
  const wb = new ExcelJS.Workbook();
  sheetWithData(wb, '材料', MATERIAL_HEADERS, rows);
  const file = path.join(OUT_DIR, fileName);
  await wb.xlsx.writeFile(file);
  console.log('已生成', file);
}

async function writeLaborWorkbook(fileName, rows) {
  const wb = new ExcelJS.Workbook();
  sheetWithData(wb, '人工费', LABOR_HEADERS, rows);
  const file = path.join(OUT_DIR, fileName);
  await wb.xlsx.writeFile(file);
  console.log('已生成', file);
}

(async () => {
  await writeMaterialWorkbook('武汉市_材料_2025-12.xlsx', WUHAN_MATERIALS);
  await writeLaborWorkbook('湖北省_人工费_2022-01.xlsx', HUBEI_LABOR);
  await writeMaterialWorkbook('银川市_材料_2026-01.xlsx', YINCHUAN_MATERIALS);
  await writeLaborWorkbook('宁夏回族自治区_人工费_2026-01.xlsx', NINGXIA_LABOR);
})();
