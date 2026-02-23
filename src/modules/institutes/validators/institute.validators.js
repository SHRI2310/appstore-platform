const { z } = require('zod');
const { INSTITUTE_ROLES } = require('../../../utils/constants');

const createInstituteSchema = z.object({
  name: z.string().min(2).max(255),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with dashes'),
  organizationId: z.string().uuid(),
});

const updateInstituteSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  is_active: z.boolean().optional(),
});

const addUserToInstituteSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(Object.values(INSTITUTE_ROLES)),
});

module.exports = { createInstituteSchema, updateInstituteSchema, addUserToInstituteSchema };
