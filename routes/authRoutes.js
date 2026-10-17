const express = require('express');
const authController = require('../controllers/authController');
const validateBody = require('../middlewares/validateBody');
const authenticate = require('../middlewares/authMiddleware');
const { registerSchema, loginSchema, changePasswordSchema } = require('../utils/authValidation');

const router = express.Router();

router.post('/register', validateBody(registerSchema), authController.register);
router.post('/login', validateBody(loginSchema), authController.login);
router.patch(
    '/change-password',
    authenticate,
    validateBody(changePasswordSchema),
    authController.changePassword
);

module.exports = router;