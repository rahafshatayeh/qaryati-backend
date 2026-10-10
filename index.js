const express = require('express');

const villageRoutes = require('./routes/villageRoutes');

const app = express();

app.use(express.json());

app.use('/api/v1/villages', villageRoutes);

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
const historyRoutes = require('./routes/historyRoutes');
app.use('/api/v1/historyes', historyRoutes);