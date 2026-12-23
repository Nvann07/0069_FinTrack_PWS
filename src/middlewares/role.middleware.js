const { errorResponse } = require('../utils/response');

const roles = new Set(['user', 'admin']);

// Pasang setelah middleware autentikasi yang memuat akun terkini dari database.
function requireRole(...allowedRoles) {
    if (!allowedRoles.length || allowedRoles.some(role => !roles.has(role))) {
        throw new TypeError('Tentukan minimal satu peran FinTrack yang valid');
    }

    return (req, res, next) => {
        const account = req.user;
        if (!account?.id) {
            return errorResponse(res, 401, 'Autentikasi diperlukan');
        }
        if (account.isActive !== true || !allowedRoles.includes(account.role)) {
            return errorResponse(res, 403, 'Akses ditolak');
        }
        return next();
    };
}

module.exports = { requireRole };
