
const express = require('express');

const adminController = require('../controllers/adminController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

const router = express.Router();


router.patch(
    '/users/:userId/promote',
    authenticate,
    authorizeRole('Admin'),
    adminController.promoteUserToAdmin
);

router.post(
    '/admins',
    authenticate,
    authorizeRole('Admin'),
    adminController.createAdmin
);

module.exports = router;

