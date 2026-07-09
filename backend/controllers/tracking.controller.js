const dataService = require('../services/data.service');

async function addWater(req, res, next) {
  try {
    const { ml } = req.body;
    if (!ml || ml <= 0) {
      return res.status(400).json({ error: 'ml must be a positive number' });
    }
    const entry = await dataService.logWater(req.user.id, ml);
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
}

async function addWeight(req, res, next) {
  try {
    const { kg } = req.body;
    if (!kg || kg <= 0) {
      return res.status(400).json({ error: 'kg must be a positive number' });
    }
    const entry = await dataService.logWeight(req.user.id, kg);
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
}

module.exports = { addWater, addWeight };
