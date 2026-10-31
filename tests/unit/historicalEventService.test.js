jest.mock('../../repositories/historicalEventRepository');
jest.mock('../../repositories/villageRepository');

const historicalEventRepository = require('../../repositories/historicalEventRepository');
const villageRepository = require('../../repositories/villageRepository');
const historicalEventService = require('../../services/historicalEventService');

beforeEach(() => {
  jest.resetAllMocks();
  villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('historicalEventService', () => {
  it('treats the same title in the same year as a duplicate (409)', () => {
    historicalEventRepository.findDuplicate.mockReturnValue({ id: 4 });

    expect(() =>
      historicalEventService.createEvent(
        1,
        { title: 'Nakba', eventYear: 1948 },
        1
      )
    ).toThrow(
      expect.objectContaining({ code: 'HISTORICAL_EVENT_ALREADY_EXISTS' })
    );
    expect(historicalEventRepository.findDuplicate).toHaveBeenCalledWith(
      1,
      'Nakba',
      1948,
      undefined
    );
  });

  it('creates the event when there is no duplicate', () => {
    historicalEventRepository.findDuplicate.mockReturnValue(undefined);
    historicalEventRepository.createEvent.mockReturnValue({ id: 1 });

    historicalEventService.createEvent(
      1,
      { title: 'Nakba', eventYear: 1948 },
      7
    );

    expect(historicalEventRepository.createEvent).toHaveBeenCalledWith(
      { villageId: 1, title: 'Nakba', eventYear: 1948 },
      7
    );
  });

  it('throws 404 when the event belongs to another village', () => {
    historicalEventRepository.getById.mockReturnValue({ id: 3, villageId: 2 });

    expect(() => historicalEventService.getEvent(1, 3)).toThrow(
      expect.objectContaining({ code: 'HISTORICAL_EVENT_NOT_FOUND' })
    );
  });

  it('builds the pagination info', () => {
    historicalEventRepository.listByVillage.mockReturnValue({
      items: [],
      total: 11,
    });

    const result = historicalEventService.listEvents(1, { page: 1, limit: 5 });

    expect(result.pagination).toEqual({
      page: 1,
      limit: 5,
      total: 11,
      totalPages: 3,
    });
  });
});
