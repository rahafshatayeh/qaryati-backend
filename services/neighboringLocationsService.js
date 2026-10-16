const neighboringLocationRepository = require('../repositories/neighboringLocationRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const getNeighboringLocationsByVillageId = (villageId) => {
    const village = villageRepository.getVillageById(villageId);
    if (!village) {
        throw Errors.villageNotFound();
    }

    const locations = neighboringLocationRepository.getNeighboringLocationsByVillageId(villageId);
    return {
        success: true,
        message: 'Neighboring locations retrieved successfully',
        data: locations,
    };
};

const getNeighboringLocationById = (id) => {
    const location = neighboringLocationRepository.getNeighboringLocationById(id);
    if (!location) {
        throw Errors.neighboringLocationNotFound();
    }
    return {
        success: true,
        message: 'Neighboring location retrieved successfully',
        data: location,
    };
};

const createNeighboringLocation = (locationData) => {
    const village = villageRepository.getVillageById(locationData.villageId);
    if (!village) {
        throw Errors.villageNotFound();
    }

    const newLocation = neighboringLocationRepository.createNeighboringLocation(locationData);
    return {
        success: true,
        message: 'Neighboring location created successfully',
        data: newLocation,
    };
};

const updateNeighboringLocationById = (id, locationData) => {
    const existingLocation = neighboringLocationRepository.getNeighboringLocationById(id);
    if (!existingLocation) {
        throw Errors.neighboringLocationNotFound();
    }

    if (locationData.villageId && locationData.villageId !== existingLocation.villageId) {
        const village = villageRepository.getVillageById(locationData.villageId);
        if (!village) {
            throw Errors.villageNotFound();
        }
    }

    const updatedLocation = neighboringLocationRepository.updateNeighboringLocationById(id, locationData);
    return {
        success: true,
        message: 'Neighboring location updated successfully',
        data: updatedLocation,
    };
};

const deleteNeighboringLocationById = (id) => {
    const existingLocation = neighboringLocationRepository.getNeighboringLocationById(id);
    if (!existingLocation) {
        throw Errors.neighboringLocationNotFound();
    }

    neighboringLocationRepository.deleteNeighboringLocationById(id);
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