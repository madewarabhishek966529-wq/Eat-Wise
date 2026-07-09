const express = require('express');
const { addWater, addWeight } = require('../controllers/tracking.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { standardLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(requireAuth, standardLimiter);

router.post('/water', addWater);
router.post('/weight', addWeight);

module.exports = router;
