
const villageNameRepository = require('../repositories/villageNameRepository');

const getNamesByVillageId = (villageId) => {
    return villageNameRepository.getNamesByVillageId(villageId);
};

const getVillageNameById = (id) => {
    return villageNameRepository.getVillageNameById(id);
};

const createVillageName = (nameData) => {
    return villageNameRepository.createVillageName(nameData);
};

const updateVillageName = (id, nameData) => {
    return villageNameRepository.updateVillageName(id, nameData);
};

const deleteVillageName = (id) => {
    return villageNameRepository.deleteVillageName(id);
};

module.exports = {
    getNamesByVillageId,
    getVillageNameById,
    createVillageName,
    updateVillageName,
    deleteVillageName,
};
