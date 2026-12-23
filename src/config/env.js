if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    require('dotenv').config({ quiet: true });
}
const Joi = require('joi');

function readConfig(env) {
    const vercel = env.VERCEL === '1';
    const { value, error } = Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default(vercel ? 'production' : 'development'),
        PORT: Joi.number().port().min(1).default(3000),
        APP_NAME: Joi.string().trim().default('FinTrack API'),
        APP_VERSION: Joi.string().trim().default('1.0.0'),
        CORS_ORIGINS: Joi.string().optional(),
    }).unknown().validate(env);
    if (error) throw new Error('Konfigurasi tidak valid untuk ' + error.details[0].path[0]);

    const production = value.NODE_ENV === 'production' || (vercel && env.VERCEL_ENV !== 'development');
    const origins = value.CORS_ORIGINS?.split(',').map(origin => origin.trim()) || [];
    // Gunakan metadata platform, jangan menurunkan origin tepercaya dari Host kiriman klien.
    if (vercel) {
        const hosts = [env.VERCEL_URL];
        if (env.VERCEL_ENV === 'production') hosts.push(env.VERCEL_PROJECT_PRODUCTION_URL);
        for (const host of hosts.filter(Boolean)) origins.push('https://' + host);
    }
    if (!origins.length && !production) origins.push('http://localhost:5173');
    if (!origins.length) throw new Error('CORS_ORIGINS wajib diisi');
    for (const origin of origins) {
        if (!URL.canParse(origin) || new URL(origin).origin !== origin || origin.includes('*') ||
            !/^https?:\/\//.test(origin) || (production && !origin.startsWith('https://'))) {
            throw new Error('CORS_ORIGINS harus berisi origin yang valid');
        }
    }
    return {
        nodeEnv: production ? 'production' : value.NODE_ENV, port: value.PORT, appName: value.APP_NAME,
        appVersion: value.APP_VERSION, origins: [...new Set(origins)], vercel,
    };
}

module.exports = { ...readConfig(process.env), readConfig };
