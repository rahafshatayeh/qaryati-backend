const { z } = require('zod');

const geocodeQuerySchema = z
  .object({
    query: z.string().trim().min(2).max(200),
  })
  .strict();

module.exports = { geocodeQuerySchema };
