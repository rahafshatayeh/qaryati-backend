
jest.mock('../../repositories/communityFacilitiesRepository');
jest.mock('../../repositories/villageRepository');

const communityFacilitiesRepository = require('../../repositories/communityFacilitiesRepository');
const villageRepository = require('../../repositories/villageRepository');
const communityFacilitiesService = require('../../services/communityFacilitiesService');

beforeEach(() => {
  jest.resetAllMocks();
  villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('communityFacilitiesService.getFacilitiesByVillageId', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.getFacilitiesByVillageId(9)
    ).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );
  });

  it('returns facilities with pagination and filtering', () => {
    const options = {
      page: 2,
      limit: 10,
      sortBy: 'name',
      order: 'asc',
      type: 'school',
    };

    const expected = {
      data: [{ id: 1, name: 'Village School' }],
      total: 1,
    };

    communityFacilitiesRepository.getFacilitiesByVillageId.mockReturnValue(
      expected
    );

    const result =
      communityFacilitiesService.getFacilitiesByVillageId(1, options);

    expect(result).toEqual(expected);
    expect(
      communityFacilitiesRepository.getFacilitiesByVillageId
    ).toHaveBeenCalledWith(1, options);
  });
});

describe('communityFacilitiesService.getFacilityById', () => {
  it('throws 404 when the facility does not exist', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.getFacilityById(99)
    ).toThrow(
      expect.objectContaining({ code: 'FACILITY_NOT_FOUND' })
    );
  });

  it('returns the requested facility', () => {
    const facility = { id: 1, villageId: 1, name: 'Village School' };

    communityFacilitiesRepository.getFacilityById.mockReturnValue(facility);

    expect(communityFacilitiesService.getFacilityById(1)).toEqual(facility);
  });
});

describe('communityFacilitiesService.createFacility', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.createFacility({
        villageId: 9,
        name: 'Clinic',
        type: 'clinic',
      })
    ).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );
  });

  it('throws 409 when a facility with the same name exists', () => {
    communityFacilitiesRepository.getFacilityByVillageAndName.mockReturnValue({
      id: 5,
    });

    expect(() =>
      communityFacilitiesService.createFacility({
        villageId: 1,
        name: 'Clinic',
        type: 'clinic',
      })
    ).toThrow(
      expect.objectContaining({ code: 'FACILITY_ALREADY_EXISTS' })
    );

    expect(
      communityFacilitiesRepository.createFacility
    ).not.toHaveBeenCalled();
  });

  it('creates a facility successfully', () => {
    const data = {
      villageId: 1,
      name: 'Clinic',
      type: 'clinic',
    };

    communityFacilitiesRepository.getFacilityByVillageAndName.mockReturnValue(
      undefined
    );
    communityFacilitiesRepository.createFacility.mockReturnValue({
      id: 1,
      ...data,
    });

    const result = communityFacilitiesService.createFacility(data);

    expect(communityFacilitiesRepository.createFacility).toHaveBeenCalledWith(
      data
    );
    expect(result).toEqual({ id: 1, ...data });
  });
});

describe('communityFacilitiesService.updateFacility', () => {
  it('throws 404 when the facility does not exist', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.updateFacility(99, { name: 'New Name' })
    ).toThrow(
      expect.objectContaining({ code: 'FACILITY_NOT_FOUND' })
    );
  });

  it('throws 404 when the target village does not exist', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue({
      id: 3,
      villageId: 1,
      name: 'Clinic',
    });
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.updateFacility(3, { villageId: 9 })
    ).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );
  });

  it('throws 409 when another facility has the same name', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue({
      id: 3,
      villageId: 1,
      name: 'Clinic',
    });

    communityFacilitiesRepository.getFacilityByVillageAndName.mockReturnValue({
      id: 5,
      villageId: 1,
      name: 'School',
    });

    expect(() =>
      communityFacilitiesService.updateFacility(3, { name: 'School' })
    ).toThrow(
      expect.objectContaining({ code: 'FACILITY_ALREADY_EXISTS' })
    );
  });

  it('allows updating a facility without changing its name', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue({
      id: 3,
      villageId: 1,
      name: 'Clinic',
    });

    communityFacilitiesRepository.getFacilityByVillageAndName.mockReturnValue({
      id: 3,
      villageId: 1,
      name: 'Clinic',
    });

    communityFacilitiesRepository.updateFacility.mockReturnValue({
      id: 3,
      villageId: 1,
      name: 'Clinic',
      description: 'Updated description',
    });

    const result = communityFacilitiesService.updateFacility(3, {
      description: 'Updated description',
    });

    expect(communityFacilitiesRepository.updateFacility).toHaveBeenCalledWith(
      3,
      { description: 'Updated description' }
    );
    expect(result.description).toBe('Updated description');
  });
});

describe('communityFacilitiesService.deleteFacility', () => {
  it('throws 404 when the facility does not exist', () => {
    communityFacilitiesRepository.getFacilityById.mockReturnValue(undefined);

    expect(() =>
      communityFacilitiesService.deleteFacility(99)
    ).toThrow(
      expect.objectContaining({ code: 'FACILITY_NOT_FOUND' })
    );
  });

  it('deletes an existing facility', () => {
    const facility = { id: 3, villageId: 1, name: 'Clinic' };

    communityFacilitiesRepository.getFacilityById.mockReturnValue(facility);
    communityFacilitiesRepository.deleteFacility.mockReturnValue(facility);

    const result = communityFacilitiesService.deleteFacility(3);

    expect(communityFacilitiesRepository.deleteFacility).toHaveBeenCalledWith(
      3
    );
    expect(result).toEqual(facility);
  });
});
