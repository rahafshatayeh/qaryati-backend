const express = require('express');

const adminController = require('../controllers/adminController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const { registerSchema, userIdParamsSchema } = require('../utils/authValidation');

const router = express.Router();

router.patch(
    '/users/:userId/promote',
    authenticate,
    authorizeRole('Admin'),
    validateParams(userIdParamsSchema),
    adminController.promoteUserToAdmin
);

router.post(
    '/admins',
    authenticate,
    authorizeRole('Admin'),
    validateBody(registerSchema),
    adminController.createAdmin
);

module.exports = router;