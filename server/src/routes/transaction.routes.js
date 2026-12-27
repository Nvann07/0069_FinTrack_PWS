const Joi = require('joi');
const { financeRouter } = require('./finance.routes');
const { owned, contains, dateFilter } = require('../repositories/finance.repository');
const { page, uuid, date, positive, range } = require('../validators/finance.validator');

const fields = {
    walletId: uuid, categoryId: uuid, amount: positive, transactionDate: date,
    description: Joi.string().trim().allow('', null).max(500).pattern(/^[^\u0000]*$/),
};

const repo = owned('Transaction', filters => {
    const { search, type, walletId, categoryId, from, to } = filters;
    const where = {};
    if (walletId) where.walletId = walletId;
    if (categoryId) where.categoryId = categoryId;
    if (type) where.categoryType = type;
    if (search) where.description = contains(search);
    if (from || to) where.transactionDate = dateFilter(filters);
    return {
        where,
        include: ['Wallet', 'Category'].map(association => ({ association, attributes: ['id', 'name', 'type'] })),
        order: ['transactionDate', 'createdAt', 'id'].map(field => [field, filters.sort === 'asc' ? 'ASC' : 'DESC']),
    };
});

module.exports = financeRouter({
    label: 'Transaksi', repo,
    create: Joi.object(fields).fork(['walletId', 'categoryId', 'amount', 'transactionDate'], field => field.required()),
    update: Joi.object(fields).min(1),
    list: range({ ...page, sort: Joi.string().valid('asc', 'desc'), walletId: uuid, categoryId: uuid, type: Joi.string().valid('income', 'expense') }),
});
