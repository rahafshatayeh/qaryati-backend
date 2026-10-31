const { z } = require('zod');
const { heritageTypes } = require('../db/HistoryAndHeritage.schema');
const { villageIdSchema } = require('./villageValidation');

const siteIdSchema = z.coerce
  .number()
  .int('Heritage site id must be an integer')
  .positive('Heritage site id must be a positive number');

const heritageSiteSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(150, 'Name must be at most 150 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters')
    .optional(),
  type: z.enum(heritageTypes),
  source: z
    .string()
    .trim()
    .max(250, 'Source must be at most 250 characters')
    .optional(),
});

const heritageSiteParamsSchema = z.object({
  villageId: villageIdSchema,
  siteId: siteIdSchema,
});

const listHeritageSitesQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('Page must be an integer')
    .positive('Page must be a positive number')
    .default(1),
  limit: z.coerce
    .number()
    .int('Limit must be an integer')
    .positive('Limit must be a positive number')
    .max(100, 'Limit must be at most 100')
    .default(10),
  type: z.enum(heritageTypes).optional(),
  search: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .default(''),
  sortBy: z.enum(['name', 'type', 'createdAt']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

module.exports = {
  siteIdSchema,
  heritageSiteSchema,
  heritageSiteParamsSchema,
  listHeritageSitesQuerySchema,
};
