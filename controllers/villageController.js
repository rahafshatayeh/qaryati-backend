const villageService = require('../services/villageService');
const {
    villageSchema,
    villageIdSchema,
    paginationSchema,
    sortingSchema,
    filteringSchema,
} = require('../utils/villageValidation');

const getAllVillages = (req, res) => {
    const result = paginationSchema.safeParse(req.query);

    if (!result.success) {
        return res.status(400).json({
            message: 'Invalid pagination parameters',
            errors: result.error.issues,
        });
    }

    const { page, limit } = result.data;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    const sortingResult = sortingSchema.safeParse(req.query);

    if (!sortingResult.success) {
        return res.status(400).json({
            message: 'Invalid sorting parameters',
            errors: sortingResult.error.issues,
        });
    }

    const { sortBy, order } = sortingResult.data;

    const filteringResult = filteringSchema.safeParse({
        governorate: req.query.governorate,
        municipality: req.query.municipality,
    });

    if (!filteringResult.success) {
        return res.status(400).json({
            message: 'Invalid filtering parameters',
            errors: filteringResult.error.issues,
        });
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

const getVillageById = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return res.status(400).json({
            message: 'Invalid village ID',
            errors: id.error.issues,
        });
    }

    const village = villageService.getVillageById(id.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    res.status(200).json(village);
};

const createVillage = (req, res) => {
    const result = villageSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: 'Validation error',
            errors: result.error.issues,
        });
    }

    const village = villageService.createVillage(result.data);

    res.status(201).json(village);
};

const updateVillage = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return res.status(400).json({
            message: 'Invalid village ID',
            errors: id.error.issues,
        });
    }

    const result = villageSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: 'Validation error',
            errors: result.error.issues,
        });
    }

    const village = villageService.updateVillage(id.data, result.data);

    if (!village) {
        return res.status(404).json({
            message: 'Village not found',
        });
    }

    res.status(200).json(village);
};

const deleteVillage = (req, res) => {
    const id = villageIdSchema.safeParse(req.params.id);

    if (!id.success) {
        return res.status(400).json({
            message: "Invalid village ID",
            errors: id.error.issues,
        });
    }

    const village = villageService.deleteVillage(id.data);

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