'use strict';

const { Institute, Organization, UserInstituteMap, User, UserOrgMap } = require('../../../db/models');
const { getPaginationParams } = require('../../../utils/pagination');
const { cacheDelPattern } = require('../../../config/redis');

/**
 * Creates an institute under an organization.
 * Super admins bypass org membership check.
 */
const createInstitute = async ({ name, slug, organizationId }, userId, isSuperAdmin) => {
  // Validate org exists
  const org = await Organization.findByPk(organizationId);
  if (!org) {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }

  // Non-super-admins must be a member of the organization
  if (!isSuperAdmin) {
    const orgMembership = await UserOrgMap.findOne({
      where: { user_id: userId, organization_id: organizationId },
    });
    if (!orgMembership) {
      const err = new Error('You do not belong to this organization');
      err.statusCode = 403;
      throw err;
    }
  }

  // Slug must be unique within the organization
  const existing = await Institute.findOne({
    where: { organization_id: organizationId, slug },
  });
  if (existing) {
    const err = new Error('Institute slug already exists in this organization');
    err.statusCode = 409;
    throw err;
  }

  const institute = await Institute.create({ name, slug, organization_id: organizationId });

  // Auto-assign creator as institute_admin
  await UserInstituteMap.create({
    user_id: userId,
    institute_id: institute.id,
    role: 'institute_admin',
  });

  await cacheDelPattern(`institutes:org:${organizationId}:*`);
  return institute;
};

const getInstitutes = async (organizationId, query, userId, isSuperAdmin) => {
  const { page, limit, offset } = getPaginationParams(query);

  const findOptions = {
    where: { organization_id: organizationId, is_active: true },
    limit,
    offset,
    include: [{ model: Organization, as: 'organization', attributes: ['id', 'name', 'slug'] }],
    order: [['created_at', 'DESC']],
    distinct: true,
  };

  if (!isSuperAdmin) {
    findOptions.include.push({
      model: User,
      as: 'users',
      where: { id: userId },
      attributes: [],
      through: { attributes: [] },
      required: true,
    });
  }

  const { count, rows } = await Institute.findAndCountAll(findOptions);
  return { institutes: rows, total: count, page, limit };
};

const getInstituteById = async (instituteId, userId, isSuperAdmin) => {
  const institute = await Institute.findByPk(instituteId, {
    include: [{ model: Organization, as: 'organization', attributes: ['id', 'name', 'slug'] }],
  });

  if (!institute) {
    const err = new Error('Institute not found');
    err.statusCode = 404;
    throw err;
  }

  if (!isSuperAdmin) {
    const membership = await UserInstituteMap.findOne({
      where: { user_id: userId, institute_id: instituteId },
    });
    if (!membership) {
      const err = new Error('Access denied');
      err.statusCode = 403;
      throw err;
    }
  }

  return institute;
};

const addUserToInstitute = async (instituteId, targetUserId, role) => {
  // Verify both institute and target user exist
  const [institute, targetUser] = await Promise.all([
    Institute.findByPk(instituteId),
    User.findByPk(targetUserId),
  ]);

  if (!institute) {
    const err = new Error('Institute not found');
    err.statusCode = 404;
    throw err;
  }
  if (!targetUser) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const [mapping, created] = await UserInstituteMap.findOrCreate({
    where: { user_id: targetUserId, institute_id: instituteId },
    defaults: { role },
  });

  if (!created) await mapping.update({ role });

  await cacheDelPattern(`apps:institute:${instituteId}:*`);
  return { ...mapping.toJSON(), isNew: created };
};

module.exports = { createInstitute, getInstitutes, getInstituteById, addUserToInstitute };
