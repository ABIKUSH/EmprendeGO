/* =====================================================================
   "OLVIDE MI CONTRASEÑA": EL CARTEL TIENE QUE VERSE

   Correr:   node test/recuperar-contrasena.test.js
   Sale 0 si pasa todo, 1 si falla algo. Sin red ni base.

   10/12/2026: con el link del mail la persona entraba directo, sin poner la
   contraseña nueva. El cartel se abria, pero la bienvenida (z-index 9999)
   lo tapaba en un navegador que nunca habia entrado. Y desde la app
   unificada el link volvia siempre a emprendego.com.ar.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
let fallas = 0;
function ok(cond, texto) { console.log((cond ? 'ok   ' : 'FALLA ') + texto); if (!cond) fallas++; }
function cuerpo(nombre) {
  const i = app.indexOf('function ' + nombre + '(');
  if (i < 0) return '';
  const j = app.indexOf('\nfunction ', i + 10), k = app.indexOf('\nasync function ', i + 10);
  return app.slice(i, Math.min(j < 0 ? app.length : j, k < 0 ? app.length : k));
}
const pedir = cuerpo('solicitarRecuperarContrasena');
ok(/resetPasswordForEmail\(email, \{ redirectTo: vuelta \}\)/.test(pedir), 'el link no tiene la direccion fija');
ok(/indexOf\('\/mercado\/'\) === 0 \? location\.origin \+ '\/mercado\/index\.html'/.test(pedir), 'desde la app unificada vuelve a /mercado/index.html de la misma direccion');
ok(/: 'https:\/\/emprendego\.com\.ar'/.test(pedir), 'desde el sitio de siempre vuelve a emprendego.com.ar');
const mostrar = cuerpo('mostrarModalNuevaContrasena');
ok(/cerrarOnboarding\(\)/.test(mostrar), 'el cartel cierra la bienvenida que lo tapaba');
ok(mostrar.indexOf('cerrarOnboarding') < mostrar.indexOf("classList.add('open')"), 'la cierra antes de abrirse');
const guardar = cuerpo('submitNuevaContrasena');
ok(/window\.top === window && location\.pathname\.indexOf\('\/mercado\/'\) === 0\) setTimeout\(\(\) => location\.replace\('\/'\)/.test(guardar), 'en la unificada, con la contraseña cambiada vuelve a la app');
ok(guardar.indexOf('updateUser') < guardar.indexOf("location.replace('/')"), 'vuelve recien despues de guardarla');
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien');
process.exit(fallas ? 1 : 0);
