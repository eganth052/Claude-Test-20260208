const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// List all users
router.get('/', (_req, res) => {
  const users = db.prepare(
    'SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC'
  ).all();
  res.json({ users });
});

// Create user
router.post('/', (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email, and password are required' });
  }

  const hash = bcrypt.hashSync(password, 10);
  try {
    const result = db.prepare(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)'
    ).run(username, email, hash, role || 'user');
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    throw err;
  }
});

// Update user
router.put('/:id', (req, res) => {
  const { username, email, role, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const updates = [];
  const params = [];

  if (username) { updates.push('username = ?'); params.push(username); }
  if (email) { updates.push('email = ?'); params.push(email); }
  if (role) { updates.push('role = ?'); params.push(role); }
  if (password) { updates.push('password = ?'); params.push(bcrypt.hashSync(password, 10)); }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  params.push(req.params.id);
  try {
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    res.json({ ok: true });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    throw err;
  }
});

// Delete user
router.delete('/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') {
    const adminCount = db.prepare('SELECT COUNT(*) as c FROM users WHERE role = ?').get('admin').c;
    if (adminCount <= 1) return res.status(400).json({ error: 'Cannot delete the last admin' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Get datasets assigned to a user
router.get('/:id/datasets', (req, res) => {
  const datasets = db.prepare(`
    SELECT d.id, d.name, d.original_name, d.row_count, d.columns, d.created_at
    FROM datasets d
    JOIN user_datasets ud ON ud.dataset_id = d.id
    WHERE ud.user_id = ?
  `).all(req.params.id);
  res.json({ datasets });
});

// Assign datasets to a user
router.put('/:id/datasets', (req, res) => {
  const { dataset_ids } = req.body;
  if (!Array.isArray(dataset_ids)) {
    return res.status(400).json({ error: 'dataset_ids must be an array' });
  }

  const deleteStmt = db.prepare('DELETE FROM user_datasets WHERE user_id = ?');
  const insertStmt = db.prepare('INSERT INTO user_datasets (user_id, dataset_id) VALUES (?, ?)');

  const assign = db.transaction((userId, ids) => {
    deleteStmt.run(userId);
    for (const dsId of ids) {
      insertStmt.run(userId, dsId);
    }
  });

  assign(Number(req.params.id), dataset_ids);
  res.json({ ok: true });
});

module.exports = router;
