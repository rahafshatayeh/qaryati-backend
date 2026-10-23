jest.mock('../../repositories/villageNameRequestRepository');
jest.mock('../../repositories/villageNameRepository');
jest.mock('../../repositories/villageRepository');

const villageNameRequestRepository = require('../../repositories/villageNameRequestRepository');
const villageNameRepository = require('../../repositories/villageNameRepository');
const villageRepository = require('../../repositories/villageRepository');
const service = require('../../services/villageNameRequestService');

beforeEach(() => {
    jest.resetAllMocks();
});

describe('villageNameRequestService.submitRequest', () => {
    it('throws when the village does not exist', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() =>
            service.submitRequest(5, {
                action: 'create',
                villageId: 99,
                data: { name: 'x', type: 'alternative' },
            })
        ).toThrow();
        expect(villageNameRequestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('does not look up a name for a create request', () => {
        villageRepository.getVillageById.mockReturnValue({ id: 1 });
        villageNameRequestRepository.createRequest.mockReturnValue({ id: 1 });

        service.submitRequest(5, {
            action: 'create',
            villageId: 1,
            data: { name: 'Burqin', type: 'transliteration' },
        });

        expect(villageNameRepository.getVillageNameById).not.toHaveBeenCalled();
        expect(villageNameRequestRepository.createRequest).toHaveBeenCalledWith(
            expect.objectContaining({
                action: 'create',
                villageId: 1,
                villageNameId: null,
                name: 'Burqin',
                requestedBy: 5,
            })
        );
    });

    it('throws when the name does not exist', () => {
        villageRepository.getVillageById.mockReturnValue({ id: 1 });
        villageNameRepository.getVillageNameById.mockReturnValue(undefined);

        expect(() =>
            service.submitRequest(5, { action: 'delete', villageId: 1, villageNameId: 50 })
        ).toThrow();
        expect(villageNameRequestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('throws when the name belongs to another village', () => {
        villageRepository.getVillageById.mockReturnValue({ id: 1 });
        villageNameRepository.getVillageNameById.mockReturnValue({ id: 50, villageId: 2 });

        expect(() =>
            service.submitRequest(5, { action: 'delete', villageId: 1, villageNameId: 50 })
        ).toThrow();
        expect(villageNameRequestRepository.createRequest).not.toHaveBeenCalled();
    });

    it('stores a delete request for a name that belongs to the village', () => {
        villageRepository.getVillageById.mockReturnValue({ id: 1 });
        villageNameRepository.getVillageNameById.mockReturnValue({ id: 50, villageId: 1 });
        villageNameRequestRepository.createRequest.mockReturnValue({ id: 1 });

        service.submitRequest(5, { action: 'delete', villageId: 1, villageNameId: 50 });

        expect(villageNameRequestRepository.createRequest).toHaveBeenCalledWith(
            expect.objectContaining({ action: 'delete', villageId: 1, villageNameId: 50, requestedBy: 5 })
        );
    });
});

describe('villageNameRequestService.review', () => {
    it('throws when the request does not exist', () => {
        villageNameRequestRepository.getRequestById.mockReturnValue(undefined);

        expect(() => service.review(1, 'approved', 9)).toThrow('Request not found');
        expect(villageNameRequestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('throws on approval when the village no longer exists', () => {
        villageNameRequestRepository.getRequestById.mockReturnValue({
            id: 1,
            action: 'create',
            villageId: 3,
        });
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() => service.review(1, 'approved', 9)).toThrow();
        expect(villageNameRequestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('does not re-check the target on rejection', () => {
        const request = { id: 1, action: 'update', villageId: 3, villageNameId: 8 };
        villageNameRequestRepository.getRequestById.mockReturnValue(request);
        villageNameRequestRepository.reviewRequest.mockReturnValue({ decision: 'rejected' });

        service.review(1, 'rejected', 9, 'Not verified');

        expect(villageRepository.getVillageById).not.toHaveBeenCalled();
        expect(villageNameRequestRepository.reviewRequest).toHaveBeenCalledWith({
            request,
            decision: 'rejected',
            adminId: 9,
            reviewNote: 'Not verified',
        });
    });

    it('delegates approval when the target still exists', () => {
        const request = { id: 1, action: 'update', villageId: 3, villageNameId: 8 };
        villageNameRequestRepository.getRequestById.mockReturnValue(request);
        villageRepository.getVillageById.mockReturnValue({ id: 3 });
        villageNameRepository.getVillageNameById.mockReturnValue({ id: 8, villageId: 3 });
        villageNameRequestRepository.reviewRequest.mockReturnValue({ decision: 'approved' });

        const result = service.review(1, 'approved', 9);

        expect(result.decision).toBe('approved');
        expect(villageNameRequestRepository.reviewRequest).toHaveBeenCalled();
    });
});