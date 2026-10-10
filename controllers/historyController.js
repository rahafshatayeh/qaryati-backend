const historyService = require('../services/historyService');

const getHistory = (req, res, next) => {
    try {
        const villageId = Number(req.params.villageId);
        const data = historyService.getHistoryByVillage(villageId);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const upsertHistory = (req, res, next) => {
    try {
        const villageId = Number(req.params.villageId);
        const result = historyService.saveVillageHistory(villageId, req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const deleteHistory = (req, res, next) => {
    try {
        const villageId = Number(req.params.villageId);
        const result = historyService.removeVillageHistory(villageId);
        return res.status(200).json({ success: true, message: "History deleted successfully", data: result });
    } catch (error) {
        next(error);
    }
};

const addEvent = (req, res, next) => {
    try {
        const villageId = Number(req.params.villageId);
        const result = historyService.addEventToVillage(villageId, req.body);
        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const updateEvent = (req, res, next) => {
    try {
        const eventId = Number(req.params.eventId);
        const result = historyService.modifyHistoricalEvent(eventId, req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = (req, res, next) => {
    try {
        const eventId = Number(req.params.eventId);
        const result = historyService.removeHistoricalEvent(eventId);
        return res.status(200).json({ success: true, message: "Event deleted successfully", data: result });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getHistory,
    upsertHistory,
    deleteHistory,
    addEvent,
    updateEvent,
    deleteEvent,
};