const { z } = require('zod');
const villageIdField = z.coerce
    .number()
    .int('Village id must be an integer')
    .positive('Village id must be a positive number');

const requiredText = z.string().trim().min(1);

const locationFields = {
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    coordinatesSource: requiredText,
    locationSummary: requiredText,
    terrain: requiredText.optional(),
    accessDescription: requiredText.optional(),
    elevationMeters: z.number().optional(),
    landAreaDunums: z.number().positive().optional(),
    measurementsSource: requiredText.optional(),
};

const createLocationDataSchema = z.object(locationFields).strict();

const updateLocationDataSchema = z
    .object(locationFields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field is required',
    });

const villageLocationRequestSchema = z.discriminatedUnion('action', [
    z.object({
        action: z.literal('create'),
        villageId: villageIdField,
        data: createLocationDataSchema,
    }),
    z.object({
        action: z.literal('update'),
        villageId: villageIdField,
        data: updateLocationDataSchema,
    }),
    z.object({
        action: z.literal('delete'),
        villageId: villageIdField,
    }),
]);

module.exports = {
    createLocationDataSchema,
    updateLocationDataSchema,
    villageLocationRequestSchema,
};