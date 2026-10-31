const { z } = require('zod');

const createActivitySchema = z.object({
  name: z.string()
    .trim()
    .min(1, 'Activity name is required')
    .max(100, 'Activity name must be at most 100 characters'),

  category: z.enum(['CRAFT', 'INDUSTRY', 'TRADE', 'SERVICE', 'OTHER']),
});

const addActivityToVillageSchema = z.object({
  description: z.string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters')
    .optional(),

  source: z.string()
    .trim()
    .max(500, 'Source must be at most 500 characters')
    .optional(),
});
const positiveIdSchema = z.coerce
    .number()
    .int('ID must be an integer')
    .positive('ID must be a positive number')
    .safe('ID must be a safe integer');

const activityIdParamsSchema = z.object({
    activityId: positiveIdSchema,
});

const villageEconomyParamsSchema = z.object({
    villageId: positiveIdSchema,
});

const villageActivityParamsSchema = z.object({
    villageId: positiveIdSchema,
    activityId: positiveIdSchema,
});

module.exports = {
    createActivitySchema,
    addActivityToVillageSchema,
    activityIdParamsSchema,
    villageEconomyParamsSchema,
    villageActivityParamsSchema,
};