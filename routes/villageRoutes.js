const express = require('express');

const villageController = require('../controllers/villageController');
const villageNameController = require('../controllers/villageNameController');

const router = express.Router();

router.get('/', villageController.getAllVillages);
router.get('/:id', villageController.getVillageById);

router.post('/', villageController.createVillage);

router.put('/:id', villageController.updateVillage);

router.delete('/:id', villageController.deleteVillage);

router.get(
    '/:villageId/names',
    villageNameController.getNamesByVillageId
);

router.post(
    '/:villageId/names',
    villageNameController.createVillageName
);


router.put(
    '/:villageId/names/:nameId',
    villageNameController.updateVillageName
);

router.delete(
    '/:villageId/names/:nameId',
    villageNameController.deleteVillageName
);


module.exports = router;