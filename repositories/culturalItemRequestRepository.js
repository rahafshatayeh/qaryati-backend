const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    culturalItems,
    culturalItemRequests,
    culturalItemRequestHistory,
} = require('../db/HistoryAndHeritage.schema');

const createRequest = (requestData) => {
    return db.insert(culturalItemRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(culturalItemRequests)
        .where(eq(culturalItemRequests.requestedBy, userId))
        .orderBy(desc(culturalItemRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(culturalItemRequests).orderBy(desc(culturalItemRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(culturalItemRequests).where(eq(culturalItemRequests.id, id)).get();
};

const extractRequestedData = (request) => ({
    name: request.name,
    description: request.description,
    category: request.category,
    source: request.source,
});

const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.culturalItemId
            ? tx.select().from(culturalItems).where(eq(culturalItems.id, request.culturalItemId)).get()
            : undefined;

        let resultItemId = request.culturalItemId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultItemId = tx
                    .insert(culturalItems)
                    .values({ villageId: request.villageId, ...data })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(culturalItems)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(culturalItems.id, request.culturalItemId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(culturalItems).where(eq(culturalItems.id, request.culturalItemId)).run();
            }
        }

        tx.insert(culturalItemRequestHistory)
            .values({
                action: request.action,
                villageId: request.villageId,
                culturalItemId: resultItemId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(culturalItemRequests).where(eq(culturalItemRequests.id, request.id)).run();

        return { decision, culturalItemId: resultItemId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};
