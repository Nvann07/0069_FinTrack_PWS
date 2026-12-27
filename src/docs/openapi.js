const text = { type: 'string' };
const bool = { type: 'boolean' };
const int = { type: 'integer' };
const id = { ...text, format: 'uuid' };
const date = { ...text, format: 'date' };
const stamp = { ...text, format: 'date-time' };
const name = { ...text, minLength: 1, maxLength: 100 };
const money = { ...text, example: '25000.00', description: 'Nilai desimal dalam rupiah.' };
const nominal = {
    oneOf: [{ ...text, pattern: '^(0|[1-9][0-9]{0,16})([.][0-9]{1,2})?$' }, { ...int, minimum: 0 }],
    description: 'Gunakan string desimal. Nominal transaksi, batas anggaran dan target harus positif.',
};
const choice = (...values) => ({ ...text, enum: values });
const object = properties => ({ type: 'object', properties });
const array = items => ({ type: 'array', items });
const ref = key => ({ $ref: '#/components/schemas/' + key });
const json = schema => ({ 'application/json': { schema } });
const categoryType = choice('income', 'expense');
const walletType = choice('cash', 'bank', 'e_wallet');
const entry = { id, userId: id, createdAt: stamp, updatedAt: stamp };
const category = { name, type: categoryType };
const wallet = { name, type: walletType };
const transaction = {
    categoryId: id, walletId: id, transactionDate: date,
    description: { ...text, maxLength: 500, nullable: true },
};
const goal = { name, deadline: date };
const period = { ...text, pattern: '^[1-9][0-9]{3}-(0[1-9]|1[0-2])(-01)?$', example: '2026-12' };
const totals = { income: money, expense: money, cashflow: money };
const report = {
    period: object({ from: date, to: date, previousFrom: date, previousTo: date }),
    summary: object(totals), previous: object(totals),
    monthly: array(object({ month: text, ...totals })), daily: array(object({ date, ...totals })),
    categories: array(object({ categoryId: id, ...category, amount: money })),
};
const schemas = {
    Error: object({ success: { ...bool, example: false }, message: text, errors: array(text) }),
    User: object({ id, name, email: { ...text, format: 'email' }, role: choice('admin', 'user'), isActive: bool }),
    Account: { allOf: [ref('User'), object({ createdAt: stamp, updatedAt: stamp })] },
    Session: object({ user: ref('User'), accessToken: text, expiresIn: { ...int, example: 900 } }),
    Wallet: object({ ...entry, ...wallet, balance: money }),
    Category: object({ ...entry, ...category }),
    Transaction: object({ ...entry, ...transaction, amount: money, categoryType,
        Wallet: object({ id, ...wallet }), Category: object({ id, ...category }) }),
    Budget: object({ ...entry, categoryId: id, categoryName: text, categoryType, period: date, amount: money,
        spent: money, remaining: money, progressPercent: text, overBudget: bool }),
    SavingGoal: object({ ...entry, ...goal, targetAmount: money, savedAmount: money,
        remaining: money, progressPercent: text, achieved: bool }),
    Report: object(report),
    Dashboard: object({ ...report, totalBalance: money, totalSavings: money,
        wallets: array(ref('Wallet')), recentTransactions: array(ref('Transaction')),
        budgets: array(ref('Budget')), savingGoals: array(ref('SavingGoal')) }),
};
const paths = {};
const page = { search: { ...text, maxLength: 100 }, page: { ...int, minimum: 1, maximum: 1000000, default: 1 },
    limit: { ...int, minimum: 1, maximum: 100, default: 10 } };
const paged = model => object({ items: array(ref(model)),
    pagination: object({ page: int, limit: int, total: int, totalPages: int }) });
const errors = {
    400: 'Masukan atau referensi tidak valid', 401: 'Sesi atau kredensial tidak valid',
    403: 'Akses ditolak', 404: 'Data tidak ditemukan', 409: 'Konflik data atau relasi',
    429: 'Batas permintaan tercapai', 500: 'Kesalahan internal',
    503: 'FinTrack AI sementara tidak tersedia',
};

