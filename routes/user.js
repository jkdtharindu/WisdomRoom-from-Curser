const express = require('express');
const db = require('../db/database');

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function calculateHarrisBenedict(profile) {
  const { age, gender, height_cm, weight_kg, activity_level } = profile;
  if (!age || !height_cm || !weight_kg) return 2000;

  let bmr;
  if (gender === 'female') {
    bmr = 655.1 + (9.563 * weight_kg) + (1.850 * height_cm) - (4.676 * age);
  } else {
    bmr = 66.47 + (13.75 * weight_kg) + (5.003 * height_cm) - (6.755 * age);
  }

  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };

  return Math.round(bmr * (multipliers[activity_level] || 1.55));
}

function getPrimaryDosha(vata, pitta, kapha) {
  const scores = { vata, pitta, kapha };
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

router.get('/me/health-profile', requireAuth, (req, res) => {
  try {
    const profile = db.prepare(
      'SELECT * FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);
    res.json({ profile: profile || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me/health-profile', requireAuth, (req, res) => {
  try {
    const {
      age, gender, height_cm, weight_kg, activity_level,
      diet_type, allergies, preferences, restrictions,
      dosha_vata, dosha_pitta, dosha_kapha
    } = req.body;

    const daily_calorie_target = calculateHarrisBenedict({
      age, gender, height_cm, weight_kg, activity_level
    });

    const primary_dosha = getPrimaryDosha(
      dosha_vata || 0, dosha_pitta || 0, dosha_kapha || 0
    );

    const existing = db.prepare(
      'SELECT id FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);

    if (existing) {
      db.prepare(`
        UPDATE user_health_profiles SET
          age=?, gender=?, height_cm=?, weight_kg=?, activity_level=?,
          diet_type=?, allergies=?, preferences=?, restrictions=?,
          dosha_vata=?, dosha_pitta=?, dosha_kapha=?, primary_dosha=?,
          daily_calorie_target=?, updated_at=datetime('now')
        WHERE user_id=?
      `).run(
        age, gender, height_cm, weight_kg, activity_level || 'moderate',
        diet_type || 'omnivore',
        JSON.stringify(allergies || []),
        JSON.stringify(preferences || []),
        JSON.stringify(restrictions || []),
        dosha_vata || 0, dosha_pitta || 0, dosha_kapha || 0,
        primary_dosha, daily_calorie_target, req.session.userId
      );
    } else {
      db.prepare(`
        INSERT INTO user_health_profiles
          (user_id, age, gender, height_cm, weight_kg, activity_level,
           diet_type, allergies, preferences, restrictions,
           dosha_vata, dosha_pitta, dosha_kapha, primary_dosha, daily_calorie_target)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.session.userId, age, gender, height_cm, weight_kg, activity_level || 'moderate',
        diet_type || 'omnivore',
        JSON.stringify(allergies || []),
        JSON.stringify(preferences || []),
        JSON.stringify(restrictions || []),
        dosha_vata || 0, dosha_pitta || 0, dosha_kapha || 0,
        primary_dosha, daily_calorie_target
      );
    }

    if (req.body.complete_onboarding) {
      db.prepare(
        `UPDATE users SET onboarding_complete=1, updated_at=datetime('now') WHERE id=?`
      ).run(req.session.userId);
    }

    const profile = db.prepare(
      'SELECT * FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);

    res.json({ profile, daily_calorie_target, primary_dosha });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me/dosha-result', requireAuth, (req, res) => {
  try {
    const profile = db.prepare(
      'SELECT dosha_vata, dosha_pitta, dosha_kapha, primary_dosha FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);

    if (!profile) {
      return res.status(404).json({ error: 'Health profile not found. Complete onboarding first.' });
    }

    res.json({
      vata: profile.dosha_vata,
      pitta: profile.dosha_pitta,
      kapha: profile.dosha_kapha,
      primary: profile.primary_dosha
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/today', requireAuth, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const userId = req.session.userId;
    const locale = req.query.locale || 'en';

    const rituals = db.prepare(`
      SELECT r.id, r.slug, r.icon, r.origin, rt.title, rt.description, rt.instructions,
             COALESCE(dl.completed, 0) as completed
      FROM rituals r
      JOIN ritual_translations rt ON r.id = rt.ritual_id AND rt.locale = ?
      LEFT JOIN daily_logs dl ON dl.ritual_id = r.id AND dl.user_id = ? AND dl.log_date = ?
      WHERE r.active = 1
      ORDER BY r.sort_order
    `).all(locale, userId, today);

    const foodLogs = db.prepare(`
      SELECT * FROM food_logs WHERE user_id = ? AND log_date = ?
    `).all(userId, today);

    const totals = foodLogs.reduce(
      (acc, log) => ({
        calories: acc.calories + (log.calories || 0),
        protein: acc.protein + (log.protein || 0),
        carbs: acc.carbs + (log.carbs || 0),
        fats: acc.fats + (log.fats || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );

    const profile = db.prepare(
      'SELECT daily_calorie_target FROM user_health_profiles WHERE user_id = ?'
    ).get(userId);

    const streakRows = db.prepare(`
      SELECT log_date, COUNT(*) as completed_count
      FROM daily_logs
      WHERE user_id = ? AND completed = 1
      GROUP BY log_date
      ORDER BY log_date DESC
      LIMIT 365
    `).all(userId);

    let streak = 0;
    const checkDate = new Date();
    for (let i = 0; i < 365; i++) {
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayLog = streakRows.find(r => r.log_date === dateStr);
      if (dayLog && dayLog.completed_count > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (i === 0) {
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    const journal = db.prepare(
      'SELECT * FROM journal_entries WHERE user_id = ? AND entry_date = ?'
    ).get(userId, today);

    res.json({
      date: today,
      rituals,
      nutrition: totals,
      calorieTarget: profile?.daily_calorie_target || 2000,
      streak,
      journal: journal || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/today/ritual/:ritualId', requireAuth, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { completed, notes } = req.body;
    const ritualId = parseInt(req.params.ritualId, 10);

    db.prepare(`
      INSERT INTO daily_logs (user_id, log_date, ritual_id, completed, completed_at, notes)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, log_date, ritual_id) DO UPDATE SET
        completed=excluded.completed,
        completed_at=CASE WHEN excluded.completed=1 THEN datetime('now') ELSE NULL END,
        notes=excluded.notes
    `).run(
      req.session.userId, today, ritualId,
      completed ? 1 : 0,
      completed ? new Date().toISOString() : null,
      notes || null
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/journal/:date', requireAuth, (req, res) => {
  try {
    const entry = db.prepare(
      'SELECT * FROM journal_entries WHERE user_id = ? AND entry_date = ?'
    ).get(req.session.userId, req.params.date);
    res.json({ entry: entry || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/journal/:date', requireAuth, (req, res) => {
  try {
    const { content, mood } = req.body;
    const date = req.params.date;

    db.prepare(`
      INSERT INTO journal_entries (user_id, entry_date, content, mood)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, entry_date) DO UPDATE SET
        content=excluded.content, mood=excluded.mood, updated_at=datetime('now')
    `).run(req.session.userId, date, content || '', mood || null);

    const entry = db.prepare(
      'SELECT * FROM journal_entries WHERE user_id = ? AND entry_date = ?'
    ).get(req.session.userId, date);

    res.json({ entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
