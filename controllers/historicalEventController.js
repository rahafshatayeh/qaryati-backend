const historicalEventService = require('../services/historicalEventService');

const listEvents = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const { items, pagination } = historicalEventService.listEvents(
      villageId,
      req.validated.query
    );

    res.status(200).json({ villageId, data: items, pagination });
  } catch (error) {
    next(error);
  }
};

const getEvent = (req, res, next) => {
  try {
    const { villageId, eventId } = req.validated.params;

    res
      .status(200)
      .json({ data: historicalEventService.getEvent(villageId, eventId) });
  } catch (error) {
    next(error);
  }
};

const createEvent = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const event = historicalEventService.createEvent(
      villageId,
      req.body,
      req.user.userId
    );

    res
      .status(201)
      .json({ message: 'Historical event created successfully', data: event });
  } catch (error) {
    next(error);
  }
};

const updateEvent = (req, res, next) => {
  try {
    const { villageId, eventId } = req.validated.params;
    const event = historicalEventService.updateEvent(
      villageId,
      eventId,
      req.body,
      req.user.userId
    );

    res
      .status(200)
      .json({ message: 'Historical event updated successfully', data: event });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = (req, res, next) => {
  try {
    const { villageId, eventId } = req.validated.params;
    historicalEventService.deleteEvent(villageId, eventId, req.user.userId);

    res.status(200).json({ message: 'Historical event deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
};
