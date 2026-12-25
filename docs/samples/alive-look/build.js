// Builds the sample from the real app files. Run from the repo root: node docs/samples/alive-look/build.js <data.json> <fonts folder> <out folder>
// data.json holds { sessions, daily, food, settings }. Real numbers stay out of this public repo.
const fs = require('fs'), path = require('path'), H = __dirname, R = path.join(H, '../../..'), [, , data, fonts, out] = process.argv;
fs.mkdirSync(out, { recursive: true }); const page = path.join(path.dirname(data), 'page.html'); if (fs.existsSync(page)) fs.copyFileSync(page, path.join(out, 'index.html')); let h = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const a = h.indexOf('/* ---------- looks: Carbon and Dusk'), z = h.indexOf('</style>', a);
let css = h.slice(a, z).split('\n').map(l => /data-look=(carbon|dusk)\]\{|:root\[data-look\]\{|\.lk-/.test(l) && l.startsWith(':root') || l.startsWith('.lk') ? l : l.replace(/(background|border-color|--ob):#fff/g, '$1:var(--sel,#fff)').replace(/((?:^|[;{\s])color|--ti|--a):#fff/g, '$1:var(--ink)').replace(/--a:#cfd4e6/g, '--a:var(--ink)').replace(/rgba\(255,255,255,(\.\d+)\)/g, (m, x) => `color-mix(in srgb,var(--ink) ${+x * 100}%,transparent)`).replace(/#(272b40|171a29)/g, 'var(--solid)').replace(/(background:var\(--sel,#fff\)[^}]*?)color:(?:var\(--onacc\)|#14183a)/g, '$1color:var(--onsel,var(--onacc))')).join('\n');
const FF = [['Archivo', 'archivo-latin-standard-normal.woff2', '100 900'], ['Rubik', 'rubik-latin-wght-normal.woff2', '300 900'], ['Schibsted Grotesk', 'schibsted-grotesk-latin-wght-normal.woff2', '400 900']];
css += '\n' + FF.map(([n, f, w]) => `@font-face{font-family:"${n}";font-weight:${w};${n === 'Archivo' ? 'font-stretch:62% 125%;' : ''}src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fonts, f)).toString('base64')}) format("woff2")}`).join('') + '\n' + fs.readFileSync(path.join(H, 'alive.css'), 'utf8');
h = h.slice(0, a) + css + h.slice(z);
const js = ['program.js', 'users.js', 'js-core.js', 'js-native.js', 'js-shell.js', 'js-today.js', 'js-workout.js', 'js-history.js', 'js-me.js', 'js-extras.js', 'js-notes.js', 'js-daily.js', 'js-usage.js', 'js-program.js', 'js-home.js', 'js-looks.js', 'js-actions.js'];
const S = n => `<script src="${n}"></script>`;
h = h.replace(/<script>try\{var s=[\s\S]*?<\/script>/, '').replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/(<script src="[^"]+"><\/script>\s*)+/, () => [S('data.js'), S('program.js'), S('sample.js'), ...js.slice(1).map(S), S('alive.js'), S('js-boot.js'), S('control.js')].join('\n') + '\n');
fs.writeFileSync(path.join(out, 'app.html'), h);
fs.writeFileSync(path.join(out, 'data.js'), 'window.SAMPLE=' + fs.readFileSync(data, 'utf8') + ';');
[...js, 'js-boot.js'].forEach(f => fs.copyFileSync(path.join(R, f), path.join(out, f)));
{ const b = path.join(out, 'js-boot.js'); fs.writeFileSync(b, fs.readFileSync(b, 'utf8').replace(/^.*serviceWorker.*$/m, '')); }
['alive.js', 'sample.js', 'control.js'].forEach(f => fs.copyFileSync(path.join(H, f), path.join(out, f)));
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true }); [...h.matchAll(/url\((fonts\/[^)]+)\)/g)].forEach(m => fs.copyFileSync(path.join(R, m[1]), path.join(out, m[1])));
