const Joi = require('joi');
const { errorResponse } = require('../utils/response');

const uuid = Joi.string().guid({ separator: '-', wrapper: false });
const date = Joi.string().pattern(/^[1-9]\d{3}-\d{2}-\d{2}$/).custom((value, helpers) => {
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
        ? value : helpers.error('any.invalid');
});
const amount = Joi.alternatives().try(
    Joi.string().pattern(/^(?:0|[1-9]\d{0,16})(?:\.\d{1,2})?$/),
    Joi.number().integer().min(0).strict()
);
const positive = amount.custom((value, helpers) =>
    /^0(?:\.0{1,2})?$/.test(String(value)) ? helpers.error('any.invalid') : value);
const page = {
    search: Joi.string().trim().allow('').max(100).pattern(/^[^\u0000]*$/),
    page: Joi.number().integer().min(1).max(1000000).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
};

function range(fields) {
    return Joi.object({ ...fields, from: date, to: date }).custom((value, helpers) =>
        value.from && value.to && value.from > value.to ? helpers.error('any.invalid') : value);
}

function validate(schema, source = 'body') {
    return (req, res, next) => {
        const { error, value } = schema.required().validate(req[source], { abortEarly: false });
        if (error) {
            return errorResponse(res, 400, 'Periksa isian dan rentang tanggal',
                error.details.map(item => item.path[0] || source));
        }
        req.validated = { ...req.validated, [source]: value };
        next();
    };
}

const byId = validate(Joi.object({ id: uuid.required() }), 'params');
module.exports = { validate, byId, range, page, uuid, date, amount, positive };
