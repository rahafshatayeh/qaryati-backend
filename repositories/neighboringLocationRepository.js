const { eq } = require('drizzle-orm');
const { db } = require('../db');
const {
    neighboringLocations,
    neighboringLocationHistory,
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

const logHistoryEntry = (tx, entry) => {
    tx.insert(neighboringLocationHistory)
        .values({
            action: entry.action,
            villageId: entry.villageId,
            neighboringLocationId: entry.neighboringLocationId ?? null,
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

const logNeighborChange = (
    tx,
    { action, villageId, neighboringLocationId, requestedData, previousData, adminId }
) => {
    logHistoryEntry(tx, {
        action,
        villageId,
        neighboringLocationId,
        decision: 'approved',
        requestedData,
        previousData,
        requestedBy: adminId,
        reviewedBy: adminId,
        reviewNote: 'Direct admin change',
    });
};

const createNeighboringLocation = (locationData, adminId) => {
    return db.transaction((tx) => {
        const created = tx.insert(neighboringLocations).values(locationData).returning().get();

        logNeighborChange(tx, {
            action: 'create',
            villageId: created.villageId,
            neighboringLocationId: created.id,
            requestedData: locationData,
            adminId,
        });

        return created;
    });
};

const updateNeighboringLocationById = (id, locationData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx
            .select()
            .from(neighboringLocations)
            .where(eq(neighboringLocations.id, id))
            .get();
        if (!previous) return undefined;

        const updated = tx
            .update(neighboringLocations)
            .set({ ...locationData, updatedAt: new Date() })
            .where(eq(neighboringLocations.id, id))
            .returning()
            .get();

        logNeighborChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            neighboringLocationId: id,
            requestedData: locationData,
            previousData: previous,
            adminId,
        });

        return updated;
    });
};

const deleteNeighboringLocationById = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx
            .select()
            .from(neighboringLocations)
            .where(eq(neighboringLocations.id, id))
            .get();
        if (!previous) return undefined;

        tx.delete(neighboringLocations).where(eq(neighboringLocations.id, id)).run();

        logNeighborChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            neighboringLocationId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = {
    getNeighboringLocationsByVillageId,
    getNeighboringLocationById,
    logHistoryEntry,
    createNeighboringLocation,
    updateNeighboringLocationById,
    deleteNeighboringLocationById,
};