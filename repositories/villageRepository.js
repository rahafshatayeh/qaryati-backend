const { eq, like, or, and, asc, desc, count, inArray } = require('drizzle-orm');
const { db } = require('../db');
const { villages, villageNames } = require('../db/schema');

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

const createVillage = (villageData) => {
    return db.insert(villages).values(villageData).returning().get();
};

const updateVillage = (id, villageData) => {
    return db
        .update(villages)
        .set({ ...villageData, updatedAt: new Date() })
        .where(eq(villages.id, id))
        .returning()
        .get();
};

const deleteVillage = (id) => {
    return db.delete(villages).where(eq(villages.id, id)).returning().get();
};

module.exports = {
    getAllVillages,
    countVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};