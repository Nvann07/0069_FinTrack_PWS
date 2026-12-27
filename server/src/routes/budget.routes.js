const Joi = require('joi');
const { financeRouter } = require('./finance.routes');
const { owned, contains } = require('../repositories/finance.repository');
const { page, uuid, positive } = require('../validators/finance.validator');
const { budgets } = require('../services/progress.service');

const period = Joi.string().pattern(/^[1-9]\d{3}-(0[1-9]|1[0-2])(-01)?$/)
    .custom(value => value.slice(0, 7) + '-01');
const fields = { categoryId: uuid, amount: positive, period };

const repo = owned('Budget', filters => {
    const where = {};
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.period) where.period = filters.period;
    return {
        where,
        include: filters.search ? [{
            association: 'Category', attributes: [], required: true, where: { name: contains(filters.search) },
        }] : [],
        order: [['period', 'DESC'], ['id', 'DESC']],
    };
});

module.exports = financeRouter({
    label: 'Anggaran', repo, decorate: budgets,
    create: Joi.object(fields).fork(Object.keys(fields), field => field.required()),
    update: Joi.object(fields).min(1),
    list: Joi.object({ ...page, period, categoryId: uuid }),
});
