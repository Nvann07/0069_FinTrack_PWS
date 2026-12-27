const Joi = require('joi');
const { financeRouter } = require('./finance.routes');
const { owned, contains } = require('../repositories/finance.repository');
const { page, date, amount, positive } = require('../validators/finance.validator');
const { goals } = require('../services/progress.service');

const fields = {
    name: Joi.string().trim().max(100).pattern(/^[^\u0000-\u001f]+$/),
    targetAmount: positive, savedAmount: amount, deadline: date,
};

module.exports = financeRouter({
    label: 'Target tabungan', decorate: goals,
    repo: owned('SavingGoal', ({ search }) => ({
        where: search ? { name: contains(search) } : {},
        order: [['deadline', 'ASC'], ['id', 'ASC']],
    })),
    create: Joi.object(fields).fork(['name', 'targetAmount', 'deadline'], field => field.required()),
    update: Joi.object(fields).min(1),
    list: Joi.object(page),
});
