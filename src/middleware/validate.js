const { ZodError } = require('zod');
const ApiResponse = require('../utils/apiResponse');

/**
 * Factory that returns a middleware validating req.body against a Zod schema.
 */
const validate = (schema) => {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return ApiResponse.badRequest(res, 'Validation failed', errors);
      }
      next(error);
    }
  };
};

/**
 * Factory for validating query params.
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      req.query = schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return ApiResponse.badRequest(res, 'Invalid query parameters', errors);
      }
      next(error);
    }
  };
};

module.exports = { validate, validateQuery };
