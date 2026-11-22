
jest.mock('../../repositories/economyRepository');
jest.mock('../../repositories/villageRepository');

const economyRepository = require('../../repositories/economyRepository');
const villageRepository = require('../../repositories/villageRepository');
const economyService = require('../../services/economyService');

beforeEach(() => {
  jest.resetAllMocks();
  villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('economyService.getAllActivities', () => {
  it('returns all economic activities', () => {
    const activities = [
      { id: 1, name: 'Pottery' },
      { id: 2, name: 'Olive Oil Production' },
    ];

    economyRepository.getAllActivities.mockReturnValue(activities);

    expect(economyService.getAllActivities()).toEqual(activities);
    expect(economyRepository.getAllActivities).toHaveBeenCalledTimes(1);
  });
});

describe('economyService.getActivityById', () => {
  it('throws 404 when the activity does not exist', () => {
    economyRepository.getActivityById.mockReturnValue(undefined);

    expect(() => economyService.getActivityById(99)).toThrow(
      expect.objectContaining({ code: 'ACTIVITY_NOT_FOUND' })
    );
  });

  it('returns an existing activity', () => {
    const activity = { id: 1, name: 'Pottery' };
    economyRepository.getActivityById.mockReturnValue(activity);

    expect(economyService.getActivityById(1)).toEqual(activity);
  });
});

describe('economyService.createActivity', () => {
  it('throws 409 when an activity with the same name exists', () => {
    economyRepository.getActivityByName.mockReturnValue({
      id: 1,
      name: 'Pottery',
    });

    expect(() =>
      economyService.createActivity({ name: 'Pottery' })
    ).toThrow(
      expect.objectContaining({ code: 'ACTIVITY_ALREADY_EXISTS' })
    );

    expect(economyRepository.createActivity).not.toHaveBeenCalled();
  });

  it('creates a new economic activity', () => {
    const data = { name: 'Pottery' };
    const created = { id: 1, ...data };

    economyRepository.getActivityByName.mockReturnValue(undefined);
    economyRepository.createActivity.mockReturnValue(created);

    const result = economyService.createActivity(data);

    expect(economyRepository.createActivity).toHaveBeenCalledWith(data);
    expect(result).toEqual(created);
  });
});

describe('economyService.getActivitiesByVillageId', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() => economyService.getActivitiesByVillageId(99)).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );

    expect(
      economyRepository.getActivitiesByVillageId
    ).not.toHaveBeenCalled();
  });

  it('returns activities for an existing village', () => {
    const activities = [{ id: 1, name: 'Pottery' }];

    economyRepository.getActivitiesByVillageId.mockReturnValue(activities);

    expect(economyService.getActivitiesByVillageId(1)).toEqual(activities);
    expect(
      economyRepository.getActivitiesByVillageId
    ).toHaveBeenCalledWith(1);
  });
});

describe('economyService.addActivityToVillage', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() =>
      economyService.addActivityToVillage(99, 1, {})
    ).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );

    expect(economyRepository.addActivityToVillage).not.toHaveBeenCalled();
  });

  it('throws 404 when the activity does not exist', () => {
    economyRepository.getActivityById.mockReturnValue(undefined);

    expect(() =>
      economyService.addActivityToVillage(1, 99, {})
    ).toThrow(
      expect.objectContaining({ code: 'ACTIVITY_NOT_FOUND' })
    );
  });

  it('throws 409 when the activity is already linked to the village', () => {
    economyRepository.getActivityById.mockReturnValue({
      id: 1,
      name: 'Pottery',
    });

    economyRepository.getVillageActivity.mockReturnValue({
      villageId: 1,
      activityId: 1,
    });

    expect(() =>
      economyService.addActivityToVillage(1, 1, {})
    ).toThrow(
      expect.objectContaining({
        code: 'VILLAGE_ACTIVITY_ALREADY_EXISTS',
      })
    );

    expect(economyRepository.addActivityToVillage).not.toHaveBeenCalled();
  });

  it('links an activity to a village with additional data', () => {
    const data = {
      description: 'Traditional pottery production',
    };

    economyRepository.getActivityById.mockReturnValue({
      id: 1,
      name: 'Pottery',
    });

    economyRepository.getVillageActivity.mockReturnValue(undefined);
    economyRepository.addActivityToVillage.mockReturnValue({
      villageId: 1,
      activityId: 1,
      ...data,
    });

    const result = economyService.addActivityToVillage(1, 1, data);

    expect(economyRepository.addActivityToVillage).toHaveBeenCalledWith(
      1,
      1,
      data
    );

    expect(result).toEqual({
      villageId: 1,
      activityId: 1,
      ...data,
    });
  });
});

describe('economyService.removeActivityFromVillage', () => {
  it('throws 404 when the activity is not linked to the village', () => {
    economyRepository.getVillageActivity.mockReturnValue(undefined);

    expect(() =>
      economyService.removeActivityFromVillage(1, 99)
    ).toThrow(
      expect.objectContaining({ code: 'VILLAGE_ACTIVITY_NOT_FOUND' })
    );

    expect(
      economyRepository.removeActivityFromVillage
    ).not.toHaveBeenCalled();
  });

  it('removes an existing activity-village relation', () => {
    const relation = { villageId: 1, activityId: 2 };

    economyRepository.getVillageActivity.mockReturnValue(relation);
    economyRepository.removeActivityFromVillage.mockReturnValue(relation);

    const result = economyService.removeActivityFromVillage(1, 2);

    expect(
      economyRepository.removeActivityFromVillage
    ).toHaveBeenCalledWith(1, 2);

    expect(result).toEqual(relation);
  });
});
