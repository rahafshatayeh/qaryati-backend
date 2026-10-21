const requestService = require('../services/neighboringLocationRequestService');

const submitRequest = (req, res, next) => {
    try {
        const request = requestService.submitRequest(req.user.userId, req.body);

        return res.status(201).json({
            success: true,
            message: 'Neighboring location request submitted and waiting for admin review',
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
            message: 'Your neighboring location requests retrieved successfully',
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
            message: 'Pending neighboring location requests retrieved successfully',
            data: requestService.getPendingRequests(),
        });
    } catch (error) {
        return next(error);
    }
};

const approveRequest = (req, res, next) => {
    try {
        const { id } = req.validated.params;
        const result = requestService.review(id, 'approved', req.user.userId, req.body.reviewNote);

        return res.status(200).json({
            success: true,
            message: 'Neighboring location request approved and applied',
            data: result,
        });
    } catch (error) {
        return next(error);
    }
};

const rejectRequest = (req, res, next) => {
    try {
        const { id } = req.validated.params;
        const result = requestService.review(id, 'rejected', req.user.userId, req.body.reviewNote);

        return res.status(200).json({
            success: true,
            message: 'Neighboring location request rejected',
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