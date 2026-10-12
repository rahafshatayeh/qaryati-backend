const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');

router.get('/villages/:villageId/history', historyController.getVillageHistory);

router.post('/villages/:villageId/history/overview-request', historyController.requestOverviewChange);
router.post('/villages/:villageId/history/event-request', historyController.requestEventChange);
router.post('/villages/:villageId/history/overview-deletion', historyController.requestOverviewDeletion);
router.post('/villages/:villageId/history/event-deletion', historyController.requestEventDeletion);

router.get('/admin/history/overview-requests', historyController.fetchOverviewRequests);
router.get('/admin/history/event-requests', historyController.fetchEventRequests);
router.get('/admin/history/overview-deletion-requests', historyController.fetchOverviewDeletionRequests);
router.get('/admin/history/event-deletion-requests', historyController.fetchEventDeletionRequests);

router.patch('/admin/history/overview-request/:requestId', historyController.handleOverviewRequestDecision);
router.patch('/admin/history/event-request/:requestId', historyController.handleEventRequestDecision);
router.patch('/admin/history/overview-deletion/:requestId', historyController.handleOverviewDeletionDecision);
router.patch('/admin/history/event-deletion/:requestId', historyController.handleEventDeletionDecision);

module.exports = router;