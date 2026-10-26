const economyService = require('../services/economyService');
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

const getAllActivities = (req, res, next) => {
    try {
        const result = economyService.getAllActivities();

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const getActivityById = (req, res, next) => {
    try {
        const activityId = parseId(req.params.activityId, 'activityId');

        const result = economyService.getActivityById(activityId);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const getActivitiesByVillageId = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');

        const result = economyService.getActivitiesByVillageId(villageId);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const createActivity = (req, res, next) => {
    try {
        const result = economyService.createActivity(req.body);

        return res.status(201).json({
            success: true,
            message: 'Economic activity created successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const addActivityToVillage = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');
        const activityId = parseId(req.params.activityId, 'activityId');

        const result = economyService.addActivityToVillage(
            villageId,
            activityId,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Economic activity linked to village successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const removeActivityFromVillage = (req, res, next) => {
    try {
        const villageId = parseId(req.params.villageId, 'villageId');
        const activityId = parseId(req.params.activityId, 'activityId');

        const result = economyService.removeActivityFromVillage(
            villageId,
            activityId
        );

        return res.status(200).json({
            success: true,
            message: 'Economic activity removed from village successfully',
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getAllActivities,
    getActivityById,
    getActivitiesByVillageId,
    createActivity,
    addActivityToVillage,
    removeActivityFromVillage,
};