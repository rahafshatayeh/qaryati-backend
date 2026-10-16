const { eq, and } = require('drizzle-orm');
const { db } = require('../db');
const { crops, villageCrops } = require('../db/villageAgriculture.schema');

const getAllCrops = () => {
    return db.select().from(crops).all();
};

const getCropById = (cropId) => {
    return db
        .select()
        .from(crops)
        .where(eq(crops.id, cropId))
        .get();
};

const getCropByName = (name) => {
    return db
        .select()
        .from(crops)
        .where(eq(crops.name, name))
        .get();
};

const createCrop = (data) => {
    return db
        .insert(crops)
        .values(data)
        .returning()
        .get();
};

const getCropsByVillageId = (villageId) => {
    return db
        .select({
            id: crops.id,
            name: crops.name,
        })
        .from(villageCrops)
        .innerJoin(crops, eq(villageCrops.cropId, crops.id))
        .where(eq(villageCrops.villageId, villageId))
        .all();
};

const addCropToVillage = (villageId, cropId) => {
    return db
        .insert(villageCrops)
        .values({
            villageId,
            cropId,
        })
        .returning()
        .get();
};

const removeCropFromVillage = (villageId, cropId) => {
    return db
        .delete(villageCrops)
        .where(
            and(
                eq(villageCrops.villageId, villageId),
                eq(villageCrops.cropId, cropId)
            )
        )
        .returning()
        .get();
};

const getVillageCrop = (villageId, cropId) => {
    return db
        .select()
        .from(villageCrops)
        .where(
            and(
                eq(villageCrops.villageId, villageId),
                eq(villageCrops.cropId, cropId)
            )
        )
        .get();
};

module.exports = {
    getAllCrops,
    getCropById,
    getCropByName,
    createCrop,
    getCropsByVillageId,
    addCropToVillage,
    removeCropFromVillage,
    getVillageCrop,
};