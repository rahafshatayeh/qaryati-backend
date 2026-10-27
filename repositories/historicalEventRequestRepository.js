const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    historicalEvents,
    historicalEventRequests,
    historicalEventRequestHistory,
} = require('../db/HistoryAndHeritage.schema');

const createRequest = (requestData) => {
    return db.insert(historicalEventRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(historicalEventRequests)
        .where(eq(historicalEventRequests.requestedBy, userId))
        .orderBy(desc(historicalEventRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(historicalEventRequests).orderBy(desc(historicalEventRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(historicalEventRequests).where(eq(historicalEventRequests.id, id)).get();
};

const extractRequestedData = (request) => ({
    title: request.title,
    description: request.description,
    eventYear: request.eventYear,
    source: request.source,
});

const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.historicalEventId
            ? tx.select().from(historicalEvents).where(eq(historicalEvents.id, request.historicalEventId)).get()
            : undefined;

        let resultEventId = request.historicalEventId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultEventId = tx
                    .insert(historicalEvents)
                    .values({ villageId: request.villageId, ...data })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(historicalEvents)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(historicalEvents.id, request.historicalEventId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(historicalEvents).where(eq(historicalEvents.id, request.historicalEventId)).run();
            }
        }

        tx.insert(historicalEventRequestHistory)
            .values({
                action: request.action,
                villageId: request.villageId,
                historicalEventId: resultEventId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(historicalEventRequests).where(eq(historicalEventRequests.id, request.id)).run();

        return { decision, historicalEventId: resultEventId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};
