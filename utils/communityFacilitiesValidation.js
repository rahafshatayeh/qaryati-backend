
const { z } = require('zod');

const facilityNameSchema = z
  .string()
  .trim()
  .min(1, 'Facility name is required')
  .max(100, 'Facility name must be at most 100 characters');

const facilityTypeSchema = z
  .string()
  .trim()
  .min(1, 'Facility type is required')
  .max(50, 'Facility type must be at most 50 characters');

const optionalTextSchema = z
  .string()
  .trim()
  .max(1000, 'Text must be at most 1000 characters')
  .nullable()
  .optional();

const createFacilitySchema = z.object({
  villageId: z.number().int().positive(),
  name: facilityNameSchema,
  type: facilityTypeSchema,
  description: optionalTextSchema,
  source: optionalTextSchema,
}).strict();

const updateFacilitySchema = createFacilitySchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    'At least one field is required for update'
  );

const facilityFilterSchema = z.object({
  type: facilityTypeSchema.optional(),
}).strict();

module.exports = {
  createFacilitySchema,
  updateFacilitySchema,
  facilityFilterSchema,
};
