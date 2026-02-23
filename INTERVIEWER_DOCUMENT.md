# Multi-Tenant App Store Platform — Technical Interviewer Document

> **Purpose:** This document explains every architectural decision, design pattern, and technical tradeoff made in this codebase. It is intended for use during technical interviews and code reviews.

---

## 1. Project Overview

A **multi-tenant SaaS backend** that functions as an application marketplace for educational institutions. The mental model is:

> *"Google Play Store — but for school networks, where each campus independently installs and configures apps, and the same app can behave differently at Delhi Campus vs Mumbai Campus."*

### Business Domain

```
Platform (SaaS Provider)
└── Organizations            ← A school group / chain (e.g., Horizon Education)
    ├── Institutes            ← Individual campuses / branches
    │   ├── Installed Apps    ← Apps installed for this campus specifically
    │   └── Users             ← Staff and teachers at this campus
    └── Users                 ← Org-level admins
```

---

## 2. Folder Structure — Explained

```
backend/src/
├── app.js              Entry point for Express setup (middleware, routes, error handler)
├── server.js           Process entry — connects to DB, starts HTTP server
│
├── config/
│   ├── database.js     Sequelize config for dev/test/prod environments
│   └── redis.js        Redis client with graceful fallback (app works without Redis)
│
├── db/
│   ├── migrations/     Schema version control — one file = one DB change
│   ├── models/         Sequelize model definitions + association declarations
│   └── seeders/        Demo data for development/testing
│
├── middleware/
│   ├── authenticate.js  JWT decode → user lookup → role resolution → req.user population
│   ├── authorize.js     Permission checks + tenant isolation guards
│   ├── errorHandler.js  Centralized catch-all error → JSON response mapper
│   ├── validate.js      Zod schema validation factory (body + query)
│   ├── upload.js        Multer disk storage with UUID filenames
│   └── notFound.js     404 fallback
│
└── modules/             Feature-based vertical slicing
    ├── auth/
    ├── organizations/
    ├── institutes/
    ├── apps/
    ├── users/
    └── webhooks/
```

### Why Feature Modules Instead of Layer Folders?

**Anti-pattern (layer-based):**
```
controllers/auth.js, org.js, app.js...
services/auth.js, org.js, app.js...
routes/auth.js, org.js, app.js...
```

**This project (feature-based):**
```
modules/auth/controllers/, services/, routes/, validators/
modules/organizations/controllers/, services/, routes/, validators/
```

Feature-based slicing means all code for a domain lives together. Adding a new feature only touches one folder. Deleting a feature deletes one folder. This scales to large teams where different developers own different domains.

---

## 3. Database Design

### Entity Relationship

```
users ──────────────────────────────────────────────────┐
  │                                                       │
  │ (M:M via user_org_maps)       (M:M via user_institute_maps)
  ▼                                                       ▼
organizations ──── (1:M) ──── institutes ──── (M:M via institute_installed_apps) ──── apps
                                                                                         ▲
                                                                                         │
                                                                              webhook_logs
```

### Tables

| Table | Purpose |
|-------|---------|
| `users` | Platform users. `is_super_admin` flag for platform owners |
| `organizations` | Tenant root entity. `slug` is globally unique |
| `institutes` | Sub-tenant under an org. `slug` unique **per org** (composite index) |
| `user_org_maps` | M:M join with role: `org_admin`, `institute_admin`, `user` |
| `user_institute_maps` | M:M join with role: `institute_admin`, `user` |
| `apps` | Platform-wide app catalog. Not tenant-specific |
| `institute_installed_apps` | **Core multi-tenancy table.** One row per (institute, app) pair. `settings` JSONB holds per-institute config |
| `webhook_logs` | Immutable audit log of all webhook dispatches |

### Key Index Decisions

```sql
-- Composite unique: slug must be unique within one org, not globally
CREATE UNIQUE INDEX institutes_org_slug_unique ON institutes(organization_id, slug);

-- GIN indexes for JSONB columns — enables fast JSON key/value queries
CREATE INDEX apps_required_permissions_gin ON apps USING gin(required_permissions);
CREATE INDEX institute_installed_apps_settings_gin ON institute_installed_apps USING gin(settings);

-- Composite unique: one app installation per institute
CREATE UNIQUE INDEX institute_installed_apps_inst_app_unique ON institute_installed_apps(institute_id, app_id);
```

### FK Constraint Choices

