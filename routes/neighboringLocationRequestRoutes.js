const express = require('express');

const controller = require('../controllers/neighboringLocationRequestController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const {
  neighboringLocationRequestSchema,
} = require('../utils/neighboringLocationValidation');
const {
  requestIdParamsSchema,
  reviewNoteSchema,
} = require('../utils/villageRequestValidation');

const router = express.Router();

// يوزر
router.post(
  '/',
  authenticate,
  validateBody(neighboringLocationRequestSchema),
  controller.submitRequest
);
router.get('/mine', authenticate, controller.getMyRequests);

// أدمن
router.get(
  '/',
  authenticate,
  authorizeRole('Admin'),
  controller.getPendingRequests
);
router.patch(
  '/:id/approve',
  authenticate,
  authorizeRole('Admin'),
  validateParams(requestIdParamsSchema),
  validateBody(reviewNoteSchema),
  controller.approveRequest
);
router.patch(
  '/:id/reject',
  authenticate,
  authorizeRole('Admin'),
  validateParams(requestIdParamsSchema),
  validateBody(reviewNoteSchema),
  controller.rejectRequest
);

module.exports = router;
