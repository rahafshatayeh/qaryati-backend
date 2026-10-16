const { db } = require('../db');
const { eq } = require('drizzle-orm');
const {villageLocations} = require('../db/villageLocations.schema');

const getVillageLocationByVillageId = (villageId) => {
    return db.select().from(villageLocations).where(eq(villageLocations.villageId, villageId)).get();
};

const getVillageLatitudeByVillageId = (villageId) => {
    return db.select({ latitude: villageLocations.latitude })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};
const getVillageLongitudeByVillageId = (villageId) => {
    return db.select({ longitude: villageLocations.longitude })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};
const getVillageLocationSummaryByVillageId = (villageId) => {
    
return db.select({ locationSummary: villageLocations.locationSummary })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();

};

const getVillageCoordinatesByVillageId= (villageId) => {
    return db.select({ latitude: villageLocations.latitude, longitude: villageLocations.longitude })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};

const getVillageTerrainByVillageId = (villageId) => {
    return db.select({ terrain: villageLocations.terrain })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};
const getVillageAccessDescriptionByVillageId = (villageId) => {
    return db.select({ accessDescription: villageLocations.accessDescription })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};
const getVillageMeasurementsByVillageId= (villageId) => {
    return db.select({ elevationMeters: villageLocations.elevationMeters, landAreaDunums: villageLocations.landAreaDunums })
        .from(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .get();
};

const createVillageLocation= (locationData) => {
    return db.insert(villageLocations).values(locationData).returning().get();
};
const updateVillageLocationByVillageId= (villageId, locationData) => {
    return db.update(villageLocations).set({ ...locationData, updatedAt: new Date() }).where(eq(villageLocations.villageId, villageId)).returning().get();
};
const deleteVillageLocationByVillageId = (villageId) => {
    return db.delete(villageLocations)
        .where(eq(villageLocations.villageId, villageId))
        .returning()
        .get();
};


module.exports = {
    getVillageLocationByVillageId,
    getVillageLatitudeByVillageId,
    getVillageLongitudeByVillageId,
    getVillageLocationSummaryByVillageId,
    getVillageCoordinatesByVillageId,
    getVillageTerrainByVillageId,
    getVillageAccessDescriptionByVillageId,
    getVillageMeasurementsByVillageId,
    createVillageLocation,
    updateVillageLocationByVillageId,
    deleteVillageLocationByVillageId
};




