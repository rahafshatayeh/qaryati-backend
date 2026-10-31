const historicalEventRepository = require('../repositories/historicalEventRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const assertVillageExists = (villageId) => {
    if (!villageRepository.getVillageById(villageId)) throw Errors.villageNotFound();
};

const getEventOrThrow = (villageId, eventId) => {
    const event = historicalEventRepository.getById(eventId);
    if (!event || event.villageId !== villageId) {
        throw new AppError(404, 'HISTORICAL_EVENT_NOT_FOUND', 'Historical event not found');
    }
    return event;
};

const assertNoDuplicate = (villageId, title, eventYear, ignoreId) => {
    if (historicalEventRepository.findDuplicate(villageId, title, eventYear, ignoreId)) {
        throw new AppError(
            409,
            'HISTORICAL_EVENT_ALREADY_EXISTS',
            'A historical event with this title and year already exists in this village'
        );
    }
};

const listEvents = (villageId, query) => {
    assertVillageExists(villageId);

    const { items, total } = historicalEventRepository.listByVillage(villageId, query);

    return {
        items,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};

const getEvent = (villageId, eventId) => {
    assertVillageExists(villageId);
    return getEventOrThrow(villageId, eventId);
};

const createEvent = (villageId, data, adminId) => {
    assertVillageExists(villageId);
    assertNoDuplicate(villageId, data.title, data.eventYear);

    return historicalEventRepository.createEvent({ villageId, ...data }, adminId);
};

const updateEvent = (villageId, eventId, data, adminId) => {
    assertVillageExists(villageId);
    getEventOrThrow(villageId, eventId);
    assertNoDuplicate(villageId, data.title, data.eventYear, eventId);

    return historicalEventRepository.updateEvent(eventId, data, adminId);
};

const deleteEvent = (villageId, eventId, adminId) => {
    assertVillageExists(villageId);
    getEventOrThrow(villageId, eventId);

    return historicalEventRepository.deleteEvent(eventId, adminId);
};

module.exports = {
    assertNoDuplicate,
    listEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent,
};
