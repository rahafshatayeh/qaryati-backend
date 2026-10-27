const culturalItemRepository = require('../repositories/culturalItemRepository');
const villageRepository = require('../repositories/villageRepository');
const { AppError, Errors } = require('../utils/AppError');

const assertVillageExists = (villageId) => {
    if (!villageRepository.getVillageById(villageId)) throw Errors.villageNotFound();
};

const getItemOrThrow = (villageId, itemId) => {
    const item = culturalItemRepository.getById(itemId);
    if (!item || item.villageId !== villageId) {
        throw new AppError(404, 'CULTURAL_ITEM_NOT_FOUND', 'Cultural item not found');
    }
    return item;
};

const assertNoDuplicate = (villageId, name, category, ignoreId) => {
    if (culturalItemRepository.findDuplicate(villageId, name, category, ignoreId)) {
        throw new AppError(
            409,
            'CULTURAL_ITEM_ALREADY_EXISTS',
            'A cultural item with this name and category already exists in this village'
        );
    }
};

const listItems = (villageId, query) => {
    assertVillageExists(villageId);

    const { items, total } = culturalItemRepository.listByVillage(villageId, query);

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

const getItem = (villageId, itemId) => {
    assertVillageExists(villageId);
    return getItemOrThrow(villageId, itemId);
};

const createItem = (villageId, data, adminId) => {
    assertVillageExists(villageId);
    assertNoDuplicate(villageId, data.name, data.category);

    return culturalItemRepository.createItem({ villageId, ...data }, adminId);
};

const updateItem = (villageId, itemId, data, adminId) => {
    assertVillageExists(villageId);
    getItemOrThrow(villageId, itemId);
    assertNoDuplicate(villageId, data.name, data.category, itemId);

    return culturalItemRepository.updateItem(itemId, data, adminId);
};

const deleteItem = (villageId, itemId, adminId) => {
    assertVillageExists(villageId);
    getItemOrThrow(villageId, itemId);

    return culturalItemRepository.deleteItem(itemId, adminId);
};

module.exports = {
    assertNoDuplicate,
    listItems,
    getItem,
    createItem,
    updateItem,
    deleteItem,
};
