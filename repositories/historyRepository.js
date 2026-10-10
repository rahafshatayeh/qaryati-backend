const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { villageHistory, historicalEvents } = require('../db/schema');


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
    return db.select().from(historicalEvents).where(eq(historicalEvents.villageId, villageId)).all();
};

const getHistoricalEventById = (eventId) => {
    return db.select().from(historicalEvents).where(eq(historicalEvents.id, eventId)).get();
};

const createHistoricalEvent = (eventData) => {
    return db.insert(historicalEvents).values(eventData).returning().get();
};

const deleteHistoricalEvent = (id) => {
    return db.delete(historicalEvents).where(eq(historicalEvents.id, id)).returning().get();
};

const updateHistoricalEvent = (eventId, eventData) => {
    return db
        .update(historicalEvents)
        .set({ ...eventData, updatedAt: new Date() })
        .where(eq(historicalEvents.id, eventId))
        .returning()
        .get();
};

module.exports = {
    getVillageHistoryByVillageId,
    createVillageHistory,
    updateVillageHistory,
    getHistoricalEventsByVillageId,
    createHistoricalEvent,
    deleteHistoricalEvent,
    deleteVillageHistory,
    updateHistoricalEvent,
    getHistoricalEventById,
};