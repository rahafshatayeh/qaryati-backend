const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    heritageSites,
    heritageSiteRequests,
    heritageSiteRequestHistory,
} = require('../db/HistoryAndHeritage.schema');

const createRequest = (requestData) => {
    return db.insert(heritageSiteRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(heritageSiteRequests)
        .where(eq(heritageSiteRequests.requestedBy, userId))
        .orderBy(desc(heritageSiteRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(heritageSiteRequests).orderBy(desc(heritageSiteRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(heritageSiteRequests).where(eq(heritageSiteRequests.id, id)).get();
};

const extractRequestedData = (request) => ({
    name: request.name,
    description: request.description,
    type: request.type,
    source: request.source,
});

// Everything in one transaction: apply the change + write history + delete the pending request
const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.heritageSiteId
            ? tx.select().from(heritageSites).where(eq(heritageSites.id, request.heritageSiteId)).get()
            : undefined;

        let resultSiteId = request.heritageSiteId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultSiteId = tx
                    .insert(heritageSites)
                    .values({ villageId: request.villageId, ...data })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(heritageSites)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(heritageSites.id, request.heritageSiteId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(heritageSites).where(eq(heritageSites.id, request.heritageSiteId)).run();
            }
        }

        tx.insert(heritageSiteRequestHistory)
            .values({
                action: request.action,
                villageId: request.villageId,
                heritageSiteId: resultSiteId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(heritageSiteRequests).where(eq(heritageSiteRequests.id, request.id)).run();

        return { decision, heritageSiteId: resultSiteId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};