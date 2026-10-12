const { eq, like, asc, desc, and } = require('drizzle-orm');
const { db } = require('../db');
const { villages } = require('../db/schema');



const getAllVillages = ({
                            limit,
                            offset,
                            search,
                            sortBy,
                            order,
                            governorate,
                            municipality,
                        }) => {
    let query = db.select().from(villages).$dynamic();

    const conditions = [];

    if (search) {
        conditions.push(like(villages.currentName, `%${search}%`));
    }

    if (governorate) {
        conditions.push(eq(villages.governorate, governorate));
    }

    if (municipality) {
        conditions.push(eq(villages.municipality, municipality));
    }

    if (conditions.length > 0) {
        query = query.where(and(...conditions));
    }

    const sortColumn = villages[sortBy];
    const sortOrder = order === 'desc' ? desc : asc;

    return query
        .orderBy(sortOrder(sortColumn))
        .limit(limit)
        .offset(offset)
        .all();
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
        .set(villageData)
        .where(eq(villages.id, id))
        .returning()
        .get();
};

const deleteVillage = (id) => {
    return db.delete(villages).where(eq(villages.id, id)).returning().get();
};

module.exports = {
    getAllVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};