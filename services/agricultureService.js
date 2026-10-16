const agricultureRepository = require('../repositories/agricultureRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const getAllCrops = () => {
    return agricultureRepository.getAllCrops();
};

const getCropById = (cropId) => {
    const crop = agricultureRepository.getCropById(cropId);

    if (!crop) {
        throw Errors.cropNotFound();
    }

    return crop;
};

const createCrop = (data) => {
    const existingCrop = agricultureRepository.getCropByName(data.name);

    if (existingCrop) {
        throw Errors.cropAlreadyExists();
    }

    return agricultureRepository.createCrop(data);
};

const getCropsByVillageId = (villageId) => {
    const village = villageRepository.getVillageById(villageId);

    if (!village) {
        throw Errors.villageNotFound();
    }

    return agricultureRepository.getCropsByVillageId(villageId);
};

const addCropToVillage = (villageId, cropId) => {
    const village = villageRepository.getVillageById(villageId);

    if (!village) {
        throw Errors.villageNotFound();
    }

    const crop = agricultureRepository.getCropById(cropId);

    if (!crop) {
        throw Errors.cropNotFound();
    }

    const existingRelation = agricultureRepository.getVillageCrop(villageId, cropId);

    if (existingRelation) {
        throw Errors.villageCropAlreadyExists();
    }

    return agricultureRepository.addCropToVillage(villageId, cropId);
};

const removeCropFromVillage = (villageId, cropId) => {
    const existingRelation = agricultureRepository.getVillageCrop(villageId, cropId);

    if (!existingRelation) {
        throw Errors.villageCropNotFound();
    }

    return agricultureRepository.removeCropFromVillage(villageId, cropId);
};

module.exports = {
    getAllCrops,
    getCropById,
    createCrop,
    getCropsByVillageId,
    addCropToVillage,
    removeCropFromVillage,
};