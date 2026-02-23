'use strict';

const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/organization.controller');
const { authenticate } = require('../../../middleware/authenticate');
const { authorize, requireSuperAdmin } = require('../../../middleware/authorize');
const { validate } = require('../../../middleware/validate');
const {
  createOrgSchema,
  updateOrgSchema,
  addUserSchema,
} = require('../validators/organization.validators');
const { PERMISSIONS } = require('../../../utils/constants');

router.use(authenticate);

// POST   /api/v1/organizations         — Super Admin only (platform onboards clients)
// GET    /api/v1/organizations         — Any logged-in user (scoped to membership)
// GET    /api/v1/organizations/:id     — Member of org or Super Admin
// PUT    /api/v1/organizations/:id     — Org Admin or Super Admin
// POST   /api/v1/organizations/:id/users — Org Admin or Super Admin

router.post('/', requireSuperAdmin, validate(createOrgSchema), ctrl.create);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.put('/:id', authorize(PERMISSIONS.ORG_MANAGE), validate(updateOrgSchema), ctrl.update);
router.post(
  '/:id/users',
  authorize(PERMISSIONS.ORG_MANAGE),
  validate(addUserSchema),
  ctrl.addUser
);

module.exports = router;
