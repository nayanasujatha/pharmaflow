// templates/emailTemplate.js
// HTML and plain-text email templates for medicine alerts

/**
 * Generates a styled HTML email for medicine stock / expiry alerts.
 * @param {Array} medicines - Array of medicine objects with alert details
 * @param {string} clinicName - Name of the clinic
 * @returns {string} Complete HTML email string
 */
function generateAlertEmailHTML(medicines, clinicName = 'Your Clinic') {
  const statusColors = {
    Critical: { bg: '#FFF3CD', border: '#F59E0B', text: '#92400E', badge: '#F59E0B' },
    Expired:  { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B', badge: '#EF4444' },
    Low:      { bg: '#FEF9C3', border: '#EAB308', text: '#713F12', badge: '#EAB308' },
  };

  const rows = medicines.map(med => {
    const c = statusColors[med.status] || statusColors['Low'];
    return `
      <tr style="border-bottom:1px solid #E5E7EB;">
        <td style="padding:12px 16px;font-weight:600;color:#111827;">${escapeHtml(med.name)}</td>
        <td style="padding:12px 16px;color:#6B7280;">${escapeHtml(med.category || 'General')}</td>
        <td style="padding:12px 16px;text-align:center;">
          <span style="background:${c.badge};color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">
            ${escapeHtml(med.status)}
          </span>
        </td>
        <td style="padding:12px 16px;text-align:center;font-weight:600;color:${c.text};">${med.quantity}</td>
        <td style="padding:12px 16px;text-align:center;color:#6B7280;">${med.expiryDate || 'N/A'}</td>
      </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Medicine Stock Alert — ${escapeHtml(clinicName)}</title>
</head>
<body style="margin:0;padding:0;background:#F3F4F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F3F4F6;padding:32px 0;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">

      <!-- Header -->
      <tr>
        <td style="background:linear-gradient(135deg,#059669,#0D9488);padding:28px 32px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <p style="margin:0;color:rgba(255,255,255,.8);font-size:12px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;">PharmaFlow Alert System</p>
                <h1 style="margin:6px 0 0;color:#fff;font-size:22px;font-weight:700;">Medicine Stock Alert</h1>
              </td>
              <td align="right">
                <div style="background:rgba(255,255,255,.2);border-radius:50%;width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:26px;text-align:center;line-height:52px;">💊</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Greeting -->
      <tr>
        <td style="padding:28px 32px 16px;">
          <p style="margin:0;font-size:15px;color:#374151;line-height:1.6;">
            Dear Staff at <strong>${escapeHtml(clinicName)}</strong>,
          </p>
          <p style="margin:12px 0 0;font-size:15px;color:#374151;line-height:1.6;">
            The automated PharmaFlow system has detected the following medicine(s) requiring immediate attention. 
            Please review and take action as soon as possible.
          </p>
        </td>
      </tr>

      <!-- Alert banner -->
      <tr>
        <td style="padding:0 32px 20px;">
          <div style="background:#FEF3C7;border-left:4px solid #F59E0B;border-radius:4px;padding:12px 16px;">
            <p style="margin:0;font-size:14px;color:#92400E;font-weight:600;">
              ⚠️ ${medicines.length} medicine${medicines.length > 1 ? 's' : ''} need${medicines.length === 1 ? 's' : ''} your attention
            </p>
          </div>
        </td>
      </tr>

      <!-- Medicine table -->
      <tr>
        <td style="padding:0 32px 28px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E7EB;border-radius:8px;overflow:hidden;">
            <thead>
              <tr style="background:#F9FAFB;">
                <th style="padding:10px 16px;text-align:left;font-size:12px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.05em;">Medicine</th>
                <th style="padding:10px 16px;text-align:left;font-size:12px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.05em;">Category</th>
                <th style="padding:10px 16px;text-align:center;font-size:12px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.05em;">Status</th>
                <th style="padding:10px 16px;text-align:center;font-size:12px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.05em;">Qty Left</th>
                <th style="padding:10px 16px;text-align:center;font-size:12px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.05em;">Expiry</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </td>
      </tr>

      <!-- Action required -->
      <tr>
        <td style="padding:0 32px 28px;">
          <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;padding:16px 20px;">
            <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#065F46;">Action Required:</p>
            <ul style="margin:0;padding-left:20px;color:#047857;font-size:14px;line-height:1.8;">
              <li>Check physical stock immediately for all listed medicines</li>
              <li>Place reorder with your supplier for critical items</li>
              <li>Remove and quarantine any expired medicines from dispensary</li>
              <li>Update stock counts in PharmaFlow after restocking</li>
            </ul>
          </div>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:#F9FAFB;padding:20px 32px;border-top:1px solid #E5E7EB;">
          <p style="margin:0;font-size:12px;color:#9CA3AF;text-align:center;">
            This is an automated alert from <strong>PharmaFlow</strong> — Medicine Inventory Alert System.<br>
            Generated on ${new Date().toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/**
 * Generates a plain-text fallback email.
 */
function generateAlertEmailText(medicines, clinicName = 'Your Clinic') {
  const lines = [
    `PHARMAFLOW — MEDICINE STOCK ALERT`,
    `${'='.repeat(50)}`,
    ``,
    `Dear Staff at ${clinicName},`,
    ``,
    `The following medicine(s) require immediate attention:`,
    ``,
  ];

  medicines.forEach((med, i) => {
    lines.push(`${i + 1}. ${med.name}`);
    lines.push(`   Category  : ${med.category || 'General'}`);
    lines.push(`   Status    : ${med.status}`);
    lines.push(`   Quantity  : ${med.quantity} units remaining`);
    lines.push(`   Expiry    : ${med.expiryDate || 'N/A'}`);
    lines.push(``);
  });

  lines.push(`Action Required:`);
  lines.push(`- Check and restock critical medicines immediately`);
  lines.push(`- Remove expired medicines from dispensary`);
  lines.push(`- Update stock counts in PharmaFlow after restocking`);
  lines.push(``);
  lines.push(`This is an automated alert from PharmaFlow.`);
  lines.push(`Generated: ${new Date().toLocaleString()}`);

  return lines.join('\n');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { generateAlertEmailHTML, generateAlertEmailText };
