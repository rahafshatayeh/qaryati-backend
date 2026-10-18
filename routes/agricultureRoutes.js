const express = require('express');
const validateBody = require('../middlewares/validateBody');
const { createCropSchema } = require('../utils/agricultureValidation');
const router = express.Router();

const agricultureController = require('../controllers/agricultureController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

router.get(
    '/crops',
    agricultureController.getAllCrops
);

router.get(
    '/crops/:cropId',
    agricultureController.getCropById
);

router.get(
    '/villages/:villageId/crops',
    agricultureController.getCropsByVillageId
);

router.post(
    '/admin/crops',
    authenticate,
    authorizeRole('Admin'),
    validateBody(createCropSchema),
    agricultureController.createCrop
);

router.post(
    '/admin/villages/:villageId/crops/:cropId',
    authenticate,
    authorizeRole('Admin'),
    agricultureController.addCropToVillage
);

router.delete(
    '/admin/villages/:villageId/crops/:cropId',
    authenticate,
    authorizeRole('Admin'),
    agricultureController.removeCropFromVillage
);

module.exports = router;