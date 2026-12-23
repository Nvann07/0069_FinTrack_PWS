const { authConfig } = require('./auth');
const { databaseConfig } = require('./database');

// Validasi tanpa koneksi, migrasi atau penulisan data saat cold start.
function checkProduction(env = process.env) {
    const settings = { ...env, NODE_ENV: 'production' };
    authConfig(settings);
    if (!settings.DATABASE_URL) throw new Error('DATABASE_URL wajib diisi untuk produksi');
    const db = databaseConfig(settings);
    if (settings.VERCEL === '1' && (!db.host.endsWith('.pooler.supabase.com') || db.port !== 6543)) {
        throw new Error('Gunakan Transaction Pooler Supabase port 6543 untuk runtime Vercel');
    }
}

module.exports = { checkProduction };
