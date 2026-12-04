const requestRepository = require('../repositories/villageLocationRequestRepository');
const locationRepository = require('../repositories/villageLocationRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');
const { invalidateLocation } = require('../utils/cache');

const pickLocationFields = (data = {}) =>
  Object.fromEntries(
    requestRepository.LOCATION_FIELDS.filter(
      (field) => data[field] !== undefined
    ).map((field) => [field, data[field]])
  );

const assertActionIsPossible = (action, villageId) => {
  const existing = locationRepository.getVillageLocationByVillageId(villageId);

  if (action === 'create' && existing)
    throw Errors.villageLocationAlreadyExists();
  if (action !== 'create' && !existing) throw Errors.villageLocationNotFound();
};

const submitRequest = (userId, villageId, { action, data }) => {
  const village = villageRepository.getVillageById(villageId);
  if (!village) throw Errors.villageNotFound();

  assertActionIsPossible(action, villageId);

  return requestRepository.createRequest({
    ...pickLocationFields(data),
    action,
    villageId,
    requestedBy: userId,
  });
};

const getMyRequests = (userId) => requestRepository.getRequestsByUser(userId);

const getPendingRequests = () => requestRepository.getPendingRequests();

const review = (requestId, decision, adminId, reviewNote) => {
  const request = requestRepository.getRequestById(requestId);
  if (!request) throw Errors.requestNotFound();

  if (decision === 'approved') {
    assertActionIsPossible(request.action, request.villageId);
  }

  const result = requestRepository.reviewRequest({
    request,
    decision,
    adminId,
    reviewNote,
  });
  if (decision === 'approved') invalidateLocation(request.villageId);
  return result;
};

module.exports = { submitRequest, getMyRequests, getPendingRequests, review };
