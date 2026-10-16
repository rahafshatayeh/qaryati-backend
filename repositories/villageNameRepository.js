
const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { villageNames } = require('../db/schema');

const getNamesByVillageId = (villageId) => {
    return db
        .select()
        .from(villageNames)
        .where(eq(villageNames.villageId, villageId))
        .all();
};

const getVillageNameById = (id) => {
    return db
        .select()
        .from(villageNames)
        .where(eq(villageNames.id, id))
        .get();
};

const createVillageName = (nameData) => {
    return db
        .insert(villageNames)
        .values(nameData)
        .returning()
        .get();
};

const updateVillageName = (id, nameData) => {
    return db
        .update(villageNames)
        .set({
            ...nameData,
            updatedAt: new Date(),
        })
        .where(eq(villageNames.id, id))
        .returning()
        .get();
};

const deleteVillageName = (id) => {
    return db
        .delete(villageNames)
        .where(eq(villageNames.id, id))
        .returning()
        .get();
};

module.exports = {
    getNamesByVillageId,
    getVillageNameById,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};
