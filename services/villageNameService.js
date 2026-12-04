const villageNameRepository = require('../repositories/villageNameRepository');
// PERF: clear cached village list/search results when names change
const { invalidateVillages } = require('../utils/cache');

const getNamesByVillageId = (villageId) => {
  return villageNameRepository.getNamesByVillageId(villageId);
};

const getVillageNameById = (id) => {
  return villageNameRepository.getVillageNameById(id);
};

const createVillageName = (nameData, adminId) => {
  const name = villageNameRepository.createVillageName(nameData, adminId);
  invalidateVillages(); // PERF
  return name;
};

const updateVillageName = (id, nameData, adminId) => {
  const name = villageNameRepository.updateVillageName(id, nameData, adminId);
  invalidateVillages(); // PERF
  return name;
};

const deleteVillageName = (id, adminId) => {
  const name = villageNameRepository.deleteVillageName(id, adminId);
  invalidateVillages(); // PERF
  return name;
};

module.exports = {
  getNamesByVillageId,
  getVillageNameById,
  createVillageName,
  updateVillageName,
  deleteVillageName,
};
