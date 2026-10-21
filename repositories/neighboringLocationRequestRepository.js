const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    neighboringLocations,
    neighboringLocationRequests,
} = require('../db/villageLocations.schema');
const { logHistoryEntry } = require('./neighboringLocationRepository');

const NEIGHBOR_FIELDS = ['neighborName', 'neighborType', 'direction', 'distanceKm', 'sourceInfo'];

const extractRequestedData = (request) =>
    Object.fromEntries(NEIGHBOR_FIELDS.map((field) => [field, request[field]]));

const createRequest = (requestData) => {
    return db.insert(neighboringLocationRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(neighboringLocationRequests)
        .where(eq(neighboringLocationRequests.requestedBy, userId))
        .orderBy(desc(neighboringLocationRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db
        .select()
        .from(neighboringLocationRequests)
        .orderBy(desc(neighboringLocationRequests.createdAt))
        .all();
};

const getRequestById = (id) => {
    return db
        .select()
        .from(neighboringLocationRequests)
        .where(eq(neighboringLocationRequests.id, id))
        .get();
};

const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.neighboringLocationId
            ? tx
                  .select()
                  .from(neighboringLocations)
                  .where(eq(neighboringLocations.id, request.neighboringLocationId))
                  .get()
            : undefined;

        let resultNeighborId = request.neighboringLocationId;

        if (decision === 'approved') {
            const data = Object.fromEntries(
                Object.entries(extractRequestedData(request)).filter(([, value]) => value !== null)
            );

            if (request.action === 'create') {
                resultNeighborId = tx
                    .insert(neighboringLocations)
                    .values({ ...data, villageId: request.villageId })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(neighboringLocations)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(neighboringLocations.id, request.neighboringLocationId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(neighboringLocations)
                    .where(eq(neighboringLocations.id, request.neighboringLocationId))
                    .run();
            }
        }

        logHistoryEntry(tx, {
            action: request.action,
            villageId: request.villageId,
            neighboringLocationId: resultNeighborId,
            decision,
            requestedData: request.action === 'delete' ? null : extractRequestedData(request),
            previousData: previous ?? null,
            requestedBy: request.requestedBy,
            requestedAt: request.createdAt,
            reviewedBy: adminId,
            reviewNote,
        });

        tx.delete(neighboringLocationRequests)
            .where(eq(neighboringLocationRequests.id, request.id))
            .run();

        return { decision, villageId: request.villageId, neighboringLocationId: resultNeighborId };
    });
};

module.exports = {
    NEIGHBOR_FIELDS,
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};