const request = require('supertest');
jest.mock('../../src/services/auth.service', () => ({
    authenticate: async id => ({ id, role: 'user', isActive: true }),
}));
jest.mock('../../src/services/report.service', () => ({
    ...jest.requireActual('../../src/services/report.service'), report: jest.fn(),
}));
const { report } = require('../../src/services/report.service');
const app = require('../../src/app');
const send = (message, extra = {}) => request(app).post('/api/v1/chat')
    .set('Authorization', 'Bearer pemilik').set('X-FinTrack-CSRF', '1').send({ message, ...extra });

beforeEach(() => {
    report.mockReset();
    report.mockResolvedValue({
        period: { from: '2026-12-01' }, summary: { income: '50000', expense: '25000', cashflow: '25000' },
        previous: { income: '30000' }, categories: [{ name: 'Makan', amount: '25000', type: 'expense' }],
        totalBalance: '75000', budgets: [], savingGoals: [],
    });
});
test('Hanya menggunakan identitas dari sesi', async () => {
    await send('saldo', { userId: 'asing' }).expect(400);
    await send(' ').expect(400);
    await send('x'.repeat(501)).expect(400);
    await request(app).post('/api/v1/chat').set('Authorization', 'Bearer pemilik').send({message:'saldo'}).expect(403);
    expect(report).not.toHaveBeenCalled();
});
function respond(intent, explanation = '', previousMonth = false, plan) {
    const text = JSON.stringify({ intent, explanation, previousMonth, plan });
    global.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({
        candidates: [{ content: { parts: [{ thought: true, text: 'internal' },
            { text: text.slice(0, 5) }, { text: text.slice(5) }] } }],
    }) });
}

beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, GEMINI_API_KEY: 'dummy', GEMINI_MODEL: '' });
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Unexpected call'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test('Simulasi 1m berbeda dari progres tabungan akun', async () => {
    respond('simulate', '', false, {target:'1m', salary:'100 juta'});
    const {body} = await send('bagaimana jika aku ingin memiliki tabungan 1m dengan gaji 100 juta perbulan').expect(200);
    expect(body.data.reply).toContain('Rp 1.000.000.000');
    expect(body.data.reply).toContain('1 tahun 8 bulan');
    expect(body.data.scenarios.map(s => s.duration)).toEqual(['50 bulan','34 bulan','20 bulan','15 bulan','10 bulan']);
    expect(report).not.toHaveBeenCalled();
});
test.each([
    ['Target 1 miliar, gaji 100 jt, tabung 30%, saldo awal 100 juta', {target:'1 miliar', salary:'100 jt', rate:'30%', initial:'100 juta'}, '30 bulan'],
    ['Target Rp10.000.000 setoran 2,5 jt', {target:'Rp10.000.000', deposit:'2,5 jt'}, '4 bulan'],
])('Simulasi %s', async (message, plan, duration) => {
    respond('simulate', '', false, plan);
    const {body} = await send(message).expect(200);
    expect(body.data.scenarios).toMatchObject([{duration}]);
    expect(report).not.toHaveBeenCalled();
});
test.each([
    {target:'1m'}, {target:'1m', salary:'100 juta'}, {target:'1m', deposit:'0'},
])('Tidak menebak setoran atau pendapatan', async plan => {
    respond('simulate', '', false, plan);
    const {body} = await send('Target 1m saldo 0').expect(200);
    expect(body.data.scenarios).toBeUndefined();
    expect(report).not.toHaveBeenCalled();
});

test.each([
    ['expense', 'Makan'], ['balance', '75.000'], ['summary', 'Arus kas'],
    ['income', '50.000'], ['advice', '2.500'], ['budget', 'Belum ada anggaran'], ['saving', 'Belum ada target'],
])('Nominal %s berasal dari laporan pengguna', async (intent, expected) => {
    respond(intent, 'Rp 12345');
    const {body} = await send('Tolong cek').expect(200);
    expect(body.data.reply).toContain(expected);
    expect(body.data.reply).not.toContain('12345');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith('pemilik', expect.any(Object), true);
});
test.each([
    ['Catat makan siang 15 ribu dari Tunai', '15000', 'expense'],
    ['Tambah gaji 2,5 juta', '2500000', 'income'],
    ['Catat kopi Rp12.500', '12500', 'expense'],
])('Draf %s', async (message, amount, type) => {
    respond('draft_' + type);
    const response = await send(message).expect(200);
    expect(response.body.data.draft).toMatchObject({ amount, type });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(report).not.toHaveBeenCalled();
});
test.each(['Catat 0', 'Catat -5', 'Catat 15rb dan 20rb'])('Nominal tidak valid %s', async message => {
    respond('draft_expense');
    const response = await send(message).expect(200);
    expect(response.body.data.draft).toBeUndefined();
    expect(report).not.toHaveBeenCalled();
});
test('Hanya pesan saat ini dikirim, tanpa riwayat atau laporan', async () => {
    await request(app).get('/api/v1/chat').set('Authorization', 'Bearer pemilik').expect(200);
    expect(global.fetch).not.toHaveBeenCalled();
    respond('help', 'Halo!');
    expect((await send('Hai').expect(200)).body.data).toEqual({reply:'Halo!'});
    respond('explain', 'Arus uang.');
    const {body} = await send('Apa itu arus kas?').expect(200);
    expect(body.data).toEqual({reply:'Arus uang.'});
    const [url, options] = global.fetch.mock.calls[1];
    expect(url).toContain('/gemini-3.1-flash-lite:generateContent');
    expect(JSON.parse(options.body).contents).toEqual([{role:'user', parts:[{text:'Apa itu arus kas?'}]}]);
    expect(report).not.toHaveBeenCalled();
});
test('Klien lama tidak mengirim pesan tanpa persetujuan', async () => {
    await send('saldo', {useGemini:false}).expect(400);
    expect(global.fetch).not.toHaveBeenCalled();
});
test('Tanpa konfigurasi, tidak ada draf atau laporan', async () => {
    delete process.env.GEMINI_API_KEY;
    await send('Catat kopi 15 ribu').expect(503);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
});
test('Kegagalan Gemini tidak memicu pemrosesan lokal', async () => {
    global.fetch.mockResolvedValueOnce({ok:false,status:429});
    respond('explain', 'Rp 12345');
    respond('unknown');
    for (const msg of ['saldo','pengeluaran','ringkasan','Catat kopi 15 ribu']) {
        const {body} = await send(msg).expect(503);
        expect(body.message).toContain('coba beberapa saat lagi');
        expect(body.data).toBeUndefined();
    }
    expect(report).not.toHaveBeenCalled();
});
