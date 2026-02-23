const { verifyAccessToken } = require('../utils/jwt');
const ApiResponse = require('../utils/apiResponse');
const { User, UserOrgMap, UserInstituteMap } = require('../db/models');
const { ROLE_PERMISSIONS, ORG_ROLES } = require('../utils/constants');

/**
 * Verifies JWT and attaches decoded user to req.user.
 * Loads the user's role context for the active organization/institute.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'No authentication token provided');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findOne({
      where: { id: decoded.userId, is_active: true },
      attributes: ['id', 'name', 'email', 'is_super_admin'],
    });

    if (!user) {
      return ApiResponse.unauthorized(res, 'User not found or inactive');
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin: user.is_super_admin,
    };

    // Load active org/institute context from headers if provided
    const activeOrgId = req.headers['x-organization-id'];
    const activeInstituteId = req.headers['x-institute-id'];

    if (activeOrgId) {
      const orgMap = await UserOrgMap.findOne({
        where: { user_id: user.id, organization_id: activeOrgId },
      });
      if (orgMap) {
        req.user.organizationId = activeOrgId;
        req.user.orgRole = orgMap.role;
      }
    }

    if (activeInstituteId) {
      const instMap = await UserInstituteMap.findOne({
        where: { user_id: user.id, institute_id: activeInstituteId },
      });
      if (instMap) {
        req.user.instituteId = activeInstituteId;
        req.user.instituteRole = instMap.role;
      }
    }

    // Resolve effective permissions based on roles
    const effectiveRole = user.is_super_admin
      ? 'super_admin'
      : req.user.orgRole || req.user.instituteRole || ORG_ROLES.USER;

    req.user.permissions = ROLE_PERMISSIONS[effectiveRole] || [];
    req.user.effectiveRole = effectiveRole;

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Token has expired');
    }
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.unauthorized(res, 'Invalid token');
    }
    next(error);
  }
};

module.exports = { authenticate };
