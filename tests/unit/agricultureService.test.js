
jest.mock('../../repositories/agricultureRepository');
jest.mock('../../repositories/villageRepository');

const agricultureRepository = require('../../repositories/agricultureRepository');
const villageRepository = require('../../repositories/villageRepository');
const agricultureService = require('../../services/agricultureService');

beforeEach(() => {
  jest.resetAllMocks();
  villageRepository.getVillageById.mockReturnValue({ id: 1 });
});

describe('agricultureService.getAllCrops', () => {
  it('returns all crops', () => {
    const crops = [
      { id: 1, name: 'Olives' },
      { id: 2, name: 'Wheat' },
    ];

    agricultureRepository.getAllCrops.mockReturnValue(crops);

    expect(agricultureService.getAllCrops()).toEqual(crops);
    expect(agricultureRepository.getAllCrops).toHaveBeenCalledTimes(1);
  });
});

describe('agricultureService.getCropById', () => {
  it('throws 404 when the crop does not exist', () => {
    agricultureRepository.getCropById.mockReturnValue(undefined);

    expect(() => agricultureService.getCropById(99)).toThrow(
      expect.objectContaining({ code: 'CROP_NOT_FOUND' })
    );
  });

  it('returns an existing crop', () => {
    const crop = { id: 1, name: 'Olives' };
    agricultureRepository.getCropById.mockReturnValue(crop);

    expect(agricultureService.getCropById(1)).toEqual(crop);
  });
});

describe('agricultureService.createCrop', () => {
  it('throws 409 when a crop with the same name exists', () => {
    agricultureRepository.getCropByName.mockReturnValue({
      id: 1,
      name: 'Olives',
    });

    expect(() =>
      agricultureService.createCrop({ name: 'Olives' })
    ).toThrow(
      expect.objectContaining({ code: 'CROP_ALREADY_EXISTS' })
    );

    expect(agricultureRepository.createCrop).not.toHaveBeenCalled();
  });

  it('creates a new crop', () => {
    const data = { name: 'Olives' };
    const created = { id: 1, ...data };

    agricultureRepository.getCropByName.mockReturnValue(undefined);
    agricultureRepository.createCrop.mockReturnValue(created);

    const result = agricultureService.createCrop(data);

    expect(agricultureRepository.createCrop).toHaveBeenCalledWith(data);
    expect(result).toEqual(created);
  });
});

describe('agricultureService.getCropsByVillageId', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() => agricultureService.getCropsByVillageId(99)).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );

    expect(
      agricultureRepository.getCropsByVillageId
    ).not.toHaveBeenCalled();
  });

  it('returns crops for an existing village', () => {
    const crops = [{ id: 1, name: 'Olives' }];

    agricultureRepository.getCropsByVillageId.mockReturnValue(crops);

    expect(agricultureService.getCropsByVillageId(1)).toEqual(crops);
    expect(
      agricultureRepository.getCropsByVillageId
    ).toHaveBeenCalledWith(1);
  });
});

describe('agricultureService.addCropToVillage', () => {
  it('throws 404 when the village does not exist', () => {
    villageRepository.getVillageById.mockReturnValue(undefined);

    expect(() => agricultureService.addCropToVillage(99, 1)).toThrow(
      expect.objectContaining({ code: 'VILLAGE_NOT_FOUND' })
    );

    expect(agricultureRepository.addCropToVillage).not.toHaveBeenCalled();
  });

  it('throws 404 when the crop does not exist', () => {
    agricultureRepository.getCropById.mockReturnValue(undefined);

    expect(() => agricultureService.addCropToVillage(1, 99)).toThrow(
      expect.objectContaining({ code: 'CROP_NOT_FOUND' })
    );
  });

  it('throws 409 when the crop is already linked to the village', () => {
    agricultureRepository.getCropById.mockReturnValue({
      id: 1,
      name: 'Olives',
    });

    agricultureRepository.getVillageCrop.mockReturnValue({
      villageId: 1,
      cropId: 1,
    });

    expect(() => agricultureService.addCropToVillage(1, 1)).toThrow(
      expect.objectContaining({ code: 'VILLAGE_CROP_ALREADY_EXISTS' })
    );

    expect(agricultureRepository.addCropToVillage).not.toHaveBeenCalled();
  });

  it('links a crop to a village successfully', () => {
    agricultureRepository.getCropById.mockReturnValue({
      id: 1,
      name: 'Olives',
    });

    agricultureRepository.getVillageCrop.mockReturnValue(undefined);
    agricultureRepository.addCropToVillage.mockReturnValue({
      villageId: 1,
      cropId: 1,
    });

    const result = agricultureService.addCropToVillage(1, 1);

    expect(agricultureRepository.addCropToVillage).toHaveBeenCalledWith(
      1,
      1
    );
    expect(result).toEqual({ villageId: 1, cropId: 1 });
  });
});

describe('agricultureService.removeCropFromVillage', () => {
  it('throws 404 when the crop is not linked to the village', () => {
    agricultureRepository.getVillageCrop.mockReturnValue(undefined);

    expect(() => agricultureService.removeCropFromVillage(1, 99)).toThrow(
      expect.objectContaining({ code: 'VILLAGE_CROP_NOT_FOUND' })
    );

    expect(
      agricultureRepository.removeCropFromVillage
    ).not.toHaveBeenCalled();
  });

  it('removes an existing crop-village relation', () => {
    const relation = { villageId: 1, cropId: 2 };

    agricultureRepository.getVillageCrop.mockReturnValue(relation);
    agricultureRepository.removeCropFromVillage.mockReturnValue(relation);

    const result = agricultureService.removeCropFromVillage(1, 2);

    expect(
      agricultureRepository.removeCropFromVillage
    ).toHaveBeenCalledWith(1, 2);
    expect(result).toEqual(relation);
  });
});
