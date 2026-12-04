const recordRepository = require('../repositories/populationRecordRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');
const {
  appCache,
  populationKey,
  invalidatePopulation,
} = require('../utils/cache');

const MAX_CHANGE_FACTOR = 4;

const assertVillageExists = (villageId) => {
  if (!villageRepository.getVillageById(villageId)) {
    throw Errors.villageNotFound();
  }
};

const assertNoDuplicateDate = (villageId, referenceDate, excludeId) => {
  const existing = recordRepository.getRecordByVillageAndDate(
    villageId,
    referenceDate
  );
  if (existing && existing.id !== excludeId) {
    throw Errors.populationRecordAlreadyExists();
  }
};

const assertPlausible = (villageId, referenceDate, population, excludeId) => {
  const neighbours = [
    recordRepository.getPreviousRecord(villageId, referenceDate, excludeId),
    recordRepository.getNextRecord(villageId, referenceDate, excludeId),
  ].filter(Boolean);

  const details = [];

  for (const neighbour of neighbours) {
    if (neighbour.population > 0 && population > 0) {
      const ratio = population / neighbour.population;
      if (ratio > MAX_CHANGE_FACTOR || ratio < 1 / MAX_CHANGE_FACTOR) {
        details.push({
          field: 'population',
          message: `${population} is inconsistent with the record of ${neighbour.referenceDate} (${neighbour.population}): changes above ${MAX_CHANGE_FACTOR}x or below 1/${MAX_CHANGE_FACTOR} are rejected`,
        });
      }
    }
  }

  if (details.length) throw Errors.populationInconsistent(details);
};

const assertActionIsPossible = (action, { villageId, recordId, data = {} }) => {
  assertVillageExists(villageId);

  if (action === 'create') {
    assertNoDuplicateDate(villageId, data.referenceDate);
    assertPlausible(villageId, data.referenceDate, data.population);
    return;
  }

  const existing = recordRepository.getRecordById(recordId);
  if (!existing || existing.villageId !== villageId) {
    throw Errors.populationRecordNotFound();
  }

  if (action === 'update') {
    const merged = { ...existing, ...data };
    assertNoDuplicateDate(villageId, merged.referenceDate, existing.id);
    assertPlausible(
      villageId,
      merged.referenceDate,
      merged.population,
      existing.id
    );
  }
};

const getPopulationHistory = (villageId, query) => {
  assertVillageExists(villageId);

  const { from, to, order, limit, offset } = query;
  const key = populationKey(
    villageId,
    `history:${JSON.stringify([from, to, order, limit, offset])}`
  );

  return appCache.wrap(key, () => ({
    data: recordRepository.getRecordsByVillage(villageId, query),
    total: recordRepository.countRecordsByVillage(villageId, query),
  }));
};

const getLatestRecord = (villageId) => {
  assertVillageExists(villageId);

  const record = appCache.wrap(populationKey(villageId, 'latest'), () =>
    recordRepository.getLatestRecord(villageId)
  );
  if (!record) throw Errors.populationRecordNotFound();
  return record;
};

const getRecord = (villageId, id) => {
  assertVillageExists(villageId);

  const record = recordRepository.getRecordById(id);
  if (!record || record.villageId !== villageId) {
    throw Errors.populationRecordNotFound();
  }
  return record;
};

const createRecord = (villageId, data, adminId) => {
  assertActionIsPossible('create', { villageId, data });
  const created = recordRepository.createRecord(villageId, data, adminId);
  invalidatePopulation(villageId);
  return created;
};

const updateRecord = (villageId, id, data, adminId) => {
  assertActionIsPossible('update', { villageId, recordId: id, data });
  const updated = recordRepository.updateRecord(id, data, adminId);
  invalidatePopulation(villageId);
  return updated;
};

const deleteRecord = (villageId, id, adminId) => {
  assertActionIsPossible('delete', { villageId, recordId: id });
  const deleted = recordRepository.deleteRecord(id, adminId);
  invalidatePopulation(villageId);
  return deleted;
};

module.exports = {
  assertActionIsPossible,
  getPopulationHistory,
  getLatestRecord,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
};
