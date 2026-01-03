const winston = require('winston');
const fs = require('fs');
const path = require('path');

// Get the current date
const today = new Date();
const year = today.getFullYear();
const month = String(today.getMonth() + 1).padStart(2, '0'); // Month is 0-based, so we add 1
const day = String(today.getDate()).padStart(2, '0');

// Define the log file path with the current date
const logFileName = `Dropsell_Server_${year}-${month}-${day}.log`;
const logFilePath = path.join('logs', logFileName);

// Ensure the log directory exists
const logDirectory = path.dirname(logFilePath);
try {
  if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory, { recursive: true });
  }
} catch (error) {
  console.error(`Error creating log directory: ${error}`);
}

const logger = winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      if (typeof message !== 'string') {
        message = JSON.stringify(message); // Convert objects to strings
      }
      return `${timestamp} [${level}]: ${message}`;
    })
  ),
  transports: [
    new winston.transports.File({ filename: logFilePath }),
    new winston.transports.Console(),
  ],
});

// Custom error log function
function error(message, err) {
    try {
        const errorMessage = `${message} ${err.message}`;
        logger.error(errorMessage);
    } catch (e) {
        log.error(message)
    }
}

function info(message, objectToDisplay) {
    stringObject = JSON.stringify(objectToDisplay);
    const displayMessage = `${message} ${stringObject}`;

    logger.info(displayMessage);
}

module.exports = logger;
