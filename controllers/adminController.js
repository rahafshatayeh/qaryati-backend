const { userIdSchema, registerSchema} = require('../utils/authValidation');
const adminService = require('../services/adminService');

const promoteUserToAdmin = (req, res, next) => {
    try {
        const result = userIdSchema.safeParse(req.params.userId);

        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid user ID',
            });
        }

        const userId = result.data;

        const user = adminService.promoteUserToAdmin(userId);

        return res.status(200).json({
            message: 'User promoted to Admin successfully',
            user,
        });
    } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 409) {
            return res.status(error.statusCode).json({
                message: error.message,
            });
        }

        next(error);
    }
};

const createAdmin = async (req, res, next) => {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            })),
        });
    }

    try {
        const admin = await adminService.createAdmin(result.data);

        return res.status(201).json({
            message: 'Admin account created successfully',
            user: admin,
        });
    } catch (error) {
        if (error.statusCode === 409) {
            return res.status(409).json({
                message: error.message,
            });
        }

        next(error);
    }
};

module.exports = {
    promoteUserToAdmin,
    createAdmin,
};
