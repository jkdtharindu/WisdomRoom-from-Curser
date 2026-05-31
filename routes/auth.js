const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');

const router = express.Router();

router.post('/register', (req, res) => {
  try {
    const { email, password, name, locale } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      `INSERT INTO users (email, password_hash, name, locale) VALUES (?, ?, ?, ?)`
    ).run(email.toLowerCase(), hash, name, locale || 'en');

    const user = db.prepare('SELECT id, email, name, role, locale, onboarding_complete FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    req.session.userId = user.id;
    req.session.role = user.role;

    res.status(201).json({ user, message: 'Registration successful' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db.prepare(
      'SELECT id, email, password_hash, name, role, locale, onboarding_complete FROM users WHERE email = ?'
    ).get(email.toLowerCase());

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    req.session.userId = user.id;
    req.session.role = user.role;

    const { password_hash, ...safeUser } = user;
    res.json({ user: safeUser, message: 'Login successful' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Logout failed' });
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully' });
  });
});

router.get('/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const user = db.prepare(
    'SELECT id, email, name, role, locale, onboarding_complete FROM users WHERE id = ?'
  ).get(req.session.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

module.exports = router;
