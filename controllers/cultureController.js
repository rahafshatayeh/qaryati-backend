const cultureService = require('../services/cultureService');
const { Errors } = require('../utils/AppError');

const getVillageCultures = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = cultureService.getCulturesByVillage(villageId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

const requestCultureChange = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = cultureService.submitCultureRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Cultural characteristic request submitted successfully', data: result });
    } catch (error) {
        return next(error);
    }
};

const requestCultureDeletion = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const { targetCharacteristicId } = req.body;
        const result = cultureService.submitCultureDeletionRequest(userId, villageId, targetCharacteristicId);
        return res.status(201).json({ success: true, message: 'Cultural characteristic deletion request submitted', data: result });
    } catch (error) {
        return next(error);
    }
};

const fetchCultureRequests = (req, res, next) => {
    try {
        const { actionType } = req.query;
        const requests = cultureService.getCultureRequests(actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchCultureDeletionRequests = (req, res, next) => {
    try {
        const requests = cultureService.getCultureDeletionRequests();
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const handleCultureRequestDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = cultureService.approveCultureRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = cultureService.rejectCultureRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Cultural request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const handleCultureDeletionDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = cultureService.approveCultureDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = cultureService.rejectCultureDeletionRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Cultural deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const adminAddCultureController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = cultureService.adminCreateCulture(villageId, req.body);
        return res.status(201).json({ success: true, message: 'Cultural characteristic added successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminUpdateCultureController = (req, res, next) => {
    try {
        const { characteristicId } = req.params;
        const result = cultureService.adminUpdateCulture(characteristicId, req.body);
        return res.status(200).json({ success: true, message: 'Cultural characteristic updated successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminDeleteCultureController = (req, res, next) => {
    try {
        const { characteristicId } = req.params;
        const result = cultureService.adminDeleteCulture(characteristicId);
        return res.status(200).json({ success: true, message: 'Cultural characteristic deleted successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getVillageCultures,
    requestCultureChange,
    requestCultureDeletion,
    fetchCultureRequests,
    fetchCultureDeletionRequests,
    handleCultureRequestDecision,
    handleCultureDeletionDecision,
    adminAddCultureController,
    adminUpdateCultureController,
    adminDeleteCultureController,
};