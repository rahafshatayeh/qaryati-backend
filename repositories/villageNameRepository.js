const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { villageNames, villageNameRequestHistory } = require('../db/schema');

const getNamesByVillageId = (villageId) => {
    return db.select().from(villageNames).where(eq(villageNames.villageId, villageId)).all();
};

const getVillageNameById = (id) => {
    return db.select().from(villageNames).where(eq(villageNames.id, id)).get();
};

const logDirectChange = (tx, { action, villageId, villageNameId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(villageNameRequestHistory)
        .values({
            action,
            villageId,
            villageNameId,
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

const createVillageName = (nameData, adminId) => {
    return db.transaction((tx) => {
        const name = tx.insert(villageNames).values(nameData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: name.villageId,
            villageNameId: name.id,
            requestedData: { name: nameData.name, type: nameData.type, source: nameData.source },
            adminId,
        });

        return name;
    });
};

const updateVillageName = (id, nameData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villageNames).where(eq(villageNames.id, id)).get();
        if (!previous) return undefined;

        const name = tx
            .update(villageNames)
            .set({ ...nameData, updatedAt: new Date() })
            .where(eq(villageNames.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            villageNameId: id,
            requestedData: nameData,
            previousData: previous,
            adminId,
        });

        return name;
    });
};

const deleteVillageName = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villageNames).where(eq(villageNames.id, id)).get();
        if (!previous) return undefined;

        tx.delete(villageNames).where(eq(villageNames.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            villageNameId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = {
    getNamesByVillageId,
    getVillageNameById,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};