const villageService = require('../services/villageService');
const { Errors } = require('../utils/AppError');

const getAllVillages = (req, res) => {
    const { page, limit, search, sortBy, order, governorate, municipality } = req.validated.query;
    const offset = (page - 1) * limit;

    const { data, total } = villageService.getAllVillages({
        limit,
        offset,
        search,
        sortBy,
        order,
        governorate,
        municipality,
    });

    res.status(200).json({
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        search,
        sortBy,
        order,
        governorate,
        municipality,
        data,
    });
};

const getVillageById = (req, res, next) => {
    const { id } = req.validated.params;

    const village = villageService.getVillageById(id);
    if (!village) return next(Errors.villageNotFound());

    res.status(200).json(village);
};

const createVillage = (req, res) => {
    const village = villageService.createVillage(req.body, req.user.userId);
    res.status(201).json(village);
};

const updateVillage = (req, res, next) => {
    const { id } = req.validated.params;

    const village = villageService.updateVillage(id, req.body, req.user.userId);
    if (!village) return next(Errors.villageNotFound());

    res.status(200).json(village);
};

const deleteVillage = (req, res, next) => {
    const { id } = req.validated.params;

    const village = villageService.deleteVillage(id, req.user.userId);
    if (!village) return next(Errors.villageNotFound());

    res.status(200).json({ message: 'Village deleted successfully' });
};

module.exports = {
    getAllVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};