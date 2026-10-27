const { z } = require('zod');
const { villageIdSchema } = require('./villageValidation');

const villageHistorySchema = z.object({
    overview: z
        .string()
        .trim()
        .min(1, 'Overview is required')
        .max(10000, 'Overview must be at most 10000 characters'),
    source: z.string().trim().max(250, 'Source must be at most 250 characters').optional(),
});

const villageHistoryRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: villageIdSchema,
        data: villageHistorySchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdSchema,
        data: villageHistorySchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdSchema,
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
    villageHistorySchema,
    villageHistoryRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
};
