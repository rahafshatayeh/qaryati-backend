const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { villageHistories, villageHistoryRequestHistory } = require('../db/HistoryAndHeritage.schema');

const getByVillageId = (villageId) => {
    return db.select().from(villageHistories).where(eq(villageHistories.villageId, villageId)).get();
};

const logDirectChange = (tx, { action, villageId, villageHistoryId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(villageHistoryRequestHistory)
        .values({
            action,
            villageId,
            villageHistoryId,
            decision: 'approved',
            requestedData: requestedData ?? null,
            previousData: previousData ?? null,
            requestedBy: adminId,
            requestedAt: now,
            reviewedBy: adminId,
            reviewNote: 'Direct admin change',
            reviewedAt: now,
        })
        .run();
};

const createHistory = (historyData, adminId) => {
    return db.transaction((tx) => {
        const history = tx.insert(villageHistories).values(historyData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: history.villageId,
            villageHistoryId: history.id,
            requestedData: { overview: history.overview, source: history.source },
            adminId,
        });

        return history;
    });
};

const updateHistory = (id, historyData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villageHistories).where(eq(villageHistories.id, id)).get();
        if (!previous) return undefined;

        const history = tx
            .update(villageHistories)
            .set({ ...historyData, updatedAt: new Date() })
            .where(eq(villageHistories.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            villageHistoryId: id,
            requestedData: historyData,
            previousData: previous,
            adminId,
        });

        return history;
    });
};

const deleteHistory = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villageHistories).where(eq(villageHistories.id, id)).get();
        if (!previous) return undefined;

        tx.delete(villageHistories).where(eq(villageHistories.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            villageHistoryId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = { getByVillageId, createHistory, updateHistory, deleteHistory };
