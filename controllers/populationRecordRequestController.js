const requestService = require('../services/populationRecordRequestService');

const submitRequest = (req, res, next) => {
  try {
    const { villageId, action, populationRecordId, data } = req.body;
    const request = requestService.submitRequest(req.user.userId, villageId, {
      action,
      populationRecordId,
      data,
    });

    return res.status(201).json({
      success: true,
      message: 'Population request submitted and waiting for admin review',
      data: request,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyRequests = (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Your population requests retrieved successfully',
      data: requestService.getMyRequests(req.user.userId),
    });
  } catch (error) {
    return next(error);
  }
};

const getPendingRequests = (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Pending population requests retrieved successfully',
      data: requestService.getPendingRequests(),
    });
  } catch (error) {
    return next(error);
  }
};

const approveRequest = (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const result = requestService.review(
      id,
      'approved',
      req.user.userId,
      req.body.reviewNote
    );

    return res.status(200).json({
      success: true,
      message: 'Population request approved and applied',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const rejectRequest = (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const result = requestService.review(
      id,
      'rejected',
      req.user.userId,
      req.body.reviewNote
    );

    return res.status(200).json({
      success: true,
      message: 'Population request rejected',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  submitRequest,
  getMyRequests,
  getPendingRequests,
  approveRequest,
  rejectRequest,
};
