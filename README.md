# 💊 PharmaFlow — Medicine Inventory Alert System

A full-stack medicine inventory tracking system for small clinics and dispensaries.
Built with **React**, **Tailwind CSS**, **Node.js**, **Express**, and **Nodemailer**.

---

## 🗂️ Project Structure

```
pharmaflow/
│
├── public/                  ← Static frontend files (served by Express)
│   ├── index.html           ← Main HTML shell (loads React + Tailwind via CDN)
│   └── app.js               ← Complete React frontend application
│
├── routes/
│   └── alerts.js            ← Express routes: POST /send-alert, GET /health
│
├── middleware/
│   └── validate.js          ← Input validation + in-memory rate limiting
│
├── templates/
│   └── emailTemplate.js     ← HTML + plain-text email generators
│
├── server.js                ← Express server entry point + cron scheduler
├── package.json             ← Dependencies and npm scripts
├── .env.example             ← Environment variable template (copy → .env)
├── .gitignore
└── README.md
```

---

## ⚙️ Prerequisites

- Node.js **v18+** (download: https://nodejs.org)
- npm **v9+** (included with Node.js)
- A **Gmail account** with an App Password (for email alerts)

---

## 🚀 Quick Start

### 1. Clone / Download the project

```bash
cd pharmaflow
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
PORT=3000
NODE_ENV=development

ADMIN_EMAIL=your_clinic_email@gmail.com
ADMIN_PASSWORD=your_gmail_app_password    # See Gmail setup below

ALERT_RECIPIENT=clinic_staff@example.com  # Who receives alerts
CLINIC_NAME=City Health Clinic
```

### 4. Start the server

```bash
# Development (with auto-restart on file changes)
npm run dev

# Production
npm start
```

### 5. Open the app

Visit **http://localhost:3000** in your browser.

---

## 📧 Gmail App Password Setup

PharmaFlow uses Gmail SMTP via Nodemailer. You must use an **App Password**, not your regular Gmail password.

**Steps:**
1. Go to your Google Account → **Security**
2. Enable **2-Step Verification** (required)
3. Go to **Security** → **App passwords**
4. Select app: **Mail**, device: **Other** → enter "PharmaFlow"
5. Copy the generated 16-character password
6. Paste it as `ADMIN_PASSWORD` in your `.env` file

> ℹ️ If you don't configure email, the dashboard still works fully — only the email alert button will return an error.

---

## 🌐 API Endpoints

### `GET /api/health`
Returns server status and email configuration check.

**Response:**
```json
{
  "status": "ok",
  "service": "PharmaFlow API",
  "version": "1.0.0",
  "timestamp": "2026-04-10T08:00:00.000Z",
  "email": {
    "configured": true,
    "sender": "your_email@gmail.com"
  }
}
```

---

### `POST /api/send-alert`
Sends an email alert for critical/expired medicines.

**Request body:**
```json
{
  "clinicName": "City Health Clinic",
  "medicines": [
    {
      "name": "Paracetamol 500mg",
      "category": "Analgesics",
      "status": "Critical",
      "quantity": 5,
      "expiryDate": "2026-06-01"
    }
  ]
}
```

**Success response:**
```json
{
  "success": true,
  "message": "Alert email sent to staff@clinic.com",
  "messageId": "<abc123@gmail.com>",
  "sentAt": "2026-04-10T08:00:00.000Z"
}
```

---

### `POST /api/test-email` *(development only)*
Sends a test email with sample data. Only works when `NODE_ENV=development`.

---

## 🎯 Features Implemented

| Feature | Status |
|---|---|
| Add / Edit / Delete medicines | ✅ |
| Colour-coded status badges (In Stock / Low / Critical / Expired) | ✅ |
| Expiry countdown per medicine | ✅ |
| Expiry alerts panel (≤30 days) | ✅ |
| Auto-generated reorder list | ✅ |
| One-click copy of reorder list | ✅ |
| Email alert via Gmail SMTP | ✅ |
| Search + filter by category and status | ✅ |
| Input validation with error messages | ✅ |
| localStorage persistence | ✅ |
| Automatic daily check (cron at 8 AM IST) | ✅ |
| Rate limiting on email endpoint | ✅ |
| Dashboard with metric cards | ✅ |
| Responsive sidebar navigation | ✅ |

---

## 🔧 Development Notes

### Extending with a Database

Currently medicines are stored in browser `localStorage`. To add server-side persistence:

1. Add a database (SQLite for small clinics, PostgreSQL for larger setups)
2. Create a `/api/medicines` REST endpoint (GET, POST, PUT, DELETE)
3. Replace the `loadFromStorage` / `saveToStorage` calls in `app.js` with `fetch` calls

### Scheduled Email Alerts

The cron job in `server.js` runs at 08:00 IST daily. To make it send actual emails automatically:
1. Store medicines in a database (see above)
2. In the cron callback, query medicines with Critical/Expired status
3. Call the same email logic used by `POST /api/send-alert`

### Running in Production

```bash
NODE_ENV=production npm start
```

Consider using **PM2** for process management:
```bash
npm install -g pm2
pm2 start server.js --name pharmaflow
pm2 save
```

---

## 🛠️ Troubleshooting

| Problem | Solution |
|---|---|
| Email fails with "Invalid login" | Check App Password, not regular Gmail password |
| Email fails with "Less secure app" | Use App Password (2-FA required) |
| Port 3000 already in use | Change `PORT` in `.env` |
| React doesn't load | Check browser console for JS errors; ensure CDN URLs are accessible |
| `npm run dev` fails | Install nodemon: `npm install -g nodemon` |

---

## 📄 License

MIT — Free to use for clinic and dispensary management.
