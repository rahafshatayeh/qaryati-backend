const villageRepository = require('../repositories/villageRepository');

const getAllVillages = ({
  limit,
  offset,
  sortBy,
  order,
  search,
  governorate,
  municipality,
}) => {
  const filters = { search, governorate, municipality };

  const data = villageRepository.getAllVillages({
    limit,
    offset,
    sortBy,
    order,
    ...filters,
  });
  const total = villageRepository.countVillages(filters);

  return { data, total };
};

const getVillageById = (id) => {
  return villageRepository.getVillageById(id);
};

const createVillage = (villageData, adminId) => {
  return villageRepository.createVillage(villageData, adminId);
};

const updateVillage = (id, villageData, adminId) => {
  return villageRepository.updateVillage(id, villageData, adminId);
};

const deleteVillage = (id, adminId) => {
  return villageRepository.deleteVillage(id, adminId);
};

module.exports = {
  getAllVillages,
  getVillageById,
  createVillage,
  updateVillage,
  deleteVillage,
};
