const config = require('./config');

const express = require('express');

const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const historyRoutes = require('./routes/historyRoutes');
const eventRoutes = require('./routes/eventRoutes');
const landmarkRoutes = require('./routes/landmarkRoutes');
const cultureRoutes = require('./routes/cultureRoutes');
const villageLocationRoutes = require('./routes/geographyRoutes');
const agricultureRoutes = require('./routes/agricultureRoutes');
const villageRequestRoutes = require('./routes/villageRequestRoutes');
const villageNameRequestRoutes = require('./routes/villageNameRequestRoutes');
const villageLocationRequestRoutes = require('./routes/villageLocationRequestRoutes');
const neighboringLocationRequestRoutes = require('./routes/neighboringLocationRequestRoutes');

const cors = require('cors');
const { apiLimiter } = require('./middlewares/rateLimiter');

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use('/api', apiLimiter);

app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/village-requests', villageRequestRoutes);
app.use('/api/v1/village-name-requests', villageNameRequestRoutes);
app.use('/api/v1/village-location-requests', villageLocationRequestRoutes);
app.use('/api/v1/neighboring-location-requests', neighboringLocationRequestRoutes);

const PORT = 3000;

app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/historyies', historyRoutes);
app.use('/api/v1/landmarks', landmarkRoutes);
app.use('/api/v1/cultures', cultureRoutes);
app.use('/api/v1', villageLocationRoutes); 
app.use('/api/v1', agricultureRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => console.log(`Server is running on port ${config.port}`));