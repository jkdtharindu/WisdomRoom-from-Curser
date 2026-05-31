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

function aggregateIngredientsFromPlan(planData) {
  const ingredientMap = new Map();

  for (const day of Object.values(planData)) {
    for (const meal of Object.values(day)) {
      if (!meal?.meal_id) continue;
      const mealRow = db.prepare('SELECT ingredients FROM meals WHERE id = ?').get(meal.meal_id);
      if (!mealRow) continue;
      const ingredients = parseJsonField(mealRow.ingredients);
      for (const ing of ingredients) {
        const key = ing.name.toLowerCase();
        if (ingredientMap.has(key)) {
          const existing = ingredientMap.get(key);
          existing.qty += ing.qty || 0;
        } else {
          ingredientMap.set(key, {
            name: ing.name,
            qty: ing.qty || 0,
            unit: ing.unit || 'g',
            category: categorizeIngredient(ing.name)
          });
        }
      }
    }
  }

  return Array.from(ingredientMap.values());
}

function categorizeIngredient(name) {
  const lower = name.toLowerCase();
  if (/rice|oats|quinoa|flour|batter/.test(lower)) return 'grains';
  if (/lentil|dal|chickpea|tofu|chicken|fish/.test(lower)) return 'protein';
  if (/tomato|cucumber|broccoli|vegetable|onion|garlic|banana|drumstick/.test(lower)) return 'produce';
  if (/milk|coconut|ghee|cheese|butter/.test(lower)) return 'dairy';
  if (/oil|honey/.test(lower)) return 'pantry';
  if (/miso|dashi|seaweed|curry|spice|powder|herb|turmeric|cumin/.test(lower)) return 'spices';
  return 'general';
}

router.get('/grocery', requireAuth, (req, res) => {
  try {
    const lists = db.prepare(`
      SELECT gl.*, COUNT(gli.id) as item_count,
             SUM(CASE WHEN gli.checked = 1 THEN 1 ELSE 0 END) as checked_count
      FROM grocery_lists gl
      LEFT JOIN grocery_list_items gli ON gl.id = gli.list_id
      WHERE gl.user_id = ?
      GROUP BY gl.id
      ORDER BY gl.updated_at DESC
    `).all(req.session.userId);

    res.json({ lists });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/grocery/:id', requireAuth, (req, res) => {
  try {
    const list = db.prepare(
      'SELECT * FROM grocery_lists WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.session.userId);

    if (!list) return res.status(404).json({ error: 'List not found' });

    const items = db.prepare(
      'SELECT * FROM grocery_list_items WHERE list_id = ? ORDER BY checked ASC, sort_order ASC, category ASC'
    ).all(list.id);

    res.json({ list, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/grocery/generate', requireAuth, (req, res) => {
  try {
    const weekStart = req.body.week_start;
    const name = req.body.name || 'Weekly Grocery List';

    let ingredients = [];

    if (weekStart) {
      const plan = db.prepare(
        'SELECT plan_data FROM meal_plans WHERE user_id = ? AND week_start = ?'
      ).get(req.session.userId, weekStart);

      if (plan) {
        ingredients = aggregateIngredientsFromPlan(JSON.parse(plan.plan_data));
      }
    }

    if (req.body.custom_items) {
      ingredients = [...ingredients, ...req.body.custom_items];
    }

    const result = db.prepare(
      `INSERT INTO grocery_lists (user_id, name, week_start) VALUES (?, ?, ?)`
    ).run(req.session.userId, name, weekStart || null);

    const listId = result.lastInsertRowid;
    const insertItem = db.prepare(
      `INSERT INTO grocery_list_items (list_id, ingredient, quantity, unit, category, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    ingredients.forEach((ing, idx) => {
      insertItem.run(
        listId,
        ing.name,
        String(Math.round(ing.qty * 10) / 10),
        ing.unit || 'g',
        ing.category || 'general',
        idx
      );
    });

    const list = db.prepare('SELECT * FROM grocery_lists WHERE id = ?').get(listId);
    const items = db.prepare('SELECT * FROM grocery_list_items WHERE list_id = ?').all(listId);

    res.status(201).json({ list, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/grocery/:id/item/:itemId', requireAuth, (req, res) => {
  try {
    const list = db.prepare(
      'SELECT id FROM grocery_lists WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.session.userId);

    if (!list) return res.status(404).json({ error: 'List not found' });

    const { checked, ingredient, quantity, unit, category } = req.body;

    const updates = [];
    const params = [];

    if (checked !== undefined) { updates.push('checked = ?'); params.push(checked ? 1 : 0); }
    if (ingredient !== undefined) { updates.push('ingredient = ?'); params.push(ingredient); }
    if (quantity !== undefined) { updates.push('quantity = ?'); params.push(quantity); }
    if (unit !== undefined) { updates.push('unit = ?'); params.push(unit); }
    if (category !== undefined) { updates.push('category = ?'); params.push(category); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(req.params.itemId, req.params.id);

    db.prepare(
      `UPDATE grocery_list_items SET ${updates.join(', ')} WHERE id = ? AND list_id = ?`
    ).run(...params);

    db.prepare(
      `UPDATE grocery_lists SET updated_at = datetime('now') WHERE id = ?`
    ).run(req.params.id);

    const item = db.prepare(
      'SELECT * FROM grocery_list_items WHERE id = ? AND list_id = ?'
    ).get(req.params.itemId, req.params.id);

    res.json({ item });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/grocery/:id/item/:itemId', requireAuth, (req, res) => {
  try {
    const list = db.prepare(
      'SELECT id FROM grocery_lists WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.session.userId);

    if (!list) return res.status(404).json({ error: 'List not found' });

    db.prepare(
      'DELETE FROM grocery_list_items WHERE id = ? AND list_id = ?'
    ).run(req.params.itemId, req.params.id);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
