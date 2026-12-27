const service = require('../services/wallet.service');
const { successResponse } = require('../utils/response');

async function list(req, res) {
    const data = await service.list(req.user.id, req.walletInput);
    return successResponse(res, 200, 'Daftar dompet', data);
}

async function detail(req, res) {
    const data = await service.detail(req.user.id, req.walletId);
    return successResponse(res, 200, 'Detail dompet', data);
}

async function create(req, res) {
    const data = await service.save(req.user.id, req.walletInput);
    return successResponse(res, 201, 'Dompet berhasil dibuat', data);
}

async function update(req, res) {
    const data = await service.save(req.user.id, req.walletInput, req.walletId);
    return successResponse(res, 200, 'Dompet diperbarui', data);
}

async function remove(req, res) {
    await service.remove(req.user.id, req.walletId);
    return successResponse(res, 200, 'Dompet dihapus');
}

module.exports = { list, detail, create, update, remove };
