const express = require('express');

const controller = require('../controllers/culturalItemController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateQuery = require('../middlewares/validateQuery');
const validateParams = require('../middlewares/validateParams');
const { villageParentParamsSchema } = require('../utils/villageValidation');
const {
    culturalItemSchema,
    culturalItemParamsSchema,
    listCulturalItemsQuerySchema,
} = require('../utils/culturalItemValidation');

const router = express.Router();


router.get(
    '/villages/:villageId/cultural-items',
    validateParams(villageParentParamsSchema),
    validateQuery(listCulturalItemsQuerySchema),
    controller.listItems
);
router.get(
    '/villages/:villageId/cultural-items/:itemId',
    validateParams(culturalItemParamsSchema),
    controller.getItem
);

router.post(
    '/villages/:villageId/cultural-items',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    validateBody(culturalItemSchema),
    controller.createItem
);
router.put(
    '/villages/:villageId/cultural-items/:itemId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(culturalItemParamsSchema),
    validateBody(culturalItemSchema),
    controller.updateItem
);
router.delete(
    '/villages/:villageId/cultural-items/:itemId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(culturalItemParamsSchema),
    controller.deleteItem
);

module.exports = router;
