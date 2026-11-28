const { z } = require('zod');

const today = () => new Date().toISOString().slice(0, 10);

const idField = (label) =>
  z.coerce
    .number()
    .int(`${label} must be an integer`)
    .positive(`${label} must be a positive number`);

const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, 'Invalid calendar date');

// reference date of a record: 1800-01-01 .. today
const referenceDate = calendarDate
  .refine((value) => value >= '1800-01-01', 'Date must be 1800-01-01 or later')
  .refine((value) => value <= today(), 'Date cannot be in the future');

const population = z
  .number()
  .int('Population must be a whole number')
  .min(0, 'Population cannot be negative')
  .max(1000000, 'Population must be at most 1,000,000');

const datePrecision = z.enum(['year', 'day']);
const source = z.string().trim().min(2).max(200);
const sourceReference = z.string().trim().max(500);
const notes = z.string().trim().max(1000);

const createPopulationSchema = z
  .object({
    population,
    referenceDate,
    datePrecision: datePrecision.default('day'),
    source,
    sourceReference: sourceReference.optional(),
    notes: notes.optional(),
  })
  .strict();

// no defaults here, otherwise an update would silently overwrite datePrecision.
// To clear sourceReference or notes, send an empty string.
const updatePopulationSchema = z
  .object({
    population: population.optional(),
    referenceDate: referenceDate.optional(),
    datePrecision: datePrecision.optional(),
    source: source.optional(),
    sourceReference: sourceReference.optional(),
    notes: notes.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

const villageIdField = idField('Village id');
const recordIdField = idField('Population record id');

// body of a user's request to add / change / delete a record
const populationRecordRequestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    villageId: villageIdField,
    data: createPopulationSchema,
  }),
  z.object({
    action: z.literal('update'),
    villageId: villageIdField,
    populationRecordId: recordIdField,
    data: updatePopulationSchema,
  }),
  z.object({
    action: z.literal('delete'),
    villageId: villageIdField,
    populationRecordId: recordIdField,
  }),
]);

const populationHistoryQuerySchema = z
  .object({
    from: calendarDate.optional(),
    to: calendarDate.optional(),
    order: z.enum(['asc', 'desc']).default('asc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'from must be before or equal to to',
    path: ['to'],
  });

const populationVillageParamsSchema = z.object({
  villageId: villageIdField,
});

const populationRecordParamsSchema = z.object({
  villageId: villageIdField,
  id: recordIdField,
});

module.exports = {
  createPopulationSchema,
  updatePopulationSchema,
  populationRecordRequestSchema,
  populationHistoryQuerySchema,
  populationVillageParamsSchema,
  populationRecordParamsSchema,
};