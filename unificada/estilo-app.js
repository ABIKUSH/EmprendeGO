// App unificada (modo embebido). Producto y carrito con la letra y los colores de EmprendeGO Negocios.
// Solo cambia como se ve: los datos y los botones de siempre.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var e = function (t) { return escHtml(String(t == null ? "" : t)); };
  // Como Mercado Libre: los centavos chiquitos y arriba, y si no hay, no se muestran.
  function precio(n) {
    n = Number(n) || 0;
    // $0 o negativo: mal cargado. No se muestra "$ 0".
    if (n <= 0) return '<span class="ea-precio ea-precio-consultar">Consultar precio</span>';
    var entero = Math.floor(n), cent = Math.round((n - entero) * 100);
    return '<span class="ea-precio">$ ' + entero.toLocaleString("es-AR") + (cent ? "<sup>" + String(cent).padStart(2, "0") + "</sup>" : "") + "</span>";
  }
  window.eaPrecio = precio;
  var ICONO = { atras: "M15 5l-7 7 7 7", menos: "M5 12h14", mas: "M12 5v14M5 12h14", tacho: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", caja: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONO[n] + '"/></svg>'; };
  function disponible(p) {
    var s = Number(String(p.pedido_minimo || "").replace(/\D/g, "")) || Number(p.stock) || 0;
    return s <= 0 ? "Consultar stock" : s === 1 ? "Último disponible" : s + " disponibles";
  }

  // ── EL PRODUCTO ──
  var pantalla = $("screen-detalle-producto");
  pantalla.classList.add("ea");
  var cantidad = 1;
  var caja = document.createElement("div"); caja.className = "ea-cantidad";
  caja.innerHTML = '<span>Cantidad</span><div class="ea-stepper"><button type="button" data-ea="-" aria-label="Una menos">' + svg("menos") + '</button><output id="ea-cant" aria-live="polite">1</output><button type="button" data-ea="+" aria-label="Una más">' + svg("mas") + "</button></div>";
  var boton = pantalla.querySelector(".add-carrito-btn");
  boton.parentElement.before(caja);
  boton.removeAttribute("onclick");
  boton.addEventListener("click", function () {
    for (var i = 0; i < cantidad; i++) agregarAlCarrito();
    boton.classList.remove("ok"); void boton.offsetWidth; boton.classList.add("ok");
  });
  caja.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-ea]"); if (!b) return;
    cantidad = Math.max(1, Math.min(999, cantidad + (b.dataset.ea === "+" ? 1 : -1))); $("ea-cant").textContent = cantidad; pintarBoton();
  });
  function pintarBoton() { if (productoActual) boton.innerHTML = Number(productoActual.precio) > 0 ? "Agregar al pedido <b>" + precio(productoActual.precio * cantidad) + "</b>" : "Agregar al pedido"; }
  var abrirProd = window.abrirDetalleProd;
  window.abrirDetalleProd = function (id) {
    abrirProd(id);
    var p = productoActual; if (!p) return;
    cantidad = 1; $("ea-cant").textContent = 1; pintarBoton();
    $("prod-det-price").innerHTML = precio(p.precio) + (Number(p.precio) > 0 ? '<small>por unidad</small>' : '');
    $("prod-det-min").textContent = disponible(p);
    var atras = pantalla.querySelector(".prod-det-back"); if (atras) { atras.innerHTML = svg("atras"); atras.setAttribute("aria-label", "Volver"); }
  };
  window.renderProdRelacionados = function (p) {
    var cont = $("prod-det-relacionados"); if (!cont) return;
    var lista = getProdLista().filter(function (x) { return String(x.provId) === String(p.provId) && String(x.id) !== String(p.id); }).slice(0, 10);
    if (!lista.length) { cont.style.display = "none"; cont.innerHTML = ""; return; }
    cont.innerHTML = '<header class="ea-rel-cab"><h2>Más de ' + e(p.provNombre) + '</h2><button type="button" onclick="irAProveedorDesdeProd()">Ver la tienda</button></header><div class="ea-riel">' +
      lista.map(function (x) {
        return '<button type="button" class="ea-mini" onclick="abrirDetalleProd(\'' + e(x.id) + '\')"><span class="ea-mini-foto">' + (x.imgUrl ? '<img loading="lazy" src="' + e(imgThumb(x.imgUrl, 300, 70)) + '" alt="" onerror="this.remove()">' : svg("caja")) + '</span><span class="ea-mini-nom">' + e(x.nombre) + "</span>" + precio(x.precio) + "</button>";
      }).join("") + "</div>";
    cont.style.display = "block";
  };

  // ── EL CARRITO ──
  var modal = $("carritoModal");
  modal.classList.add("ea");
  window.renderCarrito = function () {
    if (!carrito.length) { closeCarrito(); return; }
    var i0 = carrito[0], prov = (proveedoresDB || []).find(function (x) { return String(x.id) === String(i0.provId); });
    var total = carrito.reduce(function (s, i) { return s + i.producto.precio * i.cantidad; }, 0), uds = carrito.reduce(function (s, i) { return s + i.cantidad; }, 0);
    modal.querySelector(".modal").innerHTML =
      '<div class="modal-handle"></div><header class="ea-car-cab"><div><h3>Mi pedido</h3><p>' + uds + (uds === 1 ? " unidad" : " unidades") + '</p></div><button type="button" class="ea-x" onclick="closeCarrito()" aria-label="Cerrar"></button></header>' +
      '<div class="ea-car-prov"><span class="ea-car-logo">' + (prov && prov.logo_url ? '<img src="' + e(prov.logo_url) + '" alt="">' : e(i0.provNombre.slice(0, 2).toUpperCase())) + '</span><div><b>' + e(i0.provNombre) + '</b><small>Le llega directo a este mayorista</small></div></div>' +
      '<ul class="ea-car-lista">' + carrito.map(function (i, n) {
        return '<li><span class="ea-car-foto">' + (i.producto.imgUrl ? '<img src="' + e(imgThumb(i.producto.imgUrl, 200, 70)) + '" alt="">' : svg("caja")) + '</span><div class="ea-car-que"><span>' + e(i.producto.nombre) + '</span><small>' + precio(i.producto.precio) + ' c/u</small>' +
          '<div class="ea-stepper ea-chico"><button type="button" onclick="cambiarCantidad(' + n + ',-1)" aria-label="' + (i.cantidad === 1 ? "Quitar" : "Una menos") + '">' + svg(i.cantidad === 1 ? "tacho" : "menos") + '</button><output>' + i.cantidad + '</output><button type="button" onclick="cambiarCantidad(' + n + ',1)" aria-label="Una más">' + svg("mas") + "</button></div></div>" +
          '<b class="ea-car-linea">' + precio(i.producto.precio * i.cantidad) + "</b></li>";
      }).join("") + "</ul>" +
      '<div class="ea-car-pie"><div class="ea-car-total"><span>Total estimado</span>' + precio(total) + '</div><p>El mayorista te confirma precio, stock y envío.</p>' +
      '<button type="button" class="ea-car-enviar" id="tp-enviar">Enviar pedido</button><button type="button" class="ea-car-vaciar" onclick="limpiarCarrito()">Vaciar pedido</button></div>';
    $("tp-enviar").onclick = function () { if (window.tpEnviarPedido) window.tpEnviarPedido(this); };
  };
})();
