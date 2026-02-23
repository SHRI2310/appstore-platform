const orgService = require('../services/organization.service');
const ApiResponse = require('../../../utils/apiResponse');

const create = async (req, res, next) => {
  try {
    const org = await orgService.createOrganization(req.body, req.user.id);
    return ApiResponse.created(res, org);
  } catch (error) { next(error); }
};

const getAll = async (req, res, next) => {
  try {
    const { organizations, total, page, limit } = await orgService.getOrganizations(
      req.query, req.user.id, req.user.isSuperAdmin
    );
    return ApiResponse.paginated(res, organizations, { total, page, limit });
  } catch (error) { next(error); }
};

const getById = async (req, res, next) => {
  try {
    const org = await orgService.getOrganizationById(req.params.id, req.user.id, req.user.isSuperAdmin);
    return ApiResponse.success(res, org);
  } catch (error) { next(error); }
};

const update = async (req, res, next) => {
  try {
    const org = await orgService.updateOrganization(req.params.id, req.body);
    return ApiResponse.success(res, org, 'Organization updated');
  } catch (error) { next(error); }
};

const addUser = async (req, res, next) => {
  try {
    const mapping = await orgService.addUserToOrganization(req.params.id, req.body.userId, req.body.role);
    return ApiResponse.success(res, mapping, 'User added to organization');
  } catch (error) { next(error); }
};

module.exports = { create, getAll, getById, update, addUser };
