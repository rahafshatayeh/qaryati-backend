const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    villageLocations,
    villageLocationRequests,
} = require('../db/villageLocations.schema');
const { logHistoryEntry } = require('./villageLocationRepository');

const LOCATION_FIELDS = [
    'latitude',
    'longitude',
    'coordinatesSource',
    'locationSummary',
    'terrain',
    'accessDescription',
    'elevationMeters',
    'landAreaDunums',
    'measurementsSource',
];

const extractRequestedData = (request) =>
    Object.fromEntries(LOCATION_FIELDS.map((field) => [field, request[field]]));

const createRequest = (requestData) => {
    return db.insert(villageLocationRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(villageLocationRequests)
        .where(eq(villageLocationRequests.requestedBy, userId))
        .orderBy(desc(villageLocationRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db
        .select()
        .from(villageLocationRequests)
        .orderBy(desc(villageLocationRequests.createdAt))
        .all();
};

const getRequestById = (id) => {
    return db
        .select()
        .from(villageLocationRequests)
        .where(eq(villageLocationRequests.id, id))
        .get();
};

const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = tx
            .select()
            .from(villageLocations)
            .where(eq(villageLocations.villageId, request.villageId))
            .get();

        if (decision === 'approved') {
            const data = Object.fromEntries(
                Object.entries(extractRequestedData(request)).filter(([, value]) => value !== null)
            );

            if (request.action === 'create') {
                tx.insert(villageLocations)
                    .values({ ...data, villageId: request.villageId })
                    .run();
            } else if (request.action === 'update') {
                tx.update(villageLocations)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(villageLocations.villageId, request.villageId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(villageLocations)
                    .where(eq(villageLocations.villageId, request.villageId))
                    .run();
            }
        }

        logHistoryEntry(tx, {
            action: request.action,
            villageId: request.villageId,
            decision,
            requestedData: request.action === 'delete' ? null : extractRequestedData(request),
            previousData: previous ?? null,
            requestedBy: request.requestedBy,
            requestedAt: request.createdAt,
            reviewedBy: adminId,
            reviewNote,
        });

        tx.delete(villageLocationRequests)
            .where(eq(villageLocationRequests.id, request.id))
            .run();

        return { decision, villageId: request.villageId };
    });
};

module.exports = {
    LOCATION_FIELDS,
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};