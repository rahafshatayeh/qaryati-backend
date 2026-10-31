const villageLocationRepository = require('../repositories/villageLocationRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const getVillageLocationByVillageId = (villageId) => {
    const village = villageRepository.getVillageById(villageId);
    if (!village) {
        throw Errors.villageNotFound();
    }

    const location = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!location) {
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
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
        throw Errors.villageLocationNotFound();
    }
    return {
        success: true,
        message: 'Village measurements retrieved successfully',
        data,
    };
};

const createVillageLocation = (locationData, adminId) => {
    const village = villageRepository.getVillageById(locationData.villageId);
    if (!village) {
        throw Errors.villageNotFound();
    }

    const existingLocation = villageLocationRepository.getVillageLocationByVillageId(locationData.villageId);
    if (existingLocation) {
        throw Errors.villageLocationAlreadyExists();
    }

    const newLocation = villageLocationRepository.createVillageLocation(locationData, adminId);
    return {
        success: true,
        message: 'Village location created successfully',
        data: newLocation,
    };
};

const updateVillageLocationByVillageId = (villageId, locationData, adminId) => {
    const existing = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!existing) {
        throw Errors.villageLocationNotFound();
    }

    const updated = villageLocationRepository.updateVillageLocationByVillageId(villageId, locationData, adminId);
    return {
        success: true,
        message: 'Village location updated successfully',
        data: updated,
    };
};

const deleteVillageLocationByVillageId = (villageId, adminId) => {
    const existing = villageLocationRepository.getVillageLocationByVillageId(villageId);
    if (!existing) {
        throw Errors.villageLocationNotFound();
    }

    villageLocationRepository.deleteVillageLocationByVillageId(villageId, adminId);
    return {
        success: true,
        message: 'Village location deleted successfully',
        data: null,
    };
};
const getNearbyVillages = (query) => {
    const rows = villageLocationRepository.findNearbyVillageLocations(query);

    return {
        success: true,
        message: 'Nearby villages retrieved successfully',
        data: rows.map((row) => ({
            ...row,
            distanceKm: Number(row.distanceKm.toFixed(2)),
        })),
        pagination: {
            limit: query.limit,
            offset: query.offset,
            count: rows.length,
        },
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
    getNearbyVillages

};