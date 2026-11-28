jest.mock('../../repositories/populationRecordRequestRepository');
jest.mock('../../services/populationRecordService');
jest.mock('../../repositories/populationRecordRepository', () => ({
  RECORD_FIELDS: [
    'population',
    'referenceDate',
    'datePrecision',
    'source',
    'sourceReference',
    'notes',
  ],
}));

const requestService = require('../../services/populationRecordRequestService');
const requestRepository = require('../../repositories/populationRecordRequestRepository');
const populationRecordService = require('../../services/populationRecordService');
const { appCache } = require('../../utils/cache');

describe('populationRecordRequestService', () => {
  const USER_ID = 2;
  const ADMIN_ID = 1;
  const VILLAGE_ID = 10;

  const expectError = (fn, code) =>
    expect(fn).toThrow(expect.objectContaining({ code }));

  const pendingRequest = (overrides = {}) => ({
    id: 8,
    action: 'create',
    villageId: VILLAGE_ID,
    populationRecordId: null,
    ...overrides,
  });

  let invalidateSpy;

  beforeEach(() => {
    jest.resetAllMocks();
    appCache.clear();
    invalidateSpy = jest.spyOn(appCache, 'deleteByPrefix');
  });

  afterEach(() => {
    invalidateSpy.mockRestore();
  });

  describe('submitRequest', () => {
    const data = {
      population: 500,
      referenceDate: '1997-12-01',
      source: 'PCBS census',
      villageId: 999, // not a record field: must be dropped
      extra: 'ignored',
    };

    it('checks the action, then saves only the record fields', () => {
      requestRepository.findPendingDuplicate.mockReturnValue(undefined);
      requestRepository.createRequest.mockReturnValue({ id: 8 });

      const result = requestService.submitRequest(USER_ID, VILLAGE_ID, {
        action: 'create',
        data,
      });

      expect(result).toEqual({ id: 8 });
      expect(
        populationRecordService.assertActionIsPossible
      ).toHaveBeenCalledWith('create', {
        villageId: VILLAGE_ID,
        recordId: undefined,
        data,
      });
      expect(requestRepository.createRequest).toHaveBeenCalledWith({
        population: 500,
        referenceDate: '1997-12-01',
        source: 'PCBS census',
        action: 'create',
        villageId: VILLAGE_ID,
        populationRecordId: null,
        requestedBy: USER_ID,
      });
    });

    it('keeps the record id for update requests', () => {
      requestRepository.findPendingDuplicate.mockReturnValue(undefined);

      requestService.submitRequest(USER_ID, VILLAGE_ID, {
        action: 'update',
        populationRecordId: 5,
        data: { population: 600 },
      });

      expect(requestRepository.createRequest).toHaveBeenCalledWith({
        population: 600,
        action: 'update',
        villageId: VILLAGE_ID,
        populationRecordId: 5,
        requestedBy: USER_ID,
      });
    });

    it('handles a delete request that has no data', () => {
      requestRepository.findPendingDuplicate.mockReturnValue(undefined);

      requestService.submitRequest(USER_ID, VILLAGE_ID, {
        action: 'delete',
        populationRecordId: 5,
      });

      expect(requestRepository.findPendingDuplicate).toHaveBeenCalledWith({
        action: 'delete',
        villageId: VILLAGE_ID,
        populationRecordId: 5,
        referenceDate: undefined,
      });
      expect(requestRepository.createRequest).toHaveBeenCalledWith({
        action: 'delete',
        villageId: VILLAGE_ID,
        populationRecordId: 5,
        requestedBy: USER_ID,
      });
    });

    it('rejects a duplicate pending request', () => {
      requestRepository.findPendingDuplicate.mockReturnValue({ id: 3 });

      expectError(
        () =>
          requestService.submitRequest(USER_ID, VILLAGE_ID, {
            action: 'create',
            data,
          }),
        'POPULATION_REQUEST_ALREADY_PENDING'
      );
      expect(requestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('does not save when the action is not possible', () => {
      populationRecordService.assertActionIsPossible.mockImplementation(() => {
        throw Object.assign(new Error('x'), {
          code: 'POPULATION_INCONSISTENT',
        });
      });

      expectError(
        () =>
          requestService.submitRequest(USER_ID, VILLAGE_ID, {
            action: 'create',
            data,
          }),
        'POPULATION_INCONSISTENT'
      );
      expect(requestRepository.findPendingDuplicate).not.toHaveBeenCalled();
      expect(requestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('does not touch the population cache (a pending request changes nothing)', () => {
      requestRepository.findPendingDuplicate.mockReturnValue(undefined);

      requestService.submitRequest(USER_ID, VILLAGE_ID, {
        action: 'create',
        data,
      });

      expect(invalidateSpy).not.toHaveBeenCalled();
    });
  });

  describe('lists', () => {
    it('returns the requests of a user', () => {
      requestRepository.getRequestsByUser.mockReturnValue([{ id: 1 }]);

      expect(requestService.getMyRequests(USER_ID)).toEqual([{ id: 1 }]);
      expect(requestRepository.getRequestsByUser).toHaveBeenCalledWith(USER_ID);
    });

    it('returns the pending requests', () => {
      requestRepository.getPendingRequests.mockReturnValue([{ id: 2 }]);

      expect(requestService.getPendingRequests()).toEqual([{ id: 2 }]);
    });
  });

  describe('review', () => {
    it('throws when the request does not exist', () => {
      requestRepository.getRequestById.mockReturnValue(undefined);

      expectError(
        () => requestService.review(8, 'approved', ADMIN_ID),
        'REQUEST_NOT_FOUND'
      );
      expect(requestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('re-checks the action on approval, saves, and clears the cache', () => {
      const request = pendingRequest({
        action: 'update',
        populationRecordId: 5,
      });
      requestRepository.getRequestById.mockReturnValue(request);
      requestRepository.extractRecordData.mockReturnValue({ population: 600 });
      requestRepository.reviewRequest.mockReturnValue({ decision: 'approved' });

      const result = requestService.review(8, 'approved', ADMIN_ID, 'ok');

      expect(result).toEqual({ decision: 'approved' });
      expect(
        populationRecordService.assertActionIsPossible
      ).toHaveBeenCalledWith('update', {
        villageId: VILLAGE_ID,
        recordId: 5,
        data: { population: 600 },
      });
      expect(requestRepository.reviewRequest).toHaveBeenCalledWith({
        request,
        decision: 'approved',
        adminId: ADMIN_ID,
        reviewNote: 'ok',
      });
      expect(invalidateSpy).toHaveBeenCalledWith(`population:${VILLAGE_ID}:`);
    });

    it('does not approve when the data became inconsistent since submission', () => {
      requestRepository.getRequestById.mockReturnValue(pendingRequest());
      requestRepository.extractRecordData.mockReturnValue({});
      populationRecordService.assertActionIsPossible.mockImplementation(() => {
        throw Object.assign(new Error('x'), {
          code: 'POPULATION_RECORD_ALREADY_EXISTS',
        });
      });

      expectError(
        () => requestService.review(8, 'approved', ADMIN_ID),
        'POPULATION_RECORD_ALREADY_EXISTS'
      );
      expect(requestRepository.reviewRequest).not.toHaveBeenCalled();
      expect(invalidateSpy).not.toHaveBeenCalled();
    });

    it('rejects without re-checking and without clearing the cache', () => {
      const request = pendingRequest();
      requestRepository.getRequestById.mockReturnValue(request);
      requestRepository.reviewRequest.mockReturnValue({ decision: 'rejected' });

      const result = requestService.review(
        8,
        'rejected',
        ADMIN_ID,
        'no source'
      );

      expect(result).toEqual({ decision: 'rejected' });
      expect(
        populationRecordService.assertActionIsPossible
      ).not.toHaveBeenCalled();
      expect(requestRepository.reviewRequest).toHaveBeenCalledWith({
        request,
        decision: 'rejected',
        adminId: ADMIN_ID,
        reviewNote: 'no source',
      });
      expect(invalidateSpy).not.toHaveBeenCalled();
    });
  });
});
