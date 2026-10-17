const adminService = require('../services/adminService');

const promoteUserToAdmin = (req, res, next) => {
    try {
        const { userId } = req.validated.params;
        const user = adminService.promoteUserToAdmin(userId);

        return res.status(200).json({
            message: 'User promoted to Admin successfully',
            user,
        });
    } catch (error) {
        return next(error);
    }
};

const createAdmin = async (req, res, next) => {
    try {
        const admin = await adminService.createAdmin(req.body);

        return res.status(201).json({
            message: 'Admin account created successfully',
            user: admin,
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = { promoteUserToAdmin, createAdmin };