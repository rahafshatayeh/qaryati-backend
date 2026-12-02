const heritageSummaryRepository = require('../repositories/heritageSummaryRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const getSummary = (villageId) => {
    if (!villageRepository.getVillageById(villageId)) throw Errors.villageNotFound();

    return { villageId, ...heritageSummaryRepository.getSummary(villageId) };
};

module.exports = { getSummary };
