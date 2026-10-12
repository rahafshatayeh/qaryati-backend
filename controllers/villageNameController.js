const villageNameService = require('../services/villageNameService');
const villageService = require('../services/villageService');
const { villageIdSchema } = require('../utils/villageValidation');
const { villageNameSchema } = require('../utils/villageNameValidation');

const getNamesByVillageId = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.villageId);

    if (!id.success) {
        return res.status(400).json({
            message: 'Invalid village ID',
        });
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    const names = villageNameService.getNamesByVillageId(id.data);

    return res.status(200).json({
        villageId: id.data,
        data: names,
    });
};

const createVillageName = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.villageId);

    if (!id.success) {
        return res.status(400).json({
            message: 'Invalid village ID',
        });
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    const validationResult = villageNameSchema.safeParse(req.body);

    if (!validationResult.success) {
        return res.status(400).json({
            message: 'Invalid village name data',
            errors: validationResult.error.issues,
        });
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

const updateVillageName = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.villageId);
    const nameId = villageIdSchema.safeParse(req.params.nameId);

    if (!id.success || !nameId.success) {
        return res.status(400).json({
            message: 'Invalid village ID or name ID',
        });
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    const existingName = villageNameService.getVillageNameById(
        nameId.data
    );

    if (!existingName || existingName.villageId !== id.data) {
        return res.status(404).json({
            message: 'Village name not found',
        });
    }

    const validationResult = villageNameSchema.safeParse(req.body);

    if (!validationResult.success) {
        return res.status(400).json({
            message: 'Invalid village name data',
            errors: validationResult.error.issues,
        });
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

const deleteVillageName = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.villageId);
    const nameId = villageIdSchema.safeParse(req.params.nameId);

    if (!id.success || !nameId.success) {
        return res.status(400).json({
            message: 'Invalid village ID or name ID',
        });
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    const existingName = villageNameService.getVillageNameById(
        nameId.data
    );

    if (!existingName || existingName.villageId !== id.data) {
        return res.status(404).json({
            message: 'Village name not found',
        });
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
