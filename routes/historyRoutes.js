const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');
const authenticate=require('../middlewares/authMiddleware');
const authorizeRole=require('../middlewares/authorizeRole');
router.get('/villages/:villageId/history', historyController.getHistory);
router.post('/villages/:villageId/history', authenticate, authorizeRole('Admin'), historyController.upsertHistory);
router.delete('/villages/:villageId/history',authenticate, authorizeRole('Admin'), historyController.deleteHistory);

router.post('/villages/:villageId/events',authenticate, authorizeRole('Admin'), historyController.addEvent);
router.put('/events/:eventId', authenticate, authorizeRole('Admin'),historyController.updateEvent);
router.delete('/events/:eventId',authenticate, authorizeRole('Admin'), historyController.deleteEvent);

module.exports = router;