| Relationship | On Delete | Reason |
|---|---|---|
| `organizations → institutes` | CASCADE | Deleting an org removes all campuses |
| `users → user_org_maps` | CASCADE | Deleting a user removes their memberships |
| `institutes → institute_installed_apps` | CASCADE | Deleting a campus removes its app installs |
| `apps → institute_installed_apps` | CASCADE | Deleting an app removes all installations |
| `users → institute_installed_apps (installed_by)` | RESTRICT | **Cannot delete installer** — audit trail must be preserved. Using SET NULL here would conflict with `allowNull: false` constraint |
| `users → apps (created_by)` | SET NULL | App persists even if creator is deleted |

---

## 4. Sequelize Associations

All associations are declared in each model's `.associate(models)` static method and called centrally in `models/index.js`.

```javascript
// models/index.js — centralized association bootstrap
Object.values(db).forEach((model) => {
  if (model && typeof model.associate === 'function') {
    model.associate(db);
  }
});
```

### Full Association Map

```javascript
// User
User.belongsToMany(Organization, { through: UserOrgMap, foreignKey: 'user_id' })
User.belongsToMany(Institute,    { through: UserInstituteMap, foreignKey: 'user_id' })
User.hasMany(UserOrgMap,         { foreignKey: 'user_id', as: 'orgMappings' })
User.hasMany(UserInstituteMap,   { foreignKey: 'user_id', as: 'instituteMappings' })

// Organization
Organization.hasMany(Institute,  { foreignKey: 'organization_id', as: 'institutes' })
Organization.belongsToMany(User, { through: UserOrgMap })
Organization.hasMany(UserOrgMap, { foreignKey: 'organization_id', as: 'userMappings' })

// Institute
Institute.belongsTo(Organization,         { foreignKey: 'organization_id' })
Institute.belongsToMany(User,             { through: UserInstituteMap })
Institute.hasMany(InstituteInstalledApp,  { foreignKey: 'institute_id', as: 'installedApps' })

// App
App.belongsTo(User,                       { foreignKey: 'created_by', as: 'creator' })
App.hasMany(InstituteInstalledApp,        { foreignKey: 'app_id', as: 'installations' })
App.hasMany(WebhookLog,                   { foreignKey: 'app_id', as: 'webhookLogs' })

// InstituteInstalledApp (junction with extra payload)
InstituteInstalledApp.belongsTo(Institute)
InstituteInstalledApp.belongsTo(App)
InstituteInstalledApp.belongsTo(User, { foreignKey: 'installed_by', as: 'installer' })
```

### Why `hasMany` on Join Tables?

`belongsToMany` alone doesn't let you query the join table directly with extra fields. The `hasMany` on `UserOrgMap` lets us do:

```javascript
// Find user's role in a specific org — direct join table query
const mapping = await UserOrgMap.findOne({
  where: { user_id: userId, organization_id: orgId }
});
// mapping.role ← we need this
```

---

## 5. Authentication & Authorization

### Authentication Flow (`authenticate.js`)

```
Request → Extract Bearer token → jwt.verify()
       → Load user from DB (is_active check)
       → Read X-Organization-Id header → load UserOrgMap → get orgRole
       → Read X-Institute-Id header   → load UserInstituteMap → get instituteRole
       → Resolve effective role (super_admin > orgRole > instituteRole > 'user')
       → Map role to permissions array (ROLE_PERMISSIONS constant)
       → Attach to req.user → next()
```

### Permission System

Permissions are **string constants** (not bit flags or DB rows):

```javascript
const PERMISSIONS = {
  APP_MANAGE:       'app.manage',
  APP_INSTALL:      'app.install',
  APP_LAUNCH:       'app.launch',
  ORG_MANAGE:       'organization.manage',
  INSTITUTE_MANAGE: 'institute.manage',
  USER_VIEW:        'user.view',
  USER_MANAGE:      'user.manage',
  WEBHOOK_VIEW:     'webhook.view',
};
```

Role → Permission mapping is a static object, not a DB query:

```javascript
const ROLE_PERMISSIONS = {
  super_admin:     [...all permissions],
  org_admin:       [org.manage, institute.manage, user.view, user.manage, app.manage, app.install, app.launch, webhook.view],
  institute_admin: [institute.manage, user.view, app.install, app.launch],
  user:            [app.launch, user.view],
};
```

**Why static mapping, not DB?** Permissions are a code-level concern, not a data concern. Storing them in DB adds complexity with no benefit for this scale. The roles are stable and well-defined.

### Authorization Middleware

Three guards, each composable:

```javascript
// 1. Permission check — "does user have this permission?"
authorize(PERMISSIONS.APP_MANAGE)

// 2. Tenant isolation — "does requested org match user's org?"
enforceTenantIsolation('organizationId')

// 3. Institute isolation — "does requested institute match user's institute?"
enforceInstituteIsolation('instituteId')

// 4. Super admin only
requireSuperAdmin
```

