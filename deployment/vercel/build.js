const fs = require('node:fs');
const path = require('node:path');
const files = require('../../src/docs/assets');
const assets = Object.keys(files);

// Hanya berkas publik dari paket Swagger yang boleh masuk CDN.
function build(target = path.resolve(__dirname, '../../public/swagger-assets')) {
    fs.mkdirSync(target, { recursive: true });
    for (const asset of assets) {
        fs.copyFileSync(files[asset], path.join(target, asset));
    }
    return assets;
}

if (require.main === module) {
    console.log('Aset publik Swagger disiapkan:', build().length);
}
module.exports = { build };
