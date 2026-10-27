const express = require('express');

const controller = require('../controllers/historicalEventController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateQuery = require('../middlewares/validateQuery');
const validateParams = require('../middlewares/validateParams');
const { villageParentParamsSchema } = require('../utils/villageValidation');
const {
    historicalEventSchema,
    historicalEventParamsSchema,
    listHistoricalEventsQuerySchema,
} = require('../utils/historicalEventValidation');

const router = express.Router();


router.get(
    '/villages/:villageId/events',
    validateParams(villageParentParamsSchema),
    validateQuery(listHistoricalEventsQuerySchema),
    controller.listEvents
);
router.get(
    '/villages/:villageId/events/:eventId',
    validateParams(historicalEventParamsSchema),
    controller.getEvent
);

router.post(
    '/villages/:villageId/events',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    validateBody(historicalEventSchema),
    controller.createEvent
);
router.put(
    '/villages/:villageId/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(historicalEventParamsSchema),
    validateBody(historicalEventSchema),
    controller.updateEvent
);
router.delete(
    '/villages/:villageId/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(historicalEventParamsSchema),
    controller.deleteEvent
);

module.exports = router;
