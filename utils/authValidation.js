
const { z } = require('zod');

const registerSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, 'Username must be at least 3 characters')
        .max(15, 'Username must be at most 15 characters'),

    email: z
        .string()
        .trim()
        .email('Please enter a valid email'),

    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(72, 'Password is too long'),
});

const loginSchema = z.object({
    emailOrUsername: z.string().trim().min(1, 'Email or username is required'),
    password: z.string().min(1, 'Password is required'),
});

const userIdSchema = z.coerce.number().int().positive();

module.exports = {
    registerSchema,
    loginSchema,
    userIdSchema,
};


