const Joi = require('joi');
const { errorResponse } = require('../utils/response');

const name = Joi.string().trim().max(100).pattern(/^[^\u0000-\u001f]+$/);
const type = Joi.string().valid('cash', 'bank', 'e_wallet');
const balance = Joi.alternatives().try(
    Joi.string().pattern(/^-?(?:0|[1-9]\d{0,16})(?:\.\d{1,2})?$/),
    Joi.number().integer().strict()
).default('0.00');

const schemas = {
    create: Joi.object({ name: name.required(), type: type.required(), balance }).required(),
    update: Joi.object({ name, type }).min(1).required(),
    params: Joi.object({ id: Joi.string().guid().required() }),
    list: Joi.object({
        search: Joi.string().trim().max(100).allow('').pattern(/^[^\u0000]*$/),
        type,
        page: Joi.number().integer().min(1).max(1000000).default(1),
        limit: Joi.number().integer().min(1).max(100).default(10),
    }),
};

function validate(action) {
    return (req, res, next) => {
        const input = action === 'list' ? req.query : action === 'params' ? req.params : req.body;
        const { value, error } = schemas[action].validate(input, { abortEarly: false });
        if (error) {
            const fields = error.details.map(detail => detail.path[0] || 'body');
            return errorResponse(res, 400, 'Data dompet tidak valid', fields);
        }
        if (action === 'params') req.walletId = value.id;
        else req.walletInput = value;
        next();
    };
}

module.exports = { validate };
