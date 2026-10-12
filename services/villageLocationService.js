const villageLocationRepository = require('../repositories/villageLocationRepository');
const villageRepository = require('../repositories/villageRepository');

const getVillageLocationByVillageId = (villageId) => {
    const village = villageRepository.getVillageById(villageId);
    if (!village) {
        const error = new Error('Village not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_NOT_FOUND';
        throw error;
    }

    const location = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!location) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }

    return {
        success: true,
        message: 'Village location retrieved successfully',
        data: location,
    };
};

const getVillageLatitudeByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageLatitudeByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village latitude retrieved successfully',
        data,
    };
};

const getVillageLongitudeByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageLongitudeByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village longitude retrieved successfully',
        data,
    };
};

const getVillageLocationSummaryByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageLocationSummaryByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village location summary retrieved successfully',
        data,
    };
};

const getVillageCoordinatesByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageCoordinatesByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village coordinates retrieved successfully',
        data,
    };
};

const getVillageTerrainByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageTerrainByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village terrain retrieved successfully',
        data,
    };
};

const getVillageAccessDescriptionByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageAccessDescriptionByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village access description retrieved successfully',
        data,
    };
};

const getVillageMeasurementsByVillageId = (villageId) => {
    const data = villageLocationRepository.getVillageMeasurementsByVillageId(villageId);
    if (!data) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }
    return {
        success: true,
        message: 'Village measurements retrieved successfully',
        data,
    };
};

const createVillageLocation = (locationData) => {
    const village = villageRepository.getVillageById(locationData.villageId);
    if (!village) {
        const error = new Error('Village not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_NOT_FOUND';
        throw error;
    }

   
    const existingLocation = villageLocationRepository.getVillageLocationByVillageId(locationData.villageId);
    if (existingLocation) {
        const error = new Error('Village location already exists for this village');
        error.statusCode = 409;
        error.errorCode = 'VILLAGE_LOCATION_ALREADY_EXISTS';
        throw error;
    }

    const newLocation = villageLocationRepository.createVillageLocation(locationData);
    return {
        success: true,
        message: 'Village location created successfully',
        data: newLocation,
    };
};

const updateVillageLocationByVillageId = (villageId, locationData) => {
    const existing = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!existing) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }

    const updated = villageLocationRepository.updateVillageLocationByVillageId(villageId, locationData);
    return {
        success: true,
        message: 'Village location updated successfully',
        data: updated,
    };
};

const deleteVillageLocationByVillageId = (villageId) => {
    const existing = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!existing) {
        const error = new Error('Village location not found');
        error.statusCode = 404;
        error.errorCode = 'VILLAGE_LOCATION_NOT_FOUND';
        throw error;
    }

    villageLocationRepository.deleteVillageLocationByVillageId(villageId);
    return {
        success: true,
        message: 'Village location deleted successfully',
        data: null,
    };
};

module.exports = {
    getVillageLocationByVillageId,
    getVillageLatitudeByVillageId,
    getVillageLongitudeByVillageId,
    getVillageLocationSummaryByVillageId,
    getVillageCoordinatesByVillageId,
    getVillageTerrainByVillageId,
    getVillageAccessDescriptionByVillageId,
    getVillageMeasurementsByVillageId,
    createVillageLocation,
    updateVillageLocationByVillageId,
    deleteVillageLocationByVillageId,
};