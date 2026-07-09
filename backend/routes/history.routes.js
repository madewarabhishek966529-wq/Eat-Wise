const express = require('express');
const {
  saveMeal,
  getHistory,
  updateMeal,
  deleteMeal,
} = require('../controllers/history.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { standardLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(requireAuth, standardLimiter);

router.post('/save-meal', saveMeal);
router.get('/history', getHistory);
router.put('/history/:id', updateMeal);
router.delete('/history/:id', deleteMeal);

module.exports = router;
