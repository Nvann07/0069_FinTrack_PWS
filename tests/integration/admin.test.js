const request = require('supertest');
const { randomUUID } = require('node:crypto');
const auth = require('../../src/services/auth.service');
const app = require('../../src/app');
jest.mock('../../src/services/auth.service');

const base = '/api/v1/admin/users';
const id = randomUUID();
const status = base + '/' + id + '/status';
const account = { id, role: 'admin', isActive: true };

test.each([['get', base], ['get', base + '/' + id], ['patch', status]])(
    'Hanya admin aktif dapat menggunakan %s %s', async (method, path) => {
        await request(app)[method](path).expect(401);
        for (const user of [{ ...account, role: 'user' }, { ...account, isActive: false }]) {
            auth.authenticate.mockResolvedValueOnce(user);
            await request(app)[method](path).set('Authorization', 'Bearer test').expect(403);
        }
    }
);

test.each([{ isActive: 'false' }, { isActive: true, role: 'admin' }, {}, { passwordHash: 'x' }])(
    'Status menolak %j', async data => {
        auth.authenticate.mockResolvedValueOnce(account);
        await request(app).patch(status).set('Authorization', 'Bearer test').send(data).expect(400);
    }
);

test('Admin tidak bisa menonaktifkan diri sendiri', async () => {
    auth.authenticate.mockResolvedValueOnce(account);
    await request(app).patch(status).set('Authorization', 'Bearer test').send({ isActive: false }).expect(409);
});
