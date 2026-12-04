const express = require('express');

const controller = require('../controllers/heritageSummaryController');
const validateParams = require('../middlewares/validateParams');
const { villageParentParamsSchema } = require('../utils/villageValidation');

const router = express.Router();

// Public
router.get(
  '/villages/:villageId/heritage-summary',
  validateParams(villageParentParamsSchema),
  controller.getSummary
);

module.exports = router;
