'use strict';

const userService = require('../services/user.service');
const ApiResponse = require('../../../utils/apiResponse');

const getAll = async (req, res, next) => {
  try {
    const { users, total, page, limit } = await userService.getAllUsers(
      req.query,
      req.user
    );
    return ApiResponse.paginated(res, users, { total, page, limit });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id, req.user);
    return ApiResponse.success(res, user);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getById };
