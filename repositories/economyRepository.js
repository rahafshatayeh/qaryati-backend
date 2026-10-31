const { eq, and } = require('drizzle-orm');
const { db } = require('../db');

const {
  economicActivities,
  villageEconomicActivities,
} = require('../db/villageEconomy.schema');

const getAllActivities = () => {
  return db.select().from(economicActivities).all();
};

const getActivityById = (activityId) => {
  return db
    .select()
    .from(economicActivities)
    .where(eq(economicActivities.id, activityId))
    .get();
};

const getActivityByName = (name) => {
  return db
    .select()
    .from(economicActivities)
    .where(eq(economicActivities.name, name))
    .get();
};

const createActivity = (data) => {
  return db
    .insert(economicActivities)
    .values(data)
    .returning()
    .get();
};

const getActivitiesByVillageId = (villageId) => {
  return db
    .select({
      id: economicActivities.id,
      name: economicActivities.name,
      category: economicActivities.category,
      description: villageEconomicActivities.description,
      source: villageEconomicActivities.source,
    })
    .from(villageEconomicActivities)
    .innerJoin(
      economicActivities,
      eq(villageEconomicActivities.activityId, economicActivities.id)
    )
    .where(eq(villageEconomicActivities.villageId, villageId))
    .all();
};

const addActivityToVillage = (villageId, activityId, data) => {
  return db
    .insert(villageEconomicActivities)
    .values({
      villageId,
      activityId,
      description: data.description,
      source: data.source,
    })
    .returning()
    .get();
};

const getVillageActivity = (villageId, activityId) => {
  return db
    .select()
    .from(villageEconomicActivities)
    .where(
      and(
        eq(villageEconomicActivities.villageId, villageId),
        eq(villageEconomicActivities.activityId, activityId)
      )
    )
    .get();
};

const removeActivityFromVillage = (villageId, activityId) => {
  return db
    .delete(villageEconomicActivities)
    .where(
      and(
        eq(villageEconomicActivities.villageId, villageId),
        eq(villageEconomicActivities.activityId, activityId)
      )
    )
    .returning()
    .get();
};

module.exports = {
  getAllActivities,
  getActivityById,
  getActivityByName,
  createActivity,
  getActivitiesByVillageId,
  addActivityToVillage,
  getVillageActivity,
  removeActivityFromVillage,
};