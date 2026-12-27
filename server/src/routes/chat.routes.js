const Joi = require('joi');
const { privateRouter } = require('./finance.routes');
const { limit, protectRequest } = require('../middlewares/auth.middleware');
const { validate } = require('../validators/finance.validator');
const { successResponse, errorResponse } = require('../utils/response');
const { chat, geminiAvailable } = require('../services/chat.service');
const router = privateRouter('user', 'admin');
router.get('/', (req, res) => successResponse(res, 200, 'FinTrack AI', { geminiAvailable: geminiAvailable() }));
const schema = Joi.object({
    message: Joi.string().trim().min(1).max(500).required(),
});
router.post('/', protectRequest, limit('chat', 60), validate(schema), async (req, res) => {
    const answer = await chat(req.user.id, req.validated.body);
    if (!answer) return errorResponse(res, 503, 'Maaf, FinTrack AI sedang mengalami gangguan. Silakan coba beberapa saat lagi.');
    return successResponse(res, 200, 'FinTrack AI', answer);
});
module.exports = router;
