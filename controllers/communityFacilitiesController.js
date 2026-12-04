const communityFacilitiesService = require('../services/communityFacilitiesService');
const { AppError } = require('../utils/AppError');

const parseId = (value, fieldName) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(
      400,
      'INVALID_ID',
      `${fieldName} must be a positive integer`
    );
  }

  return id;
};

// Get all facilities in a village, optionally filtered by type
const getFacilitiesByVillageId = (req, res, next) => {
  try {
    const villageId = parseId(req.params.villageId, 'villageId');

    const { type, page, limit, sortBy, order } = req.validated.query;

    const { data, total } = communityFacilitiesService.getFacilitiesByVillageId(
      villageId,
      {
        type,
        page,
        limit,
        sortBy,
        order,
      }
    );

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      sortBy,
      order,
      type,
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// Get a facility by ID
const getFacilityById = (req, res, next) => {
  try {
    const facilityId = parseId(req.params.facilityId, 'facilityId');

    const result = communityFacilitiesService.getFacilityById(facilityId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// Create a new facility
const createFacility = (req, res, next) => {
  try {
    const result = communityFacilitiesService.createFacility(req.body);

    return res.status(201).json({
      success: true,
      message: 'Community facility created successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// Update a facility
const updateFacility = (req, res, next) => {
  try {
    const facilityId = parseId(req.params.facilityId, 'facilityId');

    const result = communityFacilitiesService.updateFacility(
      facilityId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Community facility updated successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// Delete a facility
const deleteFacility = (req, res, next) => {
  try {
    const facilityId = parseId(req.params.facilityId, 'facilityId');

    const result = communityFacilitiesService.deleteFacility(facilityId);

    return res.status(200).json({
      success: true,
      message: 'Community facility deleted successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getFacilitiesByVillageId,
  getFacilityById,
  createFacility,
  updateFacility,
  deleteFacility,
};
