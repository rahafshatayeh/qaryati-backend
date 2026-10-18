const villageNameRepository = require('../repositories/villageNameRepository');

const getNamesByVillageId = (villageId) => {
    return villageNameRepository.getNamesByVillageId(villageId);
};

const getVillageNameById = (id) => {
    return villageNameRepository.getVillageNameById(id);
};

const createVillageName = (nameData, adminId) => {
    return villageNameRepository.createVillageName(nameData, adminId);
};

const updateVillageName = (id, nameData, adminId) => {
    return villageNameRepository.updateVillageName(id, nameData, adminId);
};

const deleteVillageName = (id, adminId) => {
    return villageNameRepository.deleteVillageName(id, adminId);
};

module.exports = {
    getNamesByVillageId,
    getVillageNameById,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};