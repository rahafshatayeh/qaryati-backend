const express = require('express');
const router = express.Router();

const cultureController = require('../controllers/cultureController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/villages/:villageId/culture',
    cultureController.getVillageCultures
);

router.post(
    '/villages/:villageId/culture/requests',
    authenticate,
    cultureController.requestCultureChange
);

router.post(
    '/villages/:villageId/culture/:characteristicId/deletion-request',
    authenticate,
    cultureController.requestCultureDeletion
);

router.get(
    '/admin/culture/requests',
    authenticate,
    authorizeRole('Admin'),
    cultureController.fetchCultureRequests
);

router.get(
    '/admin/culture/deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    cultureController.fetchCultureDeletionRequests
);

router.patch(
    '/admin/culture/requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    cultureController.handleCultureRequestDecision
);

router.patch(
    '/admin/culture/deletion-requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    cultureController.handleCultureDeletionDecision
);

// 3. مسارات التحكم المباشر للأدمن
router.post(
    '/admin/villages/:villageId/culture',
    authenticate,
    authorizeRole('Admin'),
    cultureController.adminAddCultureController
);

router.patch(
    '/admin/culture/:characteristicId',
    authenticate,
    authorizeRole('Admin'),
    cultureController.adminUpdateCultureController
);

router.delete(
    '/admin/culture/:characteristicId',
    authenticate,
    authorizeRole('Admin'),
    cultureController.adminDeleteCultureController
);

module.exports = router;