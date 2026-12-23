const fs = require('node:fs');
const path = require('node:path');
const { getAbsoluteFSPath } = require('swagger-ui-dist');

const assets = [
    'swagger-ui.css', 'swagger-ui-bundle.js', 'swagger-ui-standalone-preset.js',
    'favicon-16x16.png', 'favicon-32x32.png',
];

// Hanya berkas publik dari paket Swagger yang boleh masuk CDN.
function build(target = path.resolve(__dirname, '../../public/swagger-assets')) {
    fs.mkdirSync(target, { recursive: true });
    for (const asset of assets) {
        fs.copyFileSync(path.join(getAbsoluteFSPath(), asset), path.join(target, asset));
    }
    return assets;
}

if (require.main === module) {
    console.log('Aset publik Swagger disiapkan:', build().length);
}
module.exports = { build };
