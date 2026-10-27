const { z } = require('zod');
const { villageIdSchema } = require('./villageValidation');
const { itemIdSchema, culturalItemSchema } = require('./culturalItemValidation');

const culturalItemRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: villageIdSchema,
        data: culturalItemSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdSchema,
        culturalItemId: itemIdSchema,
        data: culturalItemSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdSchema,
        culturalItemId: itemIdSchema,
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
    culturalItemRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
};
