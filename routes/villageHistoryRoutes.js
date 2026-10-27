const express = require('express');

const controller = require('../controllers/villageHistoryController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateParams = require('../middlewares/validateParams');
const { villageParentParamsSchema } = require('../utils/villageValidation');
const { villageHistorySchema } = require('../utils/villageHistoryValidation');

const router = express.Router();


router.get('/villages/:villageId/history', validateParams(villageParentParamsSchema), controller.getHistory);

router.put(
    '/villages/:villageId/history',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    validateBody(villageHistorySchema),
    controller.saveHistory
);
router.delete(
    '/villages/:villageId/history',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    controller.deleteHistory
);

module.exports = router;
