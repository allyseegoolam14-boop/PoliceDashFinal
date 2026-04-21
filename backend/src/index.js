require('dotenv').config();
const http = require('http');
const { randomUUID } = require('crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const incidentsRoute = require('./routes/incidents');
const complaintsRoute = require('./routes/complaints');
const usersRoute = require('./routes/users');
const authRoute = require('./routes/auth');
const recordingsRoute = require('./routes/recordings');
const streamingRoute = require('./routes/streaming');
const { initializeRealtime } = require('./realtime');
const { sendApiError } = require('./utils/api-error');
const { startStaleStreamReaper } = require('./jobs/staleStreamReaper');
const { startEvidenceAuthenticityAnalysis } = require('./jobs/evidenceAuthenticityAnalysis');
const { client: supabaseClient } = require('./utils/supabase');

const app = express();

const defaultOrigins = [
  'http://localhost:3000',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3002',
  'http://127.0.0.1:3003',
];

const allowedOrigins = (process.env.CORS_ORIGINS || defaultOrigins.join(','))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsConfig = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS policy'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
};

const server = http.createServer(app);
const io = new Server(server, {
  cors: corsConfig,
});

initializeRealtime(io);

// Middleware
app.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || randomUUID();
  res.setHeader('x-request-id', req.requestId);
  next();
});

app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '1mb' }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_MAX || 400),
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), requestId: req.requestId });
});

// Routes
app.use('/api/auth', authRoute);
app.use('/api/incidents', incidentsRoute);
app.use('/api/complaints', complaintsRoute);
app.use('/api/users', usersRoute);
app.use('/api/recordings', recordingsRoute);
app.use('/api/streaming', streamingRoute);

// Error handling middleware
app.use((err, req, res, next) => {
  const level = (err?.status || 500) >= 500 ? 'error' : 'warn';
  console[level](`[${req?.requestId || 'n/a'}]`, err?.stack || err?.message || err);
  return sendApiError(res, req, err);
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚔 Police Dashboard Backend running on port ${PORT}`);
  startStaleStreamReaper(supabaseClient);
  startEvidenceAuthenticityAnalysis(supabaseClient);
});
