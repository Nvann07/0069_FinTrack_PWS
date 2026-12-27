const router = require('express').Router();
const controller = require('../controllers/category.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { validate } = require('../validators/category.validator');

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
}, requireAuth, requireRole('user', 'admin'));

router.get('/', validate('list'), controller.list);
router.post('/', validate('create'), controller.create);
router.get('/:id', validate('params'), controller.detail);
router.patch('/:id', validate('params'), validate('update'), controller.update);
router.delete('/:id', validate('params'), controller.remove);

module.exports = router;
