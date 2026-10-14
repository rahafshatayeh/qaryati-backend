require('dotenv').config();

const express = require('express');

const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const historyRoutes = require('./routes/historyRoutes');
const eventRoutes = require('./routes/eventRoutes');
const landmarkRoutes = require('./routes/landmarkRoutes');
const app = express();

app.use(express.json());

app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);

const PORT = 3000;

app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/historyies', historyRoutes);
app.use('/api/v1/landmarks', landmarkRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});