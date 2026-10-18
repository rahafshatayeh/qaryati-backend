const villageNameService = require('../services/villageNameService');
const villageService = require('../services/villageService');
const { Errors } = require('../utils/AppError');

const getNamesByVillageId = (req, res, next) => {
    const { villageId } = req.validated.params;

    if (!villageService.getVillageById(villageId)) {
        return next(Errors.villageNotFound());
    }

    res.status(200).json({
        villageId,
        data: villageNameService.getNamesByVillageId(villageId),
    });
};

const createVillageName = (req, res, next) => {
    const { villageId } = req.validated.params;

    if (!villageService.getVillageById(villageId)) {
        return next(Errors.villageNotFound());
    }

    const newName = villageNameService.createVillageName({ villageId, ...req.body }, req.user.userId);
    res.status(201).json({
        message: 'Village name created successfully',
        data: newName,
    });
};

const updateVillageName = (req, res, next) => {
    const { villageId, nameId } = req.validated.params;

    if (!villageService.getVillageById(villageId)) {
        return next(Errors.villageNotFound());
    }

    const existingName = villageNameService.getVillageNameById(nameId);
    if (!existingName || existingName.villageId !== villageId) {
        return next(Errors.villageNameNotFound());
    }

    const updatedName = villageNameService.updateVillageName(nameId, req.body, req.user.userId);
    res.status(200).json({
        message: 'Village name updated successfully',
        data: updatedName,
    });
};

const deleteVillageName = (req, res, next) => {
    const { villageId, nameId } = req.validated.params;

    if (!villageService.getVillageById(villageId)) {
        return next(Errors.villageNotFound());
    }

    const existingName = villageNameService.getVillageNameById(nameId);
    if (!existingName || existingName.villageId !== villageId) {
        return next(Errors.villageNameNotFound());
    }

    villageNameService.deleteVillageName(nameId, req.user.userId);

    res.status(200).json({ message: 'Village name deleted successfully' });
};

module.exports = {
    getNamesByVillageId,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};