function operation(method, path, tag, summary, data, options = {}) {
    const { body, required, query = {}, csrf, security, description, example } = options;
    const parameters = Object.entries(query).map(([name, schema]) => ({ in: 'query', name, schema }));
    if (path.includes('{id}')) parameters.push({ in: 'path', name: 'id', schema: id, required: true });
    if (csrf) parameters.push({ in: 'header', name: 'X-FinTrack-CSRF', required: true,
        schema: { ...text, enum: ['1'], default: '1' } });
    const code = method === 'post' && !['/auth/login', '/auth/logout', '/auth/refresh', '/chat'].includes(path) ? 201 : 200;
    const responses = { [code]: { description: summary, content: json(object({ success: bool, message: text, data })) } };
    const statuses = path === '/health' ? [500] : [400, 401, 403, 500];
    if (path.includes('{id}')) statuses.push(404);
    if (method !== 'get') statuses.push(409);
    if (csrf) statuses.push(429);
    if (path === '/chat' && method === 'post') statuses.push(503);
    for (const status of statuses) responses[status] = { description: errors[status], content: json(ref('Error')) };
    const spec = { operationId: method + path.replace(/[^a-zA-Z]/g, '_'), tags: [tag], summary, parameters, responses };
    if (security) spec.security = security;
    if (description) spec.description = description;
    if (body) {
        const schema = { ...object(body), additionalProperties: false, minProperties: 1 };
        if (required?.length) schema.required = required;
        if (example) schema.example = example;
        spec.requestBody = { required: true, content: json(schema) };
    }
    paths[path] ??= {};
    paths[path][method] = spec;
}

operation('get', '/health', 'Status', 'Periksa status API', object({
    application: text, version: text, status: text, environment: text, timestamp: stamp,
}), { security: [] });

const credentials = { email: { ...text, format: 'email' },
    password: { ...text, format: 'password', minLength: 8, maxLength: 72, description: 'Maksimal 72 byte UTF-8.' } };
const fullName = { ...name, minLength: 2 };
const guest = { csrf: true, security: [] };
operation('post', '/auth/register', 'Autentikasi', 'Daftar sebagai pengguna biasa', ref('User'), {
    ...guest, body: { name: fullName, ...credentials }, required: ['name', 'email', 'password'],
});
operation('post', '/auth/login', 'Autentikasi', 'Masuk dan simpan cookie HttpOnly', ref('Session'), {
    ...guest, body: credentials, required: ['email', 'password'],
});
const session = { csrf: true, security: [{ refreshCookie: [] }],
    description: 'Cookie ft_refresh dikirim otomatis oleh browser setelah login pada origin API.' };
operation('post', '/auth/refresh', 'Autentikasi', 'Rotasi sesi dan terbitkan JWT baru', ref('Session'), session);
operation('post', '/auth/logout', 'Autentikasi', 'Cabut sesi dan hapus cookie', { ...text, nullable: true }, session);
operation('get', '/auth/me', 'Autentikasi', 'Ambil profil sendiri', ref('User'));
operation('patch', '/auth/me', 'Autentikasi', 'Ubah nama sendiri', ref('User'), { body: { name: fullName }, required: ['name'] });

function crud(path, tag, model, fields, required, query, description) {
    operation('get', path, tag, 'Daftar ' + tag.toLowerCase(), paged(model), { query: { ...page, ...query }, description });
    operation('post', path, tag, 'Tambah ' + tag.toLowerCase(), ref(model), { body: fields, required, description });
    operation('get', path + '/{id}', tag, 'Detail ' + tag.toLowerCase(), ref(model));
    const changes = { ...fields };
    delete changes.balance;
    operation('patch', path + '/{id}', tag, 'Ubah ' + tag.toLowerCase(), ref(model), { body: changes, description });
    operation('delete', path + '/{id}', tag, 'Hapus ' + tag.toLowerCase(), { ...text, nullable: true });
}

