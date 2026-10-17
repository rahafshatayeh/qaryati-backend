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

const changePasswordSchema = z.object({
    currentPassword: z
        .string()
        .min(1, 'Current password is required')
        .max(72, 'Current password is too long'),

    newPassword: z
        .string()
        .min(8, 'New password must be at least 8 characters')
        .max(72, 'New password is too long'),
});

const userIdSchema = z.coerce
    .number()
    .int('User id must be an integer')
    .positive('User id must be a positive number');

const userIdParamsSchema = z.object({ userId: userIdSchema });

module.exports = {
    registerSchema,
    loginSchema,
    changePasswordSchema,
    userIdSchema,
    userIdParamsSchema,
};