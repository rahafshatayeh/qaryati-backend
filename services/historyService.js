const historyRepository = require('../repositories/historyRepository');
const landmarkRepository = require('../repositories/landmarkRepository');
const { Errors } = require('../utils/AppError');

const getHistoryByVillage = (villageId) => {
    const history = historyRepository.getVillageHistoryByVillageId(villageId);
    const events = historyRepository.getHistoricalEventsByVillageId(villageId);
    const landmarks = landmarkRepository.getAllLandmarksByVillageId(villageId);
    return {
        history: history || null,
        events: events || [],
        landmarks: landmarks || []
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
        throw Errors.invalidActionType();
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
        throw Errors.invalidActionType();
    }
    if (data.actionType === 'update' && !data.targetEventId) {
        throw Errors.targetEventIdRequiredForUpdate();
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
    if (!targetEventId) throw Errors.targetEventIdRequiredForDeletion();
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
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    saveVillageHistory(req.villageId, { overview: req.overview, source: req.source });
    historyRepository.updateOverviewRequestStatus("Approve");
  return historyRepository.deleteOverviewRequest(requestId);
};

const rejectOverviewRequest = (requestId) => {
    const req = historyRepository.getOverviewRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    historyRepository.updateOverviewRequestStatus("Reject");
   return historyRepository.deleteOverviewRequest(requestId);
};


const approveEventRequest = (requestId) => {
    const req = historyRepository.getEventRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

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
    historyRepository.updateEventRequestStatus("Approve");
   return historyRepository.deleteEventRequest(requestId);
};

const rejectEventRequest = (requestId) => {
    const req = historyRepository.getEventRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    historyRepository.updateEventRequestStatus("Reject");
    return historyRepository.deleteEventRequest(requestId);
};

const approveOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    removeVillageHistory(req.villageId);
    historyRepository.updateOverviewDeletionRequestStatus("Approve");
    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const rejectOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    historyRepository.updateOverviewDeletionRequestStatus("Reject");

    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const approveEventDeletionRequest = (requestId) => {
    const req = historyRepository.getEventDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    removeHistoricalEvent(req.targetEventId);
    historyRepository.updateEventDeletionRequestStatus("Approve");
    return historyRepository.deleteEventDeletionRequest(requestId);
};

const rejectEventDeletionRequest = (requestId) => {
    const req = historyRepository.getEventDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    historyRepository.updateEventDeletionRequestStatus("Reject");
    return historyRepository.deleteEventDeletionRequest(requestId);
};


const adminSaveVillageHistory = (villageId, data) => {
    return saveVillageHistory(villageId, data);
};

const adminRemoveVillageHistory = (villageId) => {
    const history = historyRepository.getVillageHistoryByVillageId(villageId);
    if (!history) throw Errors.villageNotFound();
    return removeVillageHistory(villageId);
};

const adminCreateHistoricalEvent = (villageId, data) => {
    return addEventToVillage(villageId, data);
};

const adminUpdateHistoricalEvent = (eventId, data) => {
    const event = historyRepository.getHistoricalEventById(eventId);
    if (!event) throw Errors.requestNotFound();
    return modifyHistoricalEvent(eventId, data);
};

const adminDeleteHistoricalEvent = (eventId) => {
    const event = historyRepository.getHistoricalEventById(eventId);
    if (!event) throw Errors.requestNotFound();
    return removeHistoricalEvent(eventId);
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
    adminSaveVillageHistory,
    adminRemoveVillageHistory,
    adminCreateHistoricalEvent,
    adminUpdateHistoricalEvent,
    adminDeleteHistoricalEvent,
};