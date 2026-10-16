const historyService = require('../services/historyService');
const { Errors } = require('../utils/AppError');

const getVillageHistory = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = historyService.getHistoryByVillage(villageId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

const requestOverviewChange = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitOverviewRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Overview request submitted successfully', data: result });
    } catch (error) {
        return next(error);
    }
};

const requestOverviewDeletion = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitOverviewDeletionRequest(userId, villageId);
        return res.status(201).json({ success: true, message: 'Overview deletion request submitted', data: result });
    } catch (error) {
        return next(error);
    }
};

const fetchOverviewRequests = (req, res, next) => {
    try {
        const { actionType } = req.query;
        const requests = historyService.getOverviewRequests(actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchOverviewDeletionRequests = (req, res, next) => {
    try {
        const requests = historyService.getOverviewDeletionRequests();
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const handleOverviewRequestDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveOverviewRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectOverviewRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Overview request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const handleOverviewDeletionDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveOverviewDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectOverviewDeletionRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Overview deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const adminSaveHistoryController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = historyService.adminSaveVillageHistory(villageId, req.body);
        return res.status(200).json({ success: true, message: 'Village history saved successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminDeleteHistoryController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = historyService.adminRemoveVillageHistory(villageId);
        return res.status(200).json({ success: true, message: 'Village history deleted successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getVillageHistory,
    requestOverviewChange,
    requestOverviewDeletion,
    fetchOverviewRequests,
    fetchOverviewDeletionRequests,
    handleOverviewRequestDecision,
    handleOverviewDeletionDecision,
    adminSaveHistoryController,
    adminDeleteHistoryController,
};