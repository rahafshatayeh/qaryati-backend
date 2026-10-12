const { z } = require('zod');

const villageSchema = z.object({
    currentName: z.string().min(1, 'Current name is required'),

    englishName: z.string().optional(),

    governorate: z.string().min(1, 'Governorate is required'),

    municipality: z.string().optional(),

    nameMeaning: z.string().optional(),

    nameOrigin: z.string().optional(),
});

const villageIdSchema = z.coerce.number().int().positive();

const paginationSchema = z.object({
    page: z.coerce.number().int().positive(),
    limit: z.coerce.number().int().positive().max(100),
});

const sortingSchema = z.object({
    sortBy: z.enum(['currentName', 'englishName', 'governorate']).default('currentName'),
    order: z.enum(['asc', 'desc']).default('asc'),
});

const filteringSchema = z.object({
    governorate: z.string().max(25).optional(),
    municipality: z.string().max(25).optional(),
});

module.exports = {
    villageSchema,
    villageIdSchema,
    paginationSchema,
    sortingSchema,
    filteringSchema,
};