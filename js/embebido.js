// MODO EMBEBIDO (app unificada, 2026-12). El marketplace adentro de la app de
// EmprendeGO, que lo sirve en /mercado/ desde el MISMO origen.
//
// ⚠️ EN LA PAGINA DE SIEMPRE ESTE ARCHIVO NO HACE NADA. Sale en la primera
// linea si no esta adentro de un marco del mismo origen y bajo /mercado/. Asi
// se puede publicar antes del lanzamiento sin tocar a nadie.
//
// Lo que hace adentro:
//  - esconde los menus propios (el menu es el de la app de afuera);
//  - obedece {ir} y {buscar} que manda ese menu, y avisa en que pantalla esta;
//  - avisa cada pedido enviado ({eg:"pedido"}) para que la app lo cargue en
//    Compras; el pedido sale IGUAL por el camino de siempre (WhatsApp + tabla);
//  - el ingreso con Google corre en la ventana de arriba: Google no se deja
//    abrir dentro de un marco;
//  - carga el diseno nuevo de tienda, producto y carrito (carpeta unificada/).
(function () {
  "use strict";
  var embebido = false;
  try {
    embebido = window.parent !== window &&
      window.parent.location.origin === location.origin &&
      location.pathname.indexOf("/mercado/") === 0;
  } catch (e) { embebido = false; }
  // Vuelta de Google: llega a /mercado/#access_token=… en la ventana de arriba.
  // Se deja que el cliente de siempre guarde la sesion y se vuelve a la app,
  // que muestra el marketplace en su marco. Fuera de /mercado/ no pasa nunca.
  //
  // ⚠️ SALVO "OLVIDE MI CONTRASEÑA" (type=recovery). Ahi app.js abre el cartel
  // para poner la contraseña nueva; si se volviera a la app, la persona quedaria
  // adentro sin haberla cambiado. Se queda en el marketplace de siempre. El hash
  // se lee de _cbHash porque app.js (que carga antes) ya lo borro de la barra.
  if (!embebido && window.top === window && location.pathname.indexOf("/mercado/") === 0) {
    var hashDeLaVuelta = "";
    try { hashDeLaVuelta = typeof _cbHash === "string" ? _cbHash : location.hash; } catch (e) { hashDeLaVuelta = location.hash; }
    if (/(^#|&)type=recovery(&|$)/.test(hashDeLaVuelta)) return;
    var volver = function () { location.replace("/"); };
    try { sb.auth.getSession().then(volver, volver); } catch (e) { volver(); }
    return;
  }
  if (!embebido) return;

  var ORIGEN = location.origin;
  function avisar(dato) { try { window.parent.postMessage(dato, ORIGEN); } catch (e) { } }
  document.documentElement.classList.add("eg-embebido");
  try { localStorage.setItem("eg_onboarding_done", "1"); } catch (e) { }

  var estilo = document.createElement("style");
  estilo.textContent =
    "#desktop-sidebar,.navbar,#mobile-drawer,#drawer-overlay,.hamburger-btn,.ca-fondo,#onboarding-overlay,#ca-aviso{display:none!important}" +
    "body,body.sidebar-collapsed{padding-left:0!important;margin-left:0!important;padding-bottom:0!important}" +
    ".screen{margin-left:0!important;left:0!important}";
  document.head.appendChild(estilo);
  // EL INICIO NUEVO VA CON LLAVE mientras el founder lo prueba (como el chat):
  // emprendego.com.ar/?inicio=nuevo lo prende en ese navegador, ?inicio=viejo lo
  // apaga. La app de afuera le pasa al marco la query de su direccion. Se lee
  // ACA porque el handler de app.js borra la query con su pushState.
  // PRENDIDO PARA TODOS el 2026-12-10 con el OK del founder. Para volver al
  // Inicio viejo: INICIO_PARA_TODOS = false (con true, ?inicio=viejo no alcanza).
  var INICIO_PARA_TODOS = true;
  var inicioNuevo = INICIO_PARA_TODOS;
  try {
    var llave = new URLSearchParams(location.search).get("inicio");
    if (llave === "nuevo") localStorage.setItem("eg_inicio_nuevo", "1");
    if (llave === "viejo") localStorage.removeItem("eg_inicio_nuevo");
    inicioNuevo = inicioNuevo || localStorage.getItem("eg_inicio_nuevo") === "1";
  } catch (e) { }
  // BUSCAR NUEVO VA CON LLAVE mientras el founder lo prueba (2026-12-11):
  // emprendego.com.ar/?diseno=nuevo lo prende en ese navegador, ?diseno=viejo
  // lo apaga. No se usa ?buscar= porque ya es el deep-link que abre Buscar con
  // un texto. PRENDIDO PARA TODOS el 2026-12-11 con el OK del founder. Para
  // volver al Buscar viejo: BUSCAR_PARA_TODOS = false.
  var BUSCAR_PARA_TODOS = true;
  var buscarNuevo = false;
  try {
    var llaveDiseno = new URLSearchParams(location.search).get("diseno");
    if (llaveDiseno === "nuevo") localStorage.setItem("eg_buscar_nuevo", "1");
    if (llaveDiseno === "viejo") localStorage.removeItem("eg_buscar_nuevo");
    buscarNuevo = inicioNuevo && (BUSCAR_PARA_TODOS || localStorage.getItem("eg_buscar_nuevo") === "1");
  } catch (e) { buscarNuevo = false; }
  ["unificada/tienda-proveedor.css", "unificada/estilo-app.css", "unificada/panel.css?v=20261210-2"].concat(inicioNuevo ? ["unificada/inicio.css?v=20261210-1"] : []).concat(buscarNuevo ? ["unificada/buscar.css?v=20261211-1"] : []).forEach(function (h) {
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = h; document.head.appendChild(l);
  });

  // Los links a Negocios no navegan el marco: la app ya es Negocios.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.hostname === "negocios.emprendego.com.ar") { e.preventDefault(); e.stopPropagation(); avisar({ eg: "negocio" }); }
  }, true);

  // Google en la ventana de arriba. Vuelve a /mercado/index.html (no a la raiz: ahi el
  // cliente de Negocios intentaria leer un token que no es suyo) y desde ahi
  // a la app; ver el principio de este archivo.
  window.simulateGoogleLogin = async function () {
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf("sb-seubtijmyoahnyspvidq-") === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
      var r = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: ORIGEN + "/mercado/index.html", skipBrowserRedirect: true } });
      if (r.error || !r.data || !r.data.url) throw r.error || new Error("sin url");
      window.top.location.href = r.data.url;
    } catch (e) { if (window.showToast) showToast("No se pudo abrir Google. Intentá de nuevo."); }
  };

  function ir(d) {
    if (d === "cotizaciones" && window.abrirCotizaciones) return window.abrirCotizaciones();
    if (window.goTo) window.goTo(d);
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGEN || e.source !== window.parent || !e.data) return;
    if (typeof e.data.ir === "string") ir(e.data.ir);
    if (typeof e.data.buscar === "string") {
      ir("buscar");
      var q = document.getElementById("searchInput");
      if (q) { q.value = e.data.buscar; if (window.applySearchInput) applySearchInput(); }
    }
  });

  function cargar(src) {
    return new Promise(function (ok) {
      var s = document.createElement("script"); s.src = src; s.onload = s.onerror = function () { ok(); };
      document.body.appendChild(s);
    });
  }

  // Apenas hay algo dibujado se avisa, para que la app muestre el marco sin
  // esperar a que terminen de bajar todas las fotos.
  // El Inicio nuevo (unificada/inicio.js) se arma ANTES de avisar, para que la
  // app no muestre un instante el Inicio viejo. Si el archivo no llega en 1,5 s
  // se avisa igual: mejor el Inicio de siempre que una pantalla en blanco.
  function pintado() { requestAnimationFrame(function () { requestAnimationFrame(function () { avisar({ eg: "pintado" }); }); }); }
  var inicioListo = new Promise(function (ok) {
    if (!inicioNuevo) return ok();
    var s = document.createElement("script"); s.src = "unificada/inicio.js?v=20261211-vos";
    s.onload = s.onerror = function () { ok(); };
    document.body.appendChild(s);
    setTimeout(ok, 1500);
  });
  var domListo = new Promise(function (ok) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { ok(); }); else ok();
  });
  Promise.all([inicioListo, domListo]).then(pintado).catch(function () { avisar({ eg: "pintado" }); });

  window.addEventListener("load", function () {
    cargar("unificada/tienda-proveedor.js").then(function () { return cargar("unificada/estilo-app.js?v=20261211-vos"); }).then(function () {
      // Buscar con la cara nueva: solo con la llave ?diseno=nuevo (ver BUSCAR_PARA_TODOS).
      return buscarNuevo ? cargar("unificada/buscar.js?v=20261211-1") : null;
    }).then(function () {
      var go = window.goTo;
      if (go) window.goTo = function (s) { var r = go.apply(this, arguments); avisar({ eg: "pantalla", cual: s }); return r; };
      var co = window.abrirCotizaciones;
      if (co) window.abrirCotizaciones = function () { var r = co.apply(this, arguments); avisar({ eg: "pantalla", cual: "cotizaciones" }); return r; };
      // Cada pedido que se guarda (por WhatsApp o por chat) se avisa a la app.
      // Se lee el carrito ANTES de llamar al original, que no lo vacia pero
      // podria hacerlo en el futuro.
      var guardar = window.guardarPedido;
      if (guardar) window.guardarPedido = function () {
        try {
          var i0 = carrito[0];
          if (i0) avisar({ eg: "pedido", pedido: {
            proveedor: i0.provNombre, proveedorId: String(i0.provId),
            items: carrito.map(function (i) {
              return { id: String(i.producto.idReal || i.producto.id || "").replace(/^real_/, ""), nombre: i.producto.nombre,
                precio: Number(i.producto.precio) || 0, cantidad: i.cantidad, foto: i.producto.imgUrl || "" };
            })
          } });
        } catch (e) { }
        return guardar.apply(this, arguments);
      };
      try { sb.auth.onAuthStateChange(function (evento, sesion) { avisar({ eg: "sesion", conectado: !!sesion }); }); } catch (e) { }
      avisar({ eg: "listo" });
    });
  });
})();
