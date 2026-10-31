const villageHistoryRequestRepository = require('../repositories/villageHistoryRequestRepository');
const villageHistoryRepository = require('../repositories/villageHistoryRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const checkTarget = ({ action, villageId }) => {
  if (!villageRepository.getVillageById(villageId))
    throw Errors.villageNotFound();

  const existing = villageHistoryRepository.getByVillageId(villageId);

  if (action === 'create' && existing) {
    throw new AppError(
      409,
      'VILLAGE_HISTORY_ALREADY_EXISTS',
      'This village already has a history overview'
    );
  }
  if (action !== 'create' && !existing) {
    throw new AppError(
      404,
      'VILLAGE_HISTORY_NOT_FOUND',
      'Village history not found'
    );
  }

  return existing;
};

const submitRequest = (userId, { action, villageId, data }) => {
  const existing = checkTarget({ action, villageId });

  return villageHistoryRequestRepository.createRequest({
    action,
    villageId,
    villageHistoryId: existing?.id ?? null,
    ...(data ?? {}),
    requestedBy: userId,
  });
};

const getMyRequests = (userId) =>
  villageHistoryRequestRepository.getRequestsByUser(userId);

const getPendingRequests = () =>
  villageHistoryRequestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = villageHistoryRequestRepository.getRequestById(requestId);
  if (!request)
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

  let current = request;

  if (decision === 'approved') {
    const existing = checkTarget(request);
    current = { ...request, villageHistoryId: existing?.id ?? null };
  }

  return villageHistoryRequestRepository.reviewRequest({
    request: current,
    decision,
    adminId,
    reviewNote,
  });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
