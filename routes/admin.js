const express = require('express');
const db = require('../db/database');

const router = express.Router();

function requireAdmin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.session.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

router.get('/users', requireAdmin, (req, res) => {
  try {
    const users = db.prepare(`
      SELECT u.id, u.email, u.name, u.role, u.locale, u.onboarding_complete, u.created_at,
             hp.diet_type, hp.primary_dosha, hp.daily_calorie_target
      FROM users u
      LEFT JOIN user_health_profiles hp ON u.id = hp.user_id
      ORDER BY u.created_at DESC
    `).all();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/users/:id', requireAdmin, (req, res) => {
  try {
    const { role, name, locale } = req.body;
    const updates = [];
    const params = [];

    if (role !== undefined) { updates.push('role = ?'); params.push(role); }
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (locale !== undefined) { updates.push('locale = ?'); params.push(locale); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push("updated_at = datetime('now')");
    params.push(req.params.id);

    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const user = db.prepare(
      'SELECT id, email, name, role, locale, onboarding_complete FROM users WHERE id = ?'
    ).get(req.params.id);

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/:id', requireAdmin, (req, res) => {
  try {
    if (parseInt(req.params.id, 10) === req.session.userId) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/meals/pending', requireAdmin, (req, res) => {
  try {
    const meals = db.prepare(`
      SELECT m.*, mt.name, mt.description
      FROM meals m
      LEFT JOIN meal_translations mt ON m.id = mt.meal_id AND mt.locale = 'en'
      WHERE m.approved = 0
      ORDER BY m.created_at DESC
    `).all();
    res.json({ meals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/meals/:id/approve', requireAdmin, (req, res) => {
  try {
    const { approved } = req.body;
    db.prepare('UPDATE meals SET approved = ? WHERE id = ?').run(approved ? 1 : 0, req.params.id);
    const meal = db.prepare('SELECT * FROM meals WHERE id = ?').get(req.params.id);
    res.json({ meal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/translations', requireAdmin, (req, res) => {
  try {
    const locale = req.query.locale || 'en';
    const translations = db.prepare(
      'SELECT * FROM ui_translations WHERE locale = ? ORDER BY key'
    ).all(locale);
    res.json({ translations, locale });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/translations/:key', requireAdmin, (req, res) => {
  try {
    const { locale, value } = req.body;
    if (!locale || value === undefined) {
      return res.status(400).json({ error: 'Locale and value are required' });
    }

    db.prepare(`
      INSERT INTO ui_translations (key, locale, value) VALUES (?, ?, ?)
      ON CONFLICT(key, locale) DO UPDATE SET value = excluded.value
    `).run(req.params.key, locale, value);

    const translation = db.prepare(
      'SELECT * FROM ui_translations WHERE key = ? AND locale = ?'
    ).get(req.params.key, locale);

    res.json({ translation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/announcements', requireAdmin, (req, res) => {
  try {
    const announcements = db.prepare(
      'SELECT * FROM announcements ORDER BY created_at DESC'
    ).all();
    res.json({ announcements });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/announcements', requireAdmin, (req, res) => {
  try {
    const { title, content, locale, expires_at } = req.body;
    const result = db.prepare(
      `INSERT INTO announcements (title, content, locale, expires_at) VALUES (?, ?, ?, ?)`
    ).run(title, content, locale || 'en', expires_at || null);

    const announcement = db.prepare('SELECT * FROM announcements WHERE id = ?')
      .get(result.lastInsertRowid);
    res.status(201).json({ announcement });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', requireAdmin, (req, res) => {
  try {
    const stats = {
      users: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
      meals: db.prepare('SELECT COUNT(*) as count FROM meals').get().count,
      rituals: db.prepare('SELECT COUNT(*) as count FROM rituals').get().count,
      activeLists: db.prepare("SELECT COUNT(*) as count FROM grocery_lists WHERE status='active'").get().count,
      todayLogs: db.prepare(`
        SELECT COUNT(*) as count FROM daily_logs
        WHERE log_date = date('now') AND completed = 1
      `).get().count
    };
    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
