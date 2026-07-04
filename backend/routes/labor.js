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

  let sql = 'SELECT id, trade_type, unit, price, price_date FROM labor_costs WHERE batch_id = ?';
  const params = [batch.id];

  if (req.query.trade) {
    sql += ' AND trade_type LIKE ?';
    params.push(`%${req.query.trade}%`);
  }
  sql += ' ORDER BY trade_type';

  const items = db.prepare(sql).all(...params);
  res.json({ batch, items });
});

module.exports = router;
