require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { notFound, errorHandler } = require('./middleware/errorHandler');
const { standardLimiter } = require('./middleware/rateLimiter');

const authRoutes = require('./routes/auth.routes');
const analyzeRoutes = require('./routes/analyze.routes');
const historyRoutes = require('./routes/history.routes'); // mounts /save-meal, /history
const chatRoutes = require('./routes/chat.routes');
const trackingRoutes = require('./routes/tracking.routes'); // mounts /water, /weight

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(standardLimiter);

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api/auth', authRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api', historyRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', trackingRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`EatWise API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
});
