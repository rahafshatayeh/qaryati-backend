const heritageSummaryService = require('../services/heritageSummaryService');

const getSummary = (req, res, next) => {
    try {
        const { villageId } = req.validated.params;

        res.status(200).json({ data: heritageSummaryService.getSummary(villageId) });
    } catch (error) {
        next(error);
    }
};

module.exports = { getSummary };
