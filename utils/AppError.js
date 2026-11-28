
class AppError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const formatIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

const Errors = {
  emailExists: () =>
    new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Email is already registered'),

  usernameTaken: () =>
    new AppError(409, 'USERNAME_ALREADY_TAKEN', 'Username is already taken'),

  invalidCredentials: () =>
    new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid email/username or password'
    ),

  userNotFound: () => new AppError(404, 'USER_NOT_FOUND', 'User not found'),

  currentPasswordIncorrect: () =>
    new AppError(
      400,
      'CURRENT_PASSWORD_INCORRECT',
      'Current password is incorrect'
    ),

  samePassword: () =>
    new AppError(
      400,
      'PASSWORD_UNCHANGED',
      'New password must be different from current password'
    ),

  invalidInput: (message, issues) =>
    new AppError(400, 'VALIDATION_FAILED', message, formatIssues(issues)),

  villageNotFound: () =>
    new AppError(404, 'VILLAGE_NOT_FOUND', 'Village not found'),

  userAlreadyAdmin: () =>
    new AppError(409, 'USER_ALREADY_ADMIN', 'User is already an Admin'),

  invalidActionType: () =>
    new AppError(
      400,
      'INVALID_ACTION_TYPE',
      'Invalid action type. Must be create or update.'
    ),

  targetEventIdRequiredForUpdate: () =>
    new AppError(
      400,
      'TARGET_EVENT_ID_REQUIRED',
      'Target event ID is required for update action.'
    ),

  targetEventIdRequiredForDeletion: () =>
    new AppError(
      400,
      'TARGET_EVENT_ID_REQUIRED',
      'Target event ID is required for deletion.'
    ),

  requestNotFound: () =>
    new AppError(400, 'REQUEST_NOT_FOUND', 'Request not found'),

  requestAlreadyProcessed: () =>
    new AppError(400, 'REQUEST_ALREADY_PROCESSED', 'Request already processed'),

  invalidDecision: () =>
    new AppError(
      400,
      'INVALID_DECISION',
      'Invalid decision. Must be APPROVED or REJECTED'
    ),

  authTokenRequired: () =>
    new AppError(
      401,
      'AUTH_TOKEN_REQUIRED',
      'Authentication token is required'
    ),

  invalidToken: () =>
    new AppError(401, 'INVALID_TOKEN', 'Invalid or expired token'),

  authRequired: () =>
    new AppError(401, 'AUTH_REQUIRED', 'Authentication required'),

  forbidden: () =>
    new AppError(
      403,
      'FORBIDDEN',
      'You do not have permission to perform this action'
    ),

  villageLocationNotFound: () =>
    new AppError(
      404,
      'VILLAGE_LOCATION_NOT_FOUND',
      'Village location not found'
    ),

  villageLocationAlreadyExists: () =>
    new AppError(
      409,
      'VILLAGE_LOCATION_ALREADY_EXISTS',
      'Village location already exists for this village'
    ),

  locationNotGeocoded: () =>
    new AppError(
      404,
      'LOCATION_NOT_GEOCODED',
      'Could not find coordinates for the given location'
    ),

  neighboringLocationNotFound: () =>
    new AppError(
      404,
      'NEIGHBORING_LOCATION_NOT_FOUND',
      'Neighboring location not found'
    ),

  villageNameNotFound: () =>
    new AppError(404, 'VILLAGE_NAME_NOT_FOUND', 'Village name not found'),

  landmarkNotFound: () =>
    new AppError(404, 'LANDMARK_NOT_FOUND', 'Landmark not found'),

  culturalNotFound: () =>
    new AppError(
      404,
      'CULTURAL_CHARACTERISTIC_NOT_FOUND',
      'Cultural characteristic not found'
    ),

  cropNotFound: () => new AppError(404, 'CROP_NOT_FOUND', 'Crop not found'),

  cropAlreadyExists: () =>
    new AppError(409, 'CROP_ALREADY_EXISTS', 'Crop already exists'),

  villageCropAlreadyExists: () =>
    new AppError(
      409,
      'VILLAGE_CROP_ALREADY_EXISTS',
      'Crop is already linked to this village'
    ),

  villageCropNotFound: () =>
    new AppError(
      404,
      'VILLAGE_CROP_NOT_FOUND',
      'Crop is not linked to this village'
    ),

  activityNotFound: () =>
    new AppError(404, 'ACTIVITY_NOT_FOUND', 'Economic activity not found'),

  activityAlreadyExists: () =>
    new AppError(
      409,
      'ACTIVITY_ALREADY_EXISTS',
      'Economic activity already exists'
    ),

  villageActivityAlreadyExists: () =>
    new AppError(
      409,
      'VILLAGE_ACTIVITY_ALREADY_EXISTS',
      'Activity is already linked to this village'
    ),

  villageActivityNotFound: () =>
    new AppError(
      404,
      'VILLAGE_ACTIVITY_NOT_FOUND',
      'Activity is not linked to this village'
    ),

  // Community Facilities
  facilityNotFound: () =>
    new AppError(
      404,
      'FACILITY_NOT_FOUND',
      'Community facility not found'
    ),

  facilityAlreadyExists: () =>
    new AppError(
      409,
      'FACILITY_ALREADY_EXISTS',
      'Community facility already exists in this village'
    ),

  // Population Records
  populationRecordNotFound: () =>
    new AppError(
      404,
      'POPULATION_RECORD_NOT_FOUND',
      'Population record not found'
    ),

  populationRecordAlreadyExists: () =>
    new AppError(
      409,
      'POPULATION_RECORD_ALREADY_EXISTS',
      'A population record already exists for this village on this date'
    ),

  populationInconsistent: (details) =>
    new AppError(
      400,
      'POPULATION_INCONSISTENT',
      'Population value is inconsistent with neighbouring records',
      details
    ),

  populationRequestAlreadyPending: () =>
    new AppError(
      409,
      'POPULATION_REQUEST_ALREADY_PENDING',
      'A similar request is already waiting for admin review'
    ),
};

module.exports = { AppError, Errors };
