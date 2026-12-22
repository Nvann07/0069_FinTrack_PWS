require('dotenv').config();

const config = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 3000),
    appName: process.env.APP_NAME || 'FinTrack API',
    appVersion: process.env.APP_VERSION || '1.0.0',
};

module.exports = config;
