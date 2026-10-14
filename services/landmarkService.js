const landmarkRepository = require('../repositories/landmarkRepository');
const { Errors } = require('../utils/AppError');

const getAllLandmarksByVillageId=(id)=>{
    return landmarkRepository.getAllLandmarksByVillageId(id);
}

const getLandmarkById=(id)=>{
    return landmarkRepository.getLandmarkById(id);
}

const saveLandmark = (landmarkId, data) => {
    const existing = landmarkRepository.getLandmarkById(landmarkId);
    if (existing) {
        return landmarkRepository.updateLandmark(landmarkId, data);
    } else {
        return landmarkRepository.createLandmark(data);
    }
};

const landmarkRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw Errors.invalidActionType();
    }
    return landmarkRepository.createLandmarkRequest({
        villageId,
        userId,
        actionType: data.actionType,
        targetLandmarkId: data.targetLandmarkId || null,
        name: data.name,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl || null,
        source: data.source || null,
        status: 'PENDING'
    });
};

const landmarkDeletionRequest = (userId, villageId, landmarkId) => {
    return landmarkRepository.createLandmarkDeletionRequest({
        villageId,
        userId,
        targetLandmarkId: landmarkId,
        status: 'PENDING'
    });
};

const getLandmarkRequests = (actionType) => {
    return landmarkRepository.getAllLandmarkRequests(actionType);
};

const getLandmarkDeleteRequests = () => {
    return landmarkRepository.getAllLandmarkDeletionRequests();
};

const approveLandmarkRequest = (requestId) => {
    const req = landmarkRepository.getLandmarkRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    if (req.actionType === 'create') {
        landmarkRepository.createLandmark({
            villageId: req.villageId,
            name: req.name,
            category: req.category,
            description: req.description,
            imageUrl: req.imageUrl,
            source: req.source
        });
    } else if (req.actionType === 'update' && req.targetLandmarkId) {
        landmarkRepository.updateLandmark(req.targetLandmarkId, {
            name: req.name,
            category: req.category,
            description: req.description,
            imageUrl: req.imageUrl,
            source: req.source
        });
    }
    landmarkRepository.updateLandmarkRequestStatus(requestId, 'APPROVED');
    return landmarkRepository.deleteLandmarkRequest(requestId);
};

const rejectLandmarkRequest = (requestId) => {
    const req = landmarkRepository.getLandmarkRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    landmarkRepository.updateLandmarkRequestStatus(requestId, 'REJECTED');
    return landmarkRepository.deleteLandmarkRequest(requestId);
};

const approveLandmarkDeleteRequest = (requestId) => {
    const req = landmarkRepository.getLandmarkDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    if (req.targetLandmarkId) {
        landmarkRepository.deleteLandmarkFromTable(req.targetLandmarkId);
    }
    landmarkRepository.updateLandmarkDeletionRequestStatus(requestId, 'APPROVED');
    return landmarkRepository.deleteLandmarkFromReqDeleteTable(requestId);
};

const rejectLandmarkDeleteRequest = (requestId) => {
    const req = landmarkRepository.getLandmarkDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    landmarkRepository.updateLandmarkDeletionRequestStatus(requestId, 'REJECTED');
    return landmarkRepository.deleteLandmarkFromReqDeleteTable(requestId);
};

const adminCreateLandmark = (villageId, data) => {
    return landmarkRepository.createLandmark({
        villageId,
        name: data.name,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl || null,
        source: data.source || null
    });
};

const adminUpdateLandmark = (landmarkId, data) => {
    const landmark = landmarkRepository.getLandmarkById(landmarkId);
    if (!landmark) throw Errors.landmarkNotFound();

    return landmarkRepository.updateLandmark(landmarkId, {
        name: data.name,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl,
        source: data.source
    });
};

const adminDeleteLandmark = (landmarkId) => {
    const landmark = landmarkRepository.getLandmarkById(landmarkId);
    if (!landmark) throw Errors.landmarkNotFound();

    return landmarkRepository.deleteLandmarkFromTable(landmarkId);
};

module.exports = {
    saveLandmark,
    landmarkRequest,
    landmarkDeletionRequest,
    getLandmarkRequests,
    getLandmarkDeleteRequests,
    approveLandmarkRequest,
    rejectLandmarkRequest,
    approveLandmarkDeleteRequest,
    rejectLandmarkDeleteRequest,
    adminCreateLandmark,
    adminDeleteLandmark,
    adminUpdateLandmark,
    getAllLandmarksByVillageId,
    getLandmarkById
};