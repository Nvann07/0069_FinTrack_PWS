const request = require('supertest');
const parser = require('@apidevtools/swagger-parser');
const app = require('../../src/app');
const spec = require('../../src/docs/openapi');

test('Kontrak OpenAPI valid dan mencakup 37 operasi unik', async () => {
    await parser.validate(JSON.parse(JSON.stringify(spec)));
    const operations = Object.values(spec.paths).flatMap(path => Object.values(path).map(op => op.operationId));
    expect(operations).toHaveLength(37);
    expect(new Set(operations).size).toBe(37);
});

test('Dokumen JSON dan aset Swagger UI dapat dimuat', async () => {
    const res = await request(app).get('/api-docs.json').expect(200);
    expect(res.body).toEqual(spec);
    await request(app).get('/api-docs/').expect(200).expect(/swagger-ui-bundle/);
    await request(app).get('/api-docs/swagger-ui-init.js').expect(200).expect(/FinTrack API/);
    await request(app).get('/api-docs/swagger-ui.css').expect(200);
});

test('Rute privat pada kontrak meminta autentikasi dan tidak tercache', async () => {
    for (const [path, verbs] of Object.entries(spec.paths)) {
        for (const [method, op] of Object.entries(verbs)) {
            if (op.security) continue;
            const url = '/api/v1' + path.replace('{id}', '00000000-0000-4000-8000-000000000000');
            await request(app)[method](url).expect(401).expect('Cache-Control', 'no-store');
        }
    }
});

test('Swagger development dapat mengirim permintaan dengan header CSRF tanpa membuka origin lain', async () => {
    const post = origin => request(app).post('/api/v1/auth/register').set('X-FinTrack-CSRF', '1').set('Origin', origin);
    await post('http://localhost:' + require('../../src/config/env').port).send({}).expect(400);
    await post('https://asing.invalid').send({}).expect(403);
});
