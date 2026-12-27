const service = require('../services/category.service');
const { successResponse } = require('../utils/response');

async function list(req, res) {
    const data = await service.list(req.user.id, req.categoryInput);
    return successResponse(res, 200, 'Daftar kategori', data);
}

async function detail(req, res) {
    const data = await service.detail(req.user.id, req.categoryId);
    return successResponse(res, 200, 'Detail kategori', data);
}

async function create(req, res) {
    const data = await service.save(req.user.id, req.categoryInput);
    return successResponse(res, 201, 'Kategori berhasil dibuat', data);
}

async function update(req, res) {
    const data = await service.save(req.user.id, req.categoryInput, req.categoryId);
    return successResponse(res, 200, 'Kategori diperbarui', data);
}

async function remove(req, res) {
    await service.remove(req.user.id, req.categoryId);
    return successResponse(res, 200, 'Kategori dihapus');
}

module.exports = { list, detail, create, update, remove };
