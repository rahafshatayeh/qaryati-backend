const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const {
    villageNameRequests,
    villageNameRequestHistory,
    villageNames,
} = require('../db/schema');

const createRequest = (requestData) => {
    return db.insert(villageNameRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(villageNameRequests)
        .where(eq(villageNameRequests.requestedBy, userId))
        .orderBy(desc(villageNameRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(villageNameRequests).orderBy(desc(villageNameRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(villageNameRequests).where(eq(villageNameRequests.id, id)).get();
};

const extractRequestedData = (request) => ({
    name: request.name,
    type: request.type,
    source: request.source,
});

// كل شي بـ transaction واحد: تنفيذ + تسجيل التاريخ + حذف الطلب
const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.villageNameId
            ? tx.select().from(villageNames).where(eq(villageNames.id, request.villageNameId)).get()
            : undefined;

        let resultNameId = request.villageNameId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultNameId = tx
                    .insert(villageNames)
                    .values({ villageId: request.villageId, ...data })
                    .returning()
                    .get().id;
            } else if (request.action === 'update') {
                tx.update(villageNames)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(villageNames.id, request.villageNameId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(villageNames).where(eq(villageNames.id, request.villageNameId)).run();
            }
        }

        tx.insert(villageNameRequestHistory)
            .values({
                action: request.action,
                villageId: request.villageId,
                villageNameId: resultNameId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(villageNameRequests).where(eq(villageNameRequests.id, request.id)).run();

        return { decision, villageNameId: resultNameId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};