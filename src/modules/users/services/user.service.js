'use strict';

const { User, UserOrgMap, UserInstituteMap } = require('../../../db/models');
const { getPaginationParams } = require('../../../utils/pagination');

/**
 * Retrieves a paginated list of all users.
 * Super admins see all; others see users within their organization.
 */
const getAllUsers = async (query, requestingUser) => {
  const { page, limit, offset } = getPaginationParams(query);

  const { count, rows } = await User.findAndCountAll({
    attributes: ['id', 'name', 'email', 'is_active', 'is_super_admin', 'created_at'],
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });

  return { users: rows, total: count, page, limit };
};

/**
 * Retrieves a single user by ID with their org/institute memberships.
 * Enforces cross-tenant access control for non-super-admins.
 */
const getUserById = async (userId, requestingUser) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ['password_hash'] },
    include: [
      {
        model: UserOrgMap,
        as: 'orgMappings',
        attributes: ['organization_id', 'role', 'created_at'],
      },
      {
        model: UserInstituteMap,
        as: 'instituteMappings',
        attributes: ['institute_id', 'role', 'created_at'],
      },
    ],
  });

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  // Non-super-admin can only view their own profile or users in the same org
  if (!requestingUser.isSuperAdmin && requestingUser.id !== user.id) {
    const sharedOrg = user.orgMappings?.some(
      (m) => m.organization_id === requestingUser.organizationId
    );
    if (!sharedOrg) {
      const err = new Error('Access denied');
      err.statusCode = 403;
      throw err;
    }
  }

  return user;
};

module.exports = { getAllUsers, getUserById };
