const express = require('express');
const db = require('../db/database');

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function parseJsonField(val) {
  if (!val) return [];
  try { return JSON.parse(val); } catch { return []; }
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
  const multipliers = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  return Math.round(bmr * (multipliers[activity_level] || 1.55));
}

function mealMatchesProfile(meal, profile) {
  const allergens = parseJsonField(profile.allergies);
  const restrictions = parseJsonField(profile.restrictions);
  const dietTags = parseJsonField(meal.diet_tags);
  const mealAllergens = parseJsonField(meal.allergens);

  if (allergens.some(a => mealAllergens.includes(a))) return false;

  if (profile.diet_type === 'vegetarian' && !dietTags.includes('vegetarian') && !dietTags.includes('vegan')) {
    return false;
  }
  if (profile.diet_type === 'vegan' && !dietTags.includes('vegan')) return false;

  if (restrictions.includes('gluten-free') && mealAllergens.includes('gluten')) return false;
  if (restrictions.includes('dairy-free') && mealAllergens.includes('dairy')) return false;

  return true;
}

function scoreMealForDosha(meal, primaryDosha) {
  if (!primaryDosha) return 0;
  const effect = meal[`dosha_${primaryDosha}`];
  if (effect === 'balancing') return 3;
  if (effect === 'neutral') return 1;
  if (effect === 'increasing') return -2;
  return 0;
}

router.get('/meals', requireAuth, (req, res) => {
  try {
    const locale = req.query.locale || 'en';
    const category = req.query.category;

    let query = `
      SELECT m.*, mt.name, mt.description, mt.instructions
      FROM meals m
      JOIN meal_translations mt ON m.id = mt.meal_id AND mt.locale = ?
      WHERE m.approved = 1
    `;
    const params = [locale];

    if (category) {
      query += ' AND m.category = ?';
      params.push(category);
    }

    query += ' ORDER BY m.category, mt.name';

    const meals = db.prepare(query).all(...params).map(m => ({
      ...m,
      ingredients: parseJsonField(m.ingredients),
      allergens: parseJsonField(m.allergens),
      diet_tags: parseJsonField(m.diet_tags)
    }));

    res.json({ meals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/meals/suggest', requireAuth, (req, res) => {
  try {
    const locale = req.body.locale || 'en';
    const mealType = req.body.mealType || 'lunch';

    const profile = db.prepare(
      'SELECT * FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);

    const allMeals = db.prepare(`
      SELECT m.*, mt.name, mt.description
      FROM meals m
      JOIN meal_translations mt ON m.id = mt.meal_id AND mt.locale = ?
      WHERE m.approved = 1
    `).all(locale);

    const safeMeals = allMeals.filter(m => !profile || mealMatchesProfile(m, profile));

    const scored = safeMeals.map(m => ({
      ...m,
      ingredients: parseJsonField(m.ingredients),
      allergens: parseJsonField(m.allergens),
      diet_tags: parseJsonField(m.diet_tags),
      score: scoreMealForDosha(m, profile?.primary_dosha) + Math.random()
    })).sort((a, b) => b.score - a.score);

    const suggestions = scored.slice(0, 5);
    res.json({ suggestions, mealType, calorieTarget: profile?.daily_calorie_target });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/mealplan/:week', requireAuth, (req, res) => {
  try {
    const plan = db.prepare(
      'SELECT * FROM meal_plans WHERE user_id = ? AND week_start = ?'
    ).get(req.session.userId, req.params.week);

    if (!plan) {
      return res.json({ plan: null, week_start: req.params.week });
    }

    res.json({
      plan: { ...plan, plan_data: JSON.parse(plan.plan_data) },
      week_start: req.params.week
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/mealplan/:week', requireAuth, (req, res) => {
  try {
    const weekStart = req.params.week;
    const planData = req.body.plan_data || req.body;

    db.prepare(`
      INSERT INTO meal_plans (user_id, week_start, plan_data)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, week_start) DO UPDATE SET
        plan_data=excluded.plan_data, updated_at=datetime('now')
    `).run(req.session.userId, weekStart, JSON.stringify(planData));

    const plan = db.prepare(
      'SELECT * FROM meal_plans WHERE user_id = ? AND week_start = ?'
    ).get(req.session.userId, weekStart);

    res.json({ plan: { ...plan, plan_data: JSON.parse(plan.plan_data) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/mealplan/auto-generate', requireAuth, (req, res) => {
  try {
    const weekStart = req.body.week_start || getMonday(new Date()).toISOString().split('T')[0];
    const locale = req.body.locale || 'en';

    const profile = db.prepare(
      'SELECT * FROM user_health_profiles WHERE user_id = ?'
    ).get(req.session.userId);

    const calorieTarget = profile?.daily_calorie_target || calculateHarrisBenedict(profile || {});
    const dailyMealCalories = {
      breakfast: Math.round(calorieTarget * 0.25),
      lunch: Math.round(calorieTarget * 0.35),
      dinner: Math.round(calorieTarget * 0.30),
      snack: Math.round(calorieTarget * 0.10)
    };

    const allMeals = db.prepare(`
      SELECT m.*, mt.name, mt.description
      FROM meals m
      JOIN meal_translations mt ON m.id = mt.meal_id AND mt.locale = ?
      WHERE m.approved = 1
    `).all(locale);

    const safeMeals = allMeals.filter(m => !profile || mealMatchesProfile(m, profile));

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const mealTypes = ['breakfast', 'lunch', 'dinner'];
    const plan = {};

    for (const day of days) {
      plan[day] = {};
      for (const mealType of mealTypes) {
        const targetCal = dailyMealCalories[mealType];
        const tolerance = targetCal * 0.25;

        const candidates = safeMeals
          .map(m => ({
            ...m,
            ingredients: parseJsonField(m.ingredients),
            score: scoreMealForDosha(m, profile?.primary_dosha) +
              (Math.abs(m.calories - targetCal) <= tolerance ? 5 : 0) +
              Math.random()
          }))
          .sort((a, b) => b.score - a.score);

        const selected = candidates[0] || safeMeals[0];
        if (selected) {
          plan[day][mealType] = {
            meal_id: selected.id,
            name: selected.name,
            calories: selected.calories,
            protein: selected.protein,
            carbs: selected.carbs,
            fats: selected.fats
          };
        }
      }
    }

    db.prepare(`
      INSERT INTO meal_plans (user_id, week_start, plan_data)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, week_start) DO UPDATE SET
        plan_data=excluded.plan_data, updated_at=datetime('now')
    `).run(req.session.userId, weekStart, JSON.stringify(plan));

    res.json({ plan, week_start: weekStart, calorieTarget, dailyMealCalories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getMonday(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
}

module.exports = router;
