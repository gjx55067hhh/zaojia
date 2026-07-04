const express = require('express');
const { db } = require('../db/connection');
const { getLatestBatch, withCounts } = require('../db/helpers');

const router = express.Router();

router.get('/', (req, res) => {
  const regionId = Number(req.query.region_id);
  if (!regionId) return res.status(400).json({ error: '缺少 region_id' });

  const batch = withCounts(getLatestBatch(regionId));
  if (!batch) {
    return res.json({ batch: null, items: [] });
  }

  let sql = 'SELECT id, category, name, spec, unit, price, price_date FROM materials WHERE batch_id = ?';
  const params = [batch.id];

  if (req.query.category) {
    sql += ' AND category LIKE ?';
    params.push(`%${req.query.category}%`);
  }
  if (req.query.keyword) {
    sql += ' AND (name LIKE ? OR spec LIKE ?)';
    params.push(`%${req.query.keyword}%`, `%${req.query.keyword}%`);
  }
  sql += ' ORDER BY category, name';

  const items = db.prepare(sql).all(...params);
  res.json({ batch, items });
});

module.exports = router;
