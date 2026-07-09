const express = require('express');
const { chat } = require('../controllers/chat.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', requireAuth, aiLimiter, chat);

module.exports = router;
