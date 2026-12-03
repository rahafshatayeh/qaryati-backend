
const isTest = process.env.NODE_ENV === 'test';

const writeLog = (level, data) => {
  if (isTest) return;

  const logEntry = {
    timestamp: new Date().toISOString(),
    level,
    ...data,
  };

  const output = JSON.stringify(logEntry);

  if (level === 'error') {
    process.stderr.write(`${output}\n`);
  } else {
    process.stdout.write(`${output}\n`);
  }
};

const logger = {
  info: (data) => writeLog('info', data),
  warn: (data) => writeLog('warn', data),
  error: (data) => writeLog('error', data),
};

module.exports = logger;
