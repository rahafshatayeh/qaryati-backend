
const { eq, and, asc, desc, count } = require('drizzle-orm');
const { db } = require('../db');
const { communityFacilities } = require('../db/communityFacilities.schema');

// Get all facilities belonging to a village

const getFacilitiesByVillageId = (
  villageId,
  { page = 1, limit = 10, sortBy = 'name', order = 'asc', type } = {}
) => {
  const offset = (page - 1) * limit;

  const conditions = [eq(communityFacilities.villageId, villageId)];

  if (type) {
    conditions.push(eq(communityFacilities.type, type));
  }

  const whereCondition = and(...conditions);

  const sortColumns = {
    name: communityFacilities.name,
    type: communityFacilities.type,
    createdAt: communityFacilities.createdAt,
  };

  const sortColumn = sortColumns[sortBy] || communityFacilities.name;
  const sortDirection = order === 'desc' ? desc : asc;

  return db.transaction((tx) => {
    const data = tx
      .select()
      .from(communityFacilities)
      .where(whereCondition)
      .orderBy(sortDirection(sortColumn), asc(communityFacilities.id))
      .limit(limit)
      .offset(offset)
      .all();

    const totalResult = tx
      .select({ total: count() })
      .from(communityFacilities)
      .where(whereCondition)
      .get();

    return {
      data,
      total: totalResult.total,
    };
  });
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
  getFacilityByVillageAndName,
  createFacility,
  updateFacility,
  deleteFacility,
};
