const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { validate, byId } = require('../validators/finance.validator');
const { controller } = require('../controllers/finance.controller');
const { resource } = require('../services/finance.service');

function privateRouter(...roles) {
    const router = Router();
    router.use((req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    }, requireAuth, requireRole(...roles));
    return router;
}

function financeRouter({ label, repo, decorate, create, update, list }) {
    const router = privateRouter('user', 'admin');
    const actions = controller(label, resource(label, repo, decorate));
    router.get('/', validate(list, 'query'), actions.list);
    router.get('/:id', byId, actions.detail);
    router.post('/', validate(create), actions.save);
    router.patch('/:id', byId, validate(update), actions.save);
    router.delete('/:id', byId, actions.remove);
    return router;
}

module.exports = { privateRouter, financeRouter };
