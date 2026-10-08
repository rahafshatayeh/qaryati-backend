// لسا الملف بسيط لانه ما ضفت لا الفاليديش ولا البيجنيشن والفلتر ولا السورت وهاي الاشياء

const villageRepository = require('../repositories/villageRepository');

const getAllVillages = () => {
    return villageRepository.getAllVillages();
};

const getVillageById = (id) => {
    return villageRepository.getVillageById(id);
};

const createVillage = (villageData) => {
    return villageRepository.createVillage(villageData);
};

const updateVillage = (id, villageData) => {
    return villageRepository.updateVillage(id, villageData);
};

const deleteVillage = (id) => {
    return villageRepository.deleteVillage(id);
};

module.exports = {
    getAllVillages,
    getVillageById,
    createVillage,
    updateVillage,
    deleteVillage,
};