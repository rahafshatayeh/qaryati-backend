const heritageSiteRequestRepository = require('../repositories/heritageSiteRequestRepository');
const heritageSiteRepository = require('../repositories/heritageSiteRepository');
const villageRepository = require('../repositories/villageRepository');
const heritageSiteService = require('./heritageSiteService');
const { AppError, Errors } = require('../utils/AppError');

const assertTargetExists = ({ action, villageId, heritageSiteId }) => {
  if (!villageRepository.getVillageById(villageId))
    throw Errors.villageNotFound();

  if (action !== 'create') {
    const site = heritageSiteRepository.getById(heritageSiteId);
    if (!site || site.villageId !== villageId) {
      throw new AppError(
        404,
        'HERITAGE_SITE_NOT_FOUND',
        'Heritage site not found'
      );
    }
  }
};

const submitRequest = (userId, { action, villageId, heritageSiteId, data }) => {
  assertTargetExists({ action, villageId, heritageSiteId });

  return heritageSiteRequestRepository.createRequest({
    action,
    villageId,
    heritageSiteId: heritageSiteId ?? null,
    ...(data ?? {}),
    requestedBy: userId,
  });
};

const getMyRequests = (userId) =>
  heritageSiteRequestRepository.getRequestsByUser(userId);

const getPendingRequests = () =>
  heritageSiteRequestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = heritageSiteRequestRepository.getRequestById(requestId);
  if (!request)
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found');

  if (decision === 'approved') {
    assertTargetExists(request);

    if (request.action === 'create') {
      heritageSiteService.assertNoDuplicate(request.villageId, request.name);
    } else if (request.action === 'update') {
      heritageSiteService.assertNoDuplicate(
        request.villageId,
        request.name,
        request.heritageSiteId
      );
    }
  }

  return heritageSiteRequestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
