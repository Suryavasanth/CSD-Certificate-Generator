# ☁ Cloud Space Designs — Certificate Generator System v2.0
### Production-Level Enterprise Certificate Management Platform

---

## 🏗 Architecture

```
cloud-space-cert-gen/
├── back/                         ← Node.js + Express API
│   ├── config/
│   │   └── db.js                 ← MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js     ← Login, profile, password
│   │   ├── certificateController.js  ← CRUD + PDF + Email
│   │   ├── templateController.js ← Template CRUD + Multer
│   │   ├── emailLogController.js ← Email log queries
│   │   └── settingsController.js ← Company settings
│   ├── middleware/
│   │   └── auth.js               ← JWT authentication
│   ├── routes/
│   │   └── index.js              ← All API routes
│   ├── services/
│   │   ├── pdfService.js         ← Puppeteer PDF generation
│   │   └── emailService.js       ← Nodemailer email delivery
│   ├── utils/
│   │   └── certificateTemplate.html  ← PDF HTML template
│   ├── uploads/
│   │   ├── templates/            ← Background, logo, signature images
│   │   ├── certificates/         ← Generated PDFs
│   │   └── settings/             ← Company logo, signature
│   ├── .env                      ← Environment variables
│   ├── database.sql              ← MySQL schema + seed data
│   ├── package.json
│   └── server.js                 ← Express server entry
│
└── front/                        ← React 18 SPA
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Ic.jsx            ← SVG icon library
    │   │   ├── Toast.jsx         ← Toast notification system
    │   │   ├── CertPreview.jsx   ← Live certificate preview
    │   │   ├── ConfirmModal.jsx  ← Reusable confirm dialog
    │   │   ├── Sidebar.jsx       ← Collapsible navigation
    │   │   └── Topbar.jsx        ← Top navigation bar
    │   ├── contexts/
    │   │   └── AppContext.js     ← Global state (auth, settings, toasts)
    │   ├── pages/
    │   │   ├── LoginPage.jsx     ← Authentication
    │   │   ├── Dashboard.jsx     ← Stats + recent activity
    │   │   ├── Templates.jsx     ← Template CRUD + upload
    │   │   ├── CreateCert.jsx    ← Certificate generation form
    │   │   ├── CertsList.jsx     ← Certificates table + actions
    │   │   ├── EmailLogs.jsx     ← Email delivery tracking
    │   │   └── Settings.jsx      ← Company + profile settings
    │   ├── services/
    │   │   └── api.js            ← Centralized API client
    │   ├── utils/
    │   │   └── helpers.js        ← initials, fmtDate, avColor
    │   ├── styles/
    │   │   └── global.css        ← Complete design system CSS
    │   ├── App.jsx               ← Root component + routing
    │   └── index.js              ← React entry point
    ├── .env
    └── package.json
```

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Chromium (for Puppeteer PDF generation)

---

### 1. Database Setup

```bash
# Login to MySQL
mysql -u root -p

# Run the schema (creates DB, tables, seed data + admin user)
mysql -u root -p < back/database.sql
```

**Default Admin Login:**
- Email: `admin@cloudspacedesigns.com`
- Password: `Admin@1234`

---

### 2. Backend Setup

```bash
cd back

# Install dependencies
npm install

# Configure environment
# Edit .env with your MySQL credentials and SMTP settings:
nano .env

# Start backend (development)
npm run dev

# OR production
npm start
```

**Backend runs on:** `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd front

# Install dependencies
npm install

# Start development server
npm start
```

**Frontend runs on:** `http://localhost:3000`

---

## 🔧 Environment Variables (back/.env)

```env
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=cloudspace_certdb

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# SMTP (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=Cloud Space Designs <your@gmail.com>

# URLs
FRONTEND_URL=http://localhost:3000
CERT_BASE_URL=http://localhost:5000
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/password` | Change password |
| GET | `/api/certificates/stats` | Dashboard stats |
| GET | `/api/certificates` | List all certificates |
| POST | `/api/certificates` | Create + generate PDF |
| GET | `/api/certificates/:id` | Single certificate |
| POST | `/api/certificates/:id/send` | Send email |
| DELETE | `/api/certificates/:id` | Delete certificate |
| GET | `/api/certificates/export/csv` | Export CSV |
| GET | `/api/templates` | List templates |
| POST | `/api/templates` | Create template (multipart) |
| PUT | `/api/templates/:id` | Update template (multipart) |
| POST | `/api/templates/:id/duplicate` | Duplicate template |
| DELETE | `/api/templates/:id` | Delete template |
| GET | `/api/email-logs` | Email delivery logs |
| GET | `/api/email-logs/stats` | Email statistics |
| GET | `/api/settings` | Company settings |
| PUT | `/api/settings` | Update settings (multipart) |

---

## ✨ Features

- **🔐 JWT Authentication** — Secure login with token expiry
- **📄 Dynamic PDF Generation** — Puppeteer-powered certificate PDFs
- **📧 Email Delivery** — Nodemailer with PDF attachment + HTML template
- **🖼 Template System** — Upload background, logo & signature per template
- **📊 Live Dashboard** — Real-time stats from database
- **🌙 Dark Mode** — Full dark theme support
- **📱 Responsive** — Works on desktop, tablet, mobile
- **🔍 Search & Filter** — All list pages have search + filtering
- **📤 CSV Export** — Export certificates to CSV
- **🏢 Company Settings** — Dynamic company name, logo, signature
- **⚡ Live Preview** — Real-time certificate preview as you type

---

## 🔑 Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 (CRA) |
| State | React Context API |
| Styling | Custom CSS Design System |
| Backend | Node.js + Express |
| Database | MySQL 8 + mysql2/promise |
| PDF | Puppeteer |
| Email | Nodemailer |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| File Upload | Multer |
