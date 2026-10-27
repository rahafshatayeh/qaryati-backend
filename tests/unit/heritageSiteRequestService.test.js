jest.mock('../../repositories/heritageSiteRequestRepository');
jest.mock('../../repositories/heritageSiteRepository');
jest.mock('../../repositories/villageRepository');

const requestRepository = require('../../repositories/heritageSiteRequestRepository');
const heritageSiteRepository = require('../../repositories/heritageSiteRepository');
const villageRepository = require('../../repositories/villageRepository');
const requestService = require('../../services/heritageSiteRequestService');

beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('heritageSiteRequestService.submitRequest', () => {
    it('does not look for a site when the action is create', () => {
        requestRepository.createRequest.mockReturnValue({ id: 1 });

        requestService.submitRequest(5, { action: 'create', villageId: 1, data: { name: 'Cave', type: 'other' } });

        expect(heritageSiteRepository.getById).not.toHaveBeenCalled();
        expect(requestRepository.createRequest).toHaveBeenCalledWith({
            action: 'create',
            villageId: 1,
            heritageSiteId: null,
            name: 'Cave',
            type: 'other',
            requestedBy: 5,
        });
    });

    it('throws 404 when the village does not exist', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() => requestService.submitRequest(5, { action: 'delete', villageId: 9, heritageSiteId: 1 })).toThrow(
            expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
        );
    });

    it('throws 404 when the site does not belong to the village', () => {
        heritageSiteRepository.getById.mockReturnValue({ id: 2, villageId: 99 });

        expect(() => requestService.submitRequest(5, { action: 'delete', villageId: 1, heritageSiteId: 2 })).toThrow(
            expect.objectContaining({ code: 'HERITAGE_SITE_NOT_FOUND' })
        );
        expect(requestRepository.createRequest).not.toHaveBeenCalled();
    });
});

describe('heritageSiteRequestService.review', () => {
    const createRequest = { id: 1, action: 'create', villageId: 1, name: 'Cave', type: 'other' };

    it('throws 404 when the request does not exist', () => {
        requestRepository.getRequestById.mockReturnValue(undefined);

        expect(() => requestService.review(1, 'approved', 9)).toThrow(
            expect.objectContaining({ status: 404, code: 'REQUEST_NOT_FOUND' })
        );
    });

    it('throws 409 on approval when the change would create a duplicate', () => {
        requestRepository.getRequestById.mockReturnValue(createRequest);
        heritageSiteRepository.findByVillageAndName.mockReturnValue({ id: 8 });

        expect(() => requestService.review(1, 'approved', 9)).toThrow(
            expect.objectContaining({ status: 409, code: 'HERITAGE_SITE_ALREADY_EXISTS' })
        );
        expect(requestRepository.reviewRequest).not.toHaveBeenCalled();
    });

    it('applies the decision when everything is fine', () => {
        requestRepository.getRequestById.mockReturnValue(createRequest);
        heritageSiteRepository.findByVillageAndName.mockReturnValue(undefined);
        requestRepository.reviewRequest.mockReturnValue({ decision: 'approved' });

        const result = requestService.review(1, 'approved', 9, 'ok');

        expect(result).toEqual({ decision: 'approved' });
        expect(requestRepository.reviewRequest).toHaveBeenCalledWith({
            request: createRequest,
            decision: 'approved',
            adminId: 9,
            reviewNote: 'ok',
        });
    });

    it('does not check the target or duplicates when rejecting', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);
        requestRepository.getRequestById.mockReturnValue(createRequest);
        requestRepository.reviewRequest.mockReturnValue({ decision: 'rejected' });

        requestService.review(1, 'rejected', 9);

        expect(heritageSiteRepository.findByVillageAndName).not.toHaveBeenCalled();
        expect(requestRepository.reviewRequest).toHaveBeenCalled();
    });
});
