const { z } = require('zod');
const { villageSchema } = require('./villageValidation');

const villageIdField = z.coerce
    .number()
    .int('Village id must be an integer')
    .positive('Village id must be a positive number');

const villageRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        data: villageSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdField,
        data: villageSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdField,
    }),
]);

const requestIdParamsSchema = z.object({
    id: z.coerce
        .number()
        .int('Request id must be an integer')
        .positive('Request id must be a positive number'),
});

const reviewNoteSchema = z.object({
    reviewNote: z
        .string()
        .trim()
        .max(500, 'Review note must be at most 500 characters')
        .optional(),
});

module.exports = {
    villageRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
};