const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');

router.get('/villages/:villageId/history', historyController.getHistory);       // جلب النبذة والأحداث
router.post('/villages/:villageId/history', historyController.upsertHistory);    // إضافة أو تعديل النبذة
router.delete('/villages/:villageId/history', historyController.deleteHistory);  // حذف النبذة

router.post('/villages/:villageId/events', historyController.addEvent);          // إضافة حدث جديد
router.put('/events/:eventId', historyController.updateEvent);                   // تعديل حدث معين
router.delete('/events/:eventId', historyController.deleteEvent);                // حذف حدث معين

module.exports = router;