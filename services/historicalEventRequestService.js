const historicalEventRequestRepository = require('../repositories/historicalEventRequestRepository');
const historicalEventRepository = require('../repositories/historicalEventRepository');
const villageRepository = require('../repositories/villageRepository');
const historicalEventService = require('./historicalEventService');
const { AppError, Errors } = require('../utils/AppError');

// Makes sure the village exists, and that the event (if needed) belongs to it
const assertTargetExists = ({ action, villageId, historicalEventId }) => {
  if (!villageRepository.getVillageById(villageId))
    throw Errors.villageNotFound();

  if (action !== 'create') {
    const event = historicalEventRepository.getById(historicalEventId);
    if (!event || event.villageId !== villageId) {
      throw new AppError(
        404,
        'HISTORICAL_EVENT_NOT_FOUND',
        'Historical event not found'
      );
    }
  }
};

const submitRequest = (
  userId,
  { action, villageId, historicalEventId, data }
) => {
  assertTargetExists({ action, villageId, historicalEventId });

  return historicalEventRequestRepository.createRequest({
    action,
    villageId,
    historicalEventId: historicalEventId ?? null,
    ...(data ?? {}),
    requestedBy: userId,
  });
};

const getMyRequests = (userId) =>
  historicalEventRequestRepository.getRequestsByUser(userId);

const getPendingRequests = () =>
  historicalEventRequestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = historicalEventRequestRepository.getRequestById(requestId);
  if (!request)
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

  if (decision === 'approved') {
    // The village and the event must still exist, and the change must not create a duplicate
    assertTargetExists(request);

    if (request.action === 'create') {
      historicalEventService.assertNoDuplicate(
        request.villageId,
        request.title,
        request.eventYear
      );
    } else if (request.action === 'update') {
      historicalEventService.assertNoDuplicate(
        request.villageId,
        request.title,
        request.eventYear,
        request.historicalEventId
      );
    }
  }

  return historicalEventRequestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
