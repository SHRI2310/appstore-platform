'use strict';

const instituteService = require('../services/institute.service');
const ApiResponse = require('../../../utils/apiResponse');

const create = async (req, res, next) => {
  try {
    const institute = await instituteService.createInstitute(
      req.body,
      req.user.id,
      req.user.isSuperAdmin
    );
    return ApiResponse.created(res, institute);
  } catch (error) {
    next(error);
  }
};

const getByOrg = async (req, res, next) => {
  try {
    const { organizationId } = req.params;

    if (!organizationId || organizationId.trim() === '') {
      return ApiResponse.badRequest(res, 'organizationId is required in the URL: /institutes/by-org/:organizationId');
    }

    const { institutes, total, page, limit } = await instituteService.getInstitutes(
      organizationId,
      req.query,
      req.user.id,
      req.user.isSuperAdmin
    );
    return ApiResponse.paginated(res, institutes, { total, page, limit });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const institute = await instituteService.getInstituteById(
      req.params.id,
      req.user.id,
      req.user.isSuperAdmin
    );
    return ApiResponse.success(res, institute);
  } catch (error) {
    next(error);
  }
};

const addUser = async (req, res, next) => {
  try {
    const mapping = await instituteService.addUserToInstitute(
      req.params.id,
      req.body.userId,
      req.body.role
    );
    return ApiResponse.success(res, mapping, 'User added to institute');
  } catch (error) {
    next(error);
  }
};

module.exports = { create, getByOrg, getById, addUser };
