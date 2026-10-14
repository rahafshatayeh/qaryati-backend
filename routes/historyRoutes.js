const express = require('express');
const router = express.Router();

const historyController = require('../controllers/historyController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/villages/:villageId/history',
    authenticate,
    historyController.getVillageHistory
);

router.post(
    '/villages/:villageId/history/overview-request',
    authenticate,
    historyController.requestOverviewChange
);

router.post(
    '/villages/:villageId/history/event-request',
    authenticate,
    historyController.requestEventChange
);

router.post(
    '/villages/:villageId/history/overview-deletion',
    authenticate,
    historyController.requestOverviewDeletion
);

router.post(
    '/villages/:villageId/history/event-deletion',
    authenticate,
    historyController.requestEventDeletion
);

router.get(
    '/admin/history/overview-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchOverviewRequests
);

router.get(
    '/admin/history/event-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchEventRequests
);

router.get(
    '/admin/history/overview-deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchOverviewDeletionRequests
);

router.get(
    '/admin/history/event-deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchEventDeletionRequests
);

router.patch(
    '/admin/history/overview-request/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleOverviewRequestDecision
);

router.patch(
    '/admin/history/event-request/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleEventRequestDecision
);

router.patch(
    '/admin/history/overview-deletion/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleOverviewDeletionDecision
);

router.patch(
    '/admin/history/event-deletion/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleEventDeletionDecision
);


router.post(
    '/admin/villages/:villageId/history',
    authenticate,
    authorizeRole('Admin'),
    historyController.adminSaveHistoryController
);

router.delete(
    '/admin/villages/:villageId/history',
    authenticate,
    authorizeRole('Admin'),
    historyController.adminDeleteHistoryController
);

router.post(
    '/admin/villages/:villageId/history/events',
    authenticate,
    authorizeRole('Admin'),
    historyController.adminAddEventController
);

router.patch(
    '/admin/history/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    historyController.adminUpdateEventController
);

router.delete(
    '/admin/history/events/:eventId',
    authenticate,
    authorizeRole('Admin'),
    historyController.adminDeleteEventController
);

module.exports = router;