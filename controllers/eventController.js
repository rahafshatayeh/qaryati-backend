const eventService = require('../services/eventService');
const { Errors } = require('../utils/AppError');

const getVillageEvents = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = eventService.getEventsByVillage(villageId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return next(error);
    }
};

const requestEventChange = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = eventService.submitEventRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Event request submitted successfully', data: result });
    } catch (error) {
        return next(error);
    }
};

const requestEventDeletion = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const { targetEventId } = req.body;
        const result = eventService.submitEventDeletionRequest(userId, villageId, targetEventId);
        return res.status(201).json({ success: true, message: 'Event deletion request submitted', data: result });
    } catch (error) {
        return next(error);
    }
};

const fetchEventRequests = (req, res, next) => {
    try {
        const { actionType } = req.query;
        const requests = eventService.getEventRequests(actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return next(error);
    }
};

const fetchEventDeletionRequests = (req, res, next) => {
    try {
        const requests = eventService.getEventDeletionRequests();
        return res.status(200).json({ success: true, data: requests });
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
            result = eventService.approveEventRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = eventService.rejectEventRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Event request ${decision.toLowerCase()} successfully`, data: result });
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
            result = eventService.approveEventDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = eventService.rejectEventDeletionRequest(requestId);
        } else {
            return next(Errors.invalidDecision());
        }

        return res.status(200).json({ success: true, message: `Event deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return next(error);
    }
};

const adminAddEventController = (req, res, next) => {
    try {
        const { villageId } = req.params;
        const result = eventService.adminCreateHistoricalEvent(villageId, req.body);
        return res.status(201).json({ success: true, message: 'Historical event added successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminUpdateEventController = (req, res, next) => {
    try {
        const { eventId } = req.params;
        const result = eventService.adminUpdateHistoricalEvent(eventId, req.body);
        return res.status(200).json({ success: true, message: 'Historical event updated successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

const adminDeleteEventController = (req, res, next) => {
    try {
        const { eventId } = req.params;
        const result = eventService.adminDeleteHistoricalEvent(eventId);
        return res.status(200).json({ success: true, message: 'Historical event deleted successfully by admin', data: result });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getVillageEvents,
    requestEventChange,
    requestEventDeletion,
    fetchEventRequests,
    fetchEventDeletionRequests,
    handleEventRequestDecision,
    handleEventDeletionDecision,
    adminAddEventController,
    adminUpdateEventController,
    adminDeleteEventController,
};