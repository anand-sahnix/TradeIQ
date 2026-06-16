# TradeIQ — Trading Journal & Performance Analytics

> The most advanced trading journal and analytics platform for retail traders.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- npm or yarn

### 1. Clone and Setup

```bash
# Frontend
cd client
npm install
cp .env.example .env

# Backend
cd server
npm install
cp .env.example .env
```

### 2. Configure Environment Variables

**Server `.env`:**
```env
DATABASE_URL=postgresql://user:password@localhost:5432/tradeiq
JWT_SECRET=your-secret-key
GEMINI_API_KEY=your-gemini-api-key   # Optional: for AI coaching
CLIENT_URL=http://localhost:5173
```

### 3. Setup Database

```bash
cd server

# Generate Prisma client
npx prisma generate

# Create tables
npx prisma db push

# Seed with demo data
npm run db:seed
```

### 4. Run Development Servers

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
# Server runs at http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
# App runs at http://localhost:5173
```

### 5. Demo Login
```
Email: demo@tradeiq.app
Password: Demo@1234
```

---

## 📁 Project Structure

```
project/
├── client/                 # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route-level pages
│   │   ├── lib/           # API client, utilities
│   │   ├── store/         # Zustand state management
│   │   └── index.css      # Design system
│   └── vite.config.ts
│
└── server/                 # Node.js + Express + TypeScript backend
    ├── src/
    │   ├── controllers/   # Request handlers
    │   ├── routes/        # Express routers
    │   ├── middleware/    # Auth, error handling
    │   └── lib/           # Prisma, JWT, errors
    └── prisma/
        ├── schema.prisma  # Database schema
        └── seed.ts        # Demo data seeder
```

---

## 🎯 Features

### ✅ Implemented
- 🔐 JWT Authentication (Register/Login)
- 📊 Trade Journal (CRUD with filters, sorting, pagination)
- 📈 Dashboard (KPI cards, equity curve, monthly P&L)
- 📉 Advanced Analytics (time analysis, psychology, drawdown)
- 🧠 AI Trading Coach (Google Gemini powered)
- 🎯 Goals & Challenges tracker
- 📋 Strategy Analyzer
- 🧬 Psychology Tracker
- ⚙️ Settings & Profile management
- 🌙 Dark mode fintech design

### 🔜 Coming Soon
- Google OAuth login
- PDF report generation
- Screenshot uploads (Cloudinary)
- Real-time broker integrations
- Admin panel
- Stripe payments

---

## 🏗 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS |
| State | Zustand + TanStack Query |
| Charts | Recharts |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| AI | Google Gemini API |
| Auth | JWT (access + refresh tokens) |

---

## 🚢 Deployment

### Frontend (Vercel)
```bash
cd client
npm run build
# Deploy dist/ to Vercel
```

### Backend (Railway/Render)
```bash
cd server
npm run build
# Deploy dist/ with NODE_ENV=production
```

Set environment variables in your hosting platform dashboard.

---

## 📝 API Documentation

Base URL: `http://localhost:5000/api`

### Auth
```
POST /auth/register     — Create account
POST /auth/login        — Login
POST /auth/refresh      — Refresh token
GET  /auth/me           — Get profile
PUT  /auth/me           — Update profile
```

### Trades
```
GET    /trades          — List trades (with filters)
POST   /trades          — Create trade
GET    /trades/:id      — Get trade
PUT    /trades/:id      — Update trade
DELETE /trades/:id      — Delete trade
```

### Analytics
```
GET /analytics/dashboard    — Dashboard KPIs + charts
GET /analytics/performance  — Day/hour/emotion analysis
GET /analytics/strategies   — Strategy performance
```

### AI Coach
```
POST /ai/analyze            — Run AI analysis
GET  /ai/reports            — Past AI reports
```

### Strategies & Goals
```
GET/POST        /strategies
GET/POST        /goals
PUT/DELETE      /strategies/:id
PUT/DELETE      /goals/:id
```
