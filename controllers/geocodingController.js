const { geocodingService } = require('../services/geocoding');
const { geocodeQuerySchema } = require('../utils/geocodingValidation');
const { Errors } = require('../utils/AppError');

const geocode = async (req, res, next) => {
  try {
    const parsed = geocodeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw Errors.invalidInput(
        'Invalid query parameters',
        parsed.error.issues
      );
    }

    const result = await geocodingService.geocode(parsed.data.query);
    if (!result) throw Errors.locationNotGeocoded();

    res.status(200).json({
      success: true,
      message: 'Location found',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { geocode };
