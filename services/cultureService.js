const cultureRepository = require('../repositories/cultureRepository');
const { Errors } = require('../utils/AppError');

const getCulturesByVillage = (villageId) => {
    return cultureRepository.getCulturalCharacteristicsByVillageId(villageId) || [];
};

const addCultureToVillage = (villageId, data) => {
    return cultureRepository.createCulturalCharacteristic({ villageId, ...data });
};

const modifyCulturalCharacteristic = (characteristicId, data) => {
    return cultureRepository.updateCulturalCharacteristic(characteristicId, data);
};

const removeCulturalCharacteristic = (characteristicId) => {
    return cultureRepository.deleteCulturalCharacteristic(characteristicId);
};

const submitCultureRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw Errors.invalidActionType();
    }
    if (data.actionType === 'update' && !data.targetCharacteristicId) {
        throw new Error('Target characteristic ID is required for update action.'); // أو يمكنك تعريف إيرور مخصص
    }

    return cultureRepository.createCultureRequest({
        userId,
        villageId,
        actionType: data.actionType,
        targetCharacteristicId: data.actionType === 'update' ? data.targetCharacteristicId : null,
        title: data.title,
        category: data.category,
        description: data.description,
        source: data.source,
        status: 'PENDING'
    });
};

const submitCultureDeletionRequest = (userId, villageId, targetCharacteristicId) => {
    if (!targetCharacteristicId) throw new Error('Target characteristic ID is required for deletion.');
    return cultureRepository.createCultureDeletionRequest({
        userId,
        villageId,
        targetCharacteristicId,
        status: 'PENDING'
    });
};

const getCultureRequests = (actionType) =>
    cultureRepository.getAllCultureRequests(actionType);

const getCultureDeletionRequests = () => cultureRepository.getAllCultureDeletionRequests();

const approveCultureRequest = (requestId) => {
    const req = cultureRepository.getCultureRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    if (req.actionType === 'create') {
        addCultureToVillage(req.villageId, {
            title: req.title,
            category: req.category,
            description: req.description,
            source: req.source
        });
    } else if (req.actionType === 'update') {
        modifyCulturalCharacteristic(req.targetCharacteristicId, {
            title: req.title,
            category: req.category,
            description: req.description,
            source: req.source
        });
    }
    cultureRepository.updateCultureRequestStatus(requestId, 'APPROVED');
    return cultureRepository.deleteCultureRequest(requestId);
};

const rejectCultureRequest = (requestId) => {
    const req = cultureRepository.getCultureRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    cultureRepository.updateCultureRequestStatus(requestId, 'REJECTED');
    return cultureRepository.deleteCultureRequest(requestId);
};

const approveCultureDeletionRequest = (requestId) => {
    const req = cultureRepository.getCultureDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    removeCulturalCharacteristic(req.targetCharacteristicId);
    cultureRepository.updateCultureDeletionRequestStatus(requestId, 'APPROVED');
    return cultureRepository.deleteCultureDeletionRequest(requestId);
};

const rejectCultureDeletionRequest = (requestId) => {
    const req = cultureRepository.getCultureDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    cultureRepository.updateCultureDeletionRequestStatus(requestId, 'REJECTED');
    return cultureRepository.deleteCultureDeletionRequest(requestId);
};

const adminCreateCulture = (villageId, data) => {
    return addCultureToVillage(villageId, data);
};

const adminUpdateCulture = (characteristicId, data) => {
    const item = cultureRepository.getCulturalCharacteristicById(characteristicId);
    if (!item) throw Errors.culturalNotFound();
    return modifyCulturalCharacteristic(characteristicId, data);
};

const adminDeleteCulture = (characteristicId) => {
    const item = cultureRepository.getCulturalCharacteristicById(characteristicId);
    if (!item) throw Errors.culturalNotFound();
    return removeCulturalCharacteristic(characteristicId);
};

module.exports = {
    getCulturesByVillage,
    addCultureToVillage,
    modifyCulturalCharacteristic,
    removeCulturalCharacteristic,
    submitCultureRequest,
    submitCultureDeletionRequest,
    getCultureRequests,
    getCultureDeletionRequests,
    approveCultureRequest,
    rejectCultureRequest,
    approveCultureDeletionRequest,
    rejectCultureDeletionRequest,
    adminCreateCulture,
    adminUpdateCulture,
    adminDeleteCulture,
};