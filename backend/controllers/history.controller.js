const dataService = require('../services/data.service');

async function saveMeal(req, res, next) {
  try {
    const meal = req.body;
    if (!meal.food_name || meal.calories == null) {
      return res.status(400).json({ error: 'food_name and calories are required' });
    }
    const saved = await dataService.saveMeal(req.user.id, meal);
    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const { from, to, search, limit, offset } = req.query;
    const result = await dataService.listMeals(req.user.id, {
      from,
      to,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function updateMeal(req, res, next) {
  try {
    const updated = await dataService.updateMeal(req.user.id, req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteMeal(req, res, next) {
  try {
    await dataService.deleteMeal(req.user.id, req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { saveMeal, getHistory, updateMeal, deleteMeal };
