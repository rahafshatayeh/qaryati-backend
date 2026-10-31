const { db } = require('../db');
const { eq, sql } = require('drizzle-orm');
const { villageLocations, villageLocationHistory } = require('../db/villageLocations.schema');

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
const logHistoryEntry = (tx, entry) => {
    tx.insert(villageLocationHistory)
        .values({
            action: entry.action,
            villageId: entry.villageId,
            decision: entry.decision,
            requestedData: entry.requestedData ?? null,
            previousData: entry.previousData ?? null,
            requestedBy: entry.requestedBy,
            requestedAt: entry.requestedAt ?? new Date(),
            reviewedBy: entry.reviewedBy,
            reviewNote: entry.reviewNote ?? null,
        })
        .run();
};
const logLocationChange = (tx, { action, villageId, requestedData, previousData, adminId }) => {
    logHistoryEntry(tx, {
        action,
        villageId,
        decision: 'approved',
        requestedData,
        previousData,
        requestedBy: adminId,
        reviewedBy: adminId,
        reviewNote: 'Direct admin change',
    });
};

const createVillageLocation = (locationData, adminId) => {
    return db.transaction((tx) => {
        const created = tx.insert(villageLocations).values(locationData).returning().get();

        logLocationChange(tx, {
            action: 'create',
            villageId: created.villageId,
            requestedData: locationData,
            adminId,
        });

        return created;
    });
};

const updateVillageLocationByVillageId = (villageId, locationData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx
            .select()
            .from(villageLocations)
            .where(eq(villageLocations.villageId, villageId))
            .get();
        if (!previous) return undefined;

        const updated = tx
            .update(villageLocations)
            .set({ ...locationData, updatedAt: new Date() })
            .where(eq(villageLocations.villageId, villageId))
            .returning()
            .get();

        logLocationChange(tx, {
            action: 'update',
            villageId,
            requestedData: locationData,
            previousData: previous,
            adminId,
        });

        return updated;
    });
};

const deleteVillageLocationByVillageId = (villageId, adminId) => {
    return db.transaction((tx) => {
        const previous = tx
            .select()
            .from(villageLocations)
            .where(eq(villageLocations.villageId, villageId))
            .get();
        if (!previous) return undefined;

        tx.delete(villageLocations).where(eq(villageLocations.villageId, villageId)).run();

        logLocationChange(tx, {
            action: 'delete',
            villageId,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

const EARTH_RADIUS_KM = 6371;
const KM_PER_DEGREE_LAT = 111.32;

const findNearbyVillageLocations = ({ lat, lng, radiusKm, limit, offset }) => {
    const latDelta = radiusKm / KM_PER_DEGREE_LAT;
    const cosLat = Math.max(Math.cos((lat * Math.PI) / 180), 0.01);
    const lngDelta = radiusKm / (KM_PER_DEGREE_LAT * cosLat);

    return db.all(sql`
        SELECT * FROM (
            SELECT
                vl.village_id          AS villageId,
                vl.latitude            AS latitude,
                vl.longitude           AS longitude,
                vl.location_summary    AS locationSummary,
                vl.coordinates_source  AS coordinatesSource,
                ${EARTH_RADIUS_KM} * 2 * asin(sqrt(
                    pow(sin(radians(vl.latitude - ${lat}) / 2), 2) +
                    cos(radians(${lat})) * cos(radians(vl.latitude)) *
                    pow(sin(radians(vl.longitude - ${lng}) / 2), 2)
                )) AS distanceKm
            FROM village_locations vl
            WHERE vl.latitude  BETWEEN ${lat - latDelta} AND ${lat + latDelta}
              AND vl.longitude BETWEEN ${lng - lngDelta} AND ${lng + lngDelta}
        )
        WHERE distanceKm <= ${radiusKm}
        ORDER BY distanceKm ASC
        LIMIT ${limit} OFFSET ${offset}
    `);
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
    deleteVillageLocationByVillageId,
    logHistoryEntry,
    logLocationChange,
    findNearbyVillageLocations
};




