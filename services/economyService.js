const economyRepository = require('../repositories/economyRepository');
const villageRepository = require('../repositories/villageRepository');
const { Errors } = require('../utils/AppError');

const getAllActivities = () => {
  return economyRepository.getAllActivities();
};

const getActivityById = (activityId) => {
  const activity = economyRepository.getActivityById(activityId);

  if (!activity) {
    throw Errors.activityNotFound();
  }

  return activity;
};

const createActivity = (data) => {
  const existingActivity = economyRepository.getActivityByName(data.name);

  if (existingActivity) {
    throw Errors.activityAlreadyExists();
  }

  return economyRepository.createActivity(data);
};

const getActivitiesByVillageId = (villageId) => {
  const village = villageRepository.getVillageById(villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  return economyRepository.getActivitiesByVillageId(villageId);
};

const addActivityToVillage = (villageId, activityId, data) => {
  const village = villageRepository.getVillageById(villageId);

  if (!village) {
    throw Errors.villageNotFound();
  }

  const activity = economyRepository.getActivityById(activityId);

  if (!activity) {
    throw Errors.activityNotFound();
  }

  const existingRelation =
    economyRepository.getVillageActivity(villageId, activityId);

  if (existingRelation) {
    throw Errors.villageActivityAlreadyExists();
  }

  return economyRepository.addActivityToVillage(
    villageId,
    activityId,
    data
  );
};

const removeActivityFromVillage = (villageId, activityId) => {
  const existingRelation =
    economyRepository.getVillageActivity(villageId, activityId);

  if (!existingRelation) {
    throw Errors.villageActivityNotFound();
  }

  return economyRepository.removeActivityFromVillage(
    villageId,
    activityId
  );
};

module.exports = {
  getAllActivities,
  getActivityById,
  createActivity,
  getActivitiesByVillageId,
  addActivityToVillage,
  removeActivityFromVillage,
};