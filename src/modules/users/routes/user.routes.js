'use strict';

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../../../middleware/authenticate');
const { authorize } = require('../../../middleware/authorize');
const { PERMISSIONS } = require('../../../utils/constants');

router.use(authenticate);

// GET /api/v1/users
router.get('/', authorize(PERMISSIONS.USER_VIEW), userController.getAll);

// GET /api/v1/users/:id
router.get('/:id', authorize(PERMISSIONS.USER_VIEW), userController.getById);

module.exports = router;
