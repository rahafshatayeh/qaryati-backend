jest.mock('../../repositories/villageHistoryRequestRepository');
jest.mock('../../repositories/villageHistoryRepository');
jest.mock('../../repositories/villageRepository');

const requestRepository = require('../../repositories/villageHistoryRequestRepository');
const villageHistoryRepository = require('../../repositories/villageHistoryRepository');
const villageRepository = require('../../repositories/villageRepository');
const requestService = require('../../services/villageHistoryRequestService');

beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('villageHistoryRequestService.submitRequest', () => {
    it('rejects a create request when the village already has an overview (409)', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue({ id: 3 });

        expect(() =>
            requestService.submitRequest(5, { action: 'create', villageId: 1, data: { overview: 'x' } })
        ).toThrow(expect.objectContaining({ code: 'VILLAGE_HISTORY_ALREADY_EXISTS' }));
    });

    it('rejects an update request when there is nothing to update (404)', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue(undefined);

        expect(() =>
            requestService.submitRequest(5, { action: 'update', villageId: 1, data: { overview: 'x' } })
        ).toThrow(expect.objectContaining({ code: 'VILLAGE_HISTORY_NOT_FOUND' }));
    });

    it('links an update request to the existing overview', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue({ id: 3 });
        requestRepository.createRequest.mockReturnValue({ id: 1 });

        requestService.submitRequest(5, { action: 'update', villageId: 1, data: { overview: 'New' } });

        expect(requestRepository.createRequest).toHaveBeenCalledWith({
            action: 'update',
            villageId: 1,
            villageHistoryId: 3,
            overview: 'New',
            requestedBy: 5,
        });
    });
});

describe('villageHistoryRequestService.review', () => {
    it('throws 404 when the request does not exist', () => {
        requestRepository.getRequestById.mockReturnValue(undefined);

        expect(() => requestService.review(1, 'approved', 9)).toThrow(
            expect.objectContaining({ code: 'REQUEST_NOT_FOUND' })
        );
    });

    it('throws 409 on approval when an overview was created in the meantime', () => {
        requestRepository.getRequestById.mockReturnValue({ id: 1, action: 'create', villageId: 1 });
        villageHistoryRepository.getByVillageId.mockReturnValue({ id: 3 });

        expect(() => requestService.review(1, 'approved', 9)).toThrow(
            expect.objectContaining({ code: 'VILLAGE_HISTORY_ALREADY_EXISTS' })
        );
        expect(requestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('uses the current overview id when approving an update', () => {
        requestRepository.getRequestById.mockReturnValue({ id: 1, action: 'update', villageId: 1, villageHistoryId: 2 });
        villageHistoryRepository.getByVillageId.mockReturnValue({ id: 6 });
        requestRepository.reviewRequest.mockReturnValue({ decision: 'approved' });

        requestService.review(1, 'approved', 9, 'ok');

        expect(requestRepository.reviewRequest).toHaveBeenCalledWith({
            request: { id: 1, action: 'update', villageId: 1, villageHistoryId: 6 },
            decision: 'approved',
            adminId: 9,
            reviewNote: 'ok',
        });
    });

    it('does not check the current state when rejecting', () => {
        requestRepository.getRequestById.mockReturnValue({ id: 1, action: 'create', villageId: 1 });
        requestRepository.reviewRequest.mockReturnValue({ decision: 'rejected' });

        requestService.review(1, 'rejected', 9);

        expect(villageHistoryRepository.getByVillageId).not.toHaveBeenCalled();
        expect(requestRepository.reviewRequest).toHaveBeenCalled();
    });
});
