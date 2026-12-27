const assert = require('node:assert/strict');

async function exercisePlanning({ api, foreign, income, expense, cash, balance }) {
    const budget = { categoryId: expense.id, amount: '20', period: '2026-02' };
    await api('post', 'budgets').send({ ...budget, categoryId: income.id }).expect(400);
    await foreign('post', 'budgets').send(budget).expect(400);
    const limit = (await api('post', 'budgets').send(budget).expect(201)).body.data;
    const path = 'budgets/' + limit.id;
    assert.equal(limit.spent, '0.00');
    await api('post', 'budgets').send(budget).expect(409);
    const tx = { categoryId: expense.id, walletId: cash.id, amount: '25.25' };
    const ids = [];
    for (const transactionDate of ['2026-02-01', '2026-03-01']) {
        ids.push((await api('post', 'transactions').send({ ...tx, transactionDate }).expect(201)).body.data.id);
    }
    const list = await api('get', 'budgets?search=MAKAN&period=2026-02').expect(200);
    assert.equal(list.body.data.pagination.total, 1);
    const row = list.body.data.items[0];
    assert.equal(row.spent, '25.25');
    assert.equal(row.remaining, '-5.25');
    assert.equal(row.overBudget, true);
    assert.equal(row.progressPercent, '126.25');
    const edited = await api('patch', path).send({ amount: '50' }).expect(200);
    assert.equal(edited.body.data.progressPercent, '50.50');
    assert.equal((await api('get', path)).body.data.overBudget, false);
    const initial = await balance(cash.id);
    const goal = { name: 'Buku', targetAmount: 100, deadline: '2027-12-01' };
    const created = await api('post', 'saving-goals').send(goal).expect(201);
    const goalPath = 'saving-goals/' + created.body.data.id;
    assert.equal(created.body.data.savedAmount, '0.00');
    await api('patch', goalPath).send({ savedAmount: '50.50' }).expect(200);
    assert.equal((await api('get', goalPath)).body.data.progressPercent, '50.50');
    const found = await api('get', 'saving-goals?search=bUK').expect(200);
    assert.equal(found.body.data.items[0].remaining, '49.50');
    assert.equal(await balance(cash.id), initial);
    for (const [resourcePath, changes] of [[path, { amount: 2 }], [goalPath, { savedAmount: 1 }]]) {
        await foreign('get', resourcePath).expect(404);
        await foreign('patch', resourcePath).send(changes).expect(404);
        await foreign('delete', resourcePath).expect(404);
    }
    await require('./supabase-report').exerciseReport(api, foreign, cash, income);
    await api('delete', goalPath).expect(200);
    await api('delete', path).expect(200);
    for (const id of ids) await api('delete', 'transactions/' + id).expect(200);
    assert.equal(await balance(cash.id), '0.00');
    console.log('Lulus anggaran bulanan, kelebihan anggaran, target dan isolasi saldo');
}

module.exports = { exercisePlanning };
