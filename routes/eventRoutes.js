const express = require('express');
const router = express.Router();

const eventController = require('../controllers/eventController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/villages/:villageId/events',
    eventController.getVillageEvents
);

router.post(
    '/villages/:villageId/events/requests',
    authenticate,
    eventController.requestEventChange
);

router.post(
    '/villages/:villageId/events/:eventId/deletion-request',
    authenticate,
    eventController.requestEventDeletion
);

router.get(
    '/admin/events/requests',
    authenticate,
    authorizeRole('Admin'),
    eventController.fetchEventRequests
);

router.get(
    '/admin/events/deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    eventController.fetchEventDeletionRequests
);

router.patch(
    '/admin/events/requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    eventController.handleEventRequestDecision
);

router.patch(
    '/admin/events/deletion-requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    eventController.handleEventDeletionDecision
);

router.post(
    '/admin/villages/:villageId/events',
    authenticate,
    authorizeRole('Admin'),
    eventController.adminAddEventController
);

router.patch(
    '/admin/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    eventController.adminUpdateEventController
);

router.delete(
    '/admin/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    eventController.adminDeleteEventController
);

module.exports = router;