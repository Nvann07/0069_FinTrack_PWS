// Bangun ulang koleksi setelah kontrak API berubah.
const fs = require('node:fs');
const path = require('node:path');
const api = require('../server/src/docs/openapi');

const folders = [];
function folder(name) {
    const item = [];
    folders.push({ name, item });
    return (method, url, body, save, status, title) => {
        const route = url.split('?')[0].replace(/\{\{\w+Id\}\}/, '{id}');
        const spec = api.paths[route][method];
        const header = [];
        const request = { method: method.toUpperCase(), header, url: '{{baseUrl}}' + url };
        if (spec.parameters.some(p => p.name === 'X-FinTrack-CSRF')) header.push({ key: 'X-FinTrack-CSRF', value: '1' });
        if (!spec.security) header.push({ key: 'Authorization', value: 'Bearer {{accessToken}}' });
        if (body) {
            header.push({ key: 'Content-Type', value: 'application/json' });
            request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2) };
        }
        const code = status || (spec.responses[201] ? 201 : 200);
        const exec = [
            "pm.test('Status HTTP " + code + "', () => pm.response.to.have.status(" + code + "));",
            "pm.test('Bentuk respons sesuai', () => pm.expect(pm.response.json().success).to.eql(" + (code < 400) + "));",
        ];
        if (save) exec.push("if (pm.response.code === " + code + ") pm.variables.set('" + save +
            "', pm.response.json().data." + (save === 'accessToken' ? 'accessToken' : 'id') + ");");
        if (url === '/auth/logout') exec.push("pm.variables.unset('accessToken');");
        item.push({ name: title || spec.summary, request, event: [{ listen: 'test', script: { type: 'text/javascript', exec } }] });
    };
}
const auth = folder('01 Akun pengujian');
const credentials = { email: '{{email}}', password: '{{password}}' };
auth('get', '/health');
auth('post', '/auth/register', { name: 'Penguji FinTrack', ...credentials }, 'userId');
auth('post', '/auth/login', credentials, 'accessToken');
auth('get', '/auth/me');
auth('patch', '/auth/me', { name: 'Penguji API' });
auth('post', '/auth/refresh', null, 'accessToken');

const create = folder('02 Data keuangan pribadi');
const resources = [
    ['/wallets', 'walletId', { name: 'Tunai', type: 'cash', balance: '500000.00' }, { name: 'Kas' }, 'type=cash'],
    ['/categories', 'categoryId', { name: 'Makan', type: 'expense' }, { name: 'Konsumsi' }, 'type=expense'],
    ['/transactions', 'transactionId', { walletId: '{{walletId}}', categoryId: '{{categoryId}}',
        transactionDate: '2026-12-15', amount: '25000.00', description: 'Makan siang' }, { amount: '30000.00' }, 'search=Makan'],
    ['/budgets', 'budgetId', { categoryId: '{{categoryId}}', period: '2026-12', amount: '100000.00' },
        { amount: '125000.00' }, 'period=2026-12'],
    ['/saving-goals', 'goalId', { name: 'Dana darurat', targetAmount: '1000000.00', deadline: '2027-12-31' },
        { savedAmount: '100000.00' }, 'search=Dana'],
];
for (const [base, variable, body, changes, query] of resources) {
    const detail = base + '/{{' + variable + '}}';
    create('post', base, body, variable);
    create('get', base + '?' + query + '&page=1&limit=10');
    create('get', detail);
    create('patch', detail, changes);
}
const report = folder('03 Dashboard dan laporan');
report('get', '/dashboard?month=12&year=2026');
report('get', '/reports?year=2026');
report('get', '/chat');
report('post', '/chat', { message: 'Ringkasan bulan ini' });
const admin = folder('04 Verifikasi penolakan akses admin sebagai pengguna biasa');
admin('get', '/admin/users?status=active', null, null, 403);
admin('get', '/admin/users/{{userId}}', null, null, 403);
admin('patch', '/admin/users/{{userId}}/status', { isActive: true }, null, 403);

const cleanup = folder('05 Bersihkan data contoh dan keluar');
for (const [base, variable] of resources.reverse()) cleanup('delete', base + '/{{' + variable + '}}');
cleanup('post', '/auth/logout');

const collection = {
    info: {
        name: 'FinTrack API v1',
        description: 'Jalankan pada proyek pengembangan dengan email baru dan password dari environment lokal. Data contoh dihapus, akun tetap terdaftar. Folder admin menguji penolakan akses.',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [{ key: 'baseUrl', value: 'http://localhost:3000/api/v1' }],
    item: folders,
};

if (require.main === module) {
    fs.writeFileSync(path.join(__dirname, 'FinTrack.postman_collection.json'), JSON.stringify(collection, null, 2) + '\n');
}
module.exports = collection;
