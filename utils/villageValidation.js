const { z } = require('zod');

const requiredText = (label, max) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (label, max) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional();

const startsWithLetterOrDigit = /^[\p{L}\p{N}]/u;

const villageSchema = z.object({
  currentName: requiredText('Current name', 100).regex(
    startsWithLetterOrDigit,
    'Current name must start with a letter or digit'
  ),
  englishName: optionalText('English name', 100),
  governorate: requiredText('Governorate', 50),
  municipality: optionalText('Municipality', 100),
  nameMeaning: optionalText('Name meaning', 1000),
  nameOrigin: optionalText('Name origin', 1000),
});

const villageIdSchema = z.coerce
  .number()
  .int('Village id must be an integer')
  .positive('Village id must be a positive number');

const nameIdSchema = z.coerce
  .number()
  .int('Name id must be an integer')
  .positive('Name id must be a positive number');

// Path params
const villageIdParamsSchema = z.object({ id: villageIdSchema });
const villageParentParamsSchema = z.object({ villageId: villageIdSchema });
const villageNameParamsSchema = z.object({
  villageId: villageIdSchema,
  nameId: nameIdSchema,
});

// Query params for GET /villages
const listVillagesQuerySchema = z.object({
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
  search: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .default(''),
  sortBy: z
    .enum(['currentName', 'englishName', 'governorate'])
    .default('currentName'),
  order: z.enum(['asc', 'desc']).default('asc'),
  governorate: z
    .string()
    .trim()
    .max(50, 'Governorate filter must be at most 50 characters')
    .optional(),
  municipality: z
    .string()
    .trim()
    .max(100, 'Municipality filter must be at most 100 characters')
    .optional(),
});

module.exports = {
  villageSchema,
  villageIdSchema,
  villageIdParamsSchema,
  villageParentParamsSchema,
  villageNameParamsSchema,
  listVillagesQuerySchema,
};
