const ApiResponse = require('../utils/apiResponse');
const { PERMISSIONS } = require('../utils/constants');

/**
 * Checks if the authenticated user has the required permissions.
 * @param {...string} requiredPermissions - One or more permissions required.
 */
const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res);
    }

    if (req.user.isSuperAdmin) return next();

    const hasAllPermissions = requiredPermissions.every((perm) =>
      req.user.permissions.includes(perm)
    );

    if (!hasAllPermissions) {
      return ApiResponse.forbidden(
        res,
        `Required permissions: ${requiredPermissions.join(', ')}`
      );
    }

    next();
  };
};

/**
 * Enforces that the user belongs to the organization in the request.
 * Prevents cross-tenant data access.
 */
const enforceTenantIsolation = (orgParamKey = 'organizationId') => {
  return (req, res, next) => {
    if (req.user.isSuperAdmin) return next();

    const requestedOrgId = req.params[orgParamKey] || req.body[orgParamKey] || req.query[orgParamKey];

    if (requestedOrgId && req.user.organizationId !== requestedOrgId) {
      return ApiResponse.forbidden(res, 'Access denied: cross-tenant operation not allowed');
    }

    next();
  };
};

/**
 * Enforces that the user belongs to the institute in the request.
 */
const enforceInstituteIsolation = (instituteParamKey = 'instituteId') => {
  return (req, res, next) => {
    if (req.user.isSuperAdmin) return next();

    const requestedInstituteId = req.params[instituteParamKey] || req.body[instituteParamKey];

    if (requestedInstituteId && req.user.instituteId !== requestedInstituteId) {
      return ApiResponse.forbidden(res, 'Access denied: you do not belong to this institute');
    }

    next();
  };
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.user?.isSuperAdmin) {
    return ApiResponse.forbidden(res, 'Super admin access required');
  }
  next();
};

module.exports = { authorize, enforceTenantIsolation, enforceInstituteIsolation, requireSuperAdmin };
