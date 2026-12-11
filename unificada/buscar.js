// App unificada (modo embebido): Buscar con la misma cara que el Inicio nuevo.
// Solo cambia COMO SE VE. Que se busca, como se filtra y en que orden sigue
// siendo de app.js: aca no se reescribe ninguna busqueda.
//
// Que hace:
//  - Arma el encabezado verde y MUEVE adentro el titulo y el buscador de
//    siempre (moverlos, no copiarlos: el input conserva sus eventos y su id).
//  - Junta los cuatro filtros de proveedores en una sola fila que se desliza.
//  - Tarjetas de proveedor: una fila limpia (logo, nombre, rubro, WhatsApp,
//    favorito) en vez de la tarjeta vieja con el texto de presentacion.
//  - Tarjetas de producto: la misma tarjeta en las filas por rubro y en la grilla.
//
// Los estilos estan en unificada/buscar.css. Si este archivo no carga, Buscar
// queda exactamente como antes.
(function () {
  "use strict";
  var pantalla = document.getElementById("screen-buscar");
  if (!pantalla || pantalla.classList.contains("egb")) return;
  pantalla.classList.add("egb");
  var e = function (t) { return escHtml(String(t == null ? "" : t)); };
  var VERIFICADO = '<svg width="15" height="15" viewBox="0 0 24 24" role="img" aria-label="Verificado"><circle cx="12" cy="12" r="10" fill="#006039"/><path d="m8 12.5 2.6 2.5L16 9.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_WA = '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.88 9.88M20.52 3.45A11.82 11.82 0 0 0 12.05 0C5.46 0 .1 5.36.1 11.89c0 2.1.55 4.14 1.6 5.95L0 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.58 0 11.94-5.36 11.94-11.89 0-3.18-1.24-6.16-3.42-8.46"/></svg>';
  var ICO_CORAZON = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  var ICO_FLECHA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  // ── Encabezado verde con el buscador adentro ──
  var barra = pantalla.querySelector(".topbar");
  var intro = barra && barra.nextElementSibling;
  var input = document.getElementById("searchInput");
  var cajaBuscar = input && input.closest(".search-box");
  var envoltorio = cajaBuscar && cajaBuscar.parentElement; // lleva tambien el desplegable de sugerencias
  if (barra && intro && envoltorio && intro !== envoltorio) {
    var cab = document.createElement("div");
    cab.className = "egb-cab";
    barra.after(cab);
    intro.classList.add("egb-intro");
    cab.appendChild(intro);
    envoltorio.classList.add("egb-buscar");
    cab.appendChild(envoltorio);
    input.setAttribute("placeholder", "Producto, mayorista o rubro");
  }

  // ── Filtros de proveedores: una sola fila ──
  var vistaProv = document.getElementById("buscar-proveedores-view");
  if (vistaProv) {
    var filas = vistaProv.querySelectorAll(".filtros-row");
    if (filas.length) {
      var fila = document.createElement("div");
      fila.className = "egb-filtros";
      fila.setAttribute("role", "group");
      fila.setAttribute("aria-label", "Filtrar proveedores");
      filas[0].before(fila);
      ["fil-orden", "fil-rubro", "fil-prov", "fil-plan"].forEach(function (id) {
        var s = document.getElementById(id);
        if (s) { s.style.width = ""; fila.appendChild(s); }
      });
      filas.forEach(function (f) { if (!f.querySelector("select")) f.remove(); });
    }
  }

  // ── Proveedores: filas ──
  function filaProveedor(p) {
    var pid = String(p.id);
    var ini = (p.inicial || String(p.nombre || "").slice(0, 2)).toUpperCase();
    var av = p.logo_url
      ? '<img loading="lazy" src="' + e(imgThumb(p.logo_url, 120, 75)) + '" alt="" onerror="this.remove()">'
      : e(ini);
    var r = typeof getProvRating === "function" ? getProvRating(pid) : { avg: 0, count: 0 };
    var rubro = String(p.rubro || "General").split(",")[0].trim();
    var linea = [rubro, p.provincia].filter(Boolean).map(e).join(" · ");
    var fav = typeof esFav === "function" && esFav(pid);
    return '<div class="egb-prov" data-id="' + e(pid) + '">' +
      '<span class="egb-prov-av" style="background:' + e(_monoColor(p.id)) + '">' + av + '</span>' +
      '<span class="egb-prov-txt"><b><span>' + e(p.nombre) + '</span>' + VERIFICADO + '</b>' +
        '<small>' + linea + '</small>' +
        ((p.pro || r.count > 0) ? '<span class="egb-prov-sellos">' +
          (p.pro ? '<span class="egb-pro">PRO</span>' : '') +
          (r.count > 0 ? '<span class="egb-nota">' + r.avg.toFixed(1) + ' de 5</span>' : '') + '</span>' : '') +
      '</span>' +
      '<button type="button" class="egb-redondo egb-wa" data-wa="" data-pid="' + e(pid) + '" data-nombre="' + e(p.nombre || "") + '" data-rubro="' + e(p.rubro || "") + '" aria-label="Escribirle por WhatsApp a ' + e(p.nombre) + '">' + ICO_WA + '</button>' +
      '<button type="button" class="egb-redondo egb-fav" data-favid="' + e(pid) + '" aria-pressed="' + (fav ? "true" : "false") + '" aria-label="Guardar en favoritos">' + ICO_CORAZON + '</button>' +
    '</div>';
  }

  // Sin un orden elegido, los que tienen logo van primero (el orden entre
  // ellos no cambia). Un mayorista sin logo ni fotos arriba de todo es lo
  // primero que ve el que llega de un anuncio.
  function conLogoPrimero(lista) {
    var orden = document.getElementById("fil-orden");
    if (orden && orden.value) return lista;
    var con = [], sin = [];
    lista.forEach(function (p) { (p.logo_url ? con : sin).push(p); });
    return con.concat(sin);
  }

  function refrescarCorazones(el) {
    el.querySelectorAll(".egb-fav").forEach(function (b) {
      b.setAttribute("aria-pressed", esFav(b.getAttribute("data-favid")) ? "true" : "false");
    });
  }

  var renderCards = window.renderProvCards;
  if (typeof renderCards === "function") {
    window.renderProvCards = function (el, list) {
      var r = renderCards.apply(this, arguments); // deja puesto el manejador de toques de siempre
      if (!el || !list || !list.length) return r;
      el.classList.add("egb-provs");
      el.innerHTML = conLogoPrimero(list).map(filaProveedor).join("");
      if (!el._egbFav) {
        el._egbFav = true;
        el.addEventListener("click", function (ev) {
          if (ev.target.closest && ev.target.closest("[data-favid]")) setTimeout(function () { refrescarCorazones(el); }, 0);
        });
      }
      return r;
    };
  }

  // ── Productos: la misma tarjeta en las filas por rubro y en la grilla ──
  var tarjetaVieja = window.renderProdBuscarCard;
  if (typeof tarjetaVieja === "function") {
    window.renderProdBuscarCard = function (p) {
      return '<div class="prod-buscar-card egb-en-fila" onclick="abrirDetalleProd(\'' + e(p.id) + '\')">' +
        '<div class="prod-img-wrap">' + (p.imgUrl
          ? '<img loading="lazy" src="' + e(imgThumb(p.imgUrl, 400, 70)) + '" alt="" onerror="this.parentElement.innerHTML=\'<div class=prod-img-ph></div>\'">'
          : '<div class="prod-img-ph"></div>') + '</div>' +
        '<div class="body"><div class="title">' + e(p.nombre) + '</div><div class="price">' + precioPublico(p.precio) + '</div></div>' +
        provChipHtml(p, true) + '</div>';
    };
  }

  // Las filas por rubro las arma app.js con estilos en linea: se les pone nombre
  // para poder darles la cara nueva desde buscar.css.
  function marcarSecciones() {
    var grilla = document.getElementById("prodBuscarGrid");
    if (!grilla) return;
    grilla.classList.toggle("egb-grilla", !!grilla.querySelector(":scope > .prod-buscar-card"));
    Array.prototype.forEach.call(grilla.children, function (sec) {
      var cab = sec.firstElementChild, filaProd = sec.lastElementChild;
      if (!cab || !filaProd || cab === filaProd || !filaProd.querySelector(".prod-buscar-card")) return;
      sec.classList.add("egb-sec");
      cab.classList.add("egb-sec-cab");
      filaProd.classList.add("egb-fila");
      var ver = cab.querySelector("span[onclick]");
      if (ver && !ver._egb) { ver._egb = true; ver.innerHTML = "Ver todo"; ver.setAttribute("role", "button"); ver.tabIndex = 0; }
    });
  }
  var renderProd = window.renderProdBuscar;
  if (typeof renderProd === "function") {
    window.renderProdBuscar = function () { var r = renderProd.apply(this, arguments); marcarSecciones(); return r; };
  }
  var dibujarGrilla = window._drawBuscarGrid;
  if (typeof dibujarGrilla === "function") {
    window._drawBuscarGrid = function () { var r = dibujarGrilla.apply(this, arguments); marcarSecciones(); return r; };
  }

  // Si algo ya se habia dibujado antes de que llegara este archivo, se repinta
  // con la cara nueva. Solo cuando no hay texto buscado: repintar una busqueda
  // la registraria dos veces en las estadisticas.
  try {
    var sinTexto = !(input && input.value.trim());
    if (sinTexto && document.getElementById("prodBuscarGrid")?.children.length) renderProdBuscar(currentCat, "");
    if (sinTexto && document.getElementById("provList")?.children.length && typeof filterProvs === "function") filterProvs();
    marcarSecciones();
  } catch (x) { }
})();
