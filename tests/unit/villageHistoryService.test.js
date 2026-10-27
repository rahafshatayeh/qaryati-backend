jest.mock('../../repositories/villageHistoryRepository');
jest.mock('../../repositories/villageRepository');

const villageHistoryRepository = require('../../repositories/villageHistoryRepository');
const villageRepository = require('../../repositories/villageRepository');
const villageHistoryService = require('../../services/villageHistoryService');

beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('villageHistoryService.getHistory', () => {
    it('throws 404 when the village has no overview', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue(undefined);

        expect(() => villageHistoryService.getHistory(1)).toThrow(
            expect.objectContaining({ status: 404, code: 'VILLAGE_HISTORY_NOT_FOUND' })
        );
    });

    it('throws 404 when the village does not exist', () => {
        villageRepository.getVillageById.mockReturnValue(undefined);

        expect(() => villageHistoryService.getHistory(9)).toThrow(
            expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
        );
    });
});

describe('villageHistoryService.saveHistory', () => {
    it('creates the overview when none exists', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue(undefined);
        villageHistoryRepository.createHistory.mockReturnValue({ id: 1 });

        const result = villageHistoryService.saveHistory(1, { overview: 'Text' }, 7);

        expect(result.created).toBe(true);
        expect(villageHistoryRepository.createHistory).toHaveBeenCalledWith({ villageId: 1, overview: 'Text' }, 7);
        expect(villageHistoryRepository.updateHistory).not.toHaveBeenCalled();
    });

    it('updates the existing overview instead of creating a second one', () => {
        villageHistoryRepository.getByVillageId.mockReturnValue({ id: 4, villageId: 1 });
        villageHistoryRepository.updateHistory.mockReturnValue({ id: 4 });

        const result = villageHistoryService.saveHistory(1, { overview: 'New' }, 7);

        expect(result.created).toBe(false);
        expect(villageHistoryRepository.updateHistory).toHaveBeenCalledWith(4, { overview: 'New' }, 7);
        expect(villageHistoryRepository.createHistory).not.toHaveBeenCalled();
    });
});
