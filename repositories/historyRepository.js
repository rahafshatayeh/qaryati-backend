const { eq, and } = require('drizzle-orm');
const { db } = require('../db');
const {
    villageHistory,
    villageOverviewRequests,
    villageOverviewDeletionRequests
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

const getOverviewRequestById = (id) => {
    return db.select().from(villageOverviewRequests).where(eq(villageOverviewRequests.id, id)).get();
};

const updateOverviewRequestStatus = (id, status) => {
    return db.update(villageOverviewRequests).set({ status }).where(eq(villageOverviewRequests.id, id)).returning().get();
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

const getAllOverviewDeletionRequests = () => {
    return db
        .select()
        .from(villageOverviewDeletionRequests)
        .where(eq(villageOverviewDeletionRequests.status, 'PENDING'))
        .all();
};

const deleteOverviewRequest = (id) =>
    db.delete(villageOverviewRequests)
        .where(eq(villageOverviewRequests.id, id))
        .returning()
        .get();

const deleteOverviewDeletionRequest = (id) =>
    db.delete(villageOverviewDeletionRequests)
        .where(eq(villageOverviewDeletionRequests.id, id))
        .returning()
        .get();

module.exports = {
    getVillageHistoryByVillageId,
    createVillageHistory,
    updateVillageHistory,
    deleteVillageHistory,
    createOverviewRequest,
    getAllOverviewRequests,
    getOverviewRequestById,
    updateOverviewRequestStatus,
    createOverviewDeletionRequest,
    getOverviewDeletionRequestById,
    updateOverviewDeletionRequestStatus,
    getAllOverviewDeletionRequests,
    deleteOverviewRequest,
    deleteOverviewDeletionRequest,
};