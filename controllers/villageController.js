const villageService = require('../services/villageService');
const { Errors } = require('../utils/AppError');
const {
    villageSchema,
    villageIdSchema,
    paginationSchema,
    sortingSchema,
    filteringSchema,
} = require('../utils/villageValidation');

const getAllVillages = (req, res, next) => {
    const result = paginationSchema.safeParse(req.query);

    if (!result.success) {
        return next(Errors.invalidInput('Invalid pagination parameters', result.error.issues));
    }

    const { page, limit } = result.data;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    const sortingResult = sortingSchema.safeParse(req.query);

    if (!sortingResult.success) {
        return next(Errors.invalidInput('Invalid sorting parameters', sortingResult.error.issues));
    }

    const { sortBy, order } = sortingResult.data;

    const filteringResult = filteringSchema.safeParse({
        governorate: req.query.governorate,
        municipality: req.query.municipality,
    });

    if (!filteringResult.success) {
        return next(Errors.invalidInput('Invalid filtering parameters', filteringResult.error.issues));
    }

    const { governorate, municipality } = filteringResult.data;

    const villages = villageService.getAllVillages({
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
        search,
        sortBy,
        order,
        governorate,
        municipality,
        data: villages,
    });
};

const getVillageById = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return next(Errors.invalidInput('Invalid village ID', id.error.issues));
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    res.status(200).json(village);
};

const createVillage = (req, res, next) => {
    const result = villageSchema.safeParse(req.body);

    if (!result.success) {
        return next(Errors.invalidInput('Validation failed', result.error.issues));
    }

    const village = villageService.createVillage(result.data);

    res.status(201).json(village);
};

const updateVillage = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return next(Errors.invalidInput('Invalid village ID', id.error.issues));
    }

    const result = villageSchema.safeParse(req.body);

    if (!result.success) {
        return next(Errors.invalidInput('Validation failed', result.error.issues));
    }

    const village = villageService.updateVillage(id.data, result.data);

    if (!village) {
        return next(Errors.villageNotFound());
    }

    res.status(200).json(village);
};

const deleteVillage = (req, res, next) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return next(Errors.invalidInput('Invalid village ID', id.error.issues));
    }

    const village = villageService.deleteVillage(id.data);

    if (!village) {
        return next(Errors.villageNotFound());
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