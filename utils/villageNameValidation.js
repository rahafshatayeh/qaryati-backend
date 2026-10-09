
const { z } = require('zod');

const villageNameSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(30),

    type: z.enum([
        'historical',
        'alternative',
        'transliteration',
        'former',
    ]),

    source: z.string().trim().max(250).optional(),
});

module.exports = {
    villageNameSchema,
};
