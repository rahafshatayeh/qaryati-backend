const landmarkService = require('../services/landmarkService');
const { Errors } = require('../utils/AppError');

const getVillageLandmarks = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = landmarkService.getAllLandmarksByVillageId(villageId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

const requestLandmarkChange = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = landmarkService.landmarkRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Landmark request submitted successfully', data: result });
    } catch (error) {
        return next(error);
    }
};

const requestLandmarkDeletion = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const { targetLandmarkId } = req.body;
        const result = landmarkService.landmarkDeletionRequest(userId, villageId, targetLandmarkId);
        return res.status(201).json({ success: true, message: 'Landmark deletion request submitted', data: result });
    } catch (error) {
        return next(error);
    }
};

const fetchLandmarkRequests = (req, res, next) => {
    try {
        const { actionType } = req.query;
        const requests = landmarkService.getLandmarkRequests(actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchLandmarkDeletionRequests = (req, res, next) => {
    try {
        const requests = landmarkService.getLandmarkDeleteRequests();
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const handleLandmarkRequestDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = landmarkService.approveLandmarkRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = landmarkService.rejectLandmarkRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Landmark request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const handleLandmarkDeletionDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = landmarkService.approveLandmarkDeleteRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = landmarkService.rejectLandmarkDeleteRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Landmark deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const adminAddLandmarkController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = landmarkService.adminCreateLandmark(villageId, req.body);
        return res.status(201).json({ success: true, message: 'Landmark added successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminUpdateLandmarkController = (req, res, next) => {
    try {
        const { landmarkId } = req.params;
        const result = landmarkService.adminUpdateLandmark(landmarkId, req.body);
        return res.status(200).json({ success: true, message: 'Landmark updated successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminDeleteLandmarkController = (req, res, next) => {
    try {
        const { landmarkId } = req.params;
        const result = landmarkService.adminDeleteLandmark(landmarkId);
        return res.status(200).json({ success: true, message: 'Landmark deleted successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    requestLandmarkChange,
    requestLandmarkDeletion,
    fetchLandmarkRequests,
    fetchLandmarkDeletionRequests,
    handleLandmarkRequestDecision,
    handleLandmarkDeletionDecision,
    adminUpdateLandmarkController,
    adminAddLandmarkController,
    adminDeleteLandmarkController,
    getVillageLandmarks
};

