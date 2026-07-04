const { db } = require('./connection');

// 返回某地区最新一个导入批次(按计价期、导入时间排序),保证查询结果始终来自单一批次/来源
function getLatestBatch(regionId) {
  return db
    .prepare(
      `SELECT * FROM import_batches
       WHERE region_id = ?
       ORDER BY period DESC, imported_at DESC
       LIMIT 1`
    )
    .get(regionId);
}

// 给batch附加该批次实际的材料/人工费条数,便于前端区分"批次存在但没有这类数据"和"筛选无结果"
function withCounts(batch) {
  if (!batch) return batch;
  const materialCount = db.prepare('SELECT COUNT(*) AS n FROM materials WHERE batch_id = ?').get(batch.id).n;
  const laborCount = db.prepare('SELECT COUNT(*) AS n FROM labor_costs WHERE batch_id = ?').get(batch.id).n;
  return { ...batch, material_count: materialCount, labor_count: laborCount };
}

module.exports = { getLatestBatch, withCounts };
