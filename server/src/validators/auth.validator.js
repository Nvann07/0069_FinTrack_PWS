const Joi = require('joi');
const { errorResponse } = require('../utils/response');

const name = Joi.string().trim().min(2).max(100).required();
const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(254).required();
const password = Joi.string().min(8).max(72, 'utf8').required();
const schemas = {
    register: Joi.object({ name, email, password }).required(),
    login: Joi.object({ email, password }).required(),
    profile: Joi.object({ name }).required(),
};

function validate(action) {
    return (req, res, next) => {
        const { value, error } = schemas[action].validate(req.body, { abortEarly: false });
        if (error) {
            const fields = error.details.map(item => item.path[0] || 'body');
            return errorResponse(res, 400, 'Periksa kembali kolom yang dikirim', fields);
        }
        req.body = value;
        next();
    };
}

module.exports = { validate };
