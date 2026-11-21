
const express = require('express');
const router = express.Router();

const communityFacilitiesController = require('../controllers/communityFacilitiesController');

const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateQuery = require('../middlewares/validateQuery');

const {
  createFacilitySchema,
  updateFacilitySchema,
  facilityFilterSchema,
} = require('../utils/communityFacilitiesValidation');

// Public: Get facilities in a village (optional ?type= filter)
router.get(
  '/villages/:villageId/facilities',
  validateQuery(facilityFilterSchema),
  communityFacilitiesController.getFacilitiesByVillageId
);

// Public: Get facility details
router.get(
  '/facilities/:facilityId',
  communityFacilitiesController.getFacilityById
);

// Admin: Create a facility
router.post(
  '/admin/facilities',
  authenticate,
  authorizeRole('Admin'),
  validateBody(createFacilitySchema),
  communityFacilitiesController.createFacility
);

// Admin: Update a facility
router.patch(
  '/admin/facilities/:facilityId',
  authenticate,
  authorizeRole('Admin'),
  validateBody(updateFacilitySchema),
  communityFacilitiesController.updateFacility
);

// Admin: Delete a facility
router.delete(
  '/admin/facilities/:facilityId',
  authenticate,
  authorizeRole('Admin'),
  communityFacilitiesController.deleteFacility
);

module.exports = router;
