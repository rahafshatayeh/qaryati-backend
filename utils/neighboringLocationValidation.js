const { z } = require('zod');

const requiredText = z.string().trim().min(1);

const villageIdField = z.coerce
    .number()
    .int('Village id must be an integer')
    .positive('Village id must be a positive number');

const neighboringLocationIdField = z.coerce
    .number()
    .int('Neighboring location id must be an integer')
    .positive('Neighboring location id must be a positive number');

const DIRECTIONS = [
    'north',
    'south',
    'east',
    'west',
    'north-east',
    'north-west',
    'south-east',
    'south-west',
];

const neighborFields = {
    neighborName: requiredText,
    neighborType: requiredText.optional(),
    direction: z.enum(DIRECTIONS).optional(),
    distanceKm: z.number().positive().optional(),
    sourceInfo: requiredText.optional(),
};

const createNeighborDataSchema = z.object(neighborFields).strict();

const updateNeighborDataSchema = z
    .object(neighborFields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field is required',
    });

const neighboringLocationRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: villageIdField,
        data: createNeighborDataSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdField,
        neighboringLocationId: neighboringLocationIdField,
        data: updateNeighborDataSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdField,
        neighboringLocationId: neighboringLocationIdField,
    }),
]);

module.exports = {
    createNeighborDataSchema,
    updateNeighborDataSchema,
    neighboringLocationRequestSchema,
};