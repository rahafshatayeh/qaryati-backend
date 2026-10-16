const express = require('express');
const router = express.Router();

const historyController = require('../controllers/historyController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/villages/:villageId/history',
    historyController.getVillageHistory
);

router.post(
    '/villages/:villageId/history/overview-request',
    authenticate,
    historyController.requestOverviewChange
);

router.post(
    '/villages/:villageId/history/overview-deletion',
    authenticate,
    historyController.requestOverviewDeletion
);

router.get(
    '/admin/history/overview-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchOverviewRequests
);

router.get(
    '/admin/history/overview-deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    historyController.fetchOverviewDeletionRequests
);

router.patch(
    '/admin/history/overview-request/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleOverviewRequestDecision
);

router.patch(
    '/admin/history/overview-deletion/:requestId',
    authenticate,
    authorizeRole('Admin'),
    historyController.handleOverviewDeletionDecision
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

module.exports = router;