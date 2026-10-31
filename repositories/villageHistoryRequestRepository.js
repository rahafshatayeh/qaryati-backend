const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    villageHistories,
    villageHistoryRequests,
    villageHistoryRequestHistory,
} = require('../db/HistoryAndHeritage.schema');

const createRequest = (requestData) => {
    return db.insert(villageHistoryRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(villageHistoryRequests)
        .where(eq(villageHistoryRequests.requestedBy, userId))
        .orderBy(desc(villageHistoryRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(villageHistoryRequests).orderBy(desc(villageHistoryRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(villageHistoryRequests).where(eq(villageHistoryRequests.id, id)).get();
};

const extractRequestedData = (request) => ({
    overview: request.overview,
    source: request.source,
});

const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.villageHistoryId
            ? tx.select().from(villageHistories).where(eq(villageHistories.id, request.villageHistoryId)).get()
            : undefined;

        let resultHistoryId = request.villageHistoryId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultHistoryId = tx
                    .insert(villageHistories)
                    .values({ villageId: request.villageId, ...data })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(villageHistories)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(villageHistories.id, request.villageHistoryId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(villageHistories).where(eq(villageHistories.id, request.villageHistoryId)).run();
            }
        }

        tx.insert(villageHistoryRequestHistory)
            .values({
                action: request.action,
                villageId: request.villageId,
                villageHistoryId: resultHistoryId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(villageHistoryRequests).where(eq(villageHistoryRequests.id, request.id)).run();

        return { decision, villageHistoryId: resultHistoryId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};
