const { rateLimit } = require('express-rate-limit');
const { PostgresStore } = require('../repositories/rate-limit.store');
const { origins, nodeEnv, port } = require('../config/env');
const { authenticate } = require('../services/auth.service');
const { errorResponse } = require('../utils/response');

async function requireAuth(req, res, next) {
    const token = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '')?.[1];
    if (!token) return errorResponse(res, 401, 'Autentikasi diperlukan');
    req.user = await authenticate(token);
    next();
}

// Header khusus memaksa preflight browser. CORS hanya menerima origin terdaftar.
function protectRequest(req, res, next) {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('Origin');
    const localDocs = nodeEnv !== 'production' && origin === 'http://localhost:' + port;
    if ((origin && !localDocs && !origins.includes(origin)) ||
        (req.method === 'POST' && req.get('X-FinTrack-CSRF') !== '1')) {
        return errorResponse(res, 403, 'Permintaan ditolak oleh perlindungan CSRF');
    }
    next();
}

const limit = (endpoint, count, skipSuccessfulRequests = false) => rateLimit({
    ...(nodeEnv === 'production' ? { store: new PostgresStore(endpoint) } : {}),
    windowMs: 15 * 60 * 1000, limit: count, skipSuccessfulRequests,
    standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (req, res) => errorResponse(res, 429, 'Terlalu banyak percobaan. Coba lagi nanti'),
});

module.exports = { requireAuth, protectRequest, limit };
