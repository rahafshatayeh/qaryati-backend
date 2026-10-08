const villageService = require('../services/villageService');

const getAllVillages = (req, res) => {
    const villages = villageService.getAllVillages();

    res.status(200).json(villages);
};

const getVillageById = (req, res) => {
    const id = Number(req.params.id);

    const village = villageService.getVillageById(id);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    res.status(200).json(village);
};

const createVillage = (req, res) => {
    const village = villageService.createVillage(req.body);

    res.status(201).json(village);
};

const updateVillage = (req, res) => {
    const id = Number(req.params.id);

    const village = villageService.updateVillage(id, req.body);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    res.status(200).json(village);
};

const deleteVillage = (req, res) => {
    const id = Number(req.params.id);

    const village = villageService.deleteVillage(id);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    res.status(200).json({
        message: 'Village deleted successfully',
    });
};

module.exports = {
    getAllVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};