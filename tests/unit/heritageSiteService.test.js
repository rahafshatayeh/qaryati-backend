jest.mock('../../repositories/heritageSiteRepository');
jest.mock('../../repositories/villageRepository');

const heritageSiteRepository = require('../../repositories/heritageSiteRepository');
const villageRepository = require('../../repositories/villageRepository');
const heritageSiteService = require('../../services/heritageSiteService');

beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('heritageSiteService.listSites', () => {
    it('throws 404 when the village does not exist', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() => heritageSiteService.listSites(9, { page: 1, limit: 10 })).toThrow(
            expect.objectContaining({ status: 404, code: 'VILLAGE_NOT_FOUND' })
        );
    });

    it('builds the pagination info from the total', () => {
        heritageSiteRepository.listByVillage.mockReturnValue({ items: [{ id: 1 }], total: 25 });

        const result = heritageSiteService.listSites(1, { page: 2, limit: 10 });

        expect(result.items).toEqual([{ id: 1 }]);
        expect(result.pagination).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });
    });
});

describe('heritageSiteService.createSite', () => {
    it('throws 409 when a site with the same name exists', () => {
        heritageSiteRepository.findByVillageAndName.mockReturnValue({ id: 5 });

        expect(() => heritageSiteService.createSite(1, { name: 'Spring', type: 'spring' }, 1)).toThrow(
            expect.objectContaining({ status: 409, code: 'HERITAGE_SITE_ALREADY_EXISTS' })
        );
        expect(heritageSiteRepository.createSite).not.toHaveBeenCalled();
    });

    it('saves the site with the village id and the admin id', () => {
        heritageSiteRepository.findByVillageAndName.mockReturnValue(undefined);
        heritageSiteRepository.createSite.mockReturnValue({ id: 1 });

        heritageSiteService.createSite(1, { name: 'Spring', type: 'spring' }, 7);

        expect(heritageSiteRepository.createSite).toHaveBeenCalledWith(
            { villageId: 1, name: 'Spring', type: 'spring' },
            7
        );
    });
});

describe('heritageSiteService.updateSite and deleteSite', () => {
    it('throws 404 when the site belongs to another village', () => {
        heritageSiteRepository.getById.mockReturnValue({ id: 3, villageId: 2 });

        expect(() => heritageSiteService.updateSite(1, 3, { name: 'x', type: 'other' }, 1)).toThrow(
            expect.objectContaining({ status: 404, code: 'HERITAGE_SITE_NOT_FOUND' })
        );
        expect(() => heritageSiteService.deleteSite(1, 3, 1)).toThrow(
            expect.objectContaining({ code: 'HERITAGE_SITE_NOT_FOUND' })
        );
    });

    it('ignores the site itself when checking for duplicates on update', () => {
        heritageSiteRepository.getById.mockReturnValue({ id: 3, villageId: 1 });
        heritageSiteRepository.findByVillageAndName.mockReturnValue(undefined);
        heritageSiteRepository.updateSite.mockReturnValue({ id: 3 });

        heritageSiteService.updateSite(1, 3, { name: 'Same name', type: 'other' }, 1);

        expect(heritageSiteRepository.findByVillageAndName).toHaveBeenCalledWith(1, 'Same name', 3);
    });
});
