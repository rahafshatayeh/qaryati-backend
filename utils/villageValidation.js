const { z } = require('zod');

const villageSchema = z.object({
    currentName: z.string().min(1, 'Current name is required'),

    englishName: z.string().optional(),

    governorate: z.string().min(1, 'Governorate is required'),

    municipality: z.string().optional(),

    nameMeaning: z.string().optional(),

    nameOrigin: z.string().optional(),
});

const villageIdSchema = z.coerce
    .number()
    .int('Village id must be an integer')
    .positive('Village id must be a positive number');


const paginationSchema = z.object({
    page: z.coerce.number().int('Page must be an integer').positive('Page must be a positive number'),
    limit: z.coerce
        .number()
        .int('Limit must be an integer')
        .positive('Limit must be a positive number')
        .max(100, 'Limit must be at most 100'),
});

const sortingSchema = z.object({
    sortBy: z.enum(['currentName', 'englishName', 'governorate']).default('currentName'),
    order: z.enum(['asc', 'desc']).default('asc'),
});

const filteringSchema = z.object({
    governorate: z.string().max(25, 'Governorate filter must be at most 25 characters').optional(),
    municipality: z.string().max(25, 'Municipality filter must be at most 25 characters').optional(),
});

module.exports = {
    villageSchema,
    villageIdSchema,
    paginationSchema,
    sortingSchema,
    filteringSchema,
};