Used in routes like:
```javascript
router.get('/installed/:instituteId',
  authorize(PERMISSIONS.APP_LAUNCH),      // must have launch permission
  enforceInstituteIsolation('instituteId'), // must be in THIS institute
  ctrl.getInstalled
);
```

### JWT Token Types

| Token | Secret | Expiry | Purpose |
|-------|--------|--------|---------|
| Access Token | `JWT_SECRET` | 7 days | API authentication |
| Refresh Token | `JWT_REFRESH_SECRET` | 30 days | Get new access token |
| Launch Token | `JWT_SECRET` | 1 hour | App iframe SSO (contains userId, instituteId, settings) |

The **Launch Token** is the key innovation: when a user clicks "Open App", we generate a short-lived JWT containing all their context (who they are, which institute, what permissions, what settings). The external app validates this token independently — no separate API call needed.

---

## 6. Multi-Tenancy Implementation

### Request Context Resolution

Every authenticated request resolves a **tenant context** from headers:

```
X-Organization-Id: <uuid>    → req.user.organizationId + req.user.orgRole
X-Institute-Id: <uuid>       → req.user.instituteId + req.user.instituteRole
```

The middleware **silently ignores** invalid IDs (user doesn't belong to that org/institute). The authorization middleware then blocks the request if the user has no context.

### Data Isolation Strategy

**Database-level isolation** (not application-level filtering):

```javascript
// Institute sees only their installed apps
InstituteInstalledApp.findAll({
  where: {
    institute_id: req.user.instituteId,  // ← enforced by DB query
    is_active: true
  }
})

// enforceInstituteIsolation middleware prevents accessing other institutes
if (requestedInstituteId !== req.user.instituteId) {
  return 403 Forbidden
}
```

This is **defense in depth**: even if a bug bypasses the middleware, the DB query still scopes to the correct institute.

### Per-Institute Settings (JSONB)

```javascript
// Same app, two institutes, completely different settings
Delhi:  { themeColor: '#FF0000', apiKey: 'delhi-key', maxStudents: 800, language: 'Hindi' }
Mumbai: { themeColor: '#0000FF', apiKey: 'mumbai-key', maxStudents: 1200, language: 'Marathi' }
```

JSONB was chosen over a separate `settings` table because:
1. Settings schema varies per app — can't enforce a fixed schema
2. PostgreSQL JSONB is fully queryable with GIN indexes
3. No JOIN required to fetch settings

---

## 7. Key Architectural Decisions

### Decision 1: Route Ordering for `/apps/install` vs `/apps/:id`

**Problem:** Express matches routes top-to-bottom. If `/:id` is registered first, the string `"install"` matches it as a UUID — request reaches `getAppById("install")` → 404.

**Solution:** All **specific routes** (`/install`, `/installed/:instituteId`) are registered **before** the generic `/:id` route.

```javascript
router.post('/install', ...)            // ← registered first
router.get('/installed/:instituteId', ...)
router.get('/:appId/launch', ...)
router.get('/:id', ctrl.getById)        // ← generic, registered last
```

### Decision 2: Async Webhook Dispatch (Non-Blocking)

```javascript
// Install succeeds immediately
const installation = await sequelize.transaction(...)
return ApiResponse.created(res, installation) // ← response sent here

// Webhook fires after — failure doesn't affect install
if (app.webhook_url) {
  dispatchWebhook(...).then(({ statusCode }) => {
    WebhookLog.create({ status_code: statusCode, ... })
  })
}
```

**Why?** External webhook endpoints may be slow (up to 10s timeout) or down. The install operation must not fail because of a vendor's infrastructure issues.

### Decision 3: Centralized Error Handler

All errors flow through a single `errorHandler.js` middleware. Controllers never write error responses directly — they call `next(error)`.

```javascript
// Service layer
const err = new Error('App not found');
err.statusCode = 404;
throw err;

// Controller
} catch (error) { next(error); }

// errorHandler.js picks it up and sends consistent JSON:
{ success: false, message: 'App not found' }
```

This eliminates `try/catch` boilerplate for response formatting and ensures all errors — including unexpected ones — return a consistent shape.

### Decision 4: Zod Over Joi

Zod was chosen because:
- TypeScript-first (future-proof if migrating to TS)
- `schema.parse()` both validates AND transforms (e.g., `.toLowerCase()` on email)
- Schema types can be inferred directly (no separate type definitions)
- More concise syntax than Joi

### Decision 5: Redis as Optional Cache

```javascript
const cacheGet = async (key) => {
  if (!redisAvailable || !redisClient?.isOpen) return null; // ← graceful
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch { return null; } // ← silent fallback
};
```

Redis is an optimization, not a requirement. The app degrades gracefully — every request hits PostgreSQL, which is correct behavior. This avoids operational dependency for local development.

---

## 8. Validation Strategy

Three layers of validation:

| Layer | Tool | What it catches |
|-------|------|----------------|
| Request validation | Zod middleware | Missing fields, wrong types, invalid UUIDs, bad URLs |
| Business validation | Service layer | Duplicate slugs, cross-tenant access, app already installed |
| DB validation | Sequelize + PostgreSQL | Unique constraints, FK violations, NOT NULL |

### Zod Middleware Factory

```javascript
// Reusable factory — pass any Zod schema
const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body); // mutates body with validated+coerced data
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      return ApiResponse.badRequest(res, 'Validation failed',
        error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      );
    }
    next(error);
  }
};
```

---

## 9. Security Measures

| Concern | Implementation |
|---------|---------------|
| Password storage | bcryptjs with 12 salt rounds |
| JWT secret rotation | Separate secrets for access/refresh tokens |
| HMAC webhook signing | HMAC-SHA256 with `crypto.timingSafeEqual` (prevents timing attacks) |
| Security headers | Helmet (X-Frame-Options, HSTS, CSP, etc.) |
| Rate limiting | 500 req/15min global; 20 req/15min on `/auth/*` |
| CORS | Restricted to `FRONTEND_URL` env variable |
| SQL injection | Not possible — Sequelize uses parameterized queries |
| File uploads | MIME + extension whitelist, UUID filenames (no path traversal) |
| Cross-tenant access | Enforced at both middleware AND query level (defense in depth) |
| Sensitive fields | `password_hash` excluded from all API responses |

---

## 10. Scalability Considerations

### Horizontal Scaling
- **Stateless**: All auth state in JWT — no server-side sessions
- **Redis** can be pointed to a shared Redis cluster — all instances share the same cache
- Load balancer compatible out of the box

### Database Scaling
- **Connection pooling**: 10 connections in dev, 20 in production
- **Indexes**: Every FK and query-path column is indexed
- **GIN indexes**: JSONB queries on `settings` and `required_permissions` are fast even at scale
- **Read replicas**: `database.js` can be extended with Sequelize read replica config

### Caching Strategy
```
Cache Key Pattern         TTL    Invalidation
─────────────────────     ───    ────────────
apps:list:*               2min   On any app create/update
apps:institute:<id>:*     1min   On install/reconfigure/user add
orgs:user:<id>:*          1min   On org update
```

### Future Improvements
1. **Refresh token rotation** — invalidate old refresh tokens on use (store in Redis or DB)
2. **Event-driven architecture** — replace direct webhook calls with a message queue (BullMQ/RabbitMQ) for retry logic and dead-letter queues
3. **Soft deletes** — `paranoid: true` in Sequelize for data recovery
4. **Audit log table** — track all mutations (who changed what, when)
5. **App versioning** — support multiple app versions, institutes pin to specific versions

---

## 11. API Response Format

All responses follow a consistent envelope:

```json
// Success
{
  "success": true,
  "message": "Success",
  "data": { ... }
}

// Paginated
{
  "success": true,
  "message": "Success",
  "data": [ ... ],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  }
}

// Error
{
  "success": false,
  "message": "App not found"
}

// Validation Error
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Invalid email address" },
    { "field": "password", "message": "Password must contain one uppercase letter" }
  ]
}
```

---

## 12. Bugs Fixed During Refactor

| Bug | Impact | Fix |
|-----|--------|-----|
| `POST /organizations` had no auth guard | Anyone could create orgs | Added `requireSuperAdmin` |
| `POST /institutes` had no permission guard | Anyone could create institutes | Added `authorize(ORG_MANAGE)` |
| Express route ordering: `/install` after `/:id` | "install" matched as UUID, 404 always | Moved specific routes before parameterized |
| `GET /installed/:instituteId` had no isolation | Any user could see any institute's apps | Added `enforceInstituteIsolation` |
| `installed_by` FK: `SET NULL` + `allowNull: false` | DB constraint violation on user delete | Changed to `RESTRICT` |
| `launchApp` fetched `User` but never used it | Dead code, wasted DB query | Removed |
| `users/routes.js` had business logic in router | Not testable, violated architecture | Extracted to controller + service |
| `webhooks/routes.js` had business logic in router | Not testable, violated architecture | Extracted to controller + service |
| `errorHandler` missing `SequelizeDatabaseError` | Unhandled DB errors leaked as 500 | Added all Sequelize error types |
| `createInstitute` didn't pass `isSuperAdmin` | Super admin couldn't create institutes | Fixed service signature |
| `webhook_url` validator rejected empty string | Couldn't create apps without webhooks | Added `.or(z.literal(''))` |
| Cache key for `listApps` included `instituteId` | Cache missed always (unused parameter) | Removed unused param |
