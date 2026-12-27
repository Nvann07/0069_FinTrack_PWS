const { successResponse } = require('../utils/response');

function controller(label, service) {
    return {
        async list(req, res) {
            const data = await service.list(req.user.id, req.validated.query);
            return successResponse(res, 200, 'Daftar ' + label.toLowerCase(), data);
        },
        async detail(req, res) {
            const data = await service.detail(req.user.id, req.validated.params.id);
            return successResponse(res, 200, 'Detail ' + label.toLowerCase(), data);
        },
        async save(req, res) {
            const id = req.validated.params?.id;
            const data = await service.save(req.user.id, req.validated.body, id);
            return successResponse(res, id ? 200 : 201, label + (id ? ' diperbarui' : ' dibuat'), data);
        },
        async remove(req, res) {
            await service.remove(req.user.id, req.validated.params.id);
            return successResponse(res, 200, label + ' dihapus');
        },
    };
}

module.exports = { controller };
