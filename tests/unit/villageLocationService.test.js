
jest.mock('../../repositories/villageLocationRepository');
jest.mock('../../repositories/villageRepository');

const villageLocationService = require('../../services/villageLocationService');
const villageLocationRepository = require('../../repositories/villageLocationRepository');
const villageRepository = require('../../repositories/villageRepository');

describe('villageLocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const location = {
    id: 1,
    villageId: 1,
    latitude: 32.2211,
    longitude: 35.2544,
    coordinatesSource: 'OpenStreetMap',
    locationSummary: 'Located in Nablus',
    terrain: 'Mountainous',
    accessDescription: 'Accessible by road',
    elevationMeters: 550,
    landAreaDunums: 1200,
  };

  describe('getVillageLocationByVillageId', () => {
    it('returns village location successfully', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 1 });
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        location
      );

      const result =
        villageLocationService.getVillageLocationByVillageId(1);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(location);
    });

    it('throws when village does not exist', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expect(() =>
        villageLocationService.getVillageLocationByVillageId(999)
      ).toThrow(
        expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
      );

      expect(
        villageLocationRepository.getVillageLocationByVillageId
      ).not.toHaveBeenCalled();
    });

    it('throws when location does not exist', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 1 });
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        undefined
      );

      expect(() =>
        villageLocationService.getVillageLocationByVillageId(1)
      ).toThrow(
        expect.objectContaining({ code: 'VILLAGE_LOCATION_NOT_FOUND' })
      );
    });
  });

  describe('location read methods', () => {
    const cases = [
      [
        'getVillageLatitudeByVillageId',
        'getVillageLatitudeByVillageId',
        { latitude: 32.2211 },
      ],
      [
        'getVillageLongitudeByVillageId',
        'getVillageLongitudeByVillageId',
        { longitude: 35.2544 },
      ],
      [
        'getVillageLocationSummaryByVillageId',
        'getVillageLocationSummaryByVillageId',
        { locationSummary: 'Located in Nablus' },
      ],
      [
        'getVillageCoordinatesByVillageId',
        'getVillageCoordinatesByVillageId',
        { latitude: 32.2211, longitude: 35.2544 },
      ],
      [
        'getVillageTerrainByVillageId',
        'getVillageTerrainByVillageId',
        { terrain: 'Mountainous' },
      ],
      [
        'getVillageAccessDescriptionByVillageId',
        'getVillageAccessDescriptionByVillageId',
        { accessDescription: 'Accessible by road' },
      ],
      [
        'getVillageMeasurementsByVillageId',
        'getVillageMeasurementsByVillageId',
        { elevationMeters: 550, landAreaDunums: 1200 },
      ],
    ];

    it.each(cases)(
      '%s returns data successfully',
      (serviceMethod, repositoryMethod, expected) => {
        villageLocationRepository[repositoryMethod].mockReturnValue(expected);

        const result = villageLocationService[serviceMethod](1);

        expect(result.success).toBe(true);
        expect(result.data).toEqual(expected);
        expect(
          villageLocationRepository[repositoryMethod]
        ).toHaveBeenCalledWith(1);
      }
    );

    it.each(cases)(
      '%s throws when location is missing',
      (serviceMethod, repositoryMethod) => {
        villageLocationRepository[repositoryMethod].mockReturnValue(
          undefined
        );

        expect(() =>
          villageLocationService[serviceMethod](1)
        ).toThrow(
          expect.objectContaining({
            code: 'VILLAGE_LOCATION_NOT_FOUND',
          })
        );
      }
    );
  });

  describe('createVillageLocation', () => {
    it('creates a location successfully', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 1 });
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        undefined
      );
      villageLocationRepository.createVillageLocation.mockReturnValue(
        location
      );

      const result = villageLocationService.createVillageLocation(
        {
          villageId: 1,
          latitude: 32.2211,
          longitude: 35.2544,
        },
        10
      );

      expect(
        villageLocationRepository.createVillageLocation
      ).toHaveBeenCalledWith(
        {
          villageId: 1,
          latitude: 32.2211,
          longitude: 35.2544,
        },
        10
      );

      expect(result.success).toBe(true);
      expect(result.data).toEqual(location);
    });

    it('throws when village does not exist', () => {
      villageRepository.getVillageById.mockReturnValue(undefined);

      expect(() =>
        villageLocationService.createVillageLocation(
          { villageId: 999 },
          10
        )
      ).toThrow(
        expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
      );

      expect(
        villageLocationRepository.createVillageLocation
      ).not.toHaveBeenCalled();
    });

    it('throws when location already exists', () => {
      villageRepository.getVillageById.mockReturnValue({ id: 1 });
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        location
      );

      expect(() =>
        villageLocationService.createVillageLocation(
          { villageId: 1 },
          10
        )
      ).toThrow(
        expect.objectContaining({
          code: 'VILLAGE_LOCATION_ALREADY_EXISTS',
        })
      );

      expect(
        villageLocationRepository.createVillageLocation
      ).not.toHaveBeenCalled();
    });
  });

  describe('updateVillageLocationByVillageId', () => {
    it('updates an existing location', () => {
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        location
      );
      villageLocationRepository.updateVillageLocationByVillageId.mockReturnValue(
        { ...location, terrain: 'Hilly' }
      );

      const result =
        villageLocationService.updateVillageLocationByVillageId(
          1,
          { terrain: 'Hilly' },
          10
        );

      expect(
        villageLocationRepository.updateVillageLocationByVillageId
      ).toHaveBeenCalledWith(1, { terrain: 'Hilly' }, 10);

      expect(result.success).toBe(true);
      expect(result.data.terrain).toBe('Hilly');
    });

    it('throws when location does not exist', () => {
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        undefined
      );

      expect(() =>
        villageLocationService.updateVillageLocationByVillageId(
          1,
          { terrain: 'Hilly' },
          10
        )
      ).toThrow(
        expect.objectContaining({
          code: 'VILLAGE_LOCATION_NOT_FOUND',
        })
      );

      expect(
        villageLocationRepository.updateVillageLocationByVillageId
      ).not.toHaveBeenCalled();
    });
  });

  describe('deleteVillageLocationByVillageId', () => {
    it('deletes an existing location', () => {
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        location
      );

      const result =
        villageLocationService.deleteVillageLocationByVillageId(1, 10);

      expect(
        villageLocationRepository.deleteVillageLocationByVillageId
      ).toHaveBeenCalledWith(1, 10);

      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });

    it('throws when location does not exist', () => {
      villageLocationRepository.getVillageLocationByVillageId.mockReturnValue(
        undefined
      );

      expect(() =>
        villageLocationService.deleteVillageLocationByVillageId(1, 10)
      ).toThrow(
        expect.objectContaining({
          code: 'VILLAGE_LOCATION_NOT_FOUND',
        })
      );

      expect(
        villageLocationRepository.deleteVillageLocationByVillageId
      ).not.toHaveBeenCalled();
    });
  });

  describe('getNearbyVillages', () => {
    it('returns nearby villages with rounded distances', () => {
      villageLocationRepository.findNearbyVillageLocations.mockReturnValue([
        {
          villageId: 2,
          distanceKm: 5.678,
        },
        {
          villageId: 3,
          distanceKm: 10.124,
        },
      ]);

      const query = {
        lat: 32.22,
        lng: 35.25,
        radiusKm: 10,
        limit: 20,
        offset: 0,
      };

      const result = villageLocationService.getNearbyVillages(query);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([
        { villageId: 2, distanceKm: 5.68 },
        { villageId: 3, distanceKm: 10.12 },
      ]);

      expect(result.pagination).toEqual({
        limit: 20,
        offset: 0,
        count: 2,
      });

      expect(
        villageLocationRepository.findNearbyVillageLocations
      ).toHaveBeenCalledWith(query);
    });

    it('returns an empty list when no nearby villages exist', () => {
      villageLocationRepository.findNearbyVillageLocations.mockReturnValue(
        []
      );

      const result = villageLocationService.getNearbyVillages({
        lat: 32.22,
        lng: 35.25,
        radiusKm: 10,
        limit: 20,
        offset: 0,
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
      expect(result.pagination.count).toBe(0);
    });
  });
});
