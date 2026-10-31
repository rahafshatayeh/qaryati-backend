const express = require('express');

const controller = require('../controllers/villageLocationRequestController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const {
  villageLocationRequestSchema,
} = require('../utils/villageLocationRequestValidation');
const {
  requestIdParamsSchema,
  reviewNoteSchema,
} = require('../utils/villageRequestValidation');

const router = express.Router();

router.post(
  '/',
  authenticate,
  validateBody(villageLocationRequestSchema),
  controller.submitRequest
);
router.get('/mine', authenticate, controller.getMyRequests);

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
