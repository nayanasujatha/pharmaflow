// routes/alerts.js
// Express router for email alert and health check endpoints

const express = require('express');
const nodemailer = require('nodemailer');
const { generateAlertEmailHTML, generateAlertEmailText } = require('../templates/emailTemplate');
const { validateAlertPayload, rateLimit } = require('../middleware/validate');

const router = express.Router();

// ─── Nodemailer transporter (lazy-initialised so missing env vars don't crash startup) ───
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error(
      'Email credentials not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file.'
    );
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.ADMIN_EMAIL,
      pass: process.env.ADMIN_PASSWORD,
    },
  });

  return transporter;
}

// ─── POST /send-alert ─────────────────────────────────────────────────────────
/**
 * Sends an email alert for critical/expired medicines.
 *
 * Body: {
 *   medicines: [{ name, category, status, quantity, expiryDate }],
 *   clinicName?: string
 * }
 */
router.post('/send-alert', rateLimit, validateAlertPayload, async (req, res) => {
  const { medicines, clinicName } = req.body;
  const clinic = clinicName || process.env.CLINIC_NAME || 'Your Clinic';
  const recipient = process.env.ALERT_RECIPIENT || process.env.ADMIN_EMAIL;

  try {
    const transport = getTransporter();

    const mailOptions = {
      from: `"PharmaFlow Alert" <${process.env.ADMIN_EMAIL}>`,
      to: recipient,
      subject: `Medicine Stock Alert — ${medicines.length} item${medicines.length > 1 ? 's' : ''} need attention`,
      text: generateAlertEmailText(medicines, clinic),
      html: generateAlertEmailHTML(medicines, clinic),
    };

    const info = await transport.sendMail(mailOptions);

    console.log(`[Email] Alert sent to ${recipient} — MessageId: ${info.messageId}`);

    res.json({
      success: true,
      message: `Alert email sent to ${recipient}`,
      messageId: info.messageId,
      sentAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Email] Failed to send alert:', err.message);

    // Distinguish config errors from SMTP errors
    const isConfig = err.message.includes('not configured');
    res.status(isConfig ? 503 : 500).json({
      success: false,
      error: isConfig
        ? 'Email service not configured. Check server environment variables.'
        : 'Failed to send email. Please check credentials and try again.',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ─── GET /health ──────────────────────────────────────────────────────────────
/**
 * Health check endpoint. Also verifies email config is present.
 */
router.get('/health', (req, res) => {
  const emailConfigured = !!(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

  res.json({
    status: 'ok',
    service: 'PharmaFlow API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    email: {
      configured: emailConfigured,
      sender: emailConfigured ? process.env.ADMIN_EMAIL : 'not set',
    },
  });
});

// ─── POST /test-email ─────────────────────────────────────────────────────────
/**
 * Development-only endpoint to send a test email.
 */
router.post('/test-email', async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ success: false, error: 'Only available in development mode.' });
  }

  const sampleMedicines = [
    { name: 'Paracetamol 500mg', category: 'Analgesics', status: 'Critical', quantity: 5, expiryDate: '2026-06-01' },
    { name: 'Amoxicillin 250mg', category: 'Antibiotics', status: 'Expired', quantity: 12, expiryDate: '2025-01-10' },
  ];

  req.body = { medicines: sampleMedicines, clinicName: 'Demo Clinic' };

  // Re-use the /send-alert handler logic inline
  const clinic = 'Demo Clinic';
  const recipient = process.env.ALERT_RECIPIENT || process.env.ADMIN_EMAIL;

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: `"PharmaFlow Test" <${process.env.ADMIN_EMAIL}>`,
      to: recipient,
      subject: '[TEST] Medicine Stock Alert',
      text: generateAlertEmailText(sampleMedicines, clinic),
      html: generateAlertEmailHTML(sampleMedicines, clinic),
    });
    res.json({ success: true, message: `Test email sent to ${recipient}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
