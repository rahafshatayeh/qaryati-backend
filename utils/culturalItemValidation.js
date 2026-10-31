const { z } = require('zod');
const { culturalCategories } = require('../db/HistoryAndHeritage.schema');
const { villageIdSchema } = require('./villageValidation');

const itemIdSchema = z.coerce
  .number()
  .int('Cultural item id must be an integer')
  .positive('Cultural item id must be a positive number');

const culturalItemSchema = z.object({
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
  category: z.enum(culturalCategories),
  source: z
    .string()
    .trim()
    .max(250, 'Source must be at most 250 characters')
    .optional(),
});

const culturalItemParamsSchema = z.object({
  villageId: villageIdSchema,
  itemId: itemIdSchema,
});

const listCulturalItemsQuerySchema = z.object({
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
  category: z.enum(culturalCategories).optional(),
  search: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .default(''),
  sortBy: z.enum(['name', 'category', 'createdAt']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

module.exports = {
  itemIdSchema,
  culturalItemSchema,
  culturalItemParamsSchema,
  listCulturalItemsQuerySchema,
};
