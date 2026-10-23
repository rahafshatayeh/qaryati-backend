const villageRequestRepository = require('../repositories/villageRequestRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const submitRequest = (userId, { action, villageId, data }) => {
    if (action !== 'create') {
        const village = villageRepository.getVillageById(villageId);
        if (!village) throw Errors.villageNotFound();
    }

    return villageRequestRepository.createRequest({
        action,
        villageId: villageId ?? null,
        ...(data ?? {}),
        requestedBy: userId,
    });
};

const getMyRequests = (userId) => {
    return villageRequestRepository.getRequestsByUser(userId);
};

const getPendingRequests = () => {
    return villageRequestRepository.getPendingRequests();
};

const review = (requestId, decision, adminId, reviewNote) => {
    const request = villageRequestRepository.getRequestById(requestId);
    if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

    if (decision === 'approved' && request.action !== 'create') {
        const village = villageRepository.getVillageById(request.villageId);
        if (!village) throw Errors.villageNotFound();
    }

    return villageRequestRepository.reviewRequest({ request, decision, adminId, reviewNote });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };