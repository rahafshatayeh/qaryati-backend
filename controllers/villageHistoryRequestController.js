const villageHistoryRequestService = require('../services/villageHistoryRequestService');

const submitRequest = (req, res, next) => {
  try {
    const request = villageHistoryRequestService.submitRequest(
      req.user.userId,
      req.body
    );

    res.status(201).json({
      message: 'Request submitted and waiting for admin review',
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

const getMyRequests = (req, res, next) => {
  try {
    res.status(200).json({
      data: villageHistoryRequestService.getMyRequests(req.user.userId),
    });
  } catch (error) {
    next(error);
  }
};

const getPendingRequests = (req, res, next) => {
  try {
    res
      .status(200)
      .json({ data: villageHistoryRequestService.getPendingRequests() });
  } catch (error) {
    next(error);
  }
};

const approveRequest = (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const result = villageHistoryRequestService.review(
      id,
      'approved',
      req.user.userId,
      req.body.reviewNote
    );

    res
      .status(200)
      .json({ message: 'Request approved and applied', data: result });
  } catch (error) {
    next(error);
  }
};

const rejectRequest = (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const result = villageHistoryRequestService.review(
      id,
      'rejected',
      req.user.userId,
      req.body.reviewNote
    );

    res.status(200).json({ message: 'Request rejected', data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitRequest,
  getMyRequests,
  getPendingRequests,
  approveRequest,
  rejectRequest,
};
