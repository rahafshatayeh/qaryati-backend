const historyRepository = require('../repositories/historyRepository');
const { Errors } = require('../utils/AppError');

const getHistoryByVillage = (villageId) => {
    return historyRepository.getVillageHistoryByVillageId(villageId) || null;
};

const saveVillageHistory = (villageId, data) => {
    const existing = historyRepository.getVillageHistoryByVillageId(villageId);
    if (existing) {
        return historyRepository.updateVillageHistory(villageId, data);
    } else {
        return historyRepository.createVillageHistory({ villageId, ...data });
    }
};

const removeVillageHistory = (villageId) => {
    return historyRepository.deleteVillageHistory(villageId);
};

const submitOverviewRequest = (userId, villageId, data) => {
    if (!['create', 'update'].includes(data.actionType)) {
        throw Errors.invalidActionType();
    }
    return historyRepository.createOverviewRequest({
        userId,
        villageId,
        actionType: data.actionType,
        overview: data.overview,
        source: data.source,
        status: 'PENDING'
    });
};

const submitOverviewDeletionRequest = (userId, villageId) => {
    return historyRepository.createOverviewDeletionRequest({
        userId,
        villageId,
        status: 'PENDING'
    });
};

const getOverviewRequests = (actionType) =>
    historyRepository.getAllOverviewRequests(actionType);

const getOverviewDeletionRequests = () => historyRepository.getAllOverviewDeletionRequests();

const approveOverviewRequest = (requestId) => {
    const req = historyRepository.getOverviewRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    saveVillageHistory(req.villageId, { overview: req.overview, source: req.source });
    historyRepository.updateOverviewRequestStatus(requestId, 'APPROVED');
    return historyRepository.deleteOverviewRequest(requestId);
};

const rejectOverviewRequest = (requestId) => {
    const req = historyRepository.getOverviewRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    historyRepository.updateOverviewRequestStatus(requestId, 'REJECTED');
    return historyRepository.deleteOverviewRequest(requestId);
};

const approveOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();

    removeVillageHistory(req.villageId);
    historyRepository.updateOverviewDeletionRequestStatus(requestId, 'APPROVED');
    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const rejectOverviewDeletionRequest = (requestId) => {
    const req = historyRepository.getOverviewDeletionRequestById(requestId);
    if (!req) throw Errors.requestNotFound();
    if (req.status !== 'PENDING') throw Errors.requestAlreadyProcessed();
    historyRepository.updateOverviewDeletionRequestStatus(requestId, 'REJECTED');
    return historyRepository.deleteOverviewDeletionRequest(requestId);
};

const adminSaveVillageHistory = (villageId, data) => {
    return saveVillageHistory(villageId, data);
};

const adminRemoveVillageHistory = (villageId) => {
    const history = historyRepository.getVillageHistoryByVillageId(villageId);
    if (!history) throw Errors.villageNotFound();
    return removeVillageHistory(villageId);
};

module.exports = {
    getHistoryByVillage,
    saveVillageHistory,
    removeVillageHistory,
    submitOverviewRequest,
    submitOverviewDeletionRequest,
    getOverviewRequests,
    getOverviewDeletionRequests,
    approveOverviewRequest,
    rejectOverviewRequest,
    approveOverviewDeletionRequest,
    rejectOverviewDeletionRequest,
    adminSaveVillageHistory,
    adminRemoveVillageHistory,
};