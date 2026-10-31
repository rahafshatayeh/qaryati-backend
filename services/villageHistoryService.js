const villageHistoryRepository = require('../repositories/villageHistoryRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const assertVillageExists = (villageId) => {
  if (!villageRepository.getVillageById(villageId))
    throw Errors.villageNotFound();
};

const getHistory = (villageId) => {
  assertVillageExists(villageId);

  const history = villageHistoryRepository.getByVillageId(villageId);
  if (!history)
    throw new AppError(
      404,
      'VILLAGE_HISTORY_NOT_FOUND',
      'Village history not found'
    );

  return history;
};

const saveHistory = (villageId, data, adminId) => {
  assertVillageExists(villageId);

  const existing = villageHistoryRepository.getByVillageId(villageId);

  if (existing) {
    return {
      created: false,
      history: villageHistoryRepository.updateHistory(
        existing.id,
        data,
        adminId
      ),
    };
  }

  return {
    created: true,
    history: villageHistoryRepository.createHistory(
      { villageId, ...data },
      adminId
    ),
  };
};

const deleteHistory = (villageId, adminId) => {
  const existing = getHistory(villageId);

  return villageHistoryRepository.deleteHistory(existing.id, adminId);
};

module.exports = { getHistory, saveHistory, deleteHistory };
