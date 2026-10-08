const express = require('express');

const villageController = require('../controllers/villageController');

const router = express.Router();

router.get('/', villageController.getAllVillages);
router.get('/:id', villageController.getVillageById);

router.post('/', villageController.createVillage);

router.put('/:id', villageController.updateVillage);

router.delete('/:id', villageController.deleteVillage);

module.exports = router;