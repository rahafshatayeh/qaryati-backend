const { eq, like, asc, desc } = require('drizzle-orm');
const { db } = require('../db');
const { villages } = require('../db/schema');

const getAllVillages = ({ limit, offset, search, sortBy, order }) => {
    let query = db.select().from(villages);

    if (search) {
        query = query.where(like(villages.currentName, `%${search}%`));
    }

    const sortOrder = order === 'desc' ? desc : asc;
    const sortColumn = villages[sortBy];

    return query.orderBy(sortOrder(sortColumn)).limit(limit).offset(offset).all();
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