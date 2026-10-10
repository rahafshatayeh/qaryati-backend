const historyRepository = require('../repositories/historyRepository');

const getHistoryByVillage = (villageId) => {
    const history = historyRepository.getVillageHistoryByVillageId(villageId);
    const events = historyRepository.getHistoricalEventsByVillageId(villageId);
    return {
        history: history || null,
        events: events || []
    };
};

const saveVillageHistory = (villageId, data) => {
    const existing = historyRepository.getVillageHistoryByVillageId(villageId);
    if (existing) {
        return historyRepository.updateVillageHistory(villageId, data);
    } else {
        return historyRepository.createVillageHistory({ villageId, ...data });
    }
};

const removeVillageHistory = (villageId) => {
    return historyRepository.deleteVillageHistory(villageId);
};

const addEventToVillage = (villageId, eventData) => {
    return historyRepository.createHistoricalEvent({ villageId, ...eventData });
};

const modifyHistoricalEvent = (eventId, eventData) => {
    return historyRepository.updateHistoricalEvent(eventId, eventData);
};

const removeHistoricalEvent = (eventId) => {
    return historyRepository.deleteHistoricalEvent(eventId);
};

module.exports = {
    getHistoryByVillage,
    saveVillageHistory,
    removeVillageHistory,
    addEventToVillage,
    modifyHistoricalEvent,
    removeHistoricalEvent,
};