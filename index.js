const express = require('express');

const villageRoutes = require('./routes/villageRoutes');
const authRoutes = require('./routes/authRoutes');
require('dotenv').config();


const app = express();

app.use(express.json());

app.use('/api/v1/villages', villageRoutes);
app.use('/api/v1/auth', authRoutes);

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});