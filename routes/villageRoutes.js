const express = require('express');

const villageController = require('../controllers/villageController');
const villageNameController = require('../controllers/villageNameController');

const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateQuery = require('../middlewares/validateQuery');
const validateParams = require('../middlewares/validateParams');

const {
    villageSchema,
    villageIdParamsSchema,
    villageParentParamsSchema,
    villageNameParamsSchema,
    listVillagesQuerySchema,
} = require('../utils/villageValidation');
const { villageNameSchema } = require('../utils/villageNameValidation');

const router = express.Router();

// Villages
router.get('/', validateQuery(listVillagesQuerySchema), villageController.getAllVillages);
router.get('/:id', validateParams(villageIdParamsSchema), villageController.getVillageById);

router.post(
    '/',
    authenticate,
    authorizeRole('Admin'),
    validateBody(villageSchema),
    villageController.createVillage
);
router.put(
    '/:id',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageIdParamsSchema),
    validateBody(villageSchema),
    villageController.updateVillage
);
router.delete(
    '/:id',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageIdParamsSchema),
    villageController.deleteVillage
);

// Village names
router.get(
    '/:villageId/names',
    validateParams(villageParentParamsSchema),
    villageNameController.getNamesByVillageId
);
router.post(
    '/:villageId/names',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    validateBody(villageNameSchema),
    villageNameController.createVillageName
);
router.put(
    '/:villageId/names/:nameId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageNameParamsSchema),
    validateBody(villageNameSchema),
    villageNameController.updateVillageName
);
router.delete(
    '/:villageId/names/:nameId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageNameParamsSchema),
    villageNameController.deleteVillageName
);

module.exports = router;