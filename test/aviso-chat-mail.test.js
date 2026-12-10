/* =====================================================================
   PRUEBAS DEL CORREO AL COMPRADOR CUANDO EL PROVEEDOR LE RESPONDE

   Correr:   node test/aviso-chat-mail.test.js
   Sale 0 si pasa todo, 1 si falla algo. Sin red y sin base.

   Igual que aviso-chat-wa.test.js: se corre el handler entero con fetch
   fingido y se mira si llego a llamar a Resend. Lo que importa es que NO
   salga cuando no debe: el endpoint es publico y manda correos a personas
   reales desde nuestro dominio.
   ===================================================================== */
process.env.SUPABASE_URL = 'https://base.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';
process.env.RESEND_API_KEY = 're_test';
process.env.CHAT_MAIL_ESPERA_MS = '0';

const PROV = '11111111-1111-4111-8111-111111111111';
const AHORA = Date.UTC(2026, 11, 10, 15, 0, 0);
const hace = min => new Date(AHORA - min * 60e3).toISOString();
let ok = 0; const fallas = [];
const ahoraReal = Date.now;

function escenario(o) {
  const ll = { resend: [], reservas: [] };
  const b = Object.assign({
    sesion: { ok: true, email: 'prov@x.com' },
    proveedor: { id: PROV, nombre: 'Textil Once', email: 'prov@x.com' },
    mensajes: [
      { de_tipo: 'proveedor', texto: 'Hola, si, tenemos stock', leido: false, created_at: hace(1) },
      { de_tipo: 'usuario', texto: 'Tienen remeras?', leido: true, created_at: hace(20) }
    ],
    bajas: [], previos: [], hoy: 0, usuario: { id: '22222222-2222-4222-8222-222222222222' },
    reservaStatus: 201, resendOk: true
  }, o);
  global.fetch = async (url, init) => {
    url = String(url); const m = (init && init.method) || 'GET';
    const json = (status, body, h) => ({ ok: status < 300, status, headers: { get: k => (h || {})[k.toLowerCase()] || null }, json: async () => body, text: async () => JSON.stringify(body) });
    if (url.includes('/auth/v1/user')) return b.sesion.ok ? json(200, { email: b.sesion.email }) : json(401, {});
    if (url.includes('/rest/v1/proveedores')) return json(200, b.proveedor ? [b.proveedor] : []);
    if (url.includes('/rest/v1/mensajes')) { ll.urlMensajes = url; return json(200, b.mensajes); }
    if (url.includes('/rest/v1/email_optouts')) return json(200, b.bajas);
    if (url.includes('/rest/v1/usuarios')) return json(200, b.usuario ? [b.usuario] : []);
    if (url.includes('/rest/v1/avisos_chat_mail') && m === 'GET') {
      if (url.includes('usuario_email=')) return json(200, b.previos);
      return json(200, [], { 'content-range': '0-0/' + b.hoy });
    }
    if (url.includes('/rest/v1/avisos_chat_mail') && m === 'POST') { ll.reservas.push(JSON.parse(init.body)); return json(b.reservaStatus, [{ id: 'r1' }]); }
    if (url.includes('/rest/v1/avisos_chat_mail') && m === 'PATCH') { ll.cierre = JSON.parse(init.body); return json(204, {}); }
    if (url.includes('api.resend.com')) { ll.resend.push(JSON.parse(init.body)); return b.resendOk ? json(200, { id: 'e1' }) : json(422, { message: 'rechazado' }); }
    return json(404, {});
  };
  return ll;
}

let ipN = 0;
async function llamar(handler, { auth = 'Bearer jwt', body = { proveedor_id: PROV, usuario_email: 'ana@x.com' } } = {}) {
  Date.now = () => AHORA;
  const res = { code: 200, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(x) { this.body = x; return this; }, send(x) { this.body = x; return this; } };
  const req = { method: 'POST', query: { action: 'mail_chat' }, body, headers: { authorization: auth, 'x-forwarded-for': '10.1.0.' + (++ipN) }, socket: {} };
  try { await handler(req, res); } finally { Date.now = ahoraReal; }
  return res;
}
async function test(n, fn) {
  try { await fn(); ok++; console.log('  ok    ' + n); }
  catch (e) { fallas.push(n); console.log('  FALLA ' + n + '\n        ' + e.message); }
}
function igual(a, b, m) { if (a !== b) throw new Error((m || '') + ' esperaba ' + JSON.stringify(b) + ' y vino ' + JSON.stringify(a)); }

