
const { eq } = require('drizzle-orm');
const { db } = require('../db');
const {
    neighboringLocations
} = require('../db/villageLocations.schema');

const getNeighboringLocationsByVillageId = (villageId) => {
    return db.select()
        .from(neighboringLocations)
        .where(eq(neighboringLocations.villageId, villageId))
        .all();
};

const getNeighboringLocationById = (id) => {
    return db.select()
        .from(neighboringLocations)
        .where(eq(neighboringLocations.id, id))
        .get();
};

const createNeighboringLocation = (locationData) => {
    return db.insert(neighboringLocations)
        .values(locationData)
        .returning()
        .get();
};

const updateNeighboringLocationById = (id, locationData) => {
    return db.update(neighboringLocations)
        .set({ ...locationData, updatedAt: new Date() })
        .where(eq(neighboringLocations.id, id))
        .returning()
        .get();
};

const deleteNeighboringLocationById = (id) => {
    return db.delete(neighboringLocations)
        .where(eq(neighboringLocations.id, id))
        .returning()
        .get();
};

module.exports = {
    getNeighboringLocationsByVillageId,
    getNeighboringLocationById,
    createNeighboringLocation,
    updateNeighboringLocationById,
    deleteNeighboringLocationById
};
