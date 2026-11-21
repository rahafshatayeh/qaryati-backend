

const { eq, and } = require('drizzle-orm');
const { db } = require('../db');
const { communityFacilities } = require('../db/communityFacilities.schema');

// Get all facilities belonging to a village
const getFacilitiesByVillageId = (villageId) => {
  return db
    .select()
    .from(communityFacilities)
    .where(eq(communityFacilities.villageId, villageId))
    .all();
};

// Get a facility by its ID
const getFacilityById = (facilityId) => {
  return db
    .select()
    .from(communityFacilities)
    .where(eq(communityFacilities.id, facilityId))
    .get();
};

// Get facilities by village and type
const getFacilitiesByVillageAndType = (villageId, type) => {
  return db
    .select()
    .from(communityFacilities)
    .where(
      and(
        eq(communityFacilities.villageId, villageId),
        eq(communityFacilities.type, type)
      )
    )
    .all();
};

// Check if a facility with the same name already exists in a village
const getFacilityByVillageAndName = (villageId, name) => {
  return db
    .select()
    .from(communityFacilities)
    .where(
      and(
        eq(communityFacilities.villageId, villageId),
        eq(communityFacilities.name, name)
      )
    )
    .get();
};

// Create a new facility
const createFacility = (data) => {
  return db
    .insert(communityFacilities)
    .values(data)
    .returning()
    .get();
};

// Update an existing facility
const updateFacility = (facilityId, data) => {
  return db
    .update(communityFacilities)
    .set(data)
    .where(eq(communityFacilities.id, facilityId))
    .returning()
    .get();
};

// Delete a facility
const deleteFacility = (facilityId) => {
  return db
    .delete(communityFacilities)
    .where(eq(communityFacilities.id, facilityId))
    .returning()
    .get();
};

module.exports = {
  getFacilitiesByVillageId,
  getFacilityById,
  getFacilitiesByVillageAndType,
  getFacilityByVillageAndName,
  createFacility,
  updateFacility,
  deleteFacility,
};

