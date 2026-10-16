const { userIdSchema, registerSchema} = require('../utils/authValidation');
const adminService = require('../services/adminService');
const { Errors } = require('../utils/AppError');

const promoteUserToAdmin = (req, res, next) => {
    try {
        const result = userIdSchema.safeParse(req.params.userId);

        if (!result.success) {
            return next(Errors.invalidInput('Invalid user ID', result.error.issues));
        }

        const userId = result.data;

        const user = adminService.promoteUserToAdmin(userId);

        return res.status(200).json({
            message: 'User promoted to Admin successfully',
            user,
        });
    } catch (error) {
        next(error);
    }
};

const createAdmin = async (req, res, next) => {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
        return next(Errors.invalidInput('Validation failed', result.error.issues));
    }

    try {
        const admin = await adminService.createAdmin(result.data);

        return res.status(201).json({
            message: 'Admin account created successfully',
            user: admin,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    promoteUserToAdmin,
    createAdmin,
};