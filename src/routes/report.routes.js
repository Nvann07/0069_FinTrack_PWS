const Joi = require('joi');
const { privateRouter } = require('./finance.routes');
const { validate, range } = require('../validators/finance.validator');
const { report } = require('../services/report.service');
const { successResponse } = require('../utils/response');

const filters = range({
    year: Joi.number().integer().min(1001).max(9998),
    month: Joi.number().integer().min(1).max(12),
}).and('from', 'to').without('from', ['year', 'month']).custom((value, helpers) => {
    if (!value.from) return value;
    const days = (Date.parse(value.to) - Date.parse(value.from)) / 86400000 + 1;
    if (days > 366 || value.from < '1001-01-02' || value.to > '9998-12-31') return helpers.error('any.invalid');
    return value;
});

function route(dashboard) {
    const router = privateRouter('user', 'admin');
    const schema = dashboard ? filters.keys({ view: Joi.string().valid('overview') }) : filters;
    router.get('/', validate(schema, 'query'), async (req, res) => {
        const result = await report(req.user.id, req.validated.query, dashboard);
        return successResponse(res, 200, dashboard ? 'Ringkasan keuangan' : 'Laporan keuangan', result);
    });
    return router;
}

module.exports = { dashboard: route(true), reports: route(false) };
