const villageNameService = require('../services/villageNameService');
const villageService = require('../services/villageService');
const { Errors } = require('../utils/AppError');
const { villageIdSchema } = require('../utils/villageValidation');
const { villageNameSchema } = require('../utils/villageNameValidation');

const getNamesByVillageId = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.villageId);

    if (!id.success) {
        return next(Errors.invalidInput('Invalid village ID', id.error.issues));
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    const names = villageNameService.getNamesByVillageId(id.data);

    return res.status(200).json({
        villageId: id.data,
        data: names,
    });
};

const createVillageName = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.villageId);

    if (!id.success) {
        return next(Errors.invalidInput('Invalid village ID', id.error.issues));
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    const validationResult = villageNameSchema.safeParse(req.body);

    if (!validationResult.success) {
        return next(Errors.invalidInput('Invalid village name data', validationResult.error.issues));
    }

    const newName = villageNameService.createVillageName({
        villageId: id.data,
        ...validationResult.data,
    });

    return res.status(201).json({
        message: 'Village name created successfully',
        data: newName,
    });
};

const updateVillageName = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.villageId);
    const nameId = villageIdSchema.safeParse(req.params.nameId);

    if (!id.success || !nameId.success) {
        return next(
            Errors.invalidInput('Invalid village ID or name ID', [
                ...(id.success ? [] : id.error.issues),
                ...(nameId.success ? [] : nameId.error.issues),
            ])
        );
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    const existingName = villageNameService.getVillageNameById(
        nameId.data
    );

    if (!existingName || existingName.villageId !== id.data) {
        return next(Errors.villageNameNotFound());
    }

    const validationResult = villageNameSchema.safeParse(req.body);

    if (!validationResult.success) {
        return next(Errors.invalidInput('Invalid village name data', validationResult.error.issues));
    }

    const updatedName = villageNameService.updateVillageName(
        nameId.data,
        validationResult.data
    );

    return res.status(200).json({
        message: 'Village name updated successfully',
        data: updatedName,
    });
};

const deleteVillageName = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.villageId);
    const nameId = villageIdSchema.safeParse(req.params.nameId);

    if (!id.success || !nameId.success) {
        return next(
            Errors.invalidInput('Invalid village ID or name ID', [
                ...(id.success ? [] : id.error.issues),
                ...(nameId.success ? [] : nameId.error.issues),
            ])
        );
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    const existingName = villageNameService.getVillageNameById(
        nameId.data
    );

    if (!existingName || existingName.villageId !== id.data) {
        return next(Errors.villageNameNotFound());
    }

    villageNameService.deleteVillageName(nameId.data);

    return res.status(200).json({
        message: 'Village name deleted successfully',
    });
};

module.exports = {
    getNamesByVillageId,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};