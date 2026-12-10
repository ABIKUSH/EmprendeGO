// Lo que escribe un desconocido no se pinta como HTML (2026-12-09).
//
// La auditoria de seguridad encontro que la bandeja de mensajes del proveedor,
// el carrito y la lista/detalle de pedidos metian en innerHTML textos que
// escribe OTRA persona: el nombre del comprador (mensajes.de_nombre,
// pedidos.comprador_nombre/email/items) y el nombre o la foto de un producto.
// `pedidos` acepta INSERT de `anon`, o sea sin sesion: cualquiera podia dejar un
// pedido con un nombre que fuera codigo y ese codigo corria en el panel del
// proveedor al abrirlo, con su sesion. Nadie lo uso (la base no tenia un solo
// dato con '<'), pero la puerta estaba abierta.
//
// ⚠️ escHtml NO alcanza adentro de un onclick: el navegador deshace &#39; antes
// de correr el JS. Por eso la bandeja pasa la posicion, no el nombre.
//
// node test/escapar-datos.test.js  (sin red ni base)

const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');

let fallas = 0, total = 0;
function ok(cond, msg) { total++; if (cond) console.log('  ok    ' + msg); else { fallas++; console.log('  FALLA ' + msg); } }
function ausente(re, msg) { ok(!re.test(src), msg); }

console.log('\nBandeja de mensajes del proveedor');
ausente(/abrirConvProveedor\('\$\{/, 'el nombre del comprador no va adentro del onclick');
ok(/abrirConvProveedor\(window\._convsBandeja\[\$\{i\}\]\)/.test(src), 'el click pasa la posicion en la lista');
ausente(/class="conv-name">\$\{c\.nombre\}/, 'el nombre de la conversacion se escapa');
ok(/const preview = escHtml\(/.test(src), 'el texto del ultimo mensaje se escapa');
ok(/const ini = escHtml\(/.test(src), 'las iniciales se escapan');

console.log('\nCarrito');
ausente(/carrito-item-name">\$\{item\.producto\.nombre\}/, 'el nombre del producto se escapa');
ausente(/<img src="\$\{item\.producto\.imgUrl\}"/, 'la foto del producto se escapa');

console.log('\nPedidos (los crea cualquiera, sin sesion)');
ausente(/\$\{p\.comprador_nombre \|\|/, 'el nombre del comprador se escapa en todos lados');
ausente(/>\$\{p\.comprador_email\}</, 'el email del comprador se escapa');
ausente(/const resumen = items\.map/, 'el resumen de productos se escapa');
ausente(/>\$\{i\.nombre\}</, 'el nombre de cada producto del pedido se escapa');
ausente(/border-radius:20px">\$\{label\}</, 'el estado del pedido se escapa');

console.log('\nescHtml sigue escapando las cinco');
const m = src.match(/function escHtml\(s\) \{[\s\S]*?\n\}/);
ok(!!m, 'escHtml existe');
if (m) {
  const escHtml = new Function(m[0] + '; return escHtml;')();
  ok(escHtml(`<img src=x onerror="a('b')">&`) === '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;', 'escapa < > " \' &');
  ok(escHtml(null) === '' && escHtml(undefined) === '', 'null y undefined dan texto vacio');
}

console.log('\n' + '='.repeat(60));
console.log(total + ' comprobaciones, ' + (fallas ? fallas + ' FALLAN' : 'todas en verde'));
process.exit(fallas ? 1 : 0);
