const historyService = require('../services/historyService');

const getVillageHistory = (req, res) => {
    try {
        const { villageId } = req.params;
        const result = historyService.getHistoryByVillage(villageId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const requestOverviewChange = (req, res) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitOverviewRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Overview request submitted successfully', data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const requestEventChange = (req, res) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitEventRequest(userId, villageId, req.body);
        return res.status(201).json({ success: true, message: 'Event request submitted successfully', data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const requestOverviewDeletion = (req, res) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const result = historyService.submitOverviewDeletionRequest(userId, villageId);
        return res.status(201).json({ success: true, message: 'Overview deletion request submitted', data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const requestEventDeletion = (req, res) => {
    try {
        const { villageId } = req.params;
        const userId = req.user.id;
        const { targetEventId } = req.body;
        const result = historyService.submitEventDeletionRequest(userId, villageId, targetEventId);
        return res.status(201).json({ success: true, message: 'Event deletion request submitted', data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const fetchOverviewRequests = (req, res) => {
    try {
        const { status, actionType } = req.query;
        const requests = historyService.getOverviewRequests(status, actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const fetchEventRequests = (req, res) => {
    try {
        const { status, actionType } = req.query;
        const requests = historyService.getEventRequests(status, actionType);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const fetchOverviewDeletionRequests = (req, res) => {
    try {
        const { status } = req.query;
        const requests = historyService.getOverviewDeletionRequests(status);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const fetchEventDeletionRequests = (req, res) => {
    try {
        const { status } = req.query;
        const requests = historyService.getEventDeletionRequests(status);
        return res.status(200).json({ success: true, data: requests });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const handleOverviewRequestDecision = (req, res) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveOverviewRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectOverviewRequest(requestId);
        } else {
            return res.status(400).json({ success: false, message: 'Invalid decision. Must be APPROVED or REJECTED' });
        }

        return res.status(200).json({ success: true, message: `Overview request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const handleEventRequestDecision = (req, res) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveEventRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectEventRequest(requestId);
        } else {
            return res.status(400).json({ success: false, message: 'Invalid decision' });
        }

        return res.status(200).json({ success: true, message: `Event request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const handleOverviewDeletionDecision = (req, res) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveOverviewDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectOverviewDeletionRequest(requestId);
        } else {
            return res.status(400).json({ success: false, message: 'Invalid decision' });
        }

        return res.status(200).json({ success: true, message: `Overview deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const handleEventDeletionDecision = (req, res) => {
    try {
        const { requestId } = req.params;
        const { decision } = req.body;

        let result;
        if (decision === 'APPROVED') {
            result = historyService.approveEventDeletionRequest(requestId);
        } else if (decision === 'REJECTED') {
            result = historyService.rejectEventDeletionRequest(requestId);
        } else {
            return res.status(400).json({ success: false, message: 'Invalid decision' });
        }

        return res.status(200).json({ success: true, message: `Event deletion request ${decision.toLowerCase()} successfully`, data: result });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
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
};