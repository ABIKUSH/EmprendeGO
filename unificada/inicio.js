// App unificada (modo embebido): el Inicio nuevo del Mercado (maqueta aprobada
// el 2026-12-10). Lo carga js/embebido.js, asi que en la pagina de siempre
// (sin marco) no corre nunca.
//
// ⚠️ NO REEMPLAZA NADA DE app.js. Arma su propia seccion arriba de la pantalla
// y esconde con la clase egi-viejo las partes viejas que tapa. Las funciones de
// siempre siguen corriendo sobre sus elementos escondidos sin enterarse.
//
// ⚠️ LOS LOGOS QUE VAN CAMBIANDO SON LOS MISMOS ELEMENTOS DE SIEMPRE
// (#hero-logo-0..2), MOVIDOS, NO COPIADOS. cargarHeroLogos() guardo la
// referencia a esos tres nodos y los sigue rotando donde esten. Una copia
// quedaria quieta para siempre. Pedido explicito del founder: que se queden.
//
// ⚠️ LA GRILLA "PARA SU NEGOCIO" ES #home-marketplace-section, TAMBIEN MOVIDA.
// La sigue dibujando renderHomeGrid() con su "Ver mas productos".
//
// Lo que NO esta y es a proposito: el recuadro "Pedido en curso" de la
// maqueta. Los pedidos cruzan las dos bases (marketplace y Negocios) y eso
// todavia no existe; mostrar uno inventado seria prometer lo que no hay.
(function () {
  "use strict";
  var pantalla = document.getElementById("screen-inicio");
  if (!pantalla || document.getElementById("eg-inicio")) return;
  var e = function (t) { return escHtml(String(t == null ? "" : t)); };
  var precio = function (n) { return window.eaPrecio ? window.eaPrecio(n) : "$ " + (Number(n) || 0).toLocaleString("es-AR"); };
  var ICONO = {
    buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
    cotizar: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
    flecha: "m9 6 6 6-6 6",
    tienda: "M3 9l1.5-5h15L21 9M3 9h18v11H3zM9 20v-6h6v6"
  };
  var svg = function (d, t, s) { return '<svg width="' + (t || 22) + '" height="' + (t || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (s || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var VERIFICADO = '<svg width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="Verificado"><circle cx="12" cy="12" r="10" fill="#006039"/><path d="m8 12.5 2.6 2.5L16 9.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Los rubros con el nombre EXACTO que entiende filterCat().
  var RUBROS = [
    ["Indumentaria", "Indumentaria", "M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c0 2-2 3-4 3S8 5 8 3z"],
    ["Blanquería", "Blanquería", "M3 7h18v10H3zM3 11h18M7 7V5h10v2"],
    ["Hogar y Deco", "Hogar y Deco", "M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"],
    ["Bazar", "Bazar", "M4 10h16l-1.5 9a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7zM8 10V7a4 4 0 0 1 8 0v3"],
    ["Belleza y Salud", "Belleza", "M9 3h6v5H9zM8 8h8l1 13H7zM12 12v5"],
    ["Tecnología", "Tecnología", "M7 2h10v20H7zM11 18h2"],
    ["Juguetería", "Juguetería", "M12 3a4 4 0 0 1 4 4v1h2a2 2 0 0 1 2 2v9H4v-9a2 2 0 0 1 2-2h2V7a4 4 0 0 1 4-4zM9 14h6"],
    ["Bebés y Niños", "Bebés y Niños", "M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 21v-4a6 6 0 0 1 12 0v4"],
    ["Ferretería", "Ferretería", "M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2z"],
    ["Librería y Papelería", "Librería", "M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7"],
    ["Marroquinería y Bolsos", "Bolsos", "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"],
    ["Textil y Telas", "Telas", "M4 5h16v4H4zM4 9l2 10h12l2-10"]
  ];

  function saludo() {
    var h = new Date().getHours();
    var base = h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
    var nombre = "";
    try { if (typeof currentUser !== "undefined" && currentUser && currentUser.name) nombre = String(currentUser.name).split(" ")[0]; } catch (x) { }
    return nombre ? base + ", " + nombre : base;
  }

  var raiz = document.createElement("section");
  raiz.id = "eg-inicio";
  raiz.setAttribute("aria-label", "Inicio");
  raiz.innerHTML =
    '<header class="egi-cab">' +
      '<div class="egi-sello"><span class="egi-logos" id="egi-logos"></span><span>Proveedores verificados en toda Argentina</span></div>' +
      '<div><p class="egi-saludo" id="egi-saludo">' + e(saludo()) + '</p>' +
      '<h1>¿Qué necesita tu <span class="egi-resalta">negocio<svg class="egi-trazo" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 30 3, 62 2, 118 6"/></svg></span> hoy?</h1></div>' +
      '<form class="egi-buscar" id="egi-buscar" role="search">' + svg(ICONO.buscar, 20, 2.2).replace('stroke="currentColor"', 'stroke="#006039"') +
        '<input type="search" id="egi-q" placeholder="Productos o mayoristas" aria-label="Buscar productos o mayoristas" enterkeyhint="search" autocomplete="off">' +
        '<button type="submit">Buscar</button></form>' +
    '</header>' +
    '<nav class="egi-rubros egi-entra egi-e1" aria-label="Rubros"><div class="egi-fila">' +
      RUBROS.map(function (r) {
        return '<button type="button" class="egi-rubro egi-toca" data-rubro="' + e(r[0]) + '"><span class="egi-vidrio">' + svg(r[2], 24, 1.9) + '</span><span>' + e(r[1]) + '</span></button>';
      }).join("") +
    '</div></nav>' +
    '<button type="button" class="egi-cotizar egi-vidrio egi-toca egi-entra egi-e2" id="egi-cotizar">' +
      '<span class="egi-cotizar-ico">' + svg(ICONO.cotizar) + '</span>' +
      '<span><b>Pedí que te coticen</b><small>Varios mayoristas te pasan precio, mínimo y envío.</small></span>' +
      '<span style="color:#a04c0c">' + svg(ICONO.flecha, 18, 2.4) + '</span></button>' +
    '<div id="egi-pub"></div>' +
    '<section class="egi-sec egi-entra egi-e3" id="egi-nuevos-sec" aria-label="Recién llegados" hidden>' +
      '<div class="egi-sec-cab"><h2>Recién llegados</h2><button type="button" class="egi-ver" data-ir="buscar">Ver todo</button></div>' +
      '<div class="egi-fila" id="egi-nuevos"></div></section>' +
    '<section class="egi-sec egi-entra egi-e4" id="egi-may-sec" aria-label="Mayoristas destacados" hidden>' +
      '<div class="egi-sec-cab"><h2>Mayoristas destacados</h2><button type="button" class="egi-ver" data-ir="proveedores">Ver todos</button></div>' +
      '<div class="egi-mayoristas egi-vidrio" id="egi-may"></div></section>' +
    '<div id="egi-grilla"></div>' +
    '<button type="button" class="egi-publicar egi-vidrio egi-toca" id="egi-publicar">' +
      '<span>' + svg(ICONO.tienda) + '</span>' +
      '<span><b>¿Sos mayorista?</b><small>Publicá gratis y llegá a miles de emprendedores.</small></span>' +
      '<span style="color:#006039">' + svg(ICONO.flecha, 18, 2.4) + '</span></button>';

  // Va despues de la barra de arriba (logo, avisos, Ingresar), que se queda.
  var barra = pantalla.querySelector(":scope > .topbar");
  if (barra) barra.after(raiz); else pantalla.prepend(raiz);

  // Lo viejo que el Inicio nuevo reemplaza: se esconde, no se borra.
  Array.prototype.forEach.call(pantalla.children, function (hijo) {
    if (hijo === raiz || hijo === barra || hijo.id === "pub-inicio" || hijo.id === "home-marketplace-section") return;
    hijo.classList.add("egi-viejo");
  });
  // Los tres logos que rotan, la publicidad y la grilla: movidos, no copiados.
  var logos = document.getElementById("egi-logos");
  [0, 1, 2].forEach(function (i) { var l = document.getElementById("hero-logo-" + i); if (l) logos.appendChild(l); });
  if (!logos.children.length) logos.parentElement.removeChild(logos);
  var pub = document.getElementById("pub-inicio"); if (pub) document.getElementById("egi-pub").replaceWith(pub);
  var grilla = document.getElementById("home-marketplace-section");
  if (grilla) {
    document.getElementById("egi-grilla").replaceWith(grilla);
    var titulo = grilla.firstElementChild && grilla.firstElementChild.firstElementChild;
    if (titulo) titulo.textContent = "Para tu negocio";
  } else document.getElementById("egi-grilla").remove();

  // ── Lo que se toca ──
  function buscar(texto) {
    goTo("buscar");
    var q = document.getElementById("searchInput");
    if (q) { q.value = texto; if (window.applySearchInput) applySearchInput(); q.blur(); }
  }
  document.getElementById("egi-buscar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var inp = document.getElementById("egi-q"), t = inp.value.trim();
    inp.blur();
    if (t) { try { trackEvent("busqueda_inicio", { origen: "inicio_nuevo" }); } catch (x) { } buscar(t); inp.value = ""; }
    else goTo("buscar");
  });
  raiz.addEventListener("click", function (ev) {
    var r = ev.target.closest("[data-rubro]");
    if (r) { filterCat(r.dataset.rubro); return; }
    var v = ev.target.closest("[data-ir]");
    if (v) {
      if (v.dataset.ir === "proveedores") { goTo("buscar"); try { switchBuscarTab("proveedores", document.getElementById("tab-proveedores")); } catch (x) { } }
      else goTo("buscar");
      return;
    }
    var p = ev.target.closest("[data-prod]");
    if (p) { abrirDetalleProd(p.dataset.prod); return; }
    var m = ev.target.closest("[data-prov]");
    if (m && m.classList.contains("egi-may")) { abrirDetalle(m.dataset.prov); return; }
  });
  document.getElementById("egi-cotizar").addEventListener("click", function () { if (window.abrirCotizaciones) window.abrirCotizaciones(); });
  document.getElementById("egi-publicar").addEventListener("click", function () { goTo("landing-prov"); });

  // El saludo sigue al de siempre: updateTopbar() reescribe #hero-greeting
  // cada vez que entra o sale alguien.
  var greet = document.getElementById("hero-greeting");
  var pintarSaludo = function () { var s = document.getElementById("egi-saludo"); if (s) s.textContent = saludo(); };
  if (greet && window.MutationObserver) new MutationObserver(pintarSaludo).observe(greet, { childList: true, characterData: true, subtree: true, attributes: true });

  // ── Mayoristas destacados: los 4 primeros del orden de siempre (Pro y
  // visitas, cargarProveedores) que tengan productos cargados. ──
  // La vidriera del Inicio es lo primero que ve el que llega de un anuncio.
  // Ahí no entra un producto sin foto ni con un precio que parece un error
  // ($0, $10, zapatillas a $200). En el buscador se siguen viendo todos.
  var PRECIO_VITRINA_MIN = 500;
  function aptoVitrina(x) { return !!x.imgUrl && Number(x.precio) >= PRECIO_VITRINA_MIN; }

  function pintarMayoristas() {
    var lista = typeof proveedoresDB !== "undefined" ? proveedoresDB : [];
    var prods = typeof getProdLista === "function" ? getProdLista() : [];
    if (!lista.length || !prods.length) return;
    var cuenta = {}, buenos = {};
    prods.forEach(function (x) {
      cuenta[x.provId] = (cuenta[x.provId] || 0) + 1;
      if (aptoVitrina(x)) buenos[x.provId] = (buenos[x.provId] || 0) + 1;
    });
    // Destacado = con logo y al menos 6 productos con foto y precio creíble.
    // Antes bastaba con tener 6 productos, y el primero salía sin una sola foto.
    var top = lista.filter(function (p) { return p.logo_url && buenos[p.id] >= 6; }).slice(0, 4);
    if (!top.length) return;
    document.getElementById("egi-may").innerHTML = top.map(function (p) {
      var av = p.logo_url
        ? '<img loading="lazy" src="' + e(imgThumb(p.logo_url, 120, 75)) + '" alt="" onerror="this.remove()">'
        : e((p.inicial || p.nombre.slice(0, 2)).toUpperCase());
      var n = cuenta[p.id];
      return '<button type="button" class="egi-may egi-toca" data-prov="' + e(p.id) + '">' +
        '<span class="egi-may-av" style="background:' + e(_monoColor(p.id)) + '">' + av + '</span>' +
        '<span class="egi-may-txt"><b><span>' + e(p.nombre) + '</span>' + VERIFICADO + '</b>' +
        '<small>' + e(String(p.rubro || "General").split(",")[0].trim()) + ' · ' + n.toLocaleString("es-AR") + (n === 1 ? " producto" : " productos") + '</small></span>' +
        '<span style="color:#6f8a7d">' + svg(ICONO.flecha, 18, 2.4) + '</span></button>';
    }).join("");
    document.getElementById("egi-may-sec").hidden = false;
  }

  // ── Recien llegados: lo ultimo cargado de verdad (created_at), con foto,
  // hasta 2 por mayorista para que uno solo no llene la fila. El catalogo
  // viene ordenado por nombre y barajado, por eso se pregunta aparte: una
  // consulta chica, solo ids, una vez por visita. Si falla, la fila no aparece.
  var recientes = null;
  async function traerRecientes() {
    try {
      var r = await sb.from("productos").select("id,proveedor_id").or("visible.eq.true,visible.is.null").order("created_at", { ascending: false }).limit(120);
      recientes = (r && r.data) || [];
    } catch (x) { recientes = []; }
    pintarNuevos();
  }
  function pintarNuevos() {
    var prods = typeof getProdLista === "function" ? getProdLista() : [];
    if (!recientes || !recientes.length || !prods.length) return;
    var porId = {};
    prods.forEach(function (x) { porId[String(x.idReal)] = x; });
    var porProv = {}, elegidos = [];
    for (var i = 0; i < recientes.length && elegidos.length < 10; i++) {
      var p = porId[String(recientes[i].id)];
      if (!p || !aptoVitrina(p)) continue;
      if ((porProv[p.provId] = (porProv[p.provId] || 0) + 1) > 2) continue;
      elegidos.push(p);
    }
    if (elegidos.length < 3) return;
    document.getElementById("egi-nuevos").innerHTML = elegidos.map(function (p) {
      return '<button type="button" class="egi-nuevo egi-toca" data-prod="' + e(p.id) + '">' +
        '<span class="egi-nuevo-foto"><img loading="lazy" src="' + e(imgThumb(p.imgUrl, 400, 70)) + '" alt="" onerror="this.remove()">' +
        '<span class="egi-pastilla egi-vidrio">' + precio(p.precio) + '</span></span>' +
        '<span class="egi-nuevo-nom">' + e(p.nombre) + '</span><span class="egi-nuevo-prov">' + e(p.provNombre) + '</span></button>';
    }).join("");
    document.getElementById("egi-nuevos-sec").hidden = false;
  }

  // Cuando el catalogo termina de cargar, app.js llama a renderHomeGrid().
  // Se engancha ahi; y si ya habia cargado antes de este archivo, se pinta ya.
  var renderHome = window.renderHomeGrid;
  if (typeof renderHome === "function") {
    window.renderHomeGrid = function () { var r = renderHome.apply(this, arguments); pintarMayoristas(); pintarNuevos(); return r; };
  }
  // Los mayoristas llegan por su lado (cargarProveedores) y al terminar
  // app.js llama a renderProvDestacados(): mismo enganche.
  var renderProv = window.renderProvDestacados;
  if (typeof renderProv === "function") {
    window.renderProvDestacados = function () { var r = renderProv.apply(this, arguments); pintarMayoristas(); pintarNuevos(); return r; };
  }
  pintarMayoristas();
  traerRecientes();
})();
