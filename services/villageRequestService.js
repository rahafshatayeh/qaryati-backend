const villageRequestRepository = require('../repositories/villageRequestRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');
// PERF: clear cached village list/search results when a request is approved
const { invalidateVillages } = require('../utils/cache');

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
  if (!request)
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

  if (decision === 'approved' && request.action !== 'create') {
    const village = villageRepository.getVillageById(request.villageId);
    if (!village) throw Errors.villageNotFound();
  }

  const result = villageRequestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });

  if (decision === 'approved') invalidateVillages(); // PERF

  return result;
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
