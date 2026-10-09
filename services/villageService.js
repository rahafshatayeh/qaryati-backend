const villageRepository = require('../repositories/villageRepository');

const getAllVillages = ({
                            limit,
                            offset,
                            search,
                            sortBy,
                            order,
                            governorate,
                            municipality,
                        }) => {
    return villageRepository.getAllVillages({
        limit,
        offset,
        search,
        sortBy,
        order,
        governorate,
        municipality,
    });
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