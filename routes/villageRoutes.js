
const express = require('express');

const villageController = require('../controllers/villageController');
const villageNameController = require('../controllers/villageNameController');

const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');

const router = express.Router();


router.get('/', villageController.getAllVillages);
router.get('/:id', villageController.getVillageById);
router.get('/:villageId/names', villageNameController.getNamesByVillageId);


router.post('/', authenticate, authorizeRole('Admin'), villageController.createVillage);
router.put('/:id', authenticate, authorizeRole('Admin'), villageController.updateVillage);
router.delete('/:id', authenticate, authorizeRole('Admin'), villageController.deleteVillage);


router.post('/:villageId/names', authenticate, authorizeRole('Admin'), villageNameController.createVillageName);
router.put('/:villageId/names/:nameId', authenticate, authorizeRole('Admin'), villageNameController.updateVillageName);
router.delete('/:villageId/names/:nameId', authenticate, authorizeRole('Admin'), villageNameController.deleteVillageName);

module.exports = router;
