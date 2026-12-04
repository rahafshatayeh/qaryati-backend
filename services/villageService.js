const villageRepository = require('../repositories/villageRepository');
// PERF: cache for the villages list/search (see utils/cache.js)
const {
  appCache,
  villagesListKey,
  invalidateVillages,
} = require('../utils/cache');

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

  // PERF: rows + total are cached together under one key built from every param
  const key = villagesListKey({
    limit,
    offset,
    sortBy,
    order,
    ...filters,
  });

  return appCache.wrap(key, () => {
    const data = villageRepository.getAllVillages({
      limit,
      offset,
      sortBy,
      order,
      ...filters,
    });
    const total = villageRepository.countVillages(filters);

    return { data, total };
  });
};

const getVillageById = (id) => {
  return villageRepository.getVillageById(id);
};

const createVillage = (villageData, adminId) => {
  const village = villageRepository.createVillage(villageData, adminId);
  invalidateVillages(); // PERF: list/search results are stale now
  return village;
};

const updateVillage = (id, villageData, adminId) => {
  const village = villageRepository.updateVillage(id, villageData, adminId);
  invalidateVillages(); // PERF
  return village;
};

const deleteVillage = (id, adminId) => {
  const village = villageRepository.deleteVillage(id, adminId);
  invalidateVillages(); // PERF
  return village;
};

module.exports = {
  getAllVillages,
  getVillageById,
  createVillage,
  updateVillage,
  deleteVillage,
};
