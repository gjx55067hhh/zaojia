// 初始化地区基础数据。可重复执行,已存在的地区不会重复插入。
const { db } = require('./connection');

// 全国31个省级行政区(不含港澳台,其造价信息价体系与内地不同,如需要可自行通过 POST /api/regions 补充)
const REGIONS = [
  // 直辖市
  { name: '北京市', level: '市', parent: null },
  { name: '上海市', level: '市', parent: null },
  { name: '天津市', level: '市', parent: null },
  { name: '重庆市', level: '市', parent: null },
  // 省
  { name: '河北省', level: '省', parent: null },
  { name: '山西省', level: '省', parent: null },
  { name: '辽宁省', level: '省', parent: null },
  { name: '吉林省', level: '省', parent: null },
  { name: '黑龙江省', level: '省', parent: null },
  { name: '江苏省', level: '省', parent: null },
  { name: '浙江省', level: '省', parent: null },
  { name: '安徽省', level: '省', parent: null },
  { name: '福建省', level: '省', parent: null },
  { name: '江西省', level: '省', parent: null },
  { name: '山东省', level: '省', parent: null },
  { name: '河南省', level: '省', parent: null },
  { name: '湖北省', level: '省', parent: null },
  { name: '湖南省', level: '省', parent: null },
  { name: '广东省', level: '省', parent: null },
  { name: '海南省', level: '省', parent: null },
  { name: '四川省', level: '省', parent: null },
  { name: '贵州省', level: '省', parent: null },
  { name: '云南省', level: '省', parent: null },
  { name: '陕西省', level: '省', parent: null },
  { name: '甘肃省', level: '省', parent: null },
  { name: '青海省', level: '省', parent: null },
  // 自治区
  { name: '内蒙古自治区', level: '省', parent: null },
  { name: '广西壮族自治区', level: '省', parent: null },
  { name: '西藏自治区', level: '省', parent: null },
  { name: '宁夏回族自治区', level: '省', parent: null },
  { name: '新疆维吾尔自治区', level: '省', parent: null },
];

const insert = db.prepare('INSERT OR IGNORE INTO regions (name, level, parent_id) VALUES (?, ?, ?)');

db.exec('BEGIN');
try {
  for (const r of REGIONS) {
    insert.run(r.name, r.level, r.parent);
  }
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}

console.log('地区基础数据已初始化:');
for (const row of db.prepare('SELECT id, name, level FROM regions ORDER BY id').all()) {
  console.log(`  #${row.id} ${row.name} (${row.level})`);
}