crud('/wallets', 'Dompet', 'Wallet', { ...wallet, balance: { oneOf: [text, int] } },
    ['name', 'type'], { type: walletType }, 'Saldo awal boleh negatif. Perubahan saldo berikutnya melalui transaksi.');
crud('/categories', 'Kategori', 'Category', category, ['name', 'type'], { type: categoryType },
    'Nama unik per tipe dan pemilik. Tipe kategori terpakai tidak dapat diubah.');
crud('/transactions', 'Transaksi', 'Transaction', { ...transaction, amount: nominal },
    ['categoryId', 'walletId', 'transactionDate', 'amount'],
    { from: date, to: date, categoryId: id, walletId: id, type: categoryType, sort: choice('asc', 'desc') },
    'Tipe mengikuti kategori. Filter tanggal inklusif. Pencarian berdasarkan deskripsi.');
crud('/budgets', 'Anggaran', 'Budget', { categoryId: id, period, amount: nominal },
    ['categoryId', 'period', 'amount'], { categoryId: id, period },
    'Satu anggaran per kategori pengeluaran per bulan. Pencarian berdasarkan nama kategori.');
crud('/saving-goals', 'Target tabungan', 'SavingGoal', { ...goal, targetAmount: nominal, savedAmount: nominal },
    ['name', 'deadline', 'targetAmount'], {}, 'savedAmount mengganti dana terkumpul tanpa mengurangi saldo dompet.');

const filter = {
    query: { month: { ...int, minimum: 1, maximum: 12 }, year: { ...int, minimum: 1001, maximum: 9998 }, from: date, to: date },
    description: 'Bawaan bulan ini di Jakarta. Gunakan bulan dan tahun, tahun saja atau from dan to maksimal 366 hari. Saldo dan tabungan selalu terkini.',
};
operation('get', '/dashboard', 'Ringkasan', 'Lihat dashboard pribadi', ref('Dashboard'), { ...filter, query: { ...filter.query, view: choice('overview') }, description: filter.description + ' Mode overview menghilangkan anggaran, target dan total tabungan.' });
operation('get', '/reports', 'Ringkasan', 'Bandingkan arus kas dan pengeluaran per kategori', ref('Report'), filter);
const admin = { description: 'Khusus admin aktif. Akses hanya untuk informasi akun.' };
operation('get', '/chat', 'FinTrack AI', 'Periksa konfigurasi asisten', object({ geminiAvailable: bool }));
operation('post', '/chat', 'FinTrack AI', 'Tanya keuangan atau siapkan draf transaksi', object({
    reply: text,
    scenarios: array(object({ monthly: text, share: text, duration: text })),
    draft: object({ amount: money, description: text, type: categoryType }),
}), {
    csrf: true, body: { message: { ...text, maxLength: 500 } },
    required: ['message'], example: { message: 'Berapa pengeluaran bulan ini?' },
    description: 'Setiap pesan dikirim ke Google Gemini. Riwayat dan laporan akun tidak disertakan. Draf perlu dikonfirmasi. Batas 60 permintaan per 15 menit per IP.',
});
operation('get', '/admin/users', 'Administrasi', 'Cari akun', paged('Account'),
    { ...admin, query: { ...page, status: choice('active', 'inactive') } });
operation('get', '/admin/users/{id}', 'Administrasi', 'Lihat detail akun', ref('Account'), admin);
operation('patch', '/admin/users/{id}/status', 'Administrasi', 'Ubah status akun', ref('Account'),
    { ...admin, body: { isActive: bool }, required: ['isActive'] });

module.exports = {
    openapi: '3.0.3',
    info: { title: 'FinTrack API', version: '1.0.0',
        description: 'Masuk melalui /auth/login, salin data.accessToken ke Authorize. Ulangi setelah refresh. Operasi keuangan selalu terbatas pada pemilik.' },
    servers: [{ url: '/api/v1' }],
    security: [{ bearerAuth: [] }],
    components: { schemas, securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        refreshCookie: { type: 'apiKey', in: 'cookie', name: 'ft_refresh' },
    } },
    paths,
};
