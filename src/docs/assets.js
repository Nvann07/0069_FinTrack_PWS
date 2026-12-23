// Referensi eksplisit agar berkas ikut dikemas dalam fungsi Vercel.
module.exports = {
    'swagger-ui.css': require.resolve('swagger-ui-dist/swagger-ui.css'),
    'swagger-ui-bundle.js': require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
    'swagger-ui-standalone-preset.js': require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
    'favicon-16x16.png': require.resolve('swagger-ui-dist/favicon-16x16.png'),
    'favicon-32x32.png': require.resolve('swagger-ui-dist/favicon-32x32.png'),
};
