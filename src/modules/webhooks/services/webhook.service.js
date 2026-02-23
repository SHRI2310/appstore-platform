'use strict';

const { WebhookLog, App, Institute } = require('../../../db/models');
const { getPaginationParams } = require('../../../utils/pagination');

/**
 * Retrieves paginated webhook event logs.
 * - Super admins can filter by any institute
 * - Institute admins and users only see logs for their active institute
 */
const getWebhookLogs = async (query, requestingUser) => {
  const { page, limit, offset } = getPaginationParams(query);
  const where = {};

  if (!requestingUser.isSuperAdmin) {
    if (!requestingUser.instituteId) {
      const err = new Error('Institute context required. Pass X-Institute-Id header.');
      err.statusCode = 400;
      throw err;
    }
    where.institute_id = requestingUser.instituteId;
  } else {
    if (query.instituteId) where.institute_id = query.instituteId;
  }

  if (query.appId) where.app_id = query.appId;
  if (query.eventType) where.event_type = query.eventType;

  const { count, rows } = await WebhookLog.findAndCountAll({
    where,
    include: [
      { model: App, as: 'app', attributes: ['id', 'name', 'logo_url'] },
      { model: Institute, as: 'institute', attributes: ['id', 'name'] },
    ],
    limit,
    offset,
    order: [['received_at', 'DESC']],
  });

  return { logs: rows, total: count, page, limit };
};

module.exports = { getWebhookLogs };
