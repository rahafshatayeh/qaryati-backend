const populationRecordService = require('../services/populationRecordService');
const {
  populationHistoryQuerySchema,
} = require('../utils/populationValidation');
const { Errors } = require('../utils/AppError');

const getHistory = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;

    const parsed = populationHistoryQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        Errors.invalidInput('Invalid query parameters', parsed.error.issues)
      );
    }

    const { page, limit, from, to, order } = parsed.data;
    const { data, total } = populationRecordService.getPopulationHistory(
      villageId,
      { from, to, order, limit, offset: (page - 1) * limit }
    );

    return res.status(200).json({
      success: true,
      message: 'Population history retrieved successfully',
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

const getLatest = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;

    return res.status(200).json({
      success: true,
      message: 'Latest population record retrieved successfully',
      data: populationRecordService.getLatestRecord(villageId),
    });
  } catch (error) {
    return next(error);
  }
};

const getRecord = (req, res, next) => {
  try {
    const { villageId, id } = req.validated.params;

    return res.status(200).json({
      success: true,
      message: 'Population record retrieved successfully',
      data: populationRecordService.getRecord(villageId, id),
    });
  } catch (error) {
    return next(error);
  }
};

const createRecord = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;

    return res.status(201).json({
      success: true,
      message: 'Population record created successfully',
      data: populationRecordService.createRecord(
        villageId,
        req.body,
        req.user.userId
      ),
    });
  } catch (error) {
    return next(error);
  }
};

const updateRecord = (req, res, next) => {
  try {
    const { villageId, id } = req.validated.params;

    return res.status(200).json({
      success: true,
      message: 'Population record updated successfully',
      data: populationRecordService.updateRecord(
        villageId,
        id,
        req.body,
        req.user.userId
      ),
    });
  } catch (error) {
    return next(error);
  }
};

const deleteRecord = (req, res, next) => {
  try {
    const { villageId, id } = req.validated.params;

    return res.status(200).json({
      success: true,
      message: 'Population record deleted successfully',
      data: populationRecordService.deleteRecord(
        villageId,
        id,
        req.user.userId
      ),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getHistory,
  getLatest,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
};
