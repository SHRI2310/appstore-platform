const authService = require('../services/auth.service');
const ApiResponse = require('../../../utils/apiResponse');

const register = async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.body);
    return ApiResponse.created(res, user, 'User registered successfully');
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body);
    return ApiResponse.success(res, result, 'Login successful');
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const result = await authService.refreshAccessToken(req.body.refreshToken);
    return ApiResponse.success(res, result, 'Token refreshed');
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  return ApiResponse.success(res, req.user);
};

module.exports = { register, login, refreshToken, getMe };
