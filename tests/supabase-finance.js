const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

const client = session => (method, path) => request(app)[method]('/api/v1/' + path)
    .set('Authorization', 'Bearer ' + session.body.data.accessToken);

async function exerciseFinance(db, session, second, other, wallet, cash) {
    const api = client(session);
    const foreign = client(second);
    const { Category, Wallet } = db.models;
    const userId = wallet.userId;
    const income = await Category.create({ userId, name: 'Gaji', type: 'income' });
    const expense = await Category.create({ userId, name: 'Makan', type: 'expense' });
    const outside = await Wallet.findOne({ where: { userId: other.id } });
    const entry = { walletId: wallet.id, categoryId: income.id, transactionDate: '2026-02-28',
        amount: '100.25', description: 'Honor 10%' };
    const post = fields => api('post', 'transactions').send({ ...entry, ...fields });
    const balance = async id => (await api('get', 'wallets/' + id).expect(200)).body.data.balance;
    const row = (await post({}).expect(201)).body.data;
    const path = 'transactions/' + row.id;
    assert.equal(row.categoryType, 'income');
    assert.equal(await balance(wallet.id), '12446.00');
    const detail = (await api('get', path).expect(200)).body.data;
    assert.equal(detail.Category.name, income.name);
    assert.equal(detail.Wallet.id, wallet.id);
    const filters = { walletId: wallet.id, categoryId: income.id, from: entry.transactionDate,
        to: entry.transactionDate, type: 'income', search: 'HONOR 10%', page: 1, limit: 1 };
    const result = await api('get', 'transactions').query(filters).expect(200);
    assert.equal(result.body.data.items[0].id, row.id);
    assert.equal((await api('get', 'transactions?type=expense')).body.data.pagination.total, 0);
    await post({ walletId: outside.id }).expect(400);
    await foreign('post', 'transactions').send({ ...entry, walletId: outside.id }).expect(400);
    for (const role of ['user', 'admin']) {
        await other.update({ role });
        assert.equal((await foreign('get', 'transactions')).body.data.pagination.total, 0);
        await foreign('get', path).expect(404);
        await foreign('patch', path).send({ amount: 50 }).expect(404);
        await foreign('delete', path).expect(404);
    }
    await other.update({ role: 'user' });
    await api('patch', path).send({ amount: '99999999999999999.99' }).expect(409);
    assert.equal(await balance(wallet.id), '12446.00');
    assert.equal((await api('get', path)).body.data.amount, '100.25');
    const moved = await api('patch', path).send({ walletId: cash.id, categoryId: expense.id, amount: '15.75' }).expect(200);
    assert.equal(moved.body.data.categoryType, 'expense');
    assert.equal(await balance(wallet.id), wallet.balance);
    assert.equal(await balance(cash.id), '-15.75');
    await api('delete', path).expect(200);
    await api('get', path).expect(404);
    const concurrent = await Promise.all([1, 2, 3].map(() => post({ walletId: cash.id }).expect(201)));
    assert.equal(await balance(cash.id), '300.75');
    await Promise.all(concurrent.map(r => api('delete', 'transactions/' + r.body.data.id).expect(200)));
    assert.equal(await balance(cash.id), '0.00');
    await require('./supabase-planning').exercisePlanning({ api, foreign, income, expense, cash, balance });
    const actor = await db.models.User.findByPk(userId);
    await require('./supabase-admin').exerciseAdmin(api, foreign, actor, other);
    console.log('Lulus transaksi, filter, isolasi, pemindahan, rollback dan operasi bersamaan');
}

module.exports = { exerciseFinance };
