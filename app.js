const express = require('express');
const cors = require('cors');
const config = require('./config');
const heritageSiteRoutes = require('./routes/heritageSiteRoutes');
const heritageSiteRequestRoutes = require('./routes/heritageSiteRequestRoutes');
const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const villageLocationRoutes = require('./routes/geographyRoutes');
const agricultureRoutes = require('./routes/agricultureRoutes');
const economyRoutes = require('./routes/economyRoutes');
const villageRequestRoutes = require('./routes/villageRequestRoutes');
const villageNameRequestRoutes = require('./routes/villageNameRequestRoutes');
const villageLocationRequestRoutes = require('./routes/villageLocationRequestRoutes');
const neighboringLocationRequestRoutes = require('./routes/neighboringLocationRequestRoutes');
const { apiLimiter } = require('./middlewares/rateLimiter');

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use('/api', apiLimiter);
app.use('/api/v1/heritage-site-requests', heritageSiteRequestRoutes);
app.use('/api/v1', heritageSiteRoutes);
app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/village-requests', villageRequestRoutes);
app.use('/api/v1/village-name-requests', villageNameRequestRoutes);
app.use('/api/v1/village-location-requests', villageLocationRequestRoutes);
app.use('/api/v1/neighboring-location-requests', neighboringLocationRequestRoutes);

app.use('/api/v1', villageLocationRoutes);
app.use('/api/v1', agricultureRoutes);
app.use('/api/v1', economyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;