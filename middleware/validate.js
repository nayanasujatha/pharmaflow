// middleware/validate.js
// Input validation middleware for PharmaFlow API

/**
 * Validates the /send-alert request body.
 * Expects: { medicines: Array, clinicName?: string }
 */
function validateAlertPayload(req, res, next) {
  const { medicines } = req.body;

  if (!medicines) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: medicines',
    });
  }

  if (!Array.isArray(medicines) || medicines.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'medicines must be a non-empty array',
    });
  }

  const errors = [];
  medicines.forEach((med, idx) => {
    if (!med.name || typeof med.name !== 'string' || med.name.trim() === '') {
      errors.push(`medicines[${idx}]: name is required`);
    }
    if (med.quantity === undefined || med.quantity === null || isNaN(Number(med.quantity))) {
      errors.push(`medicines[${idx}]: quantity must be a number`);
    }
    if (!med.status || !['Critical', 'Expired', 'Low'].includes(med.status)) {
      errors.push(`medicines[${idx}]: status must be Critical, Expired, or Low`);
    }
  });

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  next();
}

/**
 * Rate-limit guard — simple in-memory store (resets on restart).
 * Allows max 10 alert emails per hour per IP.
 */
const rateLimitStore = new Map();

function rateLimit(req, res, next) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour
  const maxRequests = 10;

  if (!rateLimitStore.has(ip)) {
    rateLimitStore.set(ip, { count: 1, windowStart: now });
    return next();
  }

  const record = rateLimitStore.get(ip);

  if (now - record.windowStart > windowMs) {
    // Reset window
    rateLimitStore.set(ip, { count: 1, windowStart: now });
    return next();
  }

  if (record.count >= maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Too many alert requests. Please try again later.',
    });
  }

  record.count += 1;
  next();
}

module.exports = { validateAlertPayload, rateLimit };
