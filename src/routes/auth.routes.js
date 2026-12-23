const router = require('express').Router();
const controller = require('../controllers/auth.controller');
const { requireAuth, protectRequest, limit } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { validate } = require('../validators/auth.validator');

router.use(protectRequest);
router.post('/register', limit(10), validate('register'), controller.register);
router.post('/login', limit(10, true), validate('login'), controller.login);
router.post('/refresh', limit(60), controller.refresh);
router.post('/logout', limit(60), controller.logout);

const account = [requireAuth, requireRole('user', 'admin')];
router.get('/me', ...account, controller.me);
router.patch('/me', ...account, validate('profile'), controller.update);

module.exports = router;
