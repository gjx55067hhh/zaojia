const express = require('express');
const { db } = require('../db/connection');

const router = express.Router();

// 查看某地区的历史导入批次(溯源用),按计价期倒序
router.get('/', (req, res) => {
  const regionId = Number(req.query.region_id);
  if (!regionId) return res.status(400).json({ error: '缺少 region_id' });

  const rows = db
    .prepare(
      `SELECT b.*,
        (SELECT COUNT(*) FROM materials WHERE batch_id = b.id) AS material_count,
        (SELECT COUNT(*) FROM labor_costs WHERE batch_id = b.id) AS labor_count
       FROM import_batches b
       WHERE region_id = ?
       ORDER BY period DESC, imported_at DESC`
    )
    .all(regionId);

  res.json(rows);
});

module.exports = router;
