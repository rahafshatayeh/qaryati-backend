jest.mock('../../repositories/populationRecordRepository');
jest.mock('../../repositories/villageRepository');

const populationRecordService = require('../../services/populationRecordService');
const recordRepository = require('../../repositories/populationRecordRepository');
const villageRepository = require('../../repositories/villageRepository');
const { appCache } = require('../../utils/cache');

describe('populationRecordService', () => {
  const VILLAGE_ID = 10;
  const ADMIN_ID = 1;

  const record = (overrides = {}) => ({
    id: 5,
    villageId: VILLAGE_ID,
    population: 1000,
    referenceDate: '2007-12-01',
    datePrecision: 'day',
    source: 'PCBS census',
    ...overrides,
  });

  const expectError = (fn, code) =>
    expect(fn).toThrow(expect.objectContaining({ code }));

  let invalidateSpy;

  beforeEach(() => {
    jest.resetAllMocks();
    villageRepository.getVillageById.mockReturnValue({ id: VILLAGE_ID });
    recordRepository.getRecordByVillageAndDate.mockReturnValue(undefined);
    recordRepository.getPreviousRecord.mockReturnValue(undefined);
    recordRepository.getNextRecord.mockReturnValue(undefined);
    appCache.clear();
    invalidateSpy = jest.spyOn(appCache, 'deleteByPrefix');
  });

  afterEach(() => {
    invalidateSpy.mockRestore();
  });

  describe('assertActionIsPossible: create', () => {
    const create = (data) =>
      populationRecordService.assertActionIsPossible('create', {
        villageId: VILLAGE_ID,
        data,
      });

    it('passes when the date is free and there are no neighbours', () => {
      expect(() =>
        create({ population: 500, referenceDate: '1997-12-01' })
      ).not.toThrow();
    });

    it('rejects a missing village', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expectError(
        () => create({ population: 500, referenceDate: '1997-12-01' }),
        'VILLAGE_NOT_FOUND'
      );
      expect(recordRepository.getRecordByVillageAndDate).not.toHaveBeenCalled();
    });

    it('rejects a second record on the same date', () => {
      recordRepository.getRecordByVillageAndDate.mockReturnValue(record());

      expectError(
        () => create({ population: 500, referenceDate: '2007-12-01' }),
        'POPULATION_RECORD_ALREADY_EXISTS'
      );
      expect(recordRepository.getRecordByVillageAndDate).toHaveBeenCalledWith(
        VILLAGE_ID,
        '2007-12-01'
      );
    });

    it('accepts a change of exactly 4x', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );

      expect(() =>
        create({ population: 4000, referenceDate: '2007-12-01' })
      ).not.toThrow();
    });

    it('rejects a jump above 4x from the previous record', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );

      expectError(
        () => create({ population: 4001, referenceDate: '2007-12-01' }),
        'POPULATION_INCONSISTENT'
      );
    });

    it('accepts a drop of exactly 1/4', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );

      expect(() =>
        create({ population: 250, referenceDate: '2007-12-01' })
      ).not.toThrow();
    });

    it('rejects a drop below 1/4 of the previous record', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );

      expectError(
        () => create({ population: 249, referenceDate: '2007-12-01' }),
        'POPULATION_INCONSISTENT'
      );
    });

    it('also checks the next record', () => {
      recordRepository.getNextRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '2017-10-01' })
      );

      expectError(
        () => create({ population: 100, referenceDate: '2007-12-01' }),
        'POPULATION_INCONSISTENT'
      );
    });

    it('reports one detail per inconsistent neighbour', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );
      recordRepository.getNextRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '2017-10-01' })
      );

      let error;
      try {
        create({ population: 10000, referenceDate: '2007-12-01' });
      } catch (err) {
        error = err;
      }

      expect(error.statusCode).toBe(400);
      expect(error.details).toHaveLength(2);
      expect(error.details[0].field).toBe('population');
      expect(error.details[0].message).toContain('1997-12-01');
      expect(error.details[1].message).toContain('2017-10-01');
    });

    it('skips the ratio check when a neighbour or the new value is 0', () => {
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 0, referenceDate: '1997-12-01' })
      );
      expect(() =>
        create({ population: 5000, referenceDate: '2007-12-01' })
      ).not.toThrow();

      recordRepository.getPreviousRecord.mockReturnValue(
        record({ population: 1000, referenceDate: '1997-12-01' })
      );
      expect(() =>
        create({ population: 0, referenceDate: '2007-12-01' })
      ).not.toThrow();
    });
  });

  describe('assertActionIsPossible: update and delete', () => {
    const run = (action, data, recordId = 5) =>
      populationRecordService.assertActionIsPossible(action, {
        villageId: VILLAGE_ID,
        recordId,
        data,
      });

    it.each(['update', 'delete'])(
      'rejects a missing record on %s',
      (action) => {
        recordRepository.getRecordById.mockReturnValue(undefined);

        expectError(() => run(action, {}), 'POPULATION_RECORD_NOT_FOUND');
      }
    );

    it.each(['update', 'delete'])(
      'rejects a record that belongs to another village on %s',
      (action) => {
        recordRepository.getRecordById.mockReturnValue(
          record({ villageId: 99 })
        );

        expectError(() => run(action, {}), 'POPULATION_RECORD_NOT_FOUND');
      }
    );

    it('rejects a missing village before looking at the record', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expectError(() => run('delete'), 'VILLAGE_NOT_FOUND');
      expect(recordRepository.getRecordById).not.toHaveBeenCalled();
    });

    it('lets a delete through without consistency checks', () => {
      recordRepository.getRecordById.mockReturnValue(record());

      expect(() => run('delete')).not.toThrow();
      expect(recordRepository.getPreviousRecord).not.toHaveBeenCalled();
      expect(recordRepository.getRecordByVillageAndDate).not.toHaveBeenCalled();
    });

    it('lets a record keep its own date on update (excludes itself)', () => {
      const existing = record();
      recordRepository.getRecordById.mockReturnValue(existing);
      recordRepository.getRecordByVillageAndDate.mockReturnValue(existing);

      expect(() => run('update', { population: 1100 })).not.toThrow();
      expect(recordRepository.getPreviousRecord).toHaveBeenCalledWith(
        VILLAGE_ID,
        '2007-12-01',
        5
      );
    });

    it('rejects moving a record onto a date used by another record', () => {
      recordRepository.getRecordById.mockReturnValue(record());
      recordRepository.getRecordByVillageAndDate.mockReturnValue(
        record({ id: 6, referenceDate: '2017-10-01' })
      );

      expectError(
        () => run('update', { referenceDate: '2017-10-01' }),
        'POPULATION_RECORD_ALREADY_EXISTS'
      );
    });

    it('checks consistency using the merged values of an update', () => {
      recordRepository.getRecordById.mockReturnValue(record());
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ id: 4, population: 1000, referenceDate: '1997-12-01' })
      );

      expectError(
        () => run('update', { population: 9000 }),
        'POPULATION_INCONSISTENT'
      );
      expect(recordRepository.getPreviousRecord).toHaveBeenCalledWith(
        VILLAGE_ID,
        '2007-12-01',
        5
      );
    });
  });

  describe('getPopulationHistory', () => {
    const query = { order: 'asc', limit: 20, offset: 0 };

    it('returns the page and the total', () => {
      recordRepository.getRecordsByVillage.mockReturnValue([record()]);
      recordRepository.countRecordsByVillage.mockReturnValue(7);

      const result = populationRecordService.getPopulationHistory(
        VILLAGE_ID,
        query
      );

      expect(result).toEqual({ data: [record()], total: 7 });
      expect(recordRepository.getRecordsByVillage).toHaveBeenCalledWith(
        VILLAGE_ID,
        query
      );
      expect(recordRepository.countRecordsByVillage).toHaveBeenCalledWith(
        VILLAGE_ID,
        query
      );
    });

    it('rejects a missing village', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expectError(
        () => populationRecordService.getPopulationHistory(VILLAGE_ID, query),
        'VILLAGE_NOT_FOUND'
      );
    });
  });

  describe('getLatestRecord', () => {
    it('returns the latest record', () => {
      recordRepository.getLatestRecord.mockReturnValue(record());

      expect(populationRecordService.getLatestRecord(VILLAGE_ID)).toEqual(
        record()
      );
    });

    it('throws when the village has no records', () => {
      recordRepository.getLatestRecord.mockReturnValue(undefined);

      expectError(
        () => populationRecordService.getLatestRecord(VILLAGE_ID),
        'POPULATION_RECORD_NOT_FOUND'
      );
    });

    it('rejects a missing village', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expectError(
        () => populationRecordService.getLatestRecord(VILLAGE_ID),
        'VILLAGE_NOT_FOUND'
      );
    });
  });

  describe('getRecord', () => {
    it('returns a record of the village', () => {
      recordRepository.getRecordById.mockReturnValue(record());

      expect(populationRecordService.getRecord(VILLAGE_ID, 5)).toEqual(
        record()
      );
    });

    it.each([
      ['does not exist', undefined],
      ['belongs to another village', record({ villageId: 99 })],
    ])('throws when the record %s', (_label, found) => {
      recordRepository.getRecordById.mockReturnValue(found);

      expectError(
        () => populationRecordService.getRecord(VILLAGE_ID, 5),
        'POPULATION_RECORD_NOT_FOUND'
      );
    });
  });

  describe('writes', () => {
    it('createRecord saves through the repository and clears the cache', () => {
      const data = { population: 500, referenceDate: '1997-12-01' };
      recordRepository.createRecord.mockReturnValue(record(data));

      const result = populationRecordService.createRecord(
        VILLAGE_ID,
        data,
        ADMIN_ID
      );

      expect(result).toEqual(record(data));
      expect(recordRepository.createRecord).toHaveBeenCalledWith(
        VILLAGE_ID,
        data,
        ADMIN_ID
      );
      expect(invalidateSpy).toHaveBeenCalledWith(`population:${VILLAGE_ID}:`);
    });

    it('createRecord saves nothing and keeps the cache when validation fails', () => {
      recordRepository.getRecordByVillageAndDate.mockReturnValue(record());

      expectError(
        () =>
          populationRecordService.createRecord(
            VILLAGE_ID,
            { population: 500, referenceDate: '2007-12-01' },
            ADMIN_ID
          ),
        'POPULATION_RECORD_ALREADY_EXISTS'
      );
      expect(recordRepository.createRecord).not.toHaveBeenCalled();
      expect(invalidateSpy).not.toHaveBeenCalled();
    });

    it('updateRecord saves through the repository and clears the cache', () => {
      recordRepository.getRecordById.mockReturnValue(record());
      recordRepository.updateRecord.mockReturnValue(
        record({ population: 1100 })
      );

      const result = populationRecordService.updateRecord(
        VILLAGE_ID,
        5,
        { population: 1100 },
        ADMIN_ID
      );

      expect(result.population).toBe(1100);
      expect(recordRepository.updateRecord).toHaveBeenCalledWith(
        5,
        { population: 1100 },
        ADMIN_ID
      );
      expect(invalidateSpy).toHaveBeenCalledWith(`population:${VILLAGE_ID}:`);
    });

    it('updateRecord rejects an inconsistent value without saving', () => {
      recordRepository.getRecordById.mockReturnValue(record());
      recordRepository.getPreviousRecord.mockReturnValue(
        record({ id: 4, population: 100, referenceDate: '1997-12-01' })
      );

      expectError(
        () =>
          populationRecordService.updateRecord(
            VILLAGE_ID,
            5,
            { population: 1000 },
            ADMIN_ID
          ),
        'POPULATION_INCONSISTENT'
      );
      expect(recordRepository.updateRecord).not.toHaveBeenCalled();
      expect(invalidateSpy).not.toHaveBeenCalled();
    });

    it('deleteRecord removes through the repository and clears the cache', () => {
      recordRepository.getRecordById.mockReturnValue(record());
      recordRepository.deleteRecord.mockReturnValue(record());

      populationRecordService.deleteRecord(VILLAGE_ID, 5, ADMIN_ID);

      expect(recordRepository.deleteRecord).toHaveBeenCalledWith(5, ADMIN_ID);
      expect(invalidateSpy).toHaveBeenCalledWith(`population:${VILLAGE_ID}:`);
    });

    it('deleteRecord throws for a missing record without deleting', () => {
      recordRepository.getRecordById.mockReturnValue(undefined);

      expectError(
        () => populationRecordService.deleteRecord(VILLAGE_ID, 5, ADMIN_ID),
        'POPULATION_RECORD_NOT_FOUND'
      );
      expect(recordRepository.deleteRecord).not.toHaveBeenCalled();
    });
  });
});
