const { z } = require('zod');
const { villageNameSchema } = require('./villageNameValidation');

const idField = (label) =>
    z.coerce
        .number()
        .int(`${label} must be an integer`)
        .positive(`${label} must be a positive number`);

const villageNameRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: idField('Village id'),
        data: villageNameSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: idField('Village id'),
        villageNameId: idField('Village name id'),
        data: villageNameSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: idField('Village id'),
        villageNameId: idField('Village name id'),
    }),
]);

const requestIdParamsSchema = z.object({ id: idField('Request id') });

const reviewNoteSchema = z.object({
    reviewNote: z
        .string()
        .trim()
        .max(500, 'Review note must be at most 500 characters')
        .optional(),
});

module.exports = {
    villageNameRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
};