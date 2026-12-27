const { getHealth } = require('../services/health.service');
const spec = require('./openapi');

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const operations = Object.values(spec.paths).reduce((n, path) => n + Object.keys(path).length, 0);

module.exports = function home(req, res) {
    const health = getHealth();
    const rows = Object.entries(health).map(([key, value]) =>
        '  "' + escape(key) + '": <b>' + escape(JSON.stringify(value)) + '</b>').join(',\n');
    const active = health.status === 'running';
    res.set('Cache-Control', 'no-store').type('html').send(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FinTrack API · Dokumentasi dan status</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='12'/%3E%3Cpath stroke='white' stroke-width='5' d='M10 31V19M20 31V13M30 31V7'/%3E%3C/svg%3E">
<style>
*{box-sizing:border-box}
body{margin:0;background:#f7f8f9;color:#17191c;font:16px/1.55 system-ui,sans-serif}
.wrap{width:min(1120px,89%);min-height:100svh;margin:auto;display:flex;flex-direction:column}
header,footer,.bar,.actions,.logo,.state,a{display:flex;align-items:center}
header,footer,.bar{justify-content:space-between}
header{padding:28px 0;border-bottom:1px solid #dce1e4}
.logo{gap:10px;font-size:23px;letter-spacing:-1px}
.state{gap:9px;font-size:14px;font-weight:550}
.state:before{content:"";width:9px;height:9px;border-radius:50%;background:#ca6425}
.running:before{background:#109669;box-shadow:0 0 0 4px #daf3e9}
main{flex:1;display:grid;align-items:center;grid-template-columns:1fr 1fr;gap:6%;padding:clamp(56px,10vh,128px) 0}
section,figure{min-width:0}
code,pre,.meta,.bar{font-family:Consolas,"Liberation Mono",monospace}
.meta{font-size:14px;color:#48545c}
code{background:#e9ecef;border-radius:6px;padding:5px 8px;margin-right:8px}
h1{font-size:clamp(42px,6vw,78px);line-height:1.06;letter-spacing:-.065em;margin:22px 0 18px}
p{color:#505963;max-width:440px;font-size:18px;margin:0}
.actions{gap:12px;flex-wrap:wrap;margin-top:32px}
a{color:inherit;text-decoration:none;gap:10px;font-size:14px;font-weight:600}
.actions a{justify-content:center;padding:13px 18px;border:1px solid #cdd3d8;border-radius:12px;background:white}
.actions .primary{background:#191b1f;color:white;border-color:#191b1f}
a:hover{text-decoration:underline;text-underline-offset:4px}
a:focus-visible{outline:3px solid #0b916a;outline-offset:4px}
figure{margin:0;background:#191c21;color:#f3f5fa;border-radius:20px;box-shadow:0 16px 40px #12151a20;overflow:hidden}
.bar{border-bottom:1px solid #373b42;padding:20px 24px;font-size:14px;gap:8px}
.bar strong,b{font-weight:500;color:#89e9c0}
.bar strong{font-weight:bold;margin-right:8px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:24px;font-size:clamp(13px,1.18vw,15px);line-height:2}
figcaption{padding:0 24px 22px;font-size:13px;color:#b6c0ca}
footer{padding:24px 0;border-top:1px solid #dce1e4;gap:18px;flex-wrap:wrap}
ul{display:flex;flex-wrap:wrap;list-style:none;margin:0;padding:0;gap:10px 24px;color:#515963;font-size:14px;font-weight:600}
@media(max-width:900px){
.wrap{max-width:580px}main{grid-template-columns:100%;gap:36px;padding:46px 0}h1{font-size:clamp(42px,10vw,62px)}
header{padding:20px 0}p{font-size:16px}.actions{margin-top:24px}.logo{font-size:20px}.state{font-size:13px}
}
@media(max-width:480px){
.actions a{width:100%}.bar,pre{padding:16px;font-size:12px}figcaption{padding:0 16px 16px}
ul{gap:8px 14px;font-size:13px}
}
</style>
</head>
<body>
<div class="wrap">
<header>
<strong class="logo"><svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12"/><path stroke="white" stroke-width="5" d="M10 31V19M20 31V13M30 31V7"/></svg>FinTrack</strong>
<span class="state ${active ? 'running' : ''}">${active ? 'Server aktif' : 'Periksa server'}</span>
</header>
<main>
<section>
<div class="meta"><code>v${escape(health.version)}</code> ${operations} operasi REST</div>
<h1>FinTrack API</h1>
<p>Kelola dompet, transaksi, anggaran, dan target tabungan. Jelajahi dokumentasi untuk mencoba setiap endpoint.</p>
<nav class="actions" aria-label="Panduan API">
<a class="primary" href="/api-docs/"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>Dokumentasi Swagger</a>
<a href="/api/v1/health"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 12h6l3-9 4 18 3-9h6"/></svg>Health Check</a>
</nav>
</section>
<figure>
<div class="bar"><span><strong>GET</strong>/api/v1/health</span><span>JSON</span></div>
<pre>{
${rows}
}</pre>
<figcaption>Status API saat halaman dimuat</figcaption>
</figure>
</main>
<footer>
<ul aria-label="Teknologi"><li>Node.js</li><li>Express</li><li>PostgreSQL</li><li>Sequelize</li></ul>
<a href="/api-docs.json">OpenAPI ${escape(spec.openapi)} <span aria-hidden="true">↗</span></a>
</footer>
</div>
</body></html>`);
};
