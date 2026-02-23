'use strict';

const { App, InstituteInstalledApp, Institute, WebhookLog } = require('../../../db/models');
const { sequelize } = require('../../../db/models');
const { generateAppLaunchToken } = require('../../../utils/jwt');
const { dispatchWebhook } = require('../../../utils/webhook');
const { cacheGet, cacheSet, cacheDelPattern } = require('../../../config/redis');
const { getPaginationParams } = require('../../../utils/pagination');
const { WEBHOOK_EVENTS } = require('../../../utils/constants');
const { Op } = require('sequelize');

const createApp = async (data, userId) => {
  const app = await App.create({ ...data, created_by: userId });
  await cacheDelPattern('apps:list:*');
  return app;
};

const updateApp = async (appId, data) => {
  const app = await App.findByPk(appId);
  if (!app) {
    const err = new Error('App not found');
    err.statusCode = 404;
    throw err;
  }
  await app.update(data);
  await cacheDelPattern('apps:list:*');
  return app;
};

const listApps = async (query) => {
  const { page, limit, offset } = getPaginationParams(query);
  const { category, search } = query;

  const cacheKey = `apps:list:${page}:${limit}:${category || 'all'}:${search || ''}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const where = { is_active: true };
  if (category) where.category = category;
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const { count, rows } = await App.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
    attributes: { exclude: ['updated_at'] },
  });

  const result = { apps: rows, total: count, page, limit };
  await cacheSet(cacheKey, result, 120);
  return result;
};

const getAppById = async (appId) => {
  const app = await App.findByPk(appId);
  if (!app) {
    const err = new Error('App not found');
    err.statusCode = 404;
    throw err;
  }
  return app;
};

/**
 * Installs an app for an institute using a DB transaction for atomicity.
 * Fires a webhook asynchronously after successful installation.
 */
const installApp = async ({ appId, instituteId, settings }, userId) => {
  const [app, institute] = await Promise.all([
    App.findByPk(appId),
    Institute.findByPk(instituteId),
  ]);

  if (!app || !app.is_active) {
    const err = new Error('App not found or inactive');
    err.statusCode = 404;
    throw err;
  }
  if (!institute) {
    const err = new Error('Institute not found');
    err.statusCode = 404;
    throw err;
  }

  const installation = await sequelize.transaction(async (t) => {
    const [record, created] = await InstituteInstalledApp.findOrCreate({
      where: { institute_id: instituteId, app_id: appId },
      defaults: { settings: settings || {}, installed_by: userId, is_active: true },
      transaction: t,
    });

    if (!created) {
      const err = new Error('App already installed for this institute');
      err.statusCode = 409;
      throw err;
    }

    return record;
  });

  // Fire webhook asynchronously — non-blocking, install succeeds regardless
  if (app.webhook_url) {
    dispatchWebhook(app.webhook_url, WEBHOOK_EVENTS.APP_INSTALLED, {
      instituteId,
      appId,
      settings,
    }).then(({ statusCode, responseBody, errorMessage }) => {
      WebhookLog.create({
        institute_id: instituteId,
        app_id: appId,
        event_type: WEBHOOK_EVENTS.APP_INSTALLED,
        payload: { event: WEBHOOK_EVENTS.APP_INSTALLED, instituteId, appId, settings },
        status_code: statusCode,
        response_body: responseBody || null,
        error_message: errorMessage || null,
      });
    });
  }

  await cacheDelPattern(`apps:institute:${instituteId}:*`);
  return installation;
};

const getInstalledApps = async (instituteId, query) => {
  const { page, limit, offset } = getPaginationParams(query);

  const cacheKey = `apps:institute:${instituteId}:page:${page}:limit:${limit}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const { count, rows } = await InstituteInstalledApp.findAndCountAll({
    where: { institute_id: instituteId, is_active: true },
    include: [{ model: App, as: 'app', attributes: { exclude: ['updated_at'] } }],
    limit,
    offset,
    order: [['installed_at', 'DESC']],
  });

  const result = { installations: rows, total: count, page, limit };
  await cacheSet(cacheKey, result, 60);
  return result;
};

const reconfigureApp = async (instituteId, appId, settings) => {
  const installation = await InstituteInstalledApp.findOne({
    where: { institute_id: instituteId, app_id: appId, is_active: true },
    include: [{ model: App, as: 'app' }],
  });

  if (!installation) {
    const err = new Error('App not installed for this institute');
    err.statusCode = 404;
    throw err;
  }

  await installation.update({ settings });

  if (installation.app.webhook_url) {
    dispatchWebhook(installation.app.webhook_url, WEBHOOK_EVENTS.APP_CONFIGURED, {
      instituteId,
      appId,
      settings,
    }).then(({ statusCode, responseBody, errorMessage }) => {
      WebhookLog.create({
        institute_id: instituteId,
        app_id: appId,
        event_type: WEBHOOK_EVENTS.APP_CONFIGURED,
        payload: { event: WEBHOOK_EVENTS.APP_CONFIGURED, instituteId, appId, settings },
        status_code: statusCode,
        response_body: responseBody || null,
        error_message: errorMessage || null,
      });
    });
  }

  await cacheDelPattern(`apps:institute:${instituteId}:*`);
  return installation;
};

/**
 * Generates a signed JWT launch token for iframe app integration.
 * The external app validates this token to identify user context and settings.
 */
const launchApp = async (appId, instituteId, userId) => {
  const installation = await InstituteInstalledApp.findOne({
    where: { institute_id: instituteId, app_id: appId, is_active: true },
    include: [{ model: App, as: 'app' }],
  });

  if (!installation) {
    const err = new Error('App not installed for this institute');
    err.statusCode = 404;
    throw err;
  }

  const { app } = installation;

  const institute = await Institute.findByPk(instituteId, {
    attributes: ['id', 'organization_id'],
  });

  const launchToken = generateAppLaunchToken({
    userId,
    instituteId,
    organizationId: institute.organization_id,
    permissions: app.required_permissions,
    appId,
    settings: installation.settings,
  });

  return {
    launchUrl: app.launch_url,
    launchToken,
    settings: installation.settings,
    app: {
      id: app.id,
      name: app.name,
      description: app.description,
      logoUrl: app.logo_url,
    },
  };
};

const uploadLogo = async (appId, fileUrl) => {
  const app = await App.findByPk(appId);
  if (!app) {
    const err = new Error('App not found');
    err.statusCode = 404;
    throw err;
  }
  await app.update({ logo_url: fileUrl });
  await cacheDelPattern('apps:list:*');
  return app;
};

module.exports = {
  createApp,
  updateApp,
  listApps,
  getAppById,
  installApp,
  getInstalledApps,
  reconfigureApp,
  launchApp,
  uploadLogo,
};
