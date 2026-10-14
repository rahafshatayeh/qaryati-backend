const { eq, and } = require('drizzle-orm');
const { db } = require('../db');
const {
    landmarkRequests,
    landmarks,
    landmarkDeletionRequests,
} = require('../db/schema');

const getAllLandmarksByVillageId = (villageId) => {
    return db.select().from(landmarks).where(eq(landmarks.villageId, villageId)).all();
};

const getAllLandmarkRequests = (actionType) => {
    const conditions = [eq(landmarkRequests.status, 'PENDING')];
    if (actionType) {
        conditions.push(eq(landmarkRequests.actionType, actionType));
    }
    return db.select().from(landmarkRequests).where(and(...conditions)).all();
};

const getAllLandmarkDeletionRequests = () => {
    return db.select().from(landmarkDeletionRequests).where(eq(landmarkDeletionRequests.status, 'PENDING')).all();
};

const createLandmarkDeletionRequest = (data) => {
    return db.insert(landmarkDeletionRequests).values(data).returning().get();
};

const createLandmarkRequest = (data) => {
    return db.insert(landmarkRequests).values(data).returning().get();
};

const createLandmark = (data) => {
    return db.insert(landmarks).values(data).returning().get();
};

const deleteLandmarkFromTable = (id) => {
    return db.delete(landmarks).where(eq(landmarks.id, id)).returning().get();
};

const deleteLandmarkFromReqDeleteTable = (id) => {
    return db.delete(landmarkDeletionRequests).where(eq(landmarkDeletionRequests.id, id)).returning().get();
};

const getLandmarkById = (landmarkId) => {
    return db.select().from(landmarks).where(eq(landmarks.id, landmarkId)).get();
};

const updateLandmark = (landmarkId, landmarkData) => {
    return db
        .update(landmarks)
        .set({ ...landmarkData, updatedAt: new Date() })
        .where(eq(landmarks.id, landmarkId))
        .returning()
        .get();
};

const getLandmarkRequestById = (id) => {
    return db.select().from(landmarkRequests).where(eq(landmarkRequests.id, id)).get();
};

const updateLandmarkRequestStatus = (id, status) => {
    return db.update(landmarkRequests).set({ status }).where(eq(landmarkRequests.id, id)).returning().get();
};

const getLandmarkDeletionRequestById = (id) => {
    return db.select().from(landmarkDeletionRequests).where(eq(landmarkDeletionRequests.id, id)).get();
};

const updateLandmarkDeletionRequestStatus = (id, status) => {
    return db.update(landmarkDeletionRequests).set({ status }).where(eq(landmarkDeletionRequests.id, id)).returning().get();
};

const deleteLandmarkRequest = (id) => {
    return db.delete(landmarkRequests).where(eq(landmarkRequests.id, id)).returning().get();
};

module.exports = {
    getAllLandmarksByVillageId,
    getLandmarkById,
    createLandmark,
    updateLandmark,
    deleteLandmarkFromTable,
    createLandmarkRequest,
    getAllLandmarkRequests,
    getLandmarkRequestById,
    updateLandmarkRequestStatus,
    deleteLandmarkRequest,
    createLandmarkDeletionRequest,
    getAllLandmarkDeletionRequests,
    getLandmarkDeletionRequestById,
    updateLandmarkDeletionRequestStatus,
    deleteLandmarkFromReqDeleteTable,
};