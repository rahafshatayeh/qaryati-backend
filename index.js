
const config = require('./config');
const app = require('./app');
const logger = require('./utils/logger');

app.listen(config.port, () => {
  logger.info({
    message: 'Server started successfully',
    port: config.port,
  });
});
