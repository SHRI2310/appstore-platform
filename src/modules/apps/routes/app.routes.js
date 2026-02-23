'use strict';

const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/app.controller');
const { authenticate } = require('../../../middleware/authenticate');
const { authorize, enforceInstituteIsolation } = require('../../../middleware/authorize');
const { validate, validateQuery } = require('../../../middleware/validate');
const { upload } = require('../../../middleware/upload');
const {
  createAppSchema,
  updateAppSchema,
  installAppSchema,
  reconfigureAppSchema,
  listAppsQuerySchema,
} = require('../validators/app.validators');
const { PERMISSIONS } = require('../../../utils/constants');

router.use(authenticate);

// ─────────────────────────────────────────────────────────────────────────────
// IMPORTANT: Specific routes MUST be defined before parameterized routes
// to prevent Express matching 'install' or 'installed' as :id
// ─────────────────────────────────────────────────────────────────────────────

// App Installation (Institute Admin) — MUST come before /:id routes
router.post(
  '/install',
  authorize(PERMISSIONS.APP_INSTALL),
  validate(installAppSchema),
  ctrl.install
);

router.get(
  '/installed/:instituteId',
  authorize(PERMISSIONS.APP_LAUNCH),
  enforceInstituteIsolation('instituteId'),
  ctrl.getInstalled
);

router.patch(
  '/installed/:instituteId/:appId/settings',
  authorize(PERMISSIONS.APP_INSTALL),
  enforceInstituteIsolation('instituteId'),
  validate(reconfigureAppSchema),
  ctrl.reconfigure
);

// App CRUD (Super Admin / Org Admin)
router.post(
  '/',
  authorize(PERMISSIONS.APP_MANAGE),
  validate(createAppSchema),
  ctrl.create
);

router.get(
  '/',
  validateQuery(listAppsQuerySchema),
  ctrl.list
);

// App Launch (any logged-in user with APP_LAUNCH permission) — MUST come before /:id
router.get(
  '/:appId/launch',
  authorize(PERMISSIONS.APP_LAUNCH),
  ctrl.launch
);

router.post(
  '/:id/logo',
  authorize(PERMISSIONS.APP_MANAGE),
  upload.single('logo'),
  ctrl.uploadLogo
);

// Generic app detail — MUST be last among /:x routes
router.get('/:id', ctrl.getById);

router.put(
  '/:id',
  authorize(PERMISSIONS.APP_MANAGE),
  validate(updateAppSchema),
  ctrl.update
);

module.exports = router;
