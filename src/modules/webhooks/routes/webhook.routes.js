'use strict';

const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');
const { authenticate } = require('../../../middleware/authenticate');
const { authorize } = require('../../../middleware/authorize');
const { PERMISSIONS } = require('../../../utils/constants');

router.use(authenticate);
router.use(authorize(PERMISSIONS.WEBHOOK_VIEW));

// GET /api/v1/webhooks/logs?page=&limit=&appId=&eventType=&instituteId=(super admin only)
router.get('/logs', webhookController.getLogs);

module.exports = router;
