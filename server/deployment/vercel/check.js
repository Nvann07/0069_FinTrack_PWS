// Pemeriksaan dari terminal pengembang. Tidak mengubah file, data atau konfigurasi Vercel.
const fs = require('node:fs');
const path = require('node:path');
const { QueryTypes } = require('sequelize');
const { readConfig } = require('../../src/config/env');
const { checkProduction } = require('../../src/config/production');
const { connect } = require('../../src/config/database');

async function check() {
    const env = { ...process.env, NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production' };
    const cert = path.resolve(__dirname, '../../.env.supabase.crt');
    if (!env.DB_CA_CERT && fs.existsSync(cert)) env.DB_CA_CERT = fs.readFileSync(cert, 'utf8');
    if (!env.DB_CA_CERT) throw new Error('DB_CA_CERT diperlukan untuk pemeriksaan Supabase');
    checkProduction(env);
    if (!env.VERCEL_URL) {
        env.VERCEL_URL = 'simulasi.example.org';
        if (process.env.NODE_ENV !== 'production') delete env.CORS_ORIGINS;
        console.log('Simulasi origin API. Periksa domain serta CORS_ORIGINS aktual di Vercel secara terpisah.');
    }
    readConfig(env);
    const db = connect(env);
    try {
        const select = sql => db.query(sql, { type: QueryTypes.SELECT });
        const [result] = await select(`SELECT to_regclass('public."SequelizeMeta"') IS NOT NULL AS tracked,
            to_regclass('fintrack_internal.auth_limits') IS NOT NULL AS limits`);
        const applied = result.tracked ? await select('SELECT name FROM public."SequelizeMeta"') : [];
        const files = fs.readdirSync(path.resolve(__dirname, '../../migrations')).filter(file => file.endsWith('.js'));
        const pending = files.filter(file => !applied.some(row => row.name === file));
        console.log('Koneksi TLS berhasil. Migration yang belum diterapkan:', pending.length);
        for (const name of pending) console.log(name);
        if (pending.length || !result.limits) {
            console.log('Autentikasi produksi memerlukan migration lengkap sebelum deployment.');
            process.exitCode = 2;
        } else {
            console.log('Prasyarat koneksi dan migration terpenuhi.');
        }
    } finally {
        await db.close();
    }
}

check().catch(error => {
    console.error('Pemeriksaan gagal. Periksa environment, CA dan koneksi.', error.name, error.parent?.code || '');
    process.exitCode = 1;
});
