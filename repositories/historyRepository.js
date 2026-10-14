const { eq, and } = require('drizzle-orm');
const { db } = require('../db');
const {
    villageHistory,
    historicalEvents,
    villageOverviewRequests,
    historicalEventRequests,
    villageOverviewDeletionRequests,
    historicalEventDeletionRequests
} = require('../db/schema');

const getVillageHistoryByVillageId = (villageId) => {
    return db.select().from(villageHistory).where(eq(villageHistory.villageId, villageId)).get();
};

const createVillageHistory = (historyData) => {
    return db.insert(villageHistory).values(historyData).returning().get();
};

const updateVillageHistory = (villageId, historyData) => {
    return db
        .update(villageHistory)
        .set({ ...historyData, updatedAt: new Date() })
        .where(eq(villageHistory.villageId, villageId))
        .returning()
        .get();
};

const deleteVillageHistory = (villageId) => {
    return db.delete(villageHistory).where(eq(villageHistory.villageId, villageId)).returning().get();
};

const getHistoricalEventsByVillageId = (villageId) => {
    return db.select().from(historicalEvents).where(eq(historicalEvents.villageId, villageId)).orderBy(asc(historicalEvents.dateYear)).all()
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

const createOverviewRequest = (data) => {
    return db.insert(villageOverviewRequests).values(data).returning().get();
};

const getAllOverviewRequests = (actionType) => {
    const conditions = [eq(villageOverviewRequests.status, 'PENDING')];

    if (actionType) {
        conditions.push(eq(villageOverviewRequests.actionType, actionType));
    }

    return db
        .select()
        .from(villageOverviewRequests)
        .where(and(...conditions))
        .all();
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

const getOverviewRequestById = (id) => {
    return db.select().from(villageOverviewRequests).where(eq(villageOverviewRequests.id, id)).get();
};

const updateOverviewRequestStatus = (id, status) => {
    return db.update(villageOverviewRequests).set({ status }).where(eq(villageOverviewRequests.id, id)).returning().get();
};

const createEventRequest = (data) => {
    return db.insert(historicalEventRequests).values(data).returning().get();
};


const getEventRequestById = (id) => {
    return db.select().from(historicalEventRequests).where(eq(historicalEventRequests.id, id)).get();
};

const updateEventRequestStatus = (id, status) => {
    return db.update(historicalEventRequests).set({ status }).where(eq(historicalEventRequests.id, id)).returning().get();
};

const getRequestsByActionType = (targetType, actionType) => {
    return db
        .select()
        .from(historicalEventRequests)
        .where(
            and(
                eq(historicalEventRequests.status, 'PENDING'),
                eq(historicalEventRequests.actionType, actionType)
            )
        )
        .all();
};

const createOverviewDeletionRequest = (data) => {
    return db.insert(villageOverviewDeletionRequests).values(data).returning().get();
};


const getOverviewDeletionRequestById = (id) => {
    return db.select().from(villageOverviewDeletionRequests).where(eq(villageOverviewDeletionRequests.id, id)).get();
};

const updateOverviewDeletionRequestStatus = (id, status) => {
    return db.update(villageOverviewDeletionRequests).set({ status }).where(eq(villageOverviewDeletionRequests.id, id)).returning().get();
};


const createEventDeletionRequest = (data) => {
    return db.insert(historicalEventDeletionRequests).values(data).returning().get();
};

const getAllOverviewDeletionRequests = () => {
    return db
        .select()
        .from(villageOverviewDeletionRequests)
        .where(eq(villageOverviewDeletionRequests.status, 'PENDING'))
        .all();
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

const deleteOverviewRequest = (id) =>
    db.delete(villageOverviewRequests)
        .where(eq(villageOverviewRequests.id, id))
        .returning()
        .get();

const deleteEventRequest = (id) =>
    db.delete(historicalEventRequests)
        .where(eq(historicalEventRequests.id, id))
        .returning()
        .get();

const deleteOverviewDeletionRequest = (id) =>
    db.delete(villageOverviewDeletionRequests)
        .where(eq(villageOverviewDeletionRequests.id, id))
        .returning()
        .get();

const deleteEventDeletionRequest = (id) =>
    db.delete(historicalEventDeletionRequests)
        .where(eq(historicalEventDeletionRequests.id, id))
        .returning()
        .get();


module.exports = {
    getVillageHistoryByVillageId,
    deleteOverviewRequest,
    deleteEventRequest,
    deleteOverviewDeletionRequest,
    deleteEventDeletionRequest,
    createVillageHistory,
    updateVillageHistory,
    deleteVillageHistory,
    getHistoricalEventsByVillageId,
    getHistoricalEventById,
    createHistoricalEvent,
    updateHistoricalEvent,
    deleteHistoricalEvent,
    createOverviewRequest,
    getAllOverviewRequests,
    getOverviewRequestById,
    updateOverviewRequestStatus,
    createEventRequest,
    getAllEventRequests,
    getEventRequestById,
    updateEventRequestStatus,
    getRequestsByActionType,
    createOverviewDeletionRequest,
    getAllOverviewDeletionRequests,
    getOverviewDeletionRequestById,
    updateOverviewDeletionRequestStatus,
    createEventDeletionRequest,
    getAllEventDeletionRequests,
    getEventDeletionRequestById,
    updateEventDeletionRequestStatus,
};