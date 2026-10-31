const express = require('express');
const villageLocationController = require('../controllers/villageLocationController');
const neighboringLocationController = require('../controllers/neighboringLocationController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const geocodingController = require('../controllers/geocodingController');
const geocodeRateLimiter = require('../middlewares/geocodeRateLimiter');
const {
  createLocationDataSchema,
  updateLocationDataSchema,
} = require('../utils/villageLocationRequestValidation');
const {
  createNeighborDataSchema,
  updateNeighborDataSchema,
} = require('../utils/neighboringLocationValidation');

const router = express.Router();

router.get(
  '/villages/location/nearby',
  villageLocationController.getNearbyVillages
);
router.get(
  '/villages/:villageId/location',
  villageLocationController.getVillageLocation
);
router.get(
  '/villages/:villageId/location/coordinates',
  villageLocationController.getVillageCoordinates
);
router.get(
  '/villages/:villageId/location/summary',
  villageLocationController.getVillageLocationSummary
);
router.get(
  '/villages/:villageId/location/terrain',
  villageLocationController.getVillageTerrain
);
router.get(
  '/villages/:villageId/location/access',
  villageLocationController.getVillageAccessDescription
);
router.get(
  '/villages/:villageId/location/measurements',
  villageLocationController.getVillageMeasurements
);

router.post(
  '/villages/:villageId/location',
  authenticate,
  authorizeRole('Admin'),
  validateBody(createLocationDataSchema),
  villageLocationController.createVillageLocation
);

router.put(
  '/villages/:villageId/location',
  authenticate,
  authorizeRole('Admin'),
  validateBody(updateLocationDataSchema),
  villageLocationController.updateVillageLocation
);

router.delete(
  '/villages/:villageId/location',
  authenticate,
  authorizeRole('Admin'),
  villageLocationController.deleteVillageLocation
);

router.get(
  '/villages/:villageId/neighboring-locations',
  neighboringLocationController.getNeighboringLocationsByVillage
);
router.get(
  '/villages/:villageId/neighboring-locations/:id',
  neighboringLocationController.getNeighboringLocation
);

router.post(
  '/villages/:villageId/neighboring-locations',
  authenticate,
  authorizeRole('Admin'),
  validateBody(createNeighborDataSchema),
  neighboringLocationController.createNeighboringLocation
);

router.put(
  '/villages/:villageId/neighboring-locations/:id',
  authenticate,
  authorizeRole('Admin'),
  validateBody(updateNeighborDataSchema),
  neighboringLocationController.updateNeighboringLocation
);

router.delete(
  '/villages/:villageId/neighboring-locations/:id',
  authenticate,
  authorizeRole('Admin'),
  neighboringLocationController.deleteNeighboringLocation
);
router.get(
  '/geocode',
  authenticate,
  geocodeRateLimiter,
  geocodingController.geocode
);

module.exports = router;
