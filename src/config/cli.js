const { databaseConfig } = require('./database');

for (const name of ['development', 'test', 'production']) {
    Object.defineProperty(module.exports, name, {
        enumerable: true,
        get: () => ({ ...databaseConfig({ ...process.env, NODE_ENV: name }), seederStorage: 'sequelize' }),
    });
}
