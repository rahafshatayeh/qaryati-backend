const express = require('express');
const router = express.Router();
const landmarkController = require('../controllers/landmarkController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/villages/:villageId/landmarks',
    landmarkController.getVillageLandmarks
);

router.post(
    '/villages/:villageId/landmarks/requests',
    authenticate,
    landmarkController.requestLandmarkChange
);

router.post(
    '/villages/:villageId/landmarks/:landmarkId/deletion-request',
    authenticate,
    landmarkController.requestLandmarkDeletion
);


router.get(
    '/admin/landmarks/requests',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.fetchLandmarkRequests
);

router.get(
    '/admin/landmarks/deletion-requests',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.fetchLandmarkDeletionRequests
);

router.patch(
    '/admin/landmarks/requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.handleLandmarkRequestDecision
);

router.patch(
    '/admin/landmarks/deletion-requests/:requestId',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.handleLandmarkDeletionDecision
);

router.post(
    '/admin/villages/:villageId/landmarks',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.adminAddLandmarkController
);

router.patch(
    '/admin/landmarks/:landmarkId',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.adminUpdateLandmarkController
);

router.delete(
    '/admin/landmarks/:landmarkId',
    authenticate,
    authorizeRole('Admin'),
    landmarkController.adminDeleteLandmarkController
);

module.exports = router;