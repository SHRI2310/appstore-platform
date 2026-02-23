'use strict';

const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/institute.controller');
const { authenticate } = require('../../../middleware/authenticate');
const { authorize } = require('../../../middleware/authorize');
const { validate } = require('../../../middleware/validate');
const {
  createInstituteSchema,
  addUserToInstituteSchema,
} = require('../validators/institute.validators');
const { PERMISSIONS } = require('../../../utils/constants');

router.use(authenticate);

// POST /api/v1/institutes               — Org Admin or Super Admin
// GET  /api/v1/institutes/by-org/:orgId — Member of org or Super Admin
// GET  /api/v1/institutes/:id           — Member of institute or Super Admin
// POST /api/v1/institutes/:id/users     — Institute Admin or Super Admin

router.post(
  '/',
  authorize(PERMISSIONS.ORG_MANAGE),
  validate(createInstituteSchema),
  ctrl.create
);

router.get('/by-org/:organizationId', ctrl.getByOrg);
router.get('/:id', ctrl.getById);

router.post(
  '/:id/users',
  authorize(PERMISSIONS.INSTITUTE_MANAGE),
  validate(addUserToInstituteSchema),
  ctrl.addUser
);

module.exports = router;
