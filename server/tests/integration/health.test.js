
const request = require('supertest');
const app = require('../../src/app');

describe('Pengujian dasar FinTrack API', () => {
    test('Beranda menampilkan status, versi dan tautan API', async () => {
        const page = await request(app).get('/').expect(200).expect('Content-Type', /html/);
        const { data } = (await request(app).get('/api/v1/health')).body;
        expect(page.text).toContain('Server aktif');
        expect(page.text).toContain('v' + data.version);
        for (const path of ['/api-docs/', '/api/v1/health', '/api-docs.json']) {
            expect(page.text).toContain('href="' + path + '"');
            await request(app).get(path).expect(200);
        }
        await request(app).get('/unknown').expect(404).expect('Content-Type', /json/);
    });
    test('Health check mengembalikan status 200', async () => {
        const response = await request(app)
            .get('/api/v1/health');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe('running');
    });

    test('Endpoint tidak tersedia mengembalikan 404', async () => {
        const response = await request(app)
            .get('/api/v1/unknown');

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });
});
