-- 造价询价查询工具 数据库结构

CREATE TABLE IF NOT EXISTS regions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,       -- 地区名称,如"北京市"
  level TEXT NOT NULL,             -- '省' | '市'
  parent_id INTEGER REFERENCES regions(id)
);

-- 每次Excel导入对应一个批次,绑定 地区+计价期+官方来源期刊名称
-- 查询时只取某地区最新一个批次的数据,保证同一地区结果统一、不跨来源混合
CREATE TABLE IF NOT EXISTS import_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  region_id INTEGER NOT NULL REFERENCES regions(id),
  period TEXT NOT NULL,            -- 计价期,如 '2026-06'
  source_name TEXT NOT NULL,       -- 官方来源期刊名称,如"北京市2026年6月工程造价信息价"
  source_url TEXT,                 -- 来源网址(可选)
  file_name TEXT,                  -- 原始上传文件名
  imported_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL REFERENCES import_batches(id),
  region_id INTEGER NOT NULL REFERENCES regions(id),
  category TEXT,                   -- 材料类别,如"钢材""混凝土""砌筑材料"
  name TEXT NOT NULL,              -- 材料名称
  spec TEXT,                       -- 规格型号
  unit TEXT NOT NULL,              -- 计量单位
  price REAL NOT NULL,             -- 单价(元)
  price_date TEXT                  -- 计价月份,如 '2026-06'
);

CREATE TABLE IF NOT EXISTS labor_costs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL REFERENCES import_batches(id),
  region_id INTEGER NOT NULL REFERENCES regions(id),
  trade_type TEXT NOT NULL,        -- 工种,如"砌筑工""钢筋工""电工"
  unit TEXT NOT NULL,              -- 计量单位,如"工日""小时"
  price REAL NOT NULL,             -- 单价(元)
  price_date TEXT                  -- 计价月份
);

CREATE INDEX IF NOT EXISTS idx_materials_batch ON materials(batch_id);
CREATE INDEX IF NOT EXISTS idx_materials_region ON materials(region_id);
CREATE INDEX IF NOT EXISTS idx_labor_batch ON labor_costs(batch_id);
CREATE INDEX IF NOT EXISTS idx_labor_region ON labor_costs(region_id);
CREATE INDEX IF NOT EXISTS idx_batches_region_period ON import_batches(region_id, period);
