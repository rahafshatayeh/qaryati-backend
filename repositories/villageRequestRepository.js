const { eq, desc } = require('drizzle-orm');
const { db } = require('../db');
const { villageRequests, villageRequestHistory, villages } = require('../db/schema');

const createRequest = (requestData) => {
    return db.insert(villageRequests).values(requestData).returning().get();
};

const getRequestsByUser = (userId) => {
    return db
        .select()
        .from(villageRequests)
        .where(eq(villageRequests.requestedBy, userId))
        .orderBy(desc(villageRequests.createdAt))
        .all();
};

const getPendingRequests = () => {
    return db.select().from(villageRequests).orderBy(desc(villageRequests.createdAt)).all();
};

const getRequestById = (id) => {
    return db.select().from(villageRequests).where(eq(villageRequests.id, id)).get();
};

// البيانات المقترحة من الطلب (بدون أعمدة الطلب نفسه)
const extractRequestedData = (request) => ({
    currentName: request.currentName,
    englishName: request.englishName,
    governorate: request.governorate,
    municipality: request.municipality,
    nameMeaning: request.nameMeaning,
    nameOrigin: request.nameOrigin,
});

// كل شي بـ transaction واحد: تنفيذ التعديل + تسجيل التاريخ + حذف الطلب
const reviewRequest = ({ request, decision, adminId, reviewNote }) => {
    return db.transaction((tx) => {
        const previous = request.villageId
            ? tx.select().from(villages).where(eq(villages.id, request.villageId)).get()
            : undefined;

        let resultVillageId = request.villageId;

        if (decision === 'approved') {
            const data = extractRequestedData(request);

            if (request.action === 'create') {
                resultVillageId = tx.insert(villages).values(data).returning().get().id;
            } else if (request.action === 'update') {
                tx.update(villages)
                    .set({ ...data, updatedAt: new Date() })
                    .where(eq(villages.id, request.villageId))
                    .run();
            } else if (request.action === 'delete') {
                tx.delete(villages).where(eq(villages.id, request.villageId)).run();
            }
        }

        tx.insert(villageRequestHistory)
            .values({
                action: request.action,
                villageId: resultVillageId,
                decision,
                requestedData: request.action === 'delete' ? null : extractRequestedData(request),
                previousData: previous ?? null,
                requestedBy: request.requestedBy,
                requestedAt: request.createdAt,
                reviewedBy: adminId,
                reviewNote: reviewNote ?? null,
            })
            .run();

        tx.delete(villageRequests).where(eq(villageRequests.id, request.id)).run();

        return { decision, villageId: resultVillageId };
    });
};

module.exports = {
    createRequest,
    getRequestsByUser,
    getPendingRequests,
    getRequestById,
    reviewRequest,
};