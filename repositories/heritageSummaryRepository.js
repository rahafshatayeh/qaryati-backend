const { sql } = require('drizzle-orm');
const { db } = require('../db');

// Native SQL on purpose: one read-only report that combines four tables and uses GROUP BY.
// Values go through the sql tag, so they are always bound parameters (never concatenated).
const getSummary = (villageId) => {
    const counts = db.get(sql`
        SELECT
            (SELECT COUNT(*) FROM heritage_sites WHERE village_id = ${villageId}) AS heritageSites,
            (SELECT COUNT(*) FROM historical_events WHERE village_id = ${villageId}) AS historicalEvents,
            (SELECT COUNT(*) FROM cultural_items WHERE village_id = ${villageId}) AS culturalItems,
            (SELECT MIN(event_year) FROM historical_events WHERE village_id = ${villageId}) AS earliestEventYear,
            (SELECT MAX(event_year) FROM historical_events WHERE village_id = ${villageId}) AS latestEventYear,
            EXISTS (SELECT 1 FROM village_histories WHERE village_id = ${villageId}) AS hasHistoryOverview
    `);

    const heritageSitesByType = db.all(sql`
        SELECT type, COUNT(*) AS total
        FROM heritage_sites
        WHERE village_id = ${villageId}
        GROUP BY type
        ORDER BY total DESC, type ASC
    `);

    const culturalItemsByCategory = db.all(sql`
        SELECT category, COUNT(*) AS total
        FROM cultural_items
        WHERE village_id = ${villageId}
        GROUP BY category
        ORDER BY total DESC, category ASC
    `);

    return {
        heritageSites: counts.heritageSites,
        historicalEvents: counts.historicalEvents,
        culturalItems: counts.culturalItems,
        earliestEventYear: counts.earliestEventYear,
        latestEventYear: counts.latestEventYear,
        hasHistoryOverview: counts.hasHistoryOverview === 1,
        heritageSitesByType,
        culturalItemsByCategory,
    };
};

module.exports = { getSummary };
