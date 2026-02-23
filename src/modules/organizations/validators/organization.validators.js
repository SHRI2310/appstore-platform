const { z } = require('zod');
const { ORG_ROLES } = require('../../../utils/constants');

const createOrgSchema = z.object({
  name: z.string().min(2).max(255),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with dashes'),
});

const updateOrgSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  is_active: z.boolean().optional(),
});

const addUserSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(Object.values(ORG_ROLES)),
});

module.exports = { createOrgSchema, updateOrgSchema, addUserSchema };
