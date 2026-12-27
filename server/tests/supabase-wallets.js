const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const request = require('supertest');
const app = require('../src/app');

const api = (session, method, suffix = '') => request(app)[method]('/api/v1/wallets' + suffix)
    .set('Authorization', 'Bearer ' + session.body.data.accessToken);

async function exerciseWallets(db, user, session) {
    const { User, Wallet, Category, Transaction, Budget } = db.models;
    const email = 'wallet-' + randomUUID() + '@example.org';
    const password = randomBytes(24).toString('hex');
    const auth = path => request(app).post('/api/v1/auth/' + path).set('X-FinTrack-CSRF', '1');
    const own = (method, suffix) => api(session, method, suffix);
    const where = { userId: user.id };
    const input = { name: 'Bank 100%', type: 'bank', balance: '12345.75' };
    try {
        const created = await own('post').send(input).expect(201);
        const wallet = created.body.data;
        assert.equal(wallet.balance, input.balance);
        const path = '/' + wallet.id;
        await own('post').send({ ...input, name: ' bank 100% ' }).expect(409);
        const cash = await own('post').send({ name: 'Kas', type: 'cash' }).expect(201);
        assert.equal(cash.body.data.balance, '0.00');
        const page = await own('get', '?limit=1&page=2').expect(200);
        assert.deepEqual(page.body.data.pagination, { page: 2, limit: 1, total: 2, totalPages: 2 });
        assert.equal(page.body.data.items[0].id, wallet.id);
        const match = await own('get', '?search=BAnk&type=bank').expect(200);
        assert.equal(match.body.data.items[0].id, wallet.id);
        assert.equal((await own('get', '?search=%25')).body.data.pagination.total, 1);
        assert.equal((await own('get', '?search=kas&type=bank')).body.data.pagination.total, 0);
        console.log('Lulus pembuatan, konflik, pencarian literal, filter dan pagination');

        await auth('register').send({ name: 'Penguji Kedua', email, password }).expect(201);
        const other = await User.findOne({ where: { email } });
        const second = await auth('login').send({ email, password }).expect(200);
        const foreign = (method, suffix) => api(second, method, suffix);
        await foreign('post').send(input).expect(201);
        for (const role of ['user', 'admin']) {
            if (role === 'admin') await other.update({ role });
            const list = await foreign('get').expect(200);
            assert.equal(list.body.data.pagination.total, 1);
            assert.equal(list.body.data.items[0].userId, other.id);
            await foreign('get', path).expect(404);
            await foreign('patch', path).send({ name: 'Ditolak' }).expect(404);
            await foreign('delete', path).expect(404);
        }
        await other.update({ role: 'user' });
        console.log('Lulus isolasi daftar, detail, perubahan dan penghapusan untuk pengguna serta admin');

        await own('patch', path).send({ balance: 0 }).expect(400);
        await own('patch', path).send({ name: 'Kas' }).expect(409);
        const updated = await own('patch', path).send({ type: 'e_wallet' }).expect(200);
        assert.equal(updated.body.data.name, input.name);
        assert.equal(updated.body.data.type, 'e_wallet');
        await require('./supabase-categories').exerciseCategories(db, session, second, other, wallet);
        await require('./supabase-finance').exerciseFinance(db, session, second, other, wallet, cash.body.data);
        const category = await Category.create({ ...where, name: 'Uji', type: 'expense' });
        const item = await Transaction.create({
            ...where, categoryId: category.id, walletId: wallet.id,
            transactionDate: '2026-01-01', amount: '45.50',
        });
        assert.equal((await own('get', path).expect(200)).body.data.balance, '12300.25');
        await own('delete', path).expect(409);
        await item.destroy();
        assert.equal((await own('get', path).expect(200)).body.data.balance, input.balance);
        await own('delete', path).expect(200);
        await own('get', path).expect(404);
        console.log('Lulus pembaruan, saldo aktual, proteksi riwayat dan penghapusan');
    } finally {
        await db.transaction(async transaction => {
            const other = await User.findOne({ where: { email }, transaction });
            if (other) {
                await Category.destroy({ where: { userId: other.id }, transaction });
                await Wallet.destroy({ where: { userId: other.id }, transaction });
                await other.destroy({ transaction });
            }
            for (const model of [Transaction, Budget, db.models.SavingGoal, Category, Wallet]) {
                await model.destroy({ where, transaction });
            }
        });
        assert.equal(await User.count({ where: { email } }), 0);
        assert.equal(await Wallet.count({ where }), 0);
        assert.equal(await Category.count({ where }), 0);
        assert.equal(await Budget.count({ where }), 0);
        console.log('Dompet, kategori, anggaran uji dan akun kedua telah dibersihkan');
    }
}

module.exports = { exerciseWallets };
