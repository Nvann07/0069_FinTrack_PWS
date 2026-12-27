const { QueryTypes, Op, Transaction } = require('sequelize');
const Decimal = require('decimal.js').clone({ precision: 50 });
const { getDatabase } = require('../models/database');
const progress = require('./progress.service');

const iso = value => new Date(value).toISOString().slice(0, 10);
const day = 86400000;
function shiftMonth(date, offset) {
    const value = new Date(date);
    value.setUTCMonth(value.getUTCMonth() + offset);
    return iso(value);
}

function periods({ from, to, month, year }) {
    if (from && to) {
        const duration = Date.parse(to) - Date.parse(from) + day;
        return { from, to, previousFrom: iso(Date.parse(from) - duration), previousTo: iso(Date.parse(from) - day) };
    }
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
    const startMonth = month || (year ? 1 : Number(today.slice(5, 7)));
    const start = (year || today.slice(0, 4)) + '-' + String(startMonth).padStart(2, '0') + '-01';
    const months = year && !month ? 12 : 1;
    return {
        from: start, to: iso(Date.parse(shiftMonth(start, months)) - day),
        previousFrom: shiftMonth(start, -months), previousTo: iso(Date.parse(start) - day),
    };
}

function totals(rows) {
    let income = new Decimal(0);
    let expense = new Decimal(0);
    for (const row of rows) {
        if (row.type === 'income') income = income.plus(row.amount);
        else expense = expense.plus(row.amount);
    }
    return { income: income.toFixed(2), expense: expense.toFixed(2), cashflow: income.minus(expense).toFixed(2) };
}

async function report(userId, filters, dashboard = false) {
    const db = getDatabase();
    const period = periods(filters);
    const { from, to, previousFrom } = period;
    return db.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ }, async transaction => {
        const rows = await db.query(`
            SELECT to_char(t.transaction_date, 'YYYY-MM-DD') AS date, c.id AS "categoryId",
                c.name, t.category_type AS type, sum(t.amount) AS amount
            FROM transactions t JOIN categories c ON c.id=t.category_id AND c.user_id=t.user_id
            WHERE t.user_id=$userId AND t.transaction_date BETWEEN $previousFrom AND $to
            GROUP BY t.transaction_date, c.id, c.name, t.category_type
            ORDER BY t.transaction_date, c.name, c.id`, {
            bind: { userId, previousFrom, to }, type: QueryTypes.SELECT, transaction,
        });
        const current = rows.filter(row => row.date >= from);
        const grouped = Map.groupBy(current, row => row.categoryId);
        const categories = Array.from(grouped.values(), items => ({
            categoryId: items[0].categoryId, name: items[0].name, type: items[0].type,
            amount: totals(items)[items[0].type],
        }));
        const byMonth = Map.groupBy(current, row => row.date.slice(0, 7));
        const monthly = [];
        for (let cursor = from.slice(0, 7) + '-01'; cursor <= to; cursor = shiftMonth(cursor, 1)) {
            const month = cursor.slice(0, 7);
            monthly.push({ month, ...totals(byMonth.get(month) || []) });
        }
        const daily = Array.from(Map.groupBy(current, row => row.date), ([date, items]) => ({ date, ...totals(items) }));
        const result = {
            period, summary: totals(current), previous: totals(rows.filter(row => row.date < from)),
            categories, monthly, daily,
        };
        if (!dashboard) return result;

        const { Wallet, SavingGoal, Budget, Transaction: Entry } = db.models;
        const scope = { where: { userId }, transaction };
        const compact = filters.view === 'overview';
        const wallets = await Wallet.findAll({ ...scope,
            ...(compact ? { attributes: ['id', 'name', 'balance', 'type'] } : {}),
            order: [['name', 'ASC']] });
        const goals = compact ? [] : await SavingGoal.findAll({ ...scope, order: [['deadline', 'ASC']] });
        const budgets = compact ? [] : await Budget.findAll({
            where: { userId, period: { [Op.between]: [from.slice(0, 7) + '-01', to] } },
            order: [['period', 'DESC'], ['id', 'ASC']], transaction,
        });
        const recentTransactions = await Entry.findAll({
            where: { userId, transactionDate: { [Op.between]: [from, to] } },
            include: ['Wallet', 'Category'].map(association => ({ association, attributes: ['id', 'name', 'type'] })),
            order: [['transactionDate', 'DESC'], ['createdAt', 'DESC'], ['id', 'DESC']], limit: 5, transaction,
        });
        const sum = (items, key) => items.reduce((acc, item) => acc.plus(item[key]), new Decimal(0)).toFixed(2);
        if (compact) return { ...result, totalBalance: sum(wallets, 'balance'), wallets, recentTransactions };
        return {
            ...result, totalBalance: sum(wallets, 'balance'), totalSavings: sum(goals, 'savedAmount'),
            wallets, recentTransactions, savingGoals: progress.goals(userId, goals),
            budgets: await progress.budgets(userId, budgets, transaction),
        };
    });
}

module.exports = { report, periods, totals };
