'use strict';

const webhookService = require('../services/webhook.service');
const ApiResponse = require('../../../utils/apiResponse');

const getLogs = async (req, res, next) => {
  try {
    const { logs, total, page, limit } = await webhookService.getWebhookLogs(
      req.query,
      req.user
    );
    return ApiResponse.paginated(res, logs, { total, page, limit });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLogs };
