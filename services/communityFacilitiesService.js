
const communityFacilitiesRepository = require('../repositories/communityFacilitiesRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

// Get all facilities in a village
const getFacilitiesByVillageId = (villageId) => {
  const village = villageRepository.getVillageById(villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  return communityFacilitiesRepository.getFacilitiesByVillageId(villageId);
};

// Get facility details
const getFacilityById = (facilityId) => {
  const facility = communityFacilitiesRepository.getFacilityById(facilityId);

  if (!facility) {
    throw Errors.facilityNotFound();
  }

  return facility;
};

// Filter facilities by village and type
const getFacilitiesByVillageAndType = (villageId, type) => {
  const village = villageRepository.getVillageById(villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  return communityFacilitiesRepository.getFacilitiesByVillageAndType(
    villageId,
    type
  );
};

// Create a new facility
const createFacility = (data) => {
  const village = villageRepository.getVillageById(data.villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  const existingFacility =
    communityFacilitiesRepository.getFacilityByVillageAndName(
      data.villageId,
      data.name
    );

  if (existingFacility) {
    throw Errors.facilityAlreadyExists();
  }

  return communityFacilitiesRepository.createFacility(data);
};

// Update an existing facility
const updateFacility = (facilityId, data) => {
  const facility = communityFacilitiesRepository.getFacilityById(facilityId);

  if (!facility) {
    throw Errors.facilityNotFound();
  }

  const villageId = data.villageId ?? facility.villageId;
  const name = data.name ?? facility.name;

  const village = villageRepository.getVillageById(villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  const existingFacility =
    communityFacilitiesRepository.getFacilityByVillageAndName(
      villageId,
      name
    );

  if (existingFacility && existingFacility.id !== facilityId) {
    throw Errors.facilityAlreadyExists();
  }

  return communityFacilitiesRepository.updateFacility(facilityId, data);
};

// Delete a facility
const deleteFacility = (facilityId) => {
  const facility = communityFacilitiesRepository.getFacilityById(facilityId);

  if (!facility) {
    throw Errors.facilityNotFound();
  }

  return communityFacilitiesRepository.deleteFacility(facilityId);
};

module.exports = {
  getFacilitiesByVillageId,
  getFacilityById,
  getFacilitiesByVillageAndType,
  createFacility,
  updateFacility,
  deleteFacility,
};
