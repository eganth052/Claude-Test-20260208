const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parse } = require('csv-parse');
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', 'uploads'),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.csv' || ext === '.tsv') cb(null, true);
    else cb(new Error('Only CSV/TSV files are supported'));
  },
});

// Admin: list all datasets
router.get('/', authenticate, requireAdmin, (_req, res) => {
  const datasets = db.prepare(
    'SELECT id, name, original_name, row_count, columns, uploaded_by, created_at FROM datasets ORDER BY created_at DESC'
  ).all();
  res.json({ datasets });
});

// Admin: upload dataset
router.post('/', authenticate, requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const name = req.body.name || req.file.originalname;
  const delimiter = req.file.originalname.toLowerCase().endsWith('.tsv') ? '\t' : ',';

  try {
    const rows = [];
    let columns = [];

    await new Promise((resolve, reject) => {
      const parser = fs.createReadStream(req.file.path).pipe(
        parse({ columns: true, delimiter, trim: true, skip_empty_lines: true })
      );
      parser.on('data', (row) => {
        if (columns.length === 0) columns = Object.keys(row);
        rows.push(row);
      });
      parser.on('end', resolve);
      parser.on('error', reject);
    });

    const result = db.prepare(
      'INSERT INTO datasets (name, filename, original_name, row_count, columns, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, req.file.filename, req.file.originalname, rows.length, JSON.stringify(columns), req.user.id);

    const datasetId = result.lastInsertRowid;

    // Batch insert rows in chunks of 500
    const insertRow = db.prepare(
      'INSERT INTO dataset_rows (dataset_id, row_index, data) VALUES (?, ?, ?)'
    );
    const insertChunk = db.transaction((chunk, offset) => {
      for (let i = 0; i < chunk.length; i++) {
        insertRow.run(datasetId, offset + i, JSON.stringify(chunk[i]));
      }
    });

    const CHUNK = 500;
    for (let i = 0; i < rows.length; i += CHUNK) {
      insertChunk(rows.slice(i, i + CHUNK), i);
    }

    res.status(201).json({
      id: datasetId,
      name,
      row_count: rows.length,
      columns,
    });
  } catch (err) {
    // Clean up file on error
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: 'Failed to parse file: ' + err.message });
  }
});

// Admin: delete dataset
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const ds = db.prepare('SELECT * FROM datasets WHERE id = ?').get(req.params.id);
  if (!ds) return res.status(404).json({ error: 'Dataset not found' });

  db.prepare('DELETE FROM datasets WHERE id = ?').run(req.params.id);

  const filePath = path.join(__dirname, '..', '..', 'uploads', ds.filename);
  fs.unlink(filePath, () => {});

  res.json({ ok: true });
});

// User: list my assigned datasets
router.get('/mine', authenticate, (req, res) => {
  let datasets;
  if (req.user.role === 'admin') {
    datasets = db.prepare(
      'SELECT id, name, original_name, row_count, columns, created_at FROM datasets ORDER BY created_at DESC'
    ).all();
  } else {
    datasets = db.prepare(`
      SELECT d.id, d.name, d.original_name, d.row_count, d.columns, d.created_at
      FROM datasets d
      JOIN user_datasets ud ON ud.dataset_id = d.id
      WHERE ud.user_id = ?
      ORDER BY d.created_at DESC
    `).all(req.user.id);
  }
  res.json({ datasets });
});

// User: get dataset data with pagination and filtering
router.get('/:id/data', authenticate, (req, res) => {
  const datasetId = Number(req.params.id);

  // Check access
  if (req.user.role !== 'admin') {
    const access = db.prepare(
      'SELECT 1 FROM user_datasets WHERE user_id = ? AND dataset_id = ?'
    ).get(req.user.id, datasetId);
    if (!access) return res.status(403).json({ error: 'Access denied' });
  }

  const ds = db.prepare('SELECT * FROM datasets WHERE id = ?').get(datasetId);
  if (!ds) return res.status(404).json({ error: 'Dataset not found' });

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit) || 100));
  const offset = (page - 1) * limit;
  const sortCol = req.query.sort || null;
  const sortDir = req.query.dir === 'desc' ? 'DESC' : 'ASC';
  const filterCol = req.query.filterCol || null;
  const filterVal = req.query.filterVal || null;

  let rows;
  let totalRows = ds.row_count;

  if (filterCol && filterVal) {
    // Filter in application layer since data is JSON
    const allRows = db.prepare(
      'SELECT data FROM dataset_rows WHERE dataset_id = ? ORDER BY row_index ASC'
    ).all(datasetId).map(r => JSON.parse(r.data));

    const filtered = allRows.filter(row => {
      const val = String(row[filterCol] || '').toLowerCase();
      return val.includes(filterVal.toLowerCase());
    });

    totalRows = filtered.length;

    if (sortCol) {
      filtered.sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const an = Number(av);
        const bn = Number(bv);
        if (!isNaN(an) && !isNaN(bn)) return sortDir === 'ASC' ? an - bn : bn - an;
        return sortDir === 'ASC' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }

    rows = filtered.slice(offset, offset + limit);
  } else {
    const dbRows = db.prepare(
      'SELECT data FROM dataset_rows WHERE dataset_id = ? ORDER BY row_index ASC LIMIT ? OFFSET ?'
    ).all(datasetId, limit, offset);
    rows = dbRows.map(r => JSON.parse(r.data));

    if (sortCol) {
      rows.sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const an = Number(av);
        const bn = Number(bv);
        if (!isNaN(an) && !isNaN(bn)) return sortDir === 'ASC' ? an - bn : bn - an;
        return sortDir === 'ASC' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }
  }

  const columns = JSON.parse(ds.columns);

  res.json({
    dataset: { id: ds.id, name: ds.name, columns },
    rows,
    pagination: {
      page,
      limit,
      totalRows,
      totalPages: Math.ceil(totalRows / limit),
    },
  });
});

// User: get aggregated chart data for a dataset
router.get('/:id/chart', authenticate, (req, res) => {
  const datasetId = Number(req.params.id);

  if (req.user.role !== 'admin') {
    const access = db.prepare(
      'SELECT 1 FROM user_datasets WHERE user_id = ? AND dataset_id = ?'
    ).get(req.user.id, datasetId);
    if (!access) return res.status(403).json({ error: 'Access denied' });
  }

  const ds = db.prepare('SELECT * FROM datasets WHERE id = ?').get(datasetId);
  if (!ds) return res.status(404).json({ error: 'Dataset not found' });

  const labelCol = req.query.labelCol;
  const valueCol = req.query.valueCol;
  const columns = JSON.parse(ds.columns);

  if (!labelCol || !valueCol) {
    return res.status(400).json({ error: 'labelCol and valueCol are required', columns });
  }

  const allRows = db.prepare(
    'SELECT data FROM dataset_rows WHERE dataset_id = ? ORDER BY row_index ASC'
  ).all(datasetId).map(r => JSON.parse(r.data));

  // Aggregate: group by labelCol, sum valueCol
  const groups = {};
  for (const row of allRows) {
    const label = String(row[labelCol] || 'Unknown');
    const val = parseFloat(row[valueCol]) || 0;
    groups[label] = (groups[label] || 0) + val;
  }

  // Limit to top 50 groups by value
  const entries = Object.entries(groups)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50);

  res.json({
    labels: entries.map(e => e[0]),
    values: entries.map(e => e[1]),
    labelCol,
    valueCol,
  });
});

module.exports = router;
