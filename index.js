require('dotenv').config();

const express = require('express');

const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const historyRoutes = require('./routes/historyRoutes');
const app = express();

app.use(express.json());

app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);

const PORT = 3000;

app.use('/api/v1/history', historyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const landmarkRoutes = require('./routes/landmarkRoutes');
app.use('/api/v1/landmarks', landmarkRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});