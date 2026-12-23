const fs = require('node:fs');
const path = require('node:path');
const Joi = require('joi');
const { Sequelize } = require('sequelize');
require('dotenv').config({ quiet: true });

function fromUrl(raw) {
    try {
        const url = new URL(raw);
        if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hash) throw new Error();
        return {
            DB_HOST: url.hostname,
            DB_PORT: url.port || '5432',
            DB_USER: decodeURIComponent(url.username),
            DB_PASSWORD: decodeURIComponent(url.password),
            DB_NAME: decodeURIComponent(url.pathname.slice(1)),
            DB_SSL: true,
        };
    } catch {
        throw new Error('DATABASE_URL tidak valid');
    }
}

function databaseConfig(env = process.env) {
    if (env.DATABASE_URL && env.NODE_ENV !== 'test') {
        env = { ...env, ...fromUrl(env.DATABASE_URL) };
    }
    const cert = path.resolve(__dirname, '../../.env.supabase.crt');
    const tls = { rejectUnauthorized: true };
    if (/\.supabase\.(com|co)$/i.test(env.DB_HOST) && fs.existsSync(cert)) {
        tls.ca = fs.readFileSync(cert, 'utf8');
    }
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
    if (!value.DB_SSL && (value.NODE_ENV === 'production' || /\.supabase\.(com|co)$/i.test(value.DB_HOST))) {
        throw new Error('Produksi dan Supabase membutuhkan DB_SSL=true');
    }
    if (value.NODE_ENV === 'test' && !value.DB_NAME.endsWith('_test')) throw new Error('Gunakan database _test');

    return {
        dialect: 'postgres',
        host: value.DB_HOST,
        port: value.DB_PORT,
        database: value.DB_NAME,
        username: value.DB_USER,
        password: value.DB_PASSWORD,
        dialectOptions: { ssl: value.DB_SSL ? tls : false },
        logging: false,
        pool: { max: 5, min: 0, idle: 10000, acquire: 15000 },
    };
}

function connect(env) {
    return new Sequelize(databaseConfig(env));
}

module.exports = { databaseConfig, connect };
