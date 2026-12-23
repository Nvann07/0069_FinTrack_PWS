require('dotenv').config({ quiet: true });
const Joi = require('joi');

function readConfig(env) {
    const { value, error } = Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().port().min(1).default(3000),
        APP_NAME: Joi.string().trim().default('FinTrack API'),
        APP_VERSION: Joi.string().trim().default('1.0.0'),
        CORS_ORIGINS: Joi.string().when('NODE_ENV', {
            is: 'production', then: Joi.required(), otherwise: Joi.string().default('http://localhost:5173'),
        }),
    }).unknown().validate(env);
    if (error) throw new Error('Konfigurasi tidak valid untuk ' + error.details[0].path[0]);

    const origins = value.CORS_ORIGINS.split(',').map(origin => origin.trim());
    for (const origin of origins) {
        if (!URL.canParse(origin) || new URL(origin).origin !== origin ||
            !/^https?:\/\//.test(origin) || (value.NODE_ENV === 'production' && !origin.startsWith('https://'))) {
            throw new Error('CORS_ORIGINS harus berisi origin yang valid');
        }
    }
    return {
        nodeEnv: value.NODE_ENV, port: value.PORT, appName: value.APP_NAME,
        appVersion: value.APP_VERSION, origins,
    };
}

module.exports = { ...readConfig(process.env), readConfig };
