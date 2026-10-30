const express = require('express');

const controller = require('../controllers/heritageSiteController');
const authenticate = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/authorizeRole');
const validateBody = require('../middlewares/validateBody');
const validateQuery = require('../middlewares/validateQuery');
const validateParams = require('../middlewares/validateParams');
const { villageParentParamsSchema } = require('../utils/villageValidation');
const {
    heritageSiteSchema,
    heritageSiteParamsSchema,
    listHeritageSitesQuerySchema,
} = require('../utils/heritageSiteValidation');

const router = express.Router();

// Public
router.get(
    '/villages/:villageId/heritage-sites',
    validateParams(villageParentParamsSchema),
    validateQuery(listHeritageSitesQuerySchema),
    controller.listSites
);
router.get(
    '/villages/:villageId/heritage-sites/:siteId',
    validateParams(heritageSiteParamsSchema),
    controller.getSite
);

router.post(
    '/villages/:villageId/heritage-sites',
    authenticate,
    authorizeRole('Admin'),
    validateParams(villageParentParamsSchema),
    validateBody(heritageSiteSchema),
    controller.createSite
);
router.put(
    '/villages/:villageId/heritage-sites/:siteId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(heritageSiteParamsSchema),
    validateBody(heritageSiteSchema),
    controller.updateSite
);
router.delete(
    '/villages/:villageId/heritage-sites/:siteId',
    authenticate,
    authorizeRole('Admin'),
    validateParams(heritageSiteParamsSchema),
    controller.deleteSite
);

module.exports = router;