(async () => {
  const { default: handler, decidirMailChat } = await import('../api/notificar-mensaje.js');

  console.log('\n1) Quien puede dispararlo');
  await test('sin sesion: 401 y no sale', async () => {
    const l = escenario(); const r = await llamar(handler, { auth: '' }); igual(r.code, 401); igual(l.resend.length, 0);
  });
  await test('sesion invalida: 401 y no sale', async () => {
    const l = escenario({ sesion: { ok: false } }); const r = await llamar(handler); igual(r.code, 401); igual(l.resend.length, 0);
  });
  await test('la sesion no es la del proveedor: 403 y no sale', async () => {
    const l = escenario({ sesion: { ok: true, email: 'intruso@x.com' } }); const r = await llamar(handler);
    igual(r.code, 403); igual(l.resend.length, 0);
  });
  await test('email del comprador invalido: 400', async () => {
    escenario(); const r = await llamar(handler, { body: { proveedor_id: PROV, usuario_email: 'nada' } }); igual(r.code, 400);
  });
  await test('sin mensaje reciente del proveedor: no sale', async () => {
    const l = escenario({ mensajes: [{ de_tipo: 'usuario', texto: 'x', leido: false, created_at: hace(1) }] });
    const r = await llamar(handler); igual(r.body.skipped, 'sin_mensaje'); igual(l.resend.length, 0);
  });
  await test('el texto del correo sale de la base, no del request', async () => {
    const l = escenario(); await llamar(handler, { body: { proveedor_id: PROV, usuario_email: 'ana@x.com', texto: 'TRUCHO' } });
    igual(l.resend.length, 1);
    if (!l.resend[0].html.includes('tenemos stock')) throw new Error('no uso el texto de la base');
    if (l.resend[0].html.includes('TRUCHO')) throw new Error('uso texto del request');
  });
  await test('el texto del proveedor va escapado', async () => {
    const l = escenario({ mensajes: [{ de_tipo: 'proveedor', texto: '<img src=x onerror=alert(1)>', leido: false, created_at: hace(1) }] });
    await llamar(handler);
    if (l.resend[0].html.includes('<img src=x')) throw new Error('HTML sin escapar');
  });

  console.log('\n2) No molestar');
  await test('si ya lo leyo (estaba mirando), no sale', async () => {
    const l = escenario({ mensajes: [{ de_tipo: 'proveedor', texto: 'a', leido: true, created_at: hace(1) }] });
    const r = await llamar(handler); igual(r.body.skipped, 'leido'); igual(l.resend.length, 0);
  });
  await test('dado de baja: no sale', async () => {
    const l = escenario({ bajas: [{ email: 'ana@x.com' }] }); const r = await llamar(handler);
    igual(r.body.skipped, 'dado_de_baja'); igual(l.resend.length, 0);
  });
  await test('correo en los ultimos 30 min: agrupado', async () => {
    const l = escenario({ previos: [{ created_at: hace(10) }] }); const r = await llamar(handler);
    igual(r.body.skipped, 'agrupado'); igual(l.resend.length, 0);
  });
  await test('ya le avisamos y no volvio a escribir: no se insiste', async () => {
    const l = escenario({ previos: [{ created_at: hace(15 * 1 + 120) }],
      mensajes: [{ de_tipo: 'proveedor', texto: 'a', leido: false, created_at: hace(1) }, { de_tipo: 'usuario', texto: 'b', leido: true, created_at: hace(300) }] });
    const r = await llamar(handler); igual(r.body.skipped, 'ya_avisado'); igual(l.resend.length, 0);
  });
  await test('le avisamos, el comprador volvio a escribir: sale de nuevo', async () => {
    const l = escenario({ previos: [{ created_at: hace(180) }] }); const r = await llamar(handler);
    igual(r.body.enviado, true); igual(l.resend.length, 1);
  });
  await test('tope diario alcanzado: no sale', async () => {
    const l = escenario({ hoy: 40 }); const r = await llamar(handler); igual(r.body.skipped, 'tope_diario'); igual(l.resend.length, 0);
  });
  await test('sin fila en usuarios (sin link de baja): no sale', async () => {
    const l = escenario({ usuario: null }); const r = await llamar(handler); igual(r.body.skipped, 'sin_usuario'); igual(l.resend.length, 0);
  });
  await test('reserva duplicada (409): no sale', async () => {
    const l = escenario({ reservaStatus: 409 }); const r = await llamar(handler); igual(r.body.skipped, 'agrupado'); igual(l.resend.length, 0);
  });

  console.log('\n3) El envio');
  await test('sale una vez, reserva antes y cierra como enviado', async () => {
    const l = escenario(); const r = await llamar(handler);
    igual(r.body.enviado, true); igual(l.reservas.length, 1); igual(l.cierre.estado, 'enviado');
    igual(l.resend[0].to[0], 'ana@x.com');
  });
  await test('el boton abre esa conversacion', async () => {
    const l = escenario(); await llamar(handler);
    if (!l.resend[0].html.includes('?ir=mensajes&chat=nuevo&conv=' + PROV)) throw new Error('link sin conv');
  });
  await test('lleva link de baja y cabecera de un clic', async () => {
    const l = escenario(); await llamar(handler);
    if (!l.resend[0].headers['List-Unsubscribe'].includes('/api/unsub?u=')) throw new Error('sin baja');
    if (!l.resend[0].html.includes('Dejar de recibir')) throw new Error('sin link de baja en el cuerpo');
  });
  await test('trata de usted', async () => {
    const l = escenario(); await llamar(handler);
    if (/\b(tenés|tu |escribiste|mirá)\b/i.test(l.resend[0].html)) throw new Error('tutea');
  });
  await test('si Resend rechaza, la reserva queda en fallo', async () => {
    const l = escenario({ resendOk: false }); const r = await llamar(handler);
    igual(r.body.ok, false); igual(l.cierre.estado, 'fallo');
  });

  console.log('\n4) decidirMailChat sola');
  await test('mensaje del proveedor viejo (mas de 10 min): sin_mensaje', async () => {
    igual(decidirMailChat({ msgs: [{ de_tipo: 'proveedor', leido: false, created_at: hace(11) }], previos: [], enviadosHoy: 0, ahora: AHORA }), 'sin_mensaje');
  });
  await test('caso normal: sale (null)', async () => {
    igual(decidirMailChat({ msgs: [{ de_tipo: 'proveedor', leido: false, created_at: hace(1) }], previos: [], enviadosHoy: 0, ahora: AHORA }), null);
  });

  console.log(`\n${ok} ok, ${fallas.length} fallas`);
  process.exit(fallas.length ? 1 : 0);
})();
