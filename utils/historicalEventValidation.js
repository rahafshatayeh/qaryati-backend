const { z } = require('zod');
const { villageIdSchema } = require('./villageValidation');

const yearSchema = z.coerce
  .number()
  .int('Event year must be an integer')
  .min(1, 'Event year must be at least 1')
  .max(2100, 'Event year must be at most 2100');

const eventIdSchema = z.coerce
  .number()
  .int('Historical event id must be an integer')
  .positive('Historical event id must be a positive number');

const historicalEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters')
    .optional(),
  eventYear: yearSchema,
  source: z
    .string()
    .trim()
    .max(250, 'Source must be at most 250 characters')
    .optional(),
});

const historicalEventParamsSchema = z.object({
  villageId: villageIdSchema,
  eventId: eventIdSchema,
});

const listHistoricalEventsQuerySchema = z.object({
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
  fromYear: yearSchema.optional(),
  toYear: yearSchema.optional(),
  search: z
    .string()
    .trim()
    .max(100, 'Search must be at most 100 characters')
    .default(''),
  sortBy: z.enum(['eventYear', 'title', 'createdAt']).default('eventYear'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

module.exports = {
  eventIdSchema,
  historicalEventSchema,
  historicalEventParamsSchema,
  listHistoricalEventsQuerySchema,
};
