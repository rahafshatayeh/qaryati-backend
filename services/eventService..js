const eventRepository = require('../repositories/eventRepository');
const { Errors } = require('../utils/AppError');

const getEventsByVillage = (villageId) => {
    return eventRepository.getHistoricalEventsByVillageId(villageId) || [];
};

const addEventToVillage = (villageId, eventData) => {
    return eventRepository.createHistoricalEvent({ villageId, ...eventData });
};

const modifyHistoricalEvent = (eventId, eventData) => {
    return eventRepository.updateHistoricalEvent(eventId, eventData);
};

const removeHistoricalEvent = (eventId) => {
    return eventRepository.deleteHistoricalEvent(eventId);
};

const submitEventRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw Errors.invalidActionType();
    }
    if (data.actionType === 'update' && !data.targetEventId) {
        throw Errors.targetEventIdRequiredForUpdate();
    }

    return eventRepository.createEventRequest({
        userId,
        villageId,
        actionType: data.actionType,
        targetEventId: data.actionType === 'update' ? data.targetEventId : null,
        title: data.title,
        description: data.description,
        eventDate: data.eventDate,
        source: data.source,
        status: 'PENDING'
    });
};

const submitEventDeletionRequest = (userId, villageId, targetEventId) => {
    if (!targetEventId) throw Errors.targetEventIdRequiredForDeletion();
    return eventRepository.createEventDeletionRequest({
        userId,
        villageId,
        targetEventId,
        status: 'PENDING'
    });
};

const getEventRequests = (actionType) =>
    eventRepository.getAllEventRequests(actionType);

const getEventDeletionRequests = () => eventRepository.getAllEventDeletionRequests();

const approveEventRequest = (requestId) => {
    const req = eventRepository.getEventRequestById(requestId);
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
    eventRepository.updateEventRequestStatus(requestId, 'APPROVED');
    return eventRepository.deleteEventRequest(requestId);
};

const rejectEventRequest = (requestId) => {
    const req = eventRepository.getEventRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    eventRepository.updateEventRequestStatus(requestId, 'REJECTED');
    return eventRepository.deleteEventRequest(requestId);
};

const approveEventDeletionRequest = (requestId) => {
    const req = eventRepository.getEventDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    removeHistoricalEvent(req.targetEventId);
    eventRepository.updateEventDeletionRequestStatus(requestId, 'APPROVED');
    return eventRepository.deleteEventDeletionRequest(requestId);
};

const rejectEventDeletionRequest = (requestId) => {
    const req = eventRepository.getEventDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    eventRepository.updateEventDeletionRequestStatus(requestId, 'REJECTED');
    return eventRepository.deleteEventDeletionRequest(requestId);
};

const adminCreateHistoricalEvent = (villageId, data) => {
    return addEventToVillage(villageId, data);
};

const adminUpdateHistoricalEvent = (eventId, data) => {
    const event = eventRepository.getHistoricalEventById(eventId);
    if (!event) throw Errors.requestNotFound();
    return modifyHistoricalEvent(eventId, data);
};

const adminDeleteHistoricalEvent = (eventId) => {
    const event = eventRepository.getHistoricalEventById(eventId);
    if (!event) throw Errors.requestNotFound();
    return removeHistoricalEvent(eventId);
};

module.exports = {
    getEventsByVillage,
    addEventToVillage,
    modifyHistoricalEvent,
    removeHistoricalEvent,
    submitEventRequest,
    submitEventDeletionRequest,
    getEventRequests,
    getEventDeletionRequests,
    approveEventRequest,
    rejectEventRequest,
    approveEventDeletionRequest,
    rejectEventDeletionRequest,
    adminCreateHistoricalEvent,
    adminUpdateHistoricalEvent,
    adminDeleteHistoricalEvent,
};