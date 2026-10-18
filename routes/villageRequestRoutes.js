const express = require('express');

const villageRequestController = require('../controllers/villageRequestController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const {
    villageRequestSchema,
    requestIdParamsSchema,
    reviewNoteSchema,
} = require('../utils/villageRequestValidation');

const router = express.Router();

// يوزر
router.post('/', authenticate, validateBody(villageRequestSchema), villageRequestController.submitRequest);
router.get('/mine', authenticate, villageRequestController.getMyRequests);

// أدمن
router.get('/', authenticate, authorizeRole('Admin'), villageRequestController.getPendingRequests);
router.patch(
    '/:id/approve',
    authenticate,
    authorizeRole('Admin'),
    validateParams(requestIdParamsSchema),
    validateBody(reviewNoteSchema),
    villageRequestController.approveRequest
);
router.patch(
    '/:id/reject',
    authenticate,
    authorizeRole('Admin'),
    validateParams(requestIdParamsSchema),
    validateBody(reviewNoteSchema),
    villageRequestController.rejectRequest
);

module.exports = router;