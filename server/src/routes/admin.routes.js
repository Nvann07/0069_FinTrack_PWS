const Joi = require('joi');
const { privateRouter } = require('./finance.routes');
const { page, byId, validate } = require('../validators/finance.validator');
const admin = require('../services/admin.service');
const { successResponse } = require('../utils/response');

const router = privateRouter('admin');
const filters = Joi.object({ ...page, status: Joi.string().valid('active', 'inactive') });
const change = Joi.object({ isActive: Joi.boolean().strict().required() });

router.get('/', validate(filters, 'query'), async (req, res) =>
    successResponse(res, 200, 'Daftar akun', await admin.list(req.validated.query)));

router.get('/:id', byId, async (req, res) =>
    successResponse(res, 200, 'Detail akun', await admin.detail(req.validated.params.id)));

router.patch('/:id/status', byId, validate(change), async (req, res) => {
    const result = await admin.changeStatus(req.user.id, req.validated.params.id, req.validated.body.isActive);
    return successResponse(res, 200, 'Status akun diperbarui', result);
});

module.exports = router;
