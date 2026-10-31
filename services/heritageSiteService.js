const heritageSiteRepository = require('../repositories/heritageSiteRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const assertVillageExists = (villageId) => {
    if (!villageRepository.getVillageById(villageId)) throw Errors.villageNotFound();
};

const getSiteOrThrow = (villageId, siteId) => {
    const site = heritageSiteRepository.getById(siteId);
    if (!site || site.villageId !== villageId) {
        throw new AppError(404, 'HERITAGE_SITE_NOT_FOUND', 'Heritage site not found');
    }
    return site;
};

const assertNoDuplicate = (villageId, name, ignoreId) => {
    if (heritageSiteRepository.findByVillageAndName(villageId, name, ignoreId)) {
        throw new AppError(
            409,
            'HERITAGE_SITE_ALREADY_EXISTS',
            'A heritage site with this name already exists in this village'
        );
    }
};

const listSites = (villageId, query) => {
    assertVillageExists(villageId);

    const { items, total } = heritageSiteRepository.listByVillage(villageId, query);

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

const getSite = (villageId, siteId) => {
    assertVillageExists(villageId);
    return getSiteOrThrow(villageId, siteId);
};

const createSite = (villageId, data, adminId) => {
    assertVillageExists(villageId);
    assertNoDuplicate(villageId, data.name);

    return heritageSiteRepository.createSite({ villageId, ...data }, adminId);
};

const updateSite = (villageId, siteId, data, adminId) => {
    assertVillageExists(villageId);
    getSiteOrThrow(villageId, siteId);
    assertNoDuplicate(villageId, data.name, siteId);

    return heritageSiteRepository.updateSite(siteId, data, adminId);
};

const deleteSite = (villageId, siteId, adminId) => {
    assertVillageExists(villageId);
    getSiteOrThrow(villageId, siteId);

    return heritageSiteRepository.deleteSite(siteId, adminId);
};

module.exports = {
    assertNoDuplicate,
    listSites,
    getSite,
    createSite,
    updateSite,
    deleteSite,
};