const express = require('express');
const { analyze } = require('../controllers/analyze.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { upload } = require('../middleware/upload.middleware');
const { aiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', requireAuth, aiLimiter, upload.single('image'), analyze);

module.exports = router;
