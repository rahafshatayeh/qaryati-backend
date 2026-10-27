jest.mock('../../repositories/culturalItemRepository');
jest.mock('../../repositories/villageRepository');

const culturalItemRepository = require('../../repositories/culturalItemRepository');
const villageRepository = require('../../repositories/villageRepository');
const culturalItemService = require('../../services/culturalItemService');

beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('culturalItemService', () => {
    it('treats the same name and category as a duplicate (409)', () => {
        culturalItemRepository.findDuplicate.mockReturnValue({ id: 4 });

        expect(() => culturalItemService.createItem(1, { name: 'Maqluba', category: 'food' }, 1)).toThrow(
            expect.objectContaining({ status: 409, code: 'CULTURAL_ITEM_ALREADY_EXISTS' })
        );
        expect(culturalItemRepository.findDuplicate).toHaveBeenCalledWith(1, 'Maqluba', 'food', undefined);
    });

    it('creates the item when there is no duplicate', () => {
        culturalItemRepository.findDuplicate.mockReturnValue(undefined);
        culturalItemRepository.createItem.mockReturnValue({ id: 1 });

        culturalItemService.createItem(1, { name: 'Maqluba', category: 'food' }, 7);

        expect(culturalItemRepository.createItem).toHaveBeenCalledWith(
            { villageId: 1, name: 'Maqluba', category: 'food' },
            7
        );
    });

    it('throws 404 when the item belongs to another village', () => {
        culturalItemRepository.getById.mockReturnValue({ id: 3, villageId: 2 });

        expect(() => culturalItemService.deleteItem(1, 3, 1)).toThrow(
            expect.objectContaining({ code: 'CULTURAL_ITEM_NOT_FOUND' })
        );
    });
});
