
const app = require('./app');
const config = require('./config/env');

app.listen(config.port, () => {
    console.log('================================');
    console.log(`${config.appName} berjalan`);
    console.log(`Port: ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(
        `URL: http://localhost:${config.port}`
    );
    console.log('================================');
});
