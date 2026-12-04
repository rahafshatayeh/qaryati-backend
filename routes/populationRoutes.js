const express = require('express');

const controller = require('../controllers/populationRecordController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const {
  createPopulationSchema,
  updatePopulationSchema,
  populationVillageParamsSchema,
  populationRecordParamsSchema,
} = require('../utils/populationValidation');

const router = express.Router();

router.get(
  '/villages/:villageId/population',
  validateParams(populationVillageParamsSchema),
  controller.getHistory
);
router.get(
  '/villages/:villageId/population/latest',
  validateParams(populationVillageParamsSchema),
  controller.getLatest
);
router.get(
  '/villages/:villageId/population/:id',
  validateParams(populationRecordParamsSchema),
  controller.getRecord
);

router.post(
  '/villages/:villageId/population',
  authenticate,
  authorizeRole('Admin'),
  validateParams(populationVillageParamsSchema),
  validateBody(createPopulationSchema),
  controller.createRecord
);
router.put(
  '/villages/:villageId/population/:id',
  authenticate,
  authorizeRole('Admin'),
  validateParams(populationRecordParamsSchema),
  validateBody(updatePopulationSchema),
  controller.updateRecord
);
router.delete(
  '/villages/:villageId/population/:id',
  authenticate,
  authorizeRole('Admin'),
  validateParams(populationRecordParamsSchema),
  controller.deleteRecord
);

module.exports = router;
