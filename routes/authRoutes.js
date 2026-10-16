
const express = require('express');
const authController = require('../controllers/authController');
const validate = require('../middlewares/validate');
const authenticate = require('../middlewares/authMiddleware');
const { registerSchema, loginSchema, changePasswordSchema} = require('../utils/authValidation');

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.patch(
    '/change-password',
    authenticate,
    validate(changePasswordSchema),
    authController.changePassword
);

module.exports = router;
