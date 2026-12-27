const collection = require('../../../postman/FinTrack.postman_collection.json');
const generated = require('../../../postman/generate');
const api = require('../../src/docs/openapi');

test('Koleksi sama dengan generator dan mencakup semua operasi OpenAPI', () => {
    expect(collection).toEqual(generated);
    const methods = collection.item.flatMap(folder => folder.item.map(({ request }) => {
        const route = request.url.split('?')[0].replace('{{baseUrl}}', '').replace(/\{\{\w+Id\}\}/, '{id}');
        return request.method.toLowerCase() + ' ' + route;
    }));
    const expected = Object.entries(api.paths).flatMap(([path, verbs]) => Object.keys(verbs).map(v => v + ' ' + path));
    expect(methods.sort()).toEqual(expected.sort());
    expect(collection.variable.map(v => v.key)).toEqual(['baseUrl']);
});
