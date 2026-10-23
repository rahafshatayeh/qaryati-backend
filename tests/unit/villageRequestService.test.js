jest.mock('../../repositories/villageRequestRepository');
jest.mock('../../repositories/villageRepository');

const villageRequestRepository = require('../../repositories/villageRequestRepository');
const villageRepository = require('../../repositories/villageRepository');
const service = require('../../services/villageRequestService');

beforeEach(() => {
    jest.resetAllMocks();
});

describe('villageRequestService.submitRequest', () => {
    it('does not check the village for a create request', () => {
        villageRequestRepository.createRequest.mockReturnValue({ id: 1 });

        service.submitRequest(5, { action: 'create', data: { currentName: 'A', governorate: 'B' } });

        expect(villageRepository.getVillageById).not.toHaveBeenCalled();
        expect(villageRequestRepository.createRequest).toHaveBeenCalledWith(
            expect.objectContaining({ action: 'create', villageId: null, requestedBy: 5 })
        );
    });

    it('throws when updating a village that does not exist', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() =>
            service.submitRequest(5, { action: 'update', villageId: 99, data: { currentName: 'A', governorate: 'B' } })
        ).toThrow();
        expect(villageRequestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('stores a delete request for an existing village', () => {
        villageRepository.getVillageById.mockReturnValue({ id: 3 });
        villageRequestRepository.createRequest.mockReturnValue({ id: 1 });

        service.submitRequest(5, { action: 'delete', villageId: 3 });

        expect(villageRequestRepository.createRequest).toHaveBeenCalledWith(
            expect.objectContaining({ action: 'delete', villageId: 3, requestedBy: 5 })
        );
    });
});

describe('villageRequestService.review', () => {
    it('throws when the request does not exist', () => {
        villageRequestRepository.getRequestById.mockReturnValue(undefined);

        expect(() => service.review(1, 'approved', 9)).toThrow('Request not found');
        expect(villageRequestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('throws on approval when the village no longer exists', () => {
        villageRequestRepository.getRequestById.mockReturnValue({ id: 1, action: 'update', villageId: 3 });
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() => service.review(1, 'approved', 9)).toThrow();
        expect(villageRequestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('does not re-check the village on rejection', () => {
        const request = { id: 1, action: 'update', villageId: 3 };
        villageRequestRepository.getRequestById.mockReturnValue(request);
        villageRequestRepository.reviewRequest.mockReturnValue({ decision: 'rejected' });

        service.review(1, 'rejected', 9, 'Not verified');

        expect(villageRepository.getVillageById).not.toHaveBeenCalled();
        expect(villageRequestRepository.reviewRequest).toHaveBeenCalledWith({
            request,
            decision: 'rejected',
            adminId: 9,
            reviewNote: 'Not verified',
        });
    });

    it('delegates approval of a create request without a village check', () => {
        const request = { id: 1, action: 'create', villageId: null };
        villageRequestRepository.getRequestById.mockReturnValue(request);
        villageRequestRepository.reviewRequest.mockReturnValue({ decision: 'approved' });

        const result = service.review(1, 'approved', 9);

        expect(villageRepository.getVillageById).not.toHaveBeenCalled();
        expect(result.decision).toBe('approved');
    });
});