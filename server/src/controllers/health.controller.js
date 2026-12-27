
const healthService = require('../services/health.service');
const { successResponse } = require('../utils/response');

const getHealth = (req, res, next) => {
    try {
        const data = healthService.getHealth();

        return successResponse(
            res,
            200,
            'API berjalan dengan baik',
            data
        );
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getHealth,
};
