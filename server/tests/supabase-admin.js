const assert = require('node:assert/strict');

async function exerciseAdmin(api, foreign, user, other) {
    const path = 'admin/users/' + other.id;
    await api('get', path).expect(403);
    await user.update({ role: 'admin' });
    try {
        const list = await api('get', 'admin/users').query({ search: other.email, status: 'active', limit: 1 }).expect(200);
        assert.equal(list.body.data.pagination.total, 1);
        const account = (await api('get', path).expect(200)).body.data;
        assert.deepEqual(Object.keys(account).sort(), ['createdAt', 'email', 'id', 'isActive', 'name', 'role', 'updatedAt']);
        await api('patch', path + '/status').send({ isActive: false }).expect(200);
        await foreign('get', 'auth/me').expect(401);
        const disabled = await api('get', 'admin/users').query({ status: 'inactive', search: other.email }).expect(200);
        assert.equal(disabled.body.data.items[0].id, other.id);
        await api('patch', path + '/status').send({ isActive: true }).expect(200);
        await foreign('get', 'auth/me').expect(401);
        assert.equal((await other.reload()).isActive, true);
        console.log('Lulus RBAC, batas data akun, status dan pencabutan permanen sesi lama');
    } finally {
        await user.update({ role: 'user' });
    }
}

module.exports = { exerciseAdmin };
