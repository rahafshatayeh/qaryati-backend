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

const requestEventChange = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitEventRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Event request submitted successfully', data: result });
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

const requestEventDeletion = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const { targetEventId } = req.body;
        const result = historyService.submitEventDeletionRequest(userId, villageId, targetEventId);
        return res.status(201).json({ success: true, message: 'Event deletion request submitted', data: result });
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

const fetchEventRequests = (req, res, next) => {
    try {
        const { actionType } = req.query;
        const requests = historyService.getEventRequests(actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchOverviewDeletionRequests = (req, res, next) => {
    try {
        const { status } = req.query;
        const requests = historyService.getOverviewDeletionRequests(status);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchEventDeletionRequests = (req, res, next) => {
    try {
        const { status } = req.query;
        const requests = historyService.getEventDeletionRequests(status);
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

const handleEventRequestDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveEventRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectEventRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Event request ${decision.toLowerCase()} successfully`, data: result });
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

const handleEventDeletionDecision = (req, res, next) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveEventDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectEventDeletionRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Event deletion request ${decision.toLowerCase()} successfully`, data: result });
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

const adminAddEventController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = historyService.adminCreateHistoricalEvent(villageId, req.body);
        return res.status(201).json({ success: true, message: 'Historical event added successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminUpdateEventController = (req, res, next) => {
    try {
        const { eventId } = req.params;
        const result = historyService.adminUpdateHistoricalEvent(eventId, req.body);
        return res.status(200).json({ success: true, message: 'Historical event updated successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminDeleteEventController = (req, res, next) => {
    try {
        const { eventId } = req.params;
        const result = historyService.adminDeleteHistoricalEvent(eventId);
        return res.status(200).json({ success: true, message: 'Historical event deleted successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getVillageHistory,
    requestOverviewChange,
    requestEventChange,
    requestOverviewDeletion,
    requestEventDeletion,
    fetchOverviewRequests,
    fetchEventRequests,
    fetchOverviewDeletionRequests,
    fetchEventDeletionRequests,
    handleOverviewRequestDecision,
    handleEventRequestDecision,
    handleOverviewDeletionDecision,
    handleEventDeletionDecision,
    adminSaveHistoryController,
    adminDeleteHistoryController,
    adminAddEventController,
    adminUpdateEventController,
    adminDeleteEventController
};