const config = require('../config/env');

const getHealth = () => {
    return {
        application: config.appName,
        version: config.appVersion,
        status: 'running',
        environment: config.nodeEnv,
        timestamp: new Date().toISOString(),
    };
};

module.exports = {
    getHealth,
};
