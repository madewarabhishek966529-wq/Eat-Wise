const rateLimit = require('express-rate-limit');

// Generous default for read endpoints.
const standardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

// Tighter limit around AI calls (analyze/chat), which are the expensive path.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests — please slow down and try again shortly.' },
});

module.exports = { standardLimiter, aiLimiter };
