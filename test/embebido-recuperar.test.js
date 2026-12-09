/* =====================================================================
   LA VUELTA A /mercado/ EN LA APP UNIFICADA

   Correr:   node test/embebido-recuperar.test.js
   Sale 0 si pasa todo, 1 si falla algo. Sin red ni base.

   js/embebido.js, en la ventana de arriba bajo /mercado/, guarda la sesion
   y vuelve a la app ("/"). Con "olvide mi contraseña" (type=recovery) NO
   tiene que volver: app.js abre ahi el cartel para poner la contraseña
   nueva, y si se fuera, la persona quedaria adentro sin haberla cambiado.
   Se corre el archivo DE VERDAD, con una ventana de mentira.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'embebido.js'), 'utf8');
let fallas = 0;
function ok(cond, texto) { console.log((cond ? 'ok   ' : 'FALLA ') + texto); if (!cond) fallas++; }

// Corre embebido.js y devuelve a donde quiso ir (o null).
async function correr({ pathname, cbHash, hash = '', enMarco = false }) {
  let destino = null;
  const location = { pathname, hash, origin: 'https://emprendego.com.ar', replace: (u) => { destino = u; } };
  const ventana = {};
  ventana.top = enMarco ? {} : ventana;
  ventana.parent = enMarco ? { location: { origin: location.origin } } : ventana;
  const contexto = {
    window: ventana, location,
    sb: { auth: { getSession: () => Promise.resolve({ data: {} }) } },
    document: { documentElement: { classList: { add() {} } }, createElement: () => ({ style: {} }), head: { appendChild() {} },
      addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: { classList: { add() {} } } },
    localStorage: { setItem() {}, getItem: () => null, removeItem() {} },
    console, setTimeout, clearTimeout, URL, Promise,
  };
  ventana.addEventListener = () => {};
  ventana.postMessage = () => {};
  // `_cbHash` es una constante global de app.js, que carga antes.
  const previo = cbHash === undefined ? '' : `var _cbHash = ${JSON.stringify(cbHash)};\n`;
  try { vm.runInNewContext(previo + codigo, contexto); } catch (e) { /* lo que no sea la vuelta no importa aca */ }
  await new Promise((r) => setTimeout(r, 10));
  return destino;
}

(async () => {
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '#access_token=x&refresh_token=y&type=signup' }) === '/',
    'confirmacion de alta: vuelve a la app');
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '' }) === '/',
    'vuelta de Google sin hash: vuelve a la app');
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '#access_token=x&expires_in=3600&refresh_token=y&token_type=bearer&type=recovery' }) === null,
    'olvide mi contraseña: se queda para mostrar el cartel');
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '#type=recovery&access_token=x' }) === null,
    'type=recovery al principio del hash tambien se respeta');
  ok(await correr({ pathname: '/mercado/index.html', hash: '#access_token=x&type=recovery' }) === null,
    'sin _cbHash se mira location.hash');
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '#access_token=x&type=recoveryx' }) === '/',
    'un parecido (recoveryx) no cuenta');
  ok(await correr({ pathname: '/', cbHash: '#access_token=x&type=signup' }) === null,
    'en la raiz del marketplace de siempre no hace nada');
  ok(await correr({ pathname: '/mercado/index.html', cbHash: '#access_token=x&type=recovery', enMarco: true }) === null,
    'adentro del marco nunca navega');
  console.log(fallas ? `\n${fallas} falla(s)` : '\nTodo ok');
  process.exit(fallas ? 1 : 0);
})();
