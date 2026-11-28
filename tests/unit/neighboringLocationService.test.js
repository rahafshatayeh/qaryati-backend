
jest.mock('../../repositories/neighboringLocationRepository');
jest.mock('../../repositories/villageRepository');

const neighboringLocationService = require('../../services/neighboringLocationService');
const neighboringLocationRepository = require('../../repositories/neighboringLocationRepository');
const villageRepository = require('../../repositories/villageRepository');

describe('neighboringLocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const neighbor = {
    id: 1,
    villageId: 10,
    neighborName: 'Beit Furik',
    neighborType: 'Village',
    direction: 'east',
    distanceKm: 5,
    sourceInfo: 'Official source',
  };

  describe('getNeighboringLocationsByVillageId', () => {
    it('returns neighboring locations', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 10 });

      neighboringLocationRepository.getNeighboringLocationsByVillageId.mockReturnValue(
        [neighbor]
      );

      const result =
        neighboringLocationService.getNeighboringLocationsByVillageId(10);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([neighbor]);
    });

    it('throws when village does not exist', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expect(() =>
        neighboringLocationService.getNeighboringLocationsByVillageId(999)
      ).toThrow(
        expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
      );

      expect(
        neighboringLocationRepository.getNeighboringLocationsByVillageId
      ).not.toHaveBeenCalled();
    });

    it('returns an empty list when there are no neighbors', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 10 });

      neighboringLocationRepository.getNeighboringLocationsByVillageId.mockReturnValue(
        []
      );

      const result =
        neighboringLocationService.getNeighboringLocationsByVillageId(10);

      expect(result.data).toEqual([]);
    });
  });

  describe('getNeighboringLocationById', () => {
    it('returns a neighboring location', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        neighbor
      );

      const result =
        neighboringLocationService.getNeighboringLocationById(10, 1);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(neighbor);
    });

    it('throws when neighboring location does not exist', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        undefined
      );

      expect(() =>
        neighboringLocationService.getNeighboringLocationById(10, 999)
      ).toThrow(
        expect.objectContaining({
          code: 'NEIGHBORING_LOCATION_NOT_FOUND',
        })
      );
    });

    it('does not return a neighbor belonging to another village', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        { ...neighbor, villageId: 20 }
      );

      expect(() =>
        neighboringLocationService.getNeighboringLocationById(10, 1)
      ).toThrow(
        expect.objectContaining({
          code: 'NEIGHBORING_LOCATION_NOT_FOUND',
        })
      );
    });
  });

  describe('createNeighboringLocation', () => {
    it('creates a neighboring location', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 10 });

      neighboringLocationRepository.createNeighboringLocation.mockReturnValue(
        neighbor
      );

      const result =
        neighboringLocationService.createNeighboringLocation(
          {
            villageId: 10,
            neighborName: 'Beit Furik',
          },
          5
        );

      expect(
        neighboringLocationRepository.createNeighboringLocation
      ).toHaveBeenCalledWith(
        {
          villageId: 10,
          neighborName: 'Beit Furik',
        },
        5
      );

      expect(result.success).toBe(true);
      expect(result.data).toEqual(neighbor);
    });

    it('throws when village does not exist', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expect(() =>
        neighboringLocationService.createNeighboringLocation(
          { villageId: 999, neighborName: 'Test' },
          5
        )
      ).toThrow(
        expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
      );

      expect(
        neighboringLocationRepository.createNeighboringLocation
      ).not.toHaveBeenCalled();
    });
  });

  describe('updateNeighboringLocationById', () => {
    it('updates an existing neighboring location', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        neighbor
      );

      neighboringLocationRepository.updateNeighboringLocationById.mockReturnValue(
        { ...neighbor, distanceKm: 7 }
      );

      const result =
        neighboringLocationService.updateNeighboringLocationById(
          10,
          1,
          { distanceKm: 7 },
          5
        );

      expect(
        neighboringLocationRepository.updateNeighboringLocationById
      ).toHaveBeenCalledWith(1, { distanceKm: 7 }, 5);

      expect(result.success).toBe(true);
      expect(result.data.distanceKm).toBe(7);
    });

    it('throws when neighbor does not belong to village', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        { ...neighbor, villageId: 20 }
      );

      expect(() =>
        neighboringLocationService.updateNeighboringLocationById(
          10,
          1,
          { distanceKm: 7 },
          5
        )
      ).toThrow(
        expect.objectContaining({
          code: 'NEIGHBORING_LOCATION_NOT_FOUND',
        })
      );

      expect(
        neighboringLocationRepository.updateNeighboringLocationById
      ).not.toHaveBeenCalled();
    });
  });

  describe('deleteNeighboringLocationById', () => {
    it('deletes an existing neighboring location', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        neighbor
      );

      const result =
        neighboringLocationService.deleteNeighboringLocationById(
          10,
          1,
          5
        );

      expect(
        neighboringLocationRepository.deleteNeighboringLocationById
      ).toHaveBeenCalledWith(1, 5);

      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });

    it('throws when neighbor does not exist', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        undefined
      );

      expect(() =>
        neighboringLocationService.deleteNeighboringLocationById(
          10,
          999,
          5
        )
      ).toThrow(
        expect.objectContaining({
          code: 'NEIGHBORING_LOCATION_NOT_FOUND',
        })
      );

      expect(
        neighboringLocationRepository.deleteNeighboringLocationById
      ).not.toHaveBeenCalled();
    });

    it('does not delete a neighbor belonging to another village', () => {
      neighboringLocationRepository.getNeighboringLocationById.mockReturnValue(
        { ...neighbor, villageId: 20 }
      );

      expect(() =>
        neighboringLocationService.deleteNeighboringLocationById(
          10,
          1,
          5
        )
      ).toThrow(
        expect.objectContaining({
          code: 'NEIGHBORING_LOCATION_NOT_FOUND',
        })
      );

      expect(
        neighboringLocationRepository.deleteNeighboringLocationById
      ).not.toHaveBeenCalled();
    });
  });
});
