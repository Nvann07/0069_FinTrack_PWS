const router = require('express').Router();
const controller = require('../controllers/auth.controller');
const { requireAuth, protectRequest, limit } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { validate } = require('../validators/auth.validator');

router.use(protectRequest);
router.post('/register', limit('register', 10), validate('register'), controller.register);
router.post('/login', limit('login', 10, true), validate('login'), controller.login);
router.post('/refresh', limit('refresh', 60), controller.refresh);
router.post('/logout', limit('logout', 60), controller.logout);

const account = [requireAuth, requireRole('user', 'admin')];
router.get('/me', ...account, controller.me);
router.patch('/me', ...account, validate('profile'), controller.update);

module.exports = router;
