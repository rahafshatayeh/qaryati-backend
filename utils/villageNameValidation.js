const { z } = require('zod');

const villageNameSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),

    type: z.enum([
        'historical',
        'alternative',
        'transliteration',
        'former',
    ]),

    source: z.string().trim().max(250, 'Source must be at most 250 characters').optional(),
});

module.exports = {
    villageNameSchema,
};