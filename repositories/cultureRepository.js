const { eq, and, asc } = require('drizzle-orm');
const { db } = require('../db');
const {
    culturalCharacteristics,
    culturalCharacteristicRequests,
    culturalCharacteristicDeletionRequests
} = require('../db/villageCulture.schema');

const getCulturalCharacteristicsByVillageId = (villageId) => {
    return db.select().from(culturalCharacteristics).where(eq(culturalCharacteristics.villageId, villageId)).orderBy(asc(culturalCharacteristics.title)).all();
};

const getCulturalCharacteristicById = (id) => {
    return db.select().from(culturalCharacteristics).where(eq(culturalCharacteristics.id, id)).get();
};

const createCulturalCharacteristic = (data) => {
    return db.insert(culturalCharacteristics).values(data).returning().get();
};

const updateCulturalCharacteristic = (id, data) => {
    return db
        .update(culturalCharacteristics)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(culturalCharacteristics.id, id))
        .returning()
        .get();
};

const deleteCulturalCharacteristic = (id) => {
    return db.delete(culturalCharacteristics).where(eq(culturalCharacteristics.id, id)).returning().get();
};

const createCultureRequest = (data) => {
    return db.insert(culturalCharacteristicRequests).values(data).returning().get();
};

const getAllCultureRequests = (actionType) => {
    const conditions = [eq(culturalCharacteristicRequests.status, 'PENDING')];

    if (actionType) {
        conditions.push(eq(culturalCharacteristicRequests.actionType, actionType));
    }

    return db
        .select()
        .from(culturalCharacteristicRequests)
        .where(and(...conditions))
        .all();
};

const getCultureRequestById = (id) => {
    return db.select().from(culturalCharacteristicRequests).where(eq(culturalCharacteristicRequests.id, id)).get();
};

const updateCultureRequestStatus = (id, status) => {
    return db.update(culturalCharacteristicRequests).set({ status }).where(eq(culturalCharacteristicRequests.id, id)).returning().get();
};

const createCultureDeletionRequest = (data) => {
    return db.insert(culturalCharacteristicDeletionRequests).values(data).returning().get();
};

const getAllCultureDeletionRequests = () => {
    return db
        .select()
        .from(culturalCharacteristicDeletionRequests)
        .where(eq(culturalCharacteristicDeletionRequests.status, 'PENDING'))
        .all();
};

const getCultureDeletionRequestById = (id) => {
    return db.select().from(culturalCharacteristicDeletionRequests).where(eq(culturalCharacteristicDeletionRequests.id, id)).get();
};

const updateCultureDeletionRequestStatus = (id, status) => {
    return db.update(culturalCharacteristicDeletionRequests).set({ status }).where(eq(culturalCharacteristicDeletionRequests.id, id)).returning().get();
};

const deleteCultureRequest = (id) =>
    db.delete(culturalCharacteristicRequests)
        .where(eq(culturalCharacteristicRequests.id, id))
        .returning()
        .get();

const deleteCultureDeletionRequest = (id) =>
    db.delete(culturalCharacteristicDeletionRequests)
        .where(eq(culturalCharacteristicDeletionRequests.id, id))
        .returning()
        .get();

module.exports = {
    getCulturalCharacteristicsByVillageId,
    getCulturalCharacteristicById,
    createCulturalCharacteristic,
    updateCulturalCharacteristic,
    deleteCulturalCharacteristic,
    createCultureRequest,
    getAllCultureRequests,
    getCultureRequestById,
    updateCultureRequestStatus,
    createCultureDeletionRequest,
    getAllCultureDeletionRequests,
    getCultureDeletionRequestById,
    updateCultureDeletionRequestStatus,
    deleteCultureRequest,
    deleteCultureDeletionRequest,
};