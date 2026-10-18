const villageNameRequestRepository = require('../repositories/villageNameRequestRepository');
const villageNameRepository = require('../repositories/villageNameRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const assertTargetExists = ({ action, villageId, villageNameId }) => {
    if (!villageRepository.getVillageById(villageId)) throw Errors.villageNotFound();

    if (action !== 'create') {
        const name = villageNameRepository.getVillageNameById(villageNameId);
        if (!name || name.villageId !== villageId) throw Errors.villageNameNotFound();
    }
};

const submitRequest = (userId, { action, villageId, villageNameId, data }) => {
    assertTargetExists({ action, villageId, villageNameId });

    return villageNameRequestRepository.createRequest({
        action,
        villageId,
        villageNameId: villageNameId ?? null,
        ...(data ?? {}),
        requestedBy: userId,
    });
};

const getMyRequests = (userId) => villageNameRequestRepository.getRequestsByUser(userId);

const getPendingRequests = () => villageNameRequestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
    const request = villageNameRequestRepository.getRequestById(requestId);
    if (!request) throw Errors.notFound('Request not found');

    if (decision === 'approved') assertTargetExists(request);

    return villageNameRequestRepository.reviewRequest({ request, decision, adminId, reviewNote });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };