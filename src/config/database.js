const Joi = require('joi');
const { Sequelize } = require('sequelize');
require('dotenv').config({ quiet: true });

function databaseConfig(env = process.env) {
    const { value, error } = Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().port().min(1).default(5432),
        DB_NAME: Joi.string().required(),
        DB_USER: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_SSL: Joi.boolean().default(false),
    }).unknown().validate(env);
    if (error) throw new Error('Konfigurasi database tidak valid untuk ' + error.details[0].path[0]);
    if (value.NODE_ENV === 'production' && !value.DB_SSL) throw new Error('Produksi membutuhkan DB_SSL=true');
    if (value.NODE_ENV === 'test' && !value.DB_NAME.endsWith('_test')) throw new Error('Gunakan database _test');

    return {
        dialect: 'postgres',
        host: value.DB_HOST,
        port: value.DB_PORT,
        database: value.DB_NAME,
        username: value.DB_USER,
        password: value.DB_PASSWORD,
        dialectOptions: { ssl: value.DB_SSL ? { rejectUnauthorized: true } : false },
        logging: false,
        pool: { max: 5, min: 0, idle: 10000, acquire: 15000 },
    };
}

function connect(env) {
    return new Sequelize(databaseConfig(env));
}

module.exports = { databaseConfig, connect };
