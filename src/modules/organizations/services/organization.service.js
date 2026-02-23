const { Organization, Institute, UserOrgMap, User } = require('../../../db/models');
const { cacheGet, cacheSet, cacheDelPattern } = require('../../../config/redis');
const { getPaginationParams } = require('../../../utils/pagination');

const createOrganization = async ({ name, slug }, userId) => {
  const existing = await Organization.findOne({ where: { slug } });
  if (existing) {
    const err = new Error('Organization slug already exists');
    err.statusCode = 409;
    throw err;
  }

  const org = await Organization.create({ name, slug });

  // Make creator the org admin
  await UserOrgMap.create({ user_id: userId, organization_id: org.id, role: 'org_admin' });

  return org;
};

const getOrganizations = async (query, userId, isSuperAdmin) => {
  const { page, limit, offset } = getPaginationParams(query);

  const cacheKey = `orgs:user:${userId}:page:${page}:limit:${limit}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const whereClause = isSuperAdmin
    ? {}
    : { '$users.id$': userId };

  // Super admin sees all; others see only their own
  const findOptions = {
    limit,
    offset,
    order: [['created_at', 'DESC']],
    distinct: true,
  };

  if (!isSuperAdmin) {
    findOptions.include = [{
      model: User,
      as: 'users',
      where: { id: userId },
      attributes: [],
      through: { attributes: ['role'] },
    }];
  }

  const { count, rows } = await Organization.findAndCountAll(findOptions);
  const result = { organizations: rows, total: count, page, limit };

  await cacheSet(cacheKey, result, 60);
  return result;
};

const getOrganizationById = async (orgId, userId, isSuperAdmin) => {
  const org = await Organization.findByPk(orgId, {
    include: [{ model: Institute, as: 'institutes', attributes: ['id', 'name', 'slug'] }],
  });

  if (!org) {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }

  if (!isSuperAdmin) {
    const membership = await UserOrgMap.findOne({ where: { user_id: userId, organization_id: orgId } });
    if (!membership) {
      const err = new Error('Access denied');
      err.statusCode = 403;
      throw err;
    }
  }

  return org;
};

const updateOrganization = async (orgId, data) => {
  const org = await Organization.findByPk(orgId);
  if (!org) {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }

  await org.update(data);
  await cacheDelPattern(`orgs:*`);
  return org;
};

const addUserToOrganization = async (orgId, targetUserId, role) => {
  const [mapping, created] = await UserOrgMap.findOrCreate({
    where: { user_id: targetUserId, organization_id: orgId },
    defaults: { role },
  });

  if (!created) {
    await mapping.update({ role });
  }

  await cacheDelPattern(`orgs:user:${targetUserId}:*`);
  return mapping;
};

module.exports = {
  createOrganization,
  getOrganizations,
  getOrganizationById,
  updateOrganization,
  addUserToOrganization,
};
