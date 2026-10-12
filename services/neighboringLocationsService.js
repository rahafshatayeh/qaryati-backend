const neighboringLocationRepository = require('../repositories/neighboringLocationRepository');
const villageRepository = require('../repositories/villageRepository');

const getNeighboringLocationsByVillageId = (villageId) => {
    const village = villageRepository.getVillageById(villageId);
    if (!village) {
        const error = new Error('Village not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_NOT_FOUND';
        throw error;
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
        const error = new Error('Neighboring location not found');
        error.statusCode = 404;
        error.errorCode = 'NEIGHBORING_LOCATION_NOT_FOUND';
        throw error;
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
        const error = new Error('Village not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_NOT_FOUND';
        throw error;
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
        const error = new Error('Neighboring location not found');
        error.statusCode = 404;
        error.errorCode = 'NEIGHBORING_LOCATION_NOT_FOUND';
        throw error;
    }

    if (locationData.villageId && locationData.villageId !== existingLocation.villageId) {
        const village = villageRepository.getVillageById(locationData.villageId);
        if (!village) {
            const error = new Error('Village not found');
            error.statusCode = 404;
            error.errorCode = 'VILLAGE_NOT_FOUND';
            throw error;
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
        const error = new Error('Neighboring location not found');
        error.statusCode = 404;
        error.errorCode = 'NEIGHBORING_LOCATION_NOT_FOUND';
        throw error;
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