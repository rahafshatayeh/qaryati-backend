const { z } = require('zod');

const createCropSchema = z.object({
    name: z.string()
        .trim()
        .min(1, 'Crop name is required')
        .max(100, 'Crop name must be at most 100 characters'),
});

module.exports = {
    createCropSchema,
};