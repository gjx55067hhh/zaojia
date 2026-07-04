const path = require('path');
const express = require('express');
const cors = require('cors');

require('./db/connection'); // 确保数据库和表已初始化

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/regions', require('./routes/regions'));
app.use('/api/materials', require('./routes/materials'));
app.use('/api/labor', require('./routes/labor'));
app.use('/api/batches', require('./routes/batches'));
app.use('/api/import', require('./routes/import'));

app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/templates', express.static(path.join(__dirname, '..', 'sample-data')));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`造价询价查询工具已启动: http://localhost:${PORT}`);
});
