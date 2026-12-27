const swagger = require('swagger-ui-express');
const specification = require('./openapi');

function mountDocs(app, vercel) {
    const html = swagger.generateHTML(specification, { customSiteTitle: 'Dokumentasi FinTrack' })
        .replaceAll('src="./swagger-ui-init.js"', 'src="/api-docs/swagger-ui-init.js"')
        .replaceAll('href="./', 'href="/swagger-assets/')
        .replaceAll('src="./', 'src="/swagger-assets/');
    // Swagger memuat spesifikasi dari origin sendiri dan tidak menerima URL dari query.
    const init = `window.onload = function () {
        window.ui = SwaggerUIBundle({
            url: '/api-docs.json', dom_id: '#swagger-ui',
            deepLinking: true, validatorUrl: null, persistAuthorization: false,
            withCredentials: true, presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
            layout: 'BaseLayout'
        });
    }; // FinTrack API`;

    app.get('/api-docs.json', (req, res) => res.json(specification));
    app.get('/api-docs', (req, res) => res.type('html').send(html));
    app.get('/api-docs/swagger-ui-init.js', (req, res) => res.type('js').send(init));
    if (vercel) {
        for (const [name, file] of Object.entries(require('./assets'))) {
            app.get('/swagger-assets/' + name, (req, res) => res.sendFile(file));
        }
    } else {
        app.use('/swagger-assets', swagger.serve);
        app.use('/api-docs', swagger.serve);
    }
}

module.exports = { mountDocs };
