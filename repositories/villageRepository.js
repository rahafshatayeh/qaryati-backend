const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { villages } = require('../db/schema');

const getAllVillages = () => {
    return db.select().from(villages).all();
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