# 🏪 Multi-Tenant App Store Platform — Backend

A production-ready, multi-tenant application marketplace backend built with **Node.js**, **Express**, and **PostgreSQL**. Think Google Play Store for educational institutions — organizations onboard to the platform, create campuses (institutes), and each campus independently installs and configures apps from the marketplace.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Installation](#-installation)
- [Environment Setup](#-environment-setup)
- [Running Locally](#-running-locally)
- [Database Commands](#-database-commands)
- [API Documentation](#-api-documentation)
- [Testing with Postman](#-testing-with-postman)
- [Key Design Decisions](#-key-design-decisions)

---

## 🎯 Project Overview

The platform enables:

- **Super Admins** to onboard organizations and manage the entire platform
- **Org Admins** to manage their organization, create institutes, and publish apps
- **Institute Admins** to install apps for their campus with custom per-institute settings
- **Users** to browse the app store and launch installed apps via signed JWT tokens
- **Webhook delivery** to notify external app vendors of install/configure events

### Core Concepts

```
Platform
└── Organizations          (e.g., "Horizon Education Group")
    └── Institutes         (e.g., "Delhi Campus", "Mumbai Campus")
        └── Installed Apps (same app, different settings per campus)
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18+ |
| Framework | Express |
| Database | PostgreSQL  |
| ORM | Sequelize 6 with Sequelize CLI |
| Validation | Zod |
| Authentication | JWT (jsonwebtoken) |
| Password Hashing | bcryptjs (12 rounds) |
| Caching | Redis (optional — app works without it) |
| File Uploads | Multer |
| Webhook Dispatch | Axios with HMAC-SHA256 signing |
| Logging | Winston + Morgan |
| Security | Helmet, CORS, express-rate-limit |

---

## 🏗 Architecture

```
backend/
├── src/
│   ├── app.js                        # Express app setup, middleware, routes
│   ├── server.js                     # Server entry point, DB connection
│   ├── config/
│   │   ├── database.js               # Sequelize config (dev/test/production)
│   │   └── redis.js                  # Redis client with graceful fallback
│   ├── db/
│   │   ├── migrations/               # Sequelize migrations
│   │   ├── models/                   # Sequelize model definitions + associations
│   │   └── seeders/                  # Demo data seeders
│   ├── middleware/
│   │   ├── authenticate.js           # JWT verification + role/permission loading
│   │   ├── authorize.js              # Permission guards + tenant isolation
│   │   ├── errorHandler.js           # Centralized error handling
│   │   ├── validate.js               # Zod schema validation middleware
│   │   ├── upload.js                 # Multer file upload config
│   │   └── notFound.js              # 404 handler
│   ├── modules/                      # Feature modules (clean architecture)
│   │   ├── auth/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── routes/
│   │   │   └── validators/
│   │   ├── organizations/
│   │   ├── institutes/
│   │   ├── apps/
│   │   ├── users/
│   │   └── webhooks/
│   └── utils/
│       ├── apiResponse.js            # Standardized response helpers
│       ├── constants.js              # Roles, permissions, categories
│       ├── jwt.js                    # Token generation + verification
│       ├── logger.js                 # Winston logger
│       ├── pagination.js             # Pagination parameter parser
│       └── webhook.js                # Webhook dispatch + HMAC signing
└── postman/
    └── AppStore-Platform.postman_collection.json
```

### Module Structure (each module follows this pattern)
```
modules/<feature>/
├── controllers/   # HTTP layer — extract params, call service, return response
├── services/      # Business logic — DB queries, validations, cache, webhooks
├── routes/        # Express router — middleware chain, controller binding
└── validators/    # Zod schemas for request validation
```

---

## 🚀 Installation

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis (optional — caching disabled gracefully if unavailable)

### Steps

```bash
# 1. Clone or extract the project
cd backend

# 2. Install dependencies
npm install

# 3. Create your .env file
cp .env.example .env
# Edit .env with your database credentials and secrets

# 4. Create the PostgreSQL database
psql -U postgres -c "CREATE DATABASE appstore_db;"

# 5. Run migrations
npm run migrate

# 6. (Optional) Seed demo data
npm run seed

# 7. Start the development server
npm run dev
```

---

## ⚙️ Environment Setup

Copy `.env.example` to `.env` and fill in your values:

```env
NODE_ENV=development
PORT=5000

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=appstore_db
DB_USER=postgres
DB_PASSWORD=your_password

# JWT Secrets — generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your-64-char-random-secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-different-64-char-random-secret
JWT_REFRESH_EXPIRES_IN=30d

# Webhook HMAC
WEBHOOK_SECRET=your-webhook-secret

# Redis (optional)
REDIS_URL=redis://localhost:6379

# File uploads
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880

# Frontend CORS
FRONTEND_URL=http://localhost:3000
```

---

## ▶️ Running Locally

```bash
# Development (hot reload)
npm run dev

# Production
npm start

# Lint
npm run lint
```

Server starts at: `http://localhost:5000`

Health check: `GET http://localhost:5000/health`

---

## 🗄 Database Commands

```bash
# Run all pending migrations
npm run migrate

# Undo all migrations (drops all tables)
npm run migrate:undo

# Seed demo data (creates 2 users, 1 org, 2 institutes, 3 apps)
npm run seed

# Demo accounts after seeding:
# Super Admin: superadmin@appstore.com / Admin@1234
# Org Admin:   admin@horizon.com / Admin@1234
```

---

## 📡 API Documentation

**Base URL:** `http://localhost:5000/api/v1`

**Authentication:** All protected routes require `Authorization: Bearer <token>`

**Multi-tenancy Headers:**
- `X-Organization-Id` — Active organization context
- `X-Institute-Id` — Active institute context

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | ❌ | Register new user |
| POST | `/auth/login` | ❌ | Login, returns tokens + organizations |
| POST | `/auth/refresh` | ❌ | Refresh access token |
| GET | `/auth/me` | ✅ | Get current user + permissions |

### Organizations

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| POST | `/organizations` | ✅ | Super Admin only |
| GET | `/organizations` | ✅ | Any (scoped to membership) |
| GET | `/organizations/:id` | ✅ | Member or Super Admin |
| PUT | `/organizations/:id` | ✅ | `organization.manage` |
| POST | `/organizations/:id/users` | ✅ | `organization.manage` |

### Institutes

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| POST | `/institutes` | ✅ | `organization.manage` |
| GET | `/institutes/by-org/:orgId` | ✅ | Member or Super Admin |
| GET | `/institutes/:id` | ✅ | Member or Super Admin |
| POST | `/institutes/:id/users` | ✅ | `institute.manage` |

### Apps

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| POST | `/apps` | ✅ | `app.manage` |
| GET | `/apps` | ✅ | Any authenticated |
| GET | `/apps/:id` | ✅ | Any authenticated |
| PUT | `/apps/:id` | ✅ | `app.manage` |
| POST | `/apps/:id/logo` | ✅ | `app.manage` |
| POST | `/apps/install` | ✅ | `app.install` |
| GET | `/apps/installed/:instituteId` | ✅ | `app.launch` + same institute |
| PATCH | `/apps/installed/:instituteId/:appId/settings` | ✅ | `app.install` |
| GET | `/apps/:appId/launch` | ✅ | `app.launch` |

### Users

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| GET | `/users` | ✅ | `user.view` |
| GET | `/users/:id` | ✅ | `user.view` |

### Webhooks

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| GET | `/webhooks/logs` | ✅ | `webhook.view` |

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad request / validation failed |
| 401 | Missing or expired token |
| 403 | Insufficient permissions / cross-tenant access |
| 404 | Resource not found |
| 409 | Conflict (duplicate) |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

---

## 📬 Testing with Postman

1. Open Postman → **Import** → select `postman/AppStore-Platform.postman_collection.json`
2. The collection has pre-configured variables and test scripts
3. Run **Login** first — `accessToken`, `refreshToken`, `userId` auto-save
4. Recommended flow:
   ```
   Login → Create Org → Create Institute → Create App →
   Install App → Get Installed → Launch App → Check Webhook Logs
   ```

---

## 🎨 Key Design Decisions

### Route Ordering (Critical)
Express matches routes top-to-bottom. `/apps/install` must be registered **before** `/apps/:id` to prevent "install" being captured as a UUID parameter.

### Webhook Async Dispatch
Webhooks fire **after** the response is sent using `.then()` without `await`. This ensures install/configure operations never fail or slow down due to external webhook endpoint issues.

### Redis Graceful Degradation
If Redis is unavailable, all cache operations silently no-op. The application runs normally with every request hitting the database.

### JSONB for Settings
Per-institute app settings are stored as PostgreSQL JSONB with GIN indexes. This allows flexible, schema-less configuration per institute while maintaining queryability.

### FK Constraint: `installed_by` uses `RESTRICT`
Using `SET NULL` with `allowNull: false` would cause a DB constraint conflict. `RESTRICT` preserves audit trail — you cannot delete a user who has installed apps.
