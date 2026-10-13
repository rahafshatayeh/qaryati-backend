const historyRepository = require('../repositories/historyRepository');

const getHistoryByVillage = (villageId) => {
    const history = historyRepository.getVillageHistoryByVillageId(villageId);
    const events = historyRepository.getHistoricalEventsByVillageId(villageId);
    return {
        history: history || null,
        events: events || []
    };
};

const saveVillageHistory = (villageId, data) => {
    const existing = historyRepository.getVillageHistoryByVillageId(villageId);
    if (existing) {
        return historyRepository.updateVillageHistory(villageId, data);
    } else {
        return historyRepository.createVillageHistory({ villageId, ...data });
    }
};

const removeVillageHistory = (villageId) => {
    return historyRepository.deleteVillageHistory(villageId);
};

const addEventToVillage = (villageId, eventData) => {
    return historyRepository.createHistoricalEvent({ villageId, ...eventData });
};

const modifyHistoricalEvent = (eventId, eventData) => {
    return historyRepository.updateHistoricalEvent(eventId, eventData);
};

const removeHistoricalEvent = (eventId) => {
    return historyRepository.deleteHistoricalEvent(eventId);
};

const submitOverviewRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw new Error('Invalid action type. Must be create or update.');
    }
    return historyRepository.createOverviewRequest({
        userId,
        villageId,
        actionType: data.actionType,
        overview: data.overview,
        source: data.source,
        status: 'PENDING'
    });
};

const submitEventRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw new Error('Invalid action type. Must be create or update.');
    }
    if (data.actionType === 'update' && !data.targetEventId) {
        throw new Error('Target event ID is required for update action.');
    }
    if (data.actionType === 'update')
    {
        return historyRepository.createEventRequest({
            userId,
            villageId,
            actionType: data.actionType,
            targetEventId: data.targetEventId,
            title: data.title,
            description: data.description,
            eventDate: data.eventDate,
            source: data.source,
            status: 'PENDING'
        });
    }
    else if (data.actionType === 'create')
    {
        return historyRepository.createEventRequest({
            userId,
            villageId,
            actionType: data.actionType,
            targetEventId: null,
            title: data.title,
            description: data.description,
            eventDate: data.eventDate,
            source: data.source,
            status: 'PENDING'
        });
    }
};


const submitOverviewDeletionRequest = (userId, villageId) => {
    return historyRepository.createOverviewDeletionRequest({
        userId,
        villageId,
        status: 'PENDING'
    });
};

const submitEventDeletionRequest = (userId, villageId, targetEventId) => {
    if (!targetEventId) throw new Error('Target event ID is required for deletion.');
    return historyRepository.createEventDeletionRequest({
        userId,
        villageId,
        targetEventId,
        status: 'PENDING'
    });
};


const getOverviewRequests = (actionType) =>
    historyRepository.getAllOverviewRequests(actionType);

const getEventRequests = (actionType) =>
    historyRepository.getAllEventRequests(actionType);

const getOverviewDeletionRequests = (status) => historyRepository.getAllOverviewDeletionRequests(status);
const getEventDeletionRequests = (status) => historyRepository.getAllEventDeletionRequests(status);

const approveOverviewRequest = (requestId) => {
    const req = historyRepository.getOverviewRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    saveVillageHistory(req.villageId, { overview: req.overview, source: req.source });

  return historyRepository.deleteOverviewRequest(requestId);
};

const rejectOverviewRequest = (requestId) => {
    const req = historyRepository.getOverviewRequestById(requestId);
    if (!req) throw new Error('Request not found');
   return historyRepository.deleteOverviewRequest(requestId);
};


const approveEventRequest = (requestId) => {
    const req = historyRepository.getEventRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    if (req.actionType === 'create') {
        addEventToVillage(req.villageId, {
            title: req.title,
            description: req.description,
            eventDate: req.eventDate,
            source: req.source
        });
    } else if (req.actionType === 'update') {
        modifyHistoricalEvent(req.targetEventId, {
            title: req.title,
            description: req.description,
            eventDate: req.eventDate,
            source: req.source
        });
    }

   return historyRepository.deleteEventRequest(requestId);
};

const rejectEventRequest = (requestId) => {
    const req = historyRepository.getEventRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');
    return historyRepository.deleteEventRequest(requestId);
};

const approveOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    removeVillageHistory(req.villageId);
    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const rejectOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const approveEventDeletionRequest = (requestId) => {
    const req = historyRepository.getEventDeletionRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    removeHistoricalEvent(req.targetEventId);
    return historyRepository.deleteEventDeletionRequest(requestId);
};

const rejectEventDeletionRequest = (requestId) => {
    const req = historyRepository.getEventDeletionRequestById(requestId);
    if (!req) throw new Error('Request not found');
    if (req.status !== 'PENDING') throw new Error('Request already processed');

    return historyRepository.deleteEventDeletionRequest(requestId);
};


module.exports = {
    getHistoryByVillage,
    saveVillageHistory,
    removeVillageHistory,
    addEventToVillage,
    modifyHistoricalEvent,
    removeHistoricalEvent,
    submitOverviewRequest,
    submitEventRequest,
    submitOverviewDeletionRequest,
    submitEventDeletionRequest,
    getOverviewRequests,
    getEventRequests,
    getOverviewDeletionRequests,
    getEventDeletionRequests,
    approveOverviewRequest,
    rejectOverviewRequest,
    approveEventRequest,
    rejectEventRequest,
    approveOverviewDeletionRequest,
    rejectOverviewDeletionRequest,
    approveEventDeletionRequest,
    rejectEventDeletionRequest,
};