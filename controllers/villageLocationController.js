const villageLocationService = require('../services/villageLocationService');
const { Errors } = require('../utils/AppError');
const { villageIdSchema } = require('../utils/villageValidation');
const { geoSearchQuerySchema } = require('../utils/geoSearchValidation');
const { geocodingService } = require('../services/geocoding');

const parseVillageId = (req) => {
    const result = villageIdSchema.safeParse(req.params.villageId);

    if (!result.success) {
        throw Errors.invalidInput('Invalid village ID', result.error.issues);
    }

    return result.data;
};

const getByVillageId = (serviceFn) => (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        return res.status(200).json(serviceFn(villageId));
    } catch (error) {
        return next(error);
    }
};

const getVillageLocation = getByVillageId(villageLocationService.getVillageLocationByVillageId);
const getVillageLatitude = getByVillageId(villageLocationService.getVillageLatitudeByVillageId);
const getVillageLongitude = getByVillageId(villageLocationService.getVillageLongitudeByVillageId);
const getVillageLocationSummary = getByVillageId(villageLocationService.getVillageLocationSummaryByVillageId);
const getVillageCoordinates = getByVillageId(villageLocationService.getVillageCoordinatesByVillageId);
const getVillageTerrain = getByVillageId(villageLocationService.getVillageTerrainByVillageId);
const getVillageAccessDescription = getByVillageId(villageLocationService.getVillageAccessDescriptionByVillageId);
const getVillageMeasurements = getByVillageId(villageLocationService.getVillageMeasurementsByVillageId);

const createVillageLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const result = villageLocationService.createVillageLocation(
            { ...req.body, villageId },
            req.user.userId
        );
        return res.status(201).json(result);
    } catch (error) {
        return next(error);
    }
};

const updateVillageLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const result = villageLocationService.updateVillageLocationByVillageId(
            villageId,
            req.body,
            req.user.userId
        );
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};

const deleteVillageLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const result = villageLocationService.deleteVillageLocationByVillageId(
            villageId,
            req.user.userId
        );
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};
const getNearbyVillages = (req, res, next) => {
    try {
        const result = geoSearchQuerySchema.safeParse(req.query);
        if (!result.success) {
            throw Errors.invalidInput('Invalid query parameters', result.error.issues);
        }
        return res.status(200).json(villageLocationService.getNearbyVillages(result.data));
    } catch (error) {
        return next(error);
    }
};

const geocodeAddress = async (req, res, next) => {
    try {
        const result = await geocodingService.geocode(req.query.q);

        if (!result) {
            return res.status(404).json({ message: 'No coordinates found for this query' });
        }

        return res.status(200).json({ message: 'Coordinates found', data: result });
    } catch (err) {
        return next(err);
    }
};
module.exports = {
    getVillageLocation,
    getVillageLatitude,
    getVillageLongitude,
    getVillageLocationSummary,
    getVillageCoordinates,
    getVillageTerrain,
    getVillageAccessDescription,
    getVillageMeasurements,
    createVillageLocation,
    updateVillageLocation,
    deleteVillageLocation,
    getNearbyVillages,
    geocodeAddress,
};