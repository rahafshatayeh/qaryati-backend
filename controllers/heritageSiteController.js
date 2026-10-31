const heritageSiteService = require('../services/heritageSiteService');

const listSites = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const { items, pagination } = heritageSiteService.listSites(
      villageId,
      req.validated.query
    );

    res.status(200).json({ villageId, data: items, pagination });
  } catch (error) {
    next(error);
  }
};

const getSite = (req, res, next) => {
  try {
    const { villageId, siteId } = req.validated.params;

    res
      .status(200)
      .json({ data: heritageSiteService.getSite(villageId, siteId) });
  } catch (error) {
    next(error);
  }
};

const createSite = (req, res, next) => {
  try {
    const { villageId } = req.validated.params;
    const site = heritageSiteService.createSite(
      villageId,
      req.body,
      req.user.userId
    );

    res
      .status(201)
      .json({ message: 'Heritage site created successfully', data: site });
  } catch (error) {
    next(error);
  }
};

const updateSite = (req, res, next) => {
  try {
    const { villageId, siteId } = req.validated.params;
    const site = heritageSiteService.updateSite(
      villageId,
      siteId,
      req.body,
      req.user.userId
    );

    res
      .status(200)
      .json({ message: 'Heritage site updated successfully', data: site });
  } catch (error) {
    next(error);
  }
};

const deleteSite = (req, res, next) => {
  try {
    const { villageId, siteId } = req.validated.params;
    heritageSiteService.deleteSite(villageId, siteId, req.user.userId);

    res.status(200).json({ message: 'Heritage site deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { listSites, getSite, createSite, updateSite, deleteSite };
