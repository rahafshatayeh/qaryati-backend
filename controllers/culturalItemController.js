const culturalItemService = require('../services/culturalItemService');

const listItems = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const { items, pagination } = culturalItemService.listItems(
      villageId,
      req.validated.query
    );

    res.status(200).json({ villageId, data: items, pagination });
  } catch (error) {
    next(error);
  }
};

const getItem = (req, res, next) => {
  try {
    const { villageId, itemId } = req.validated.params;

    res
      .status(200)
      .json({ data: culturalItemService.getItem(villageId, itemId) });
  } catch (error) {
    next(error);
  }
};

const createItem = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const item = culturalItemService.createItem(
      villageId,
      req.body,
      req.user.userId
    );

    res
      .status(201)
      .json({ message: 'Cultural item created successfully', data: item });
  } catch (error) {
    next(error);
  }
};

const updateItem = (req, res, next) => {
  try {
    const { villageId, itemId } = req.validated.params;
    const item = culturalItemService.updateItem(
      villageId,
      itemId,
      req.body,
      req.user.userId
    );

    res
      .status(200)
      .json({ message: 'Cultural item updated successfully', data: item });
  } catch (error) {
    next(error);
  }
};

const deleteItem = (req, res, next) => {
  try {
    const { villageId, itemId } = req.validated.params;
    culturalItemService.deleteItem(villageId, itemId, req.user.userId);

    res.status(200).json({ message: 'Cultural item deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { listItems, getItem, createItem, updateItem, deleteItem };
