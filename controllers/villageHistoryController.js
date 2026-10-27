const villageHistoryService = require('../services/villageHistoryService');

const getHistory = (req, res, next) => {
    try {
        const { villageId } = req.validated.params;

        res.status(200).json({ data: villageHistoryService.getHistory(villageId) });
    } catch (error) {
        next(error);
    }
};

const saveHistory = (req, res, next) => {
    try {
        const { villageId } = req.validated.params;
        const { created, history } = villageHistoryService.saveHistory(villageId, req.body, req.user.userId);

        res.status(created ? 201 : 200).json({
            message: created ? 'Village history created successfully' : 'Village history updated successfully',
            data: history,
        });
    } catch (error) {
        next(error);
    }
};

const deleteHistory = (req, res, next) => {
    try {
        const { villageId } = req.validated.params;
        villageHistoryService.deleteHistory(villageId, req.user.userId);

        res.status(200).json({ message: 'Village history deleted successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = { getHistory, saveHistory, deleteHistory };
