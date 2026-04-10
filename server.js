// server.js
// PharmaFlow — Express backend server

require('dotenv').config();

const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const cron     = require('node-cron');
const alertRouter = require('./routes/alerts');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5500'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files from /public
app.use(express.static(path.join(__dirname, 'public')));

// ─── Request logger (dev only) ────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api', alertRouter);

// Root → serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  if (req.accepts('json')) {
    return res.status(404).json({ success: false, error: 'Route not found' });
  }
  res.status(404).send('Not found');
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// ─── Cron job: Daily stock check at 8 AM ─────────────────────────────────────
// In a production system this would query a database and send scheduled emails.
// Here it logs a status message as a placeholder — extend with DB logic as needed.
cron.schedule('0 8 * * *', () => {
  console.log(`[Cron] Daily stock check triggered at ${new Date().toLocaleString()}`);
  console.log('[Cron] In production: query DB, find critical/expired medicines, dispatch alerts.');
  // Example extension:
  // const medicines = await db.getMedicinesNeedingAlert();
  // if (medicines.length) sendAlertEmail(medicines);
}, { timezone: 'Asia/Kolkata' });

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔═══════════════════════════════════════╗');
  console.log('  ║   💊 PharmaFlow Server — Running      ║');
  console.log(`  ║   http://localhost:${PORT}               ║`);
  console.log('  ╚═══════════════════════════════════════╝');
  console.log('');
  console.log(`  Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`  Email       : ${process.env.ADMIN_EMAIL ? '✓ Configured' : '✗ Not configured (set .env)'}`);
  console.log(`  Static files: /public`);
  console.log(`  API base    : /api`);
  console.log('');
});

module.exports = app;
