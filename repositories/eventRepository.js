const { eq, and, asc } = require('drizzle-orm');
const { db } = require('../db');
const {
    historicalEvents,
    historicalEventRequests,
    historicalEventDeletionRequests
} = require('../db/schema');

const getHistoricalEventsByVillageId = (villageId) => {
    return db.select().from(historicalEvents).where(eq(historicalEvents.villageId, villageId)).orderBy(asc(historicalEvents.dateYear)).all();
};

const getHistoricalEventById = (eventId) => {
    return db.select().from(historicalEvents).where(eq(historicalEvents.id, eventId)).get();
};

const createHistoricalEvent = (eventData) => {
    return db.insert(historicalEvents).values(eventData).returning().get();
};

const updateHistoricalEvent = (eventId, eventData) => {
    return db
        .update(historicalEvents)
        .set({ ...eventData, updatedAt: new Date() })
        .where(eq(historicalEvents.id, eventId))
        .returning()
        .get();
};

const deleteHistoricalEvent = (id) => {
    return db.delete(historicalEvents).where(eq(historicalEvents.id, id)).returning().get();
};

const createEventRequest = (data) => {
    return db.insert(historicalEventRequests).values(data).returning().get();
};

const getAllEventRequests = (actionType) => {
    const conditions = [eq(historicalEventRequests.status, 'PENDING')];

    if (actionType) {
        conditions.push(eq(historicalEventRequests.actionType, actionType));
    }

    return db
        .select()
        .from(historicalEventRequests)
        .where(and(...conditions))
        .all();
};

const getEventRequestById = (id) => {
    return db.select().from(historicalEventRequests).where(eq(historicalEventRequests.id, id)).get();
};

const updateEventRequestStatus = (id, status) => {
    return db.update(historicalEventRequests).set({ status }).where(eq(historicalEventRequests.id, id)).returning().get();
};

const createEventDeletionRequest = (data) => {
    return db.insert(historicalEventDeletionRequests).values(data).returning().get();
};

const getAllEventDeletionRequests = () => {
    return db
        .select()
        .from(historicalEventDeletionRequests)
        .where(eq(historicalEventDeletionRequests.status, 'PENDING'))
        .all();
};

const getEventDeletionRequestById = (id) => {
    return db.select().from(historicalEventDeletionRequests).where(eq(historicalEventDeletionRequests.id, id)).get();
};

const updateEventDeletionRequestStatus = (id, status) => {
    return db.update(historicalEventDeletionRequests).set({ status }).where(eq(historicalEventDeletionRequests.id, id)).returning().get();
};

const deleteEventRequest = (id) =>
    db.delete(historicalEventRequests)
        .where(eq(historicalEventRequests.id, id))
        .returning()
        .get();

const deleteEventDeletionRequest = (id) =>
    db.delete(historicalEventDeletionRequests)
        .where(eq(historicalEventDeletionRequests.id, id))
        .returning()
        .get();

module.exports = {
    getHistoricalEventsByVillageId,
    getHistoricalEventById,
    createHistoricalEvent,
    updateHistoricalEvent,
    deleteHistoricalEvent,
    createEventRequest,
    getAllEventRequests,
    getEventRequestById,
    updateEventRequestStatus,
    createEventDeletionRequest,
    getAllEventDeletionRequests,
    getEventDeletionRequestById,
    updateEventDeletionRequestStatus,
    deleteEventRequest,
    deleteEventDeletionRequest,
};