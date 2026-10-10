const express = require('express');

const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
require('dotenv').config();


const app = express();

app.use(express.json());

app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);


const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
const historyRoutes = require('./routes/historyRoutes');
app.use('/api/v1/historyes', historyRoutes);