const { z } = require('zod');
const { villageIdSchema } = require('./villageValidation');
const { eventIdSchema, historicalEventSchema } = require('./historicalEventValidation');

const historicalEventRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: villageIdSchema,
        data: historicalEventSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdSchema,
        historicalEventId: eventIdSchema,
        data: historicalEventSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdSchema,
        historicalEventId: eventIdSchema,
    }),
]);

const requestIdParamsSchema = z.object({
    id: z.coerce
        .number()
        .int('Request id must be an integer')
        .positive('Request id must be a positive number'),
});

const reviewNoteSchema = z.object({
    reviewNote: z.string().trim().max(500, 'Review note must be at most 500 characters').optional(),
});

module.exports = {
    historicalEventRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
};
