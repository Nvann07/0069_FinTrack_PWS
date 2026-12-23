const { databaseConfig } = require('./database');

for (const name of ['development', 'test', 'production']) {
    Object.defineProperty(module.exports, name, {
        enumerable: true,
        get() {
            if (name !== (process.env.NODE_ENV || 'development')) {
                throw new Error('Lingkungan CLI harus sesuai dengan NODE_ENV');
            }
            return { ...databaseConfig(), seederStorage: 'sequelize' };
        },
    });
}
