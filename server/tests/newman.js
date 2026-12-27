// Newman opsional tersedia melalui NODE_PATH. Gunakan hanya di Supabase pengembangan.
const newman = require('newman');
const { randomUUID, randomBytes } = require('node:crypto');
const { once } = require('node:events');
const app = require('../src/app');
const { getDatabase } = require('../src/models/database');
const collection = require('../../postman/FinTrack.postman_collection.json');

async function verify() {
    if (process.env.NODE_ENV !== 'development' ||
        !new URL(process.env.DATABASE_URL).hostname.endsWith('.pooler.supabase.com')) {
        throw new Error('Gunakan Supabase pengembangan');
    }
    require('./mock-gemini.cjs')();
    const db = getDatabase();
    const { User, Transaction, Budget, SavingGoal, Category, Wallet } = db.models;
    const email = 'collection-' + randomUUID() + '@example.org';
    const server = app.listen(0, '127.0.0.1');
    try {
        await once(server, 'listening');
        const environment = { values: [
            { key: 'baseUrl', value: 'http://127.0.0.1:' + server.address().port + '/api/v1' },
            { key: 'email', value: email }, { key: 'password', value: randomBytes(32).toString('hex') },
        ] };
        const summary = await new Promise((resolve, reject) => {
            newman.run({ collection, environment, reporters: [], timeoutRequest: 20000 },
                (err, result) => err ? reject(err) : resolve(result));
        });
        const { stats, failures } = summary.run;
        console.log('Permintaan', stats.requests.total, 'Pemeriksaan', stats.assertions.total, 'Gagal', failures.length);
        for (const failure of failures) console.error(failure.source.name, failure.error.name);
        if (failures.length || stats.requests.total !== 39 || stats.assertions.total !== 78) process.exitCode = 1;
    } finally {
        server.close();
        try {
            await db.transaction(async transaction => {
                const user = await User.findOne({ where: { email }, transaction });
                if (!user) return;
                for (const model of [Transaction, Budget, SavingGoal, Category, Wallet]) {
                    await model.destroy({ where: { userId: user.id }, transaction });
                }
                await user.destroy({ transaction });
            });
            if (await User.count({ where: { email } })) throw new Error('Pembersihan gagal');
            console.log('Akun sementara Newman sudah dibersihkan');
        } finally {
            await db.close();
        }
    }
}

verify().catch(error => {
    console.error('Pemeriksaan Newman gagal', error.name);
    process.exitCode = 1;
});
