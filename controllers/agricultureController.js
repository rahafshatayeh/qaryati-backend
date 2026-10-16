const agricultureService = require('../services/agricultureService');
const { AppError } = require('../utils/AppError');

const parseId = (value, fieldName) => {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new AppError(
            400,
            'INVALID_ID',
            `${fieldName} must be a positive integer`
        );
    }

    return id;
};

const getAllCrops = (req, res, next) => {
    try {
        const result = agricultureService.getAllCrops();

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const getCropById = (req, res, next) => {
    try {
        const cropId = parseId(req.params.cropId, 'cropId');

        const result = agricultureService.getCropById(cropId);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const getCropsByVillageId = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');

        const result = agricultureService.getCropsByVillageId(villageId);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const createCrop = (req, res, next) => {
    try {
        const result = agricultureService.createCrop(req.body);

        return res.status(201).json({
            success: true,
            message: 'Crop created successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const addCropToVillage = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');
        const cropId = parseId(req.params.cropId, 'cropId');

        const result = agricultureService.addCropToVillage(
            villageId,
            cropId
        );

        return res.status(201).json({
            success: true,
            message: 'Crop linked to village successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const removeCropFromVillage = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');
        const cropId = parseId(req.params.cropId, 'cropId');

        const result = agricultureService.removeCropFromVillage(
            villageId,
            cropId
        );

        return res.status(200).json({
            success: true,
            message: 'Crop removed from village successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getAllCrops,
    getCropById,
    getCropsByVillageId,
    createCrop,
    addCropToVillage,
    removeCropFromVillage
};