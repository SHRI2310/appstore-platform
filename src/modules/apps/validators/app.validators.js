'use strict';

const { z } = require('zod');
const { APP_CATEGORIES, PERMISSIONS } = require('../../../utils/constants');

const createAppSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  description: z.string().max(2000).optional(),
  category: z.enum(Object.values(APP_CATEGORIES), {
    errorMap: () => ({ message: `Category must be one of: ${Object.values(APP_CATEGORIES).join(', ')}` }),
  }),
  launch_url: z.string().url('launch_url must be a valid URL'),
  // webhook_url is optional — allow undefined OR a valid URL OR empty string
  webhook_url: z.string().url('webhook_url must be a valid URL').optional().or(z.literal('')),
  required_permissions: z
    .array(z.enum(Object.values(PERMISSIONS)))
    .default([]),
});

const updateAppSchema = createAppSchema.partial();

const installAppSchema = z.object({
  appId: z.string().uuid('appId must be a valid UUID'),
  instituteId: z.string().uuid('instituteId must be a valid UUID'),
  // Settings are flexible JSONB — allow any shape, passthrough unknown keys
  settings: z
    .object({
      themeColor: z.string().optional(),
      apiKey: z.string().optional(),
      permissions: z.array(z.string()).optional(),
      customOptions: z.record(z.unknown()).optional(),
    })
    .passthrough()
    .default({}),
});

const reconfigureAppSchema = z.object({
  settings: z
    .object({})
    .passthrough()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Settings object cannot be empty',
    }),
});

const listAppsQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  category: z.enum(Object.values(APP_CATEGORIES)).optional(),
  search: z.string().max(100).optional(),
});

module.exports = {
  createAppSchema,
  updateAppSchema,
  installAppSchema,
  reconfigureAppSchema,
  listAppsQuerySchema,
};
