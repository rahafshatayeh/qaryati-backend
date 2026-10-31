const culturalItemRequestRepository = require('../repositories/culturalItemRequestRepository');
const culturalItemRepository = require('../repositories/culturalItemRepository');
const villageRepository = require('../repositories/villageRepository');
const culturalItemService = require('./culturalItemService');
const { AppError, Errors } = require('../utils/AppError');

const assertTargetExists = ({ action, villageId, culturalItemId }) => {
  if (!villageRepository.getVillageById(villageId))
    throw Errors.villageNotFound();

  if (action !== 'create') {
    const item = culturalItemRepository.getById(culturalItemId);
    if (!item || item.villageId !== villageId) {
      throw new AppError(
        404,
        'CULTURAL_ITEM_NOT_FOUND',
        'Cultural item not found'
      );
    }
  }
};

const submitRequest = (userId, { action, villageId, culturalItemId, data }) => {
  assertTargetExists({ action, villageId, culturalItemId });

  return culturalItemRequestRepository.createRequest({
    action,
    villageId,
    culturalItemId: culturalItemId ?? null,
    ...(data ?? {}),
    requestedBy: userId,
  });
};

const getMyRequests = (userId) =>
  culturalItemRequestRepository.getRequestsByUser(userId);

const getPendingRequests = () =>
  culturalItemRequestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = culturalItemRequestRepository.getRequestById(requestId);
  if (!request)
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

  if (decision === 'approved') {
    assertTargetExists(request);

    if (request.action === 'create') {
      culturalItemService.assertNoDuplicate(
        request.villageId,
        request.name,
        request.category
      );
    } else if (request.action === 'update') {
      culturalItemService.assertNoDuplicate(
        request.villageId,
        request.name,
        request.category,
        request.culturalItemId
      );
    }
  }

  return culturalItemRequestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
