'use strict';

const appService = require('../services/app.service');
const ApiResponse = require('../../../utils/apiResponse');

const create = async (req, res, next) => {
  try {
    const app = await appService.createApp(req.body, req.user.id);
    return ApiResponse.created(res, app);
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const app = await appService.updateApp(req.params.id, req.body);
    return ApiResponse.success(res, app, 'App updated successfully');
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const { apps, total, page, limit } = await appService.listApps(req.query);
    return ApiResponse.paginated(res, apps, { total, page, limit });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const app = await appService.getAppById(req.params.id);
    return ApiResponse.success(res, app);
  } catch (error) {
    next(error);
  }
};

const install = async (req, res, next) => {
  try {
    const installation = await appService.installApp(req.body, req.user.id);
    return ApiResponse.created(res, installation, 'App installed successfully');
  } catch (error) {
    next(error);
  }
};

const getInstalled = async (req, res, next) => {
  try {
    const { installations, total, page, limit } = await appService.getInstalledApps(
      req.params.instituteId,
      req.query
    );
    return ApiResponse.paginated(res, installations, { total, page, limit });
  } catch (error) {
    next(error);
  }
};

const reconfigure = async (req, res, next) => {
  try {
    const installation = await appService.reconfigureApp(
      req.params.instituteId,
      req.params.appId,
      req.body.settings
    );
    return ApiResponse.success(res, installation, 'App settings updated successfully');
  } catch (error) {
    next(error);
  }
};

const launch = async (req, res, next) => {
  try {
    const instituteId = req.query.instituteId || req.user.instituteId;
    if (!instituteId) {
      return ApiResponse.badRequest(res, 'instituteId is required as query param or X-Institute-Id header');
    }
    const launchData = await appService.launchApp(req.params.appId, instituteId, req.user.id);
    return ApiResponse.success(res, launchData, 'Launch token generated');
  } catch (error) {
    next(error);
  }
};

const uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) return ApiResponse.badRequest(res, 'No file uploaded');
    const fileUrl = `/uploads/${req.file.filename}`;
    const app = await appService.uploadLogo(req.params.id, fileUrl);
    return ApiResponse.success(res, { logoUrl: app.logo_url }, 'Logo uploaded successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { create, update, list, getById, install, getInstalled, reconfigure, launch, uploadLogo };
