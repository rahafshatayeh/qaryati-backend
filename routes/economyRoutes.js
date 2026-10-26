const express = require('express');
const router = express.Router();

const economyController = require('../controllers/economyController');

const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');

const {
    createActivitySchema,
    addActivityToVillageSchema,
    activityIdParamsSchema,
    villageEconomyParamsSchema,
    villageActivityParamsSchema,
} = require('../utils/economyValidation');

const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');


router.get(
    '/economic-activities',
    economyController.getAllActivities
);

router.get(
    '/economic-activities/:activityId',
    validateParams(activityIdParamsSchema),
    economyController.getActivityById
);

router.get(
    '/villages/:villageId/economic-activities',
    validateParams(villageEconomyParamsSchema),
    economyController.getActivitiesByVillageId
);


router.post(
    '/admin/economic-activities',
    authenticate,
    authorizeRole('Admin'),
    validateBody(createActivitySchema),
    economyController.createActivity
);

router.post(
    '/admin/villages/:villageId/economic-activities/:activityId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageActivityParamsSchema),
    validateBody(addActivityToVillageSchema),
    economyController.addActivityToVillage
);

router.delete(
    '/admin/villages/:villageId/economic-activities/:activityId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageActivityParamsSchema),
    economyController.removeActivityFromVillage
);

module.exports = router;