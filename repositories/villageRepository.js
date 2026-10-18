const { eq, like, or, and, asc, desc, count, inArray } = require('drizzle-orm');
const { db } = require('../db');
const { villages, villageNames, villageRequestHistory } = require('../db/schema');

const buildConditions = ({ search, governorate, municipality }) => {
    const conditions = [];

    if (search) {
        const pattern = `%${search}%`;

        const matchingNames = db
            .select({ id: villageNames.villageId })
            .from(villageNames)
            .where(like(villageNames.name, pattern));

        conditions.push(
            or(
                like(villages.currentName, pattern),
                like(villages.englishName, pattern),
                inArray(villages.id, matchingNames)
            )
        );
    }

    if (governorate) conditions.push(eq(villages.governorate, governorate));
    if (municipality) conditions.push(eq(villages.municipality, municipality));

    return conditions.length ? and(...conditions) : undefined;
};

const getAllVillages = ({ limit, offset, sortBy, order, ...filters }) => {
    const sortColumn = villages[sortBy];
    const sortOrder = order === 'desc' ? desc : asc;

    return db
        .select()
        .from(villages)
        .where(buildConditions(filters))
        .orderBy(sortOrder(sortColumn))
        .limit(limit)
        .offset(offset)
        .all();
};

const countVillages = (filters) => {
    const row = db
        .select({ total: count() })
        .from(villages)
        .where(buildConditions(filters))
        .get();

    return row.total;
};

const getVillageById = (id) => {
    return db.select().from(villages).where(eq(villages.id, id)).get();
};

const logDirectChange = (tx, { action, villageId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(villageRequestHistory)
        .values({
            action,
            villageId,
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

const createVillage = (villageData, adminId) => {
    return db.transaction((tx) => {
        const village = tx.insert(villages).values(villageData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: village.id,
            requestedData: villageData,
            adminId,
        });

        return village;
    });
};

const updateVillage = (id, villageData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villages).where(eq(villages.id, id)).get();
        if (!previous) return undefined;

        const village = tx
            .update(villages)
            .set({ ...villageData, updatedAt: new Date() })
            .where(eq(villages.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: id,
            requestedData: villageData,
            previousData: previous,
            adminId,
        });

        return village;
    });
};

const deleteVillage = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(villages).where(eq(villages.id, id)).get();
        if (!previous) return undefined;

        tx.delete(villages).where(eq(villages.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = {
    getAllVillages,
    countVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};