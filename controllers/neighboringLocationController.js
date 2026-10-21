const { z } = require('zod');
const neighboringLocationService = require('../services/neighboringLocationService');
const { Errors } = require('../utils/AppError');
const { villageIdSchema } = require('../utils/villageValidation');

const locationIdSchema = z.coerce.number().int().positive();

const parseVillageId = (req) => {
    const result = villageIdSchema.safeParse(req.params.villageId);

    if (!result.success) {
        throw Errors.invalidInput('Invalid village ID', result.error.issues);
    }

    return result.data;
};

const parseLocationId = (req) => {
    const result = locationIdSchema.safeParse(req.params.id);

    if (!result.success) {
        throw Errors.invalidInput('Invalid neighboring location ID', result.error.issues);
    }

    return result.data;
};

const getNeighboringLocationsByVillage = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const result = neighboringLocationService.getNeighboringLocationsByVillageId(villageId);
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};

const getNeighboringLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const id = parseLocationId(req);
        const result = neighboringLocationService.getNeighboringLocationById(villageId, id);
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};

const createNeighboringLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const result = neighboringLocationService.createNeighboringLocation(
            { ...req.body, villageId },
            req.user.userId
        );
        return res.status(201).json(result);
    } catch (error) {
        return next(error);
    }
};

const updateNeighboringLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const id = parseLocationId(req);
        const result = neighboringLocationService.updateNeighboringLocationById(
            villageId,
            id,
            req.body,
            req.user.userId
        );
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};

const deleteNeighboringLocation = (req, res, next) => {
    try {
        const villageId = parseVillageId(req);
        const id = parseLocationId(req);
        const result = neighboringLocationService.deleteNeighboringLocationById(
            villageId,
            id,
            req.user.userId
        );
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getNeighboringLocationsByVillage,
    getNeighboringLocation,
    createNeighboringLocation,
    updateNeighboringLocation,
    deleteNeighboringLocation,
};