
const request = require('supertest');
const app = require('../../src/app');

describe('Pengujian dasar FinTrack API', () => {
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
