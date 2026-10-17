const villageRepository = require('../repositories/villageRepository');

const getAllVillages = ({ limit, offset, sortBy, order, search, governorate, municipality }) => {
    const filters = { search, governorate, municipality };

    const data = villageRepository.getAllVillages({ limit, offset, sortBy, order, ...filters });
    const total = villageRepository.countVillages(filters);

    return { data, total };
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