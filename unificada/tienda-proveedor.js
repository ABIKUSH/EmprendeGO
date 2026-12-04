// App unificada (modo embebido). La tienda del mayorista, ordenada como una tienda de Mercado Libre:
// Inicio, Productos, Categorias e Info. Usa los datos y la regla de siempre
// (30 productos para el que no es Pro): solo cambia como se muestran.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var pantalla = $("screen-detalle");
  if (!pantalla || typeof abrirDetalle !== "function") return;
  var ICONO = {
    atras: "M15 5l-7 7 7 7", lupa: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", corazon: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
    compartir: "M12 15V3M8 7l4-4 4 4M5 12v8h14v-8", mas: "M12 5v14M5 12h14", sigue: "M9 5l7 7-7 7", foto: "M4 7h4l2-2h4l2 2h4v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6"
  };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONO[n] + '"/></svg>'; };
  var e = function (t) { return escHtml(String(t == null ? "" : t)); };
  var pesos = function (n) { return "$ " + Math.round(Number(n) || 0).toLocaleString("es-AR"); };
  var solapa = "inicio", cat = "", orden = "nuevos", cuantos = 24;

  // Lo viejo no se borra: se guarda adentro de Info, con sus mismos botones.
  var info = document.createElement("div"); info.className = "tp-info";
  while (pantalla.firstChild) info.appendChild(pantalla.firstChild);
  var barraVieja = info.children[0]; if (barraVieja) barraVieja.hidden = true;
  var perfil = info.children[1]; if (perfil) perfil.classList.add("tp-perfil-viejo");
  pantalla.innerHTML =
    '<header class="tp-arriba"><button type="button" data-tp="volver" aria-label="Volver">' + svg("atras") + '</button>' +
      '<label class="tp-buscar">' + svg("lupa") + '<input type="search" id="tp-q" autocomplete="off" placeholder="Buscar en esta tienda" aria-label="Buscar en esta tienda"></label>' +
      '<button type="button" data-tp="fav" id="tp-fav" aria-label="Guardar en favoritos">' + svg("corazon") + '</button></header>' +
    '<section class="tp-marca"><div class="tp-logo" id="tp-logo"></div><div class="tp-quien"><h1 id="tp-nombre"></h1><p id="tp-sub"></p></div>' +
      '<button type="button" class="tp-contactar" data-tp="contactar">Contactar</button><button type="button" class="tp-compartir" data-tp="compartir" aria-label="Compartir">' + svg("compartir") + '</button></section>' +
    '<dl class="tp-datos" id="tp-datos"></dl>' +
    '<nav class="tp-solapas" role="tablist">' + [["inicio", "Inicio"], ["productos", "Productos"], ["categorias", "Categorías"], ["info", "Info"]].map(function (s) { return '<button type="button" role="tab" data-solapa="' + s[0] + '">' + s[1] + '</button>'; }).join("") + '</nav>' +
    '<div class="tp-cuerpo" id="tp-cuerpo"></div>';
  pantalla.appendChild(info);
  pantalla.classList.add("tp");
  var cuerpo = $("tp-cuerpo");
  // Lo que escribe la carga de siempre (espera, error, catalogo vacio) se ve arriba.
  var aviso = $("det-productos-section"); cuerpo.before(aviso);
  if ($("det-prod-search")) $("det-prod-search").remove();

  function todos() { return typeof provDetalleData === "undefined" ? [] : provDetalleData; }
  function catDe(p) {
    var c = String(p.categoria || p.categoria_principal || "").trim();
    return !c || /^(otros?|general|null)$/i.test(c) ? "Otros" : c;
  }
  function categorias() {
    var m = {}; todos().forEach(function (p) { (m[catDe(p)] = m[catDe(p)] || []).push(p); });
    return Object.keys(m).sort(function (a, b) { return a === "Otros" ? 1 : b === "Otros" ? -1 : m[b].length - m[a].length; }).map(function (n) { return { n: n, ps: m[n] }; });
  }
  function tarjeta(p) {
    var fotos = (p.imagenes || []).length;
    return '<article class="tp-card"><button type="button" class="tp-ver" data-ver="' + e(p.id) + '">' +
      '<span class="tp-foto">' + (p.imagen_url ? '<img loading="lazy" decoding="async" src="' + e(imgThumb(p.imagen_url, 400, 70)) + '" alt="" onerror="this.remove()">' : '<i class="tp-sin">' + svg("foto") + "Sin foto</i>") +
      (fotos > 1 ? '<em>' + svg("foto") + fotos + '</em>' : "") + '</span>' +
      '<span class="tp-nom">' + e(p.nombre) + '</span><b>' + (Number(p.precio) > 0 ? (window.eaPrecio ? eaPrecio(p.precio) : pesos(p.precio)) : "Consultar precio") + '</b>' +
      (p.stock ? '<small>' + (p.stock < 10 ? "Quedan " + e(p.stock) : "Stock disponible") + '</small>' : "<small>Consultar stock</small>") + '</button>' +
      '<button type="button" class="tp-mas" data-sumar="' + e(p.id) + '" aria-label="Agregar al pedido: ' + e(p.nombre) + '">' + svg("mas") + '</button></article>';
  }
  function fila(titulo, ps, dato) {
    return '<section class="tp-fila"><header><h2>' + e(titulo) + '</h2>' + (dato == null ? "" : '<button type="button" data-cat="' + e(dato) + '">Ver todo</button>') + '</header><div class="tp-riel">' + ps.map(tarjeta).join("") + "</div></section>";
  }
  function norm(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function filtrados() {
    var q = norm($("tp-q").value).trim().split(/\s+/).filter(Boolean);
    var l = todos().filter(function (p) { return (!cat || catDe(p) === cat) && q.every(function (w) { return norm(p.nombre + " " + catDe(p)).includes(w); }); });
    if (orden === "menor") l = l.slice().sort(function (a, b) { return a.precio - b.precio; });
    if (orden === "mayor") l = l.slice().sort(function (a, b) { return b.precio - a.precio; });
    return l;
  }
  function pintar() {
    var ps = todos(), hay = ps.length > 0;
    pantalla.querySelectorAll("[data-solapa]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.solapa === solapa); });
    info.hidden = solapa !== "info"; cuerpo.hidden = solapa === "info"; aviso.hidden = hay || solapa === "info";
    if (!hay) { cuerpo.innerHTML = ""; return; }
    var cs = categorias(), conFoto = ps.filter(function (p) { return p.imagen_url; }).concat(ps.filter(function (p) { return !p.imagen_url; }));
    if (solapa === "inicio") {
      var conVarias = cs.filter(function (c) { return c.ps.length >= 3 && c.n !== "Otros"; }).slice(0, 5);
      cuerpo.innerHTML = '<section class="tp-fila"><header><h2>Productos</h2><button type="button" data-cat="">Ver todo</button></header><div class="tp-grilla tp-grande">' + conFoto.slice(0, 4).map(tarjeta).join("") + "</div></section>" +
        (conVarias.length > 1 ? conVarias.map(function (c) { return fila(c.n, conFoto.filter(function (p) { return catDe(p) === c.n; }).slice(0, 10), c.n); }).join("") : ps.length > 4 ? '<section class="tp-fila"><header><h2>Más productos</h2></header><div class="tp-grilla">' + conFoto.slice(4, 16).map(tarjeta).join("") + "</div></section>" : "") +
        (ps.length > 4 ? '<button type="button" class="tp-todo" data-cat="">Ver los ' + ps.length + " productos</button>" : "");
    } else if (solapa === "categorias") {
      cuerpo.innerHTML = '<ul class="tp-lista">' + cs.map(function (c) {
        var f = c.ps.find(function (p) { return p.imagen_url; });
        return '<li><button type="button" data-cat="' + e(c.n) + '"><span class="tp-mini">' + (f ? '<img loading="lazy" src="' + e(imgThumb(f.imagen_url, 120, 60)) + '" alt="" onerror="this.remove()">' : "") + "</span><b>" + e(c.n) + "</b><small>" + c.ps.length + "</small>" + svg("sigue") + "</button></li>";
      }).join("") + '<li><button type="button" data-cat=""><span class="tp-mini"></span><b>Todos los productos</b><small>' + ps.length + "</small>" + svg("sigue") + "</button></li></ul>";
    } else if (solapa === "productos") {
      var l = filtrados();
      cuerpo.innerHTML = '<div class="tp-filtros">' + (cs.length > 1 ? [{ n: "", t: "Todos" }].concat(cs.map(function (c) { return { n: c.n, t: c.n }; })).map(function (c) { return '<button type="button" data-cat="' + e(c.n) + '" aria-pressed="' + (c.n === cat) + '">' + e(c.t) + "</button>"; }).join("") : "") + "</div>" +
        '<div class="tp-orden"><span>' + l.length + (l.length === 1 ? " producto" : " productos") + '</span><select id="tp-orden" aria-label="Ordenar"><option value="nuevos">Más nuevos</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option></select></div>' +
        (l.length ? '<div class="tp-grilla">' + l.slice(0, cuantos).map(tarjeta).join("") + "</div>" : '<p class="tp-nada">No encontramos eso en esta tienda.</p>') +
        (l.length > cuantos ? '<button type="button" class="tp-todo" data-tp="mas">Ver más</button>' : "");
      $("tp-orden").value = orden;
    }
  }
  function ir(s) { solapa = s; cuantos = 24; pintar(); pantalla.scrollTop = 0; var y = pantalla.querySelector(".tp-marca").offsetTop; if (window.scrollY > y) window.scrollTo(0, 0); }
  function real(id) { return productosReales.find(function (x) { return String(x.idReal) === String(id) || String(x.id) === "real_" + id; }); }

  pantalla.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b || !pantalla.contains(b)) return;
    if (b.dataset.solapa) { if (b.dataset.solapa === "productos") cat = ""; return ir(b.dataset.solapa); }
    if (b.dataset.cat !== undefined) { cat = b.dataset.cat; return ir("productos"); }
    if (b.dataset.ver) { var v = real(b.dataset.ver); if (v) abrirDetalleProd(v.id); return; }
    if (b.dataset.sumar) { var p = real(b.dataset.sumar); if (p) { productoActual = p; agregarAlCarrito(); b.classList.remove("ok"); void b.offsetWidth; b.classList.add("ok"); } return; }
    if (b.dataset.tp === "volver") volverDetalle();
    if (b.dataset.tp === "fav") { toggleFavActual(); marcarFav(); }
    if (b.dataset.tp === "contactar") detWA();
    if (b.dataset.tp === "compartir") compartirProveedor();
    if (b.dataset.tp === "mas") { cuantos += 24; pintar(); }
  });
  pantalla.addEventListener("change", function (ev) { if (ev.target.id === "tp-orden") { orden = ev.target.value; pintar(); } });
  $("tp-q").addEventListener("input", function () { if (this.value && solapa !== "productos") { cat = ""; solapa = "productos"; } cuantos = 24; pintar(); });
  function marcarFav() { $("tp-fav").classList.toggle("on", !!(provActual && esFav(provActual.id))); }

  // La carga de siempre, y despues nuestra pantalla.
  window.renderDetalleProductos = async function () { aviso.hidden = true; $("det-productos-carousels").innerHTML = ""; pintar(); };
  var abrir = window.abrirDetalle;
  window.abrirDetalle = function (id) {
    solapa = "inicio"; cat = ""; orden = "nuevos"; cuantos = 24; $("tp-q").value = ""; cuerpo.innerHTML = ""; provDetalleData = [];
    abrir(id);
    var p = provActual; if (!p) return;
    $("tp-nombre").textContent = p.nombre;
    $("tp-sub").innerHTML = '<span class="tp-ok">Verificado</span>' + (p.provincia ? " · " + e(p.provincia) : "");
    $("tp-logo").innerHTML = p.logo_url ? '<img src="' + e(p.logo_url) + '" alt="">' : e((p.inicial || p.nombre.slice(0, 2)).toUpperCase());
    var d = [["Compra mínima", p.pedido_minimo], ["Envíos", p.envios]].filter(function (x) { return x[1] && !/^consultar$/i.test(x[1]); });
    $("tp-datos").innerHTML = d.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + e(x[1]) + "</dd></div>"; }).join("");
    marcarFav(); pintar();
  };

  // EL PEDIDO. El boton flotante dice cuanto va, y enviar lo deja en Compras.
  var fab = window.actualizarCarritoFab;
  window.actualizarCarritoFab = function () {
    fab();
    var t = carrito.reduce(function (s, i) { return s + i.producto.precio * i.cantidad; }, 0), n = carrito.reduce(function (s, i) { return s + i.cantidad; }, 0);
    $("carritoFab").innerHTML = '<span class="carrito-count" id="carritoCount">' + n + '</span><span class="tp-fab-t">Ver mi pedido</span><b>' + (window.eaPrecio ? eaPrecio(t) : pesos(t)) + "</b>";
  };
  // Enviar: el carrito lo dibuja estilo-app.js y llama aca. Sale por el camino
  // de siempre (WhatsApp al mayorista + fila en pedidos); el aviso a la app de
  // afuera lo da embebido.js, enganchado en guardarPedido().
  window.tpEnviarPedido = function (btn) { if (carrito.length) enviarPedidoPorWA(btn); };
  // Reponer -> "Buscar otro mayorista" llega con lo que hay que buscar.
  window.addEventListener("message", function (ev) {
    if (ev.origin !== location.origin || !ev.data || !ev.data.buscar) return;
    window.goTo("buscar"); var q = $("searchInput"); if (q) { q.value = ev.data.buscar; applySearchInput(); }
  });
})();
