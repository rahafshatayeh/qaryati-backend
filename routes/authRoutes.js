const express = require('express');
const authController = require('../controllers/authController');
const validateBody = require('../middlewares/validateBody');
const authenticate = require('../middlewares/authMiddleware');
const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} = require('../utils/authValidation');
const { authLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  authController.register
);
router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  authController.login
);
router.patch(
  '/change-password',
  authLimiter,
  authenticate,
  validateBody(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
