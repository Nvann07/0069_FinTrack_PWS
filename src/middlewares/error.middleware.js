
const { errorResponse } = require('../utils/response');

const notFound = (req, res) => {
    return errorResponse(
        res,
        404,
        'Endpoint tidak ditemukan'
    );
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    console.error(err);

    const code = err.statusCode || err.status;

    const statusCode =
        Number.isInteger(code) && code >= 400 && code <= 599
            ? code
            : 500;

    const message =
        statusCode >= 500
            ? 'Terjadi kesalahan pada server'
            : err.message;

    return errorResponse(res, statusCode, message);
};

module.exports = {
    notFound,
    errorHandler,
};
