// Jalankan hanya lewat npm run test:db. Setiap proses memakai klaster baru.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');

const bin = process.env.PG_BIN || '';
const executable = name => path.join(bin, name + (process.platform === 'win32' ? '.exe' : ''));

async function run() {
    const probe = net.createServer();
    await new Promise((resolve, reject) => probe.on('error', reject).listen(0, '127.0.0.1', resolve));
    const port = String(probe.address().port);
    await new Promise(resolve => probe.close(resolve));
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fintrack-pg-'));
    const data = path.join(root, 'data');
    const pw = path.join(root, 'pw');
    const env = {
        ...process.env, NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: port,
        DB_USER: 'fintrack_test', DB_NAME: 'fintrack_test', DB_SSL: 'false',
        DB_PASSWORD: randomBytes(32).toString('hex'),
    };
    function pg(name, args) {
        execFileSync(executable(name), args, { stdio: 'inherit', windowsHide: true,
            env: { ...env, PGPASSWORD: env.DB_PASSWORD } });
    }
    const cli = command => execFileSync(process.execPath, [require.resolve('sequelize-cli/lib/sequelize'), command],
        { env, stdio: 'inherit' });
    let started = false;
    try {
        fs.writeFileSync(pw, env.DB_PASSWORD, { mode: 0o600 });
        pg('initdb', ['-D', data, '-U', env.DB_USER, '--pwfile=' + pw, '-A', 'scram-sha-256',
            '--no-locale', '-E', 'UTF8']);
        fs.unlinkSync(pw);
        pg('pg_ctl', ['-D', data, '-l', path.join(root, 'postgres.log'), '-o', '-h 127.0.0.1 -p ' + port, '-w', 'start']);
        started = true;
        pg('createdb', ['-h', env.DB_HOST, '-p', port, '-U', env.DB_USER, env.DB_NAME]);
        cli('db:migrate');
        const browser = () => execFileSync(process.execPath, [require.resolve('./browser.cjs')], { env, stdio: 'inherit', windowsHide: true });
        if (process.argv.includes('--browser-only')) return browser();
        cli('db:seed:all');
        execFileSync(process.execPath, [require.resolve('jest/bin/jest'), '--runInBand',
            '--testMatch=**/tests/schema.js'], { env, stdio: 'inherit' });
        cli('db:seed:undo:all');
        const db = require('../src/config/database').connect(env);
        try {
            const { User } = require('../src/models').initModels(db);
            const users = await User.findAll({ order: [['email', 'ASC']] });
            require('node:assert/strict').deepEqual(users.map(user => user.email), ['a@example.org', 'b@example.org']);
            console.log('Pembatalan seeder hanya menghapus akun uji.');
        } finally {
            await db.close();
        }
        cli('db:migrate:undo:all');
        cli('db:migrate');
        cli('db:migrate:status');
        if (process.argv.includes('--browser')) {
            browser();
        }
    } finally {
        if (started) pg('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop']);
        fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
    }
}

run().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
