const neighboringLocationRepository = require('../repositories/neighboringLocationRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const assertVillageExists = (villageId) => {
    const village = villageRepository.getVillageById(villageId);
    if (!village) throw Errors.villageNotFound();
};

const getOwnedNeighbor = (villageId, id) => {
    const location = neighboringLocationRepository.getNeighboringLocationById(id);
    if (!location || location.villageId !== villageId) {
        throw Errors.neighboringLocationNotFound();
    }
    return location;
};

const getNeighboringLocationsByVillageId = (villageId) => {
    assertVillageExists(villageId);

    const locations = neighboringLocationRepository.getNeighboringLocationsByVillageId(villageId);
    return {
        success: true,
        message: 'Neighboring locations retrieved successfully',
        data: locations,
    };
};

const getNeighboringLocationById = (villageId, id) => {
    const location = getOwnedNeighbor(villageId, id);
    return {
        success: true,
        message: 'Neighboring location retrieved successfully',
        data: location,
    };
};

const createNeighboringLocation = (locationData, adminId) => {
    assertVillageExists(locationData.villageId);

    const newLocation = neighboringLocationRepository.createNeighboringLocation(locationData, adminId);
    return {
        success: true,
        message: 'Neighboring location created successfully',
        data: newLocation,
    };
};

const updateNeighboringLocationById = (villageId, id, locationData, adminId) => {
    getOwnedNeighbor(villageId, id);

    const updatedLocation = neighboringLocationRepository.updateNeighboringLocationById(
        id,
        locationData,
        adminId
    );
    return {
        success: true,
        message: 'Neighboring location updated successfully',
        data: updatedLocation,
    };
};

const deleteNeighboringLocationById = (villageId, id, adminId) => {
    getOwnedNeighbor(villageId, id);

    neighboringLocationRepository.deleteNeighboringLocationById(id, adminId);
    return {
        success: true,
        message: 'Neighboring location deleted successfully',
        data: null,
    };
};

module.exports = {
    getNeighboringLocationsByVillageId,
    getNeighboringLocationById,
    createNeighboringLocation,
    updateNeighboringLocationById,
    deleteNeighboringLocationById,
};