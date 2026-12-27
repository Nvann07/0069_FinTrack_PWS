// Uji migration dan store dalam satu transaksi yang selalu di-rollback.
const assert = require('node:assert/strict');
const { QueryTypes } = require('sequelize');
const { getDatabase } = require('../src/models/database');
const { PostgresStore } = require('../src/repositories/rate-limit.store');
const migration = require('../migrations/20261223000500-auth-limits');

async function run() {
    if (process.env.NODE_ENV !== 'development' ||
        !new URL(process.env.DATABASE_URL).hostname.endsWith('.pooler.supabase.com')) {
        throw new Error('Gunakan Supabase pengembangan');
    }
    const db = getDatabase();
    const schema = async () => (await db.query("SELECT to_regnamespace('fintrack_internal') AS id",
        { type: QueryTypes.SELECT }))[0].id;
    try {
        assert.equal(await schema(), null);
        const tx = await db.transaction();
        try {
            await migration.up(db.getQueryInterface(), null, tx);
            const make = prefix => {
                const store = new PostgresStore(prefix, () => db, tx);
                store.init({ windowMs: 900000 });
                return store;
            };
            const first = make('login');
            const second = make('login');
            const ip = '192.0.2.1';
            assert.equal((await first.increment(ip)).totalHits, 1);
            const result = await second.increment(ip);
            assert.equal(result.totalHits, 2);
            assert.ok(result.resetTime instanceof Date);
            assert.equal((await make('logout').increment(ip)).totalHits, 1);
            await second.decrement(ip);
            assert.equal((await first.increment(ip)).totalHits, 2);
            await first.resetKey(ip);
            assert.equal((await second.increment(ip)).totalHits, 1);
            await db.query("UPDATE fintrack_internal.auth_limits SET reset_at=now()-interval '1 minute'", { transaction: tx });
            assert.equal((await second.increment(ip)).totalHits, 1);
            const rows = await db.query('SELECT hits FROM fintrack_internal.auth_limits', { transaction: tx, type: QueryTypes.SELECT });
            assert.equal(rows.length, 1);
            await migration.down(db.getQueryInterface(), null, tx);
        } finally {
            await tx.rollback();
        }
        assert.equal(await schema(), null);
        console.log('Lulus store bersama, pemisahan endpoint, kedaluwarsa, migration dan rollback. Skema tetap tidak ada.');
    } finally {
        await db.close();
    }
}

run().catch(error => {
    console.error('Uji penyimpanan batas gagal', error.name, error.parent?.code || '');
    process.exitCode = 1;
});
