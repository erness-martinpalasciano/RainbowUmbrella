/* =====================================================================
   GLOBO.JS — Globo de preguntas (paraguas flotante abajo a la derecha).
   Muestra frases de forma intermitente; al hacer clic abre la lista de
   preguntas y cada pregunta lleva a su página. Lee todo de GLOBO
   (js/globo-data.js): no hace falta editar este archivo.
   ===================================================================== */
(function () {
  "use strict";
  if (typeof GLOBO === "undefined") return;

  var preguntas = (GLOBO.preguntas || []).filter(function (p) { return p && p.texto && p.url; });
  if (!preguntas.length) return;
  var mensajes = (GLOBO.mensajes && GLOBO.mensajes.length) ? GLOBO.mensajes
               : preguntas.map(function (p) { return p.texto; });
  var T_VISIBLE = (GLOBO.segundosVisible || 4.5) * 1000;
  var T_ENTRE = (GLOBO.segundosEntre || 1) * 1000 + 400;   // + el fundido de salida

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    for (var k in (attrs || {})) n.setAttribute(k, attrs[k]);
    return n;
  }
  function icon(path, cls) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", path); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    s.appendChild(p); return s;
  }
  var X = "M6 6l12 12M18 6L6 18", FLECHA = "M5 12h14M13 6l6 6-6 6";

  function build() {
    var root = el("div", "rut-globo");

    /* Panel de preguntas */
    var panel = el("section", "rut-globo-panel", { id: "rut-globo-panel", "aria-label": "Preguntas frecuentes", tabindex: "-1" });
    var head = el("div", "rut-globo-head");
    var ico = el("img", "rut-globo-head-img", { src: GLOBO.imagen, alt: "", width: "36", height: "36" });
    var tit = el("div", "rut-globo-head-text");
    var h = el("strong"); h.textContent = GLOBO.titulo || "";
    var sub = el("span"); sub.textContent = GLOBO.subtitulo || "";
    tit.appendChild(h); tit.appendChild(sub);
    var cerrar = el("button", "rut-globo-close", { type: "button", "aria-label": "Cerrar preguntas" });
    cerrar.appendChild(icon(X));
    head.appendChild(ico); head.appendChild(tit); head.appendChild(cerrar);

    var lista = el("ul", "rut-globo-list");
    preguntas.forEach(function (p) {
      var li = document.createElement("li");
      var a = el("a", "rut-globo-q", { href: p.url });
      var destino = p.abrirEn || GLOBO.abrirEn || "_self";
      a.target = destino;
      if (destino === "_blank") a.rel = "noopener noreferrer";
      var t = el("span"); t.textContent = p.texto;
      a.appendChild(t); a.appendChild(icon(FLECHA, "rut-globo-arrow"));
      li.appendChild(a); lista.appendChild(li);
    });
    var body = el("div", "rut-globo-body"); body.appendChild(lista);
    panel.appendChild(head); panel.appendChild(body);

    /* Frase intermitente + botón del paraguas */
    var row = el("div", "rut-globo-row");
    var bubble = el("div", "rut-globo-bubble", { "aria-hidden": "true" });
    var btn = el("button", "rut-globo-btn", { type: "button", "aria-label": "Abrir preguntas frecuentes", "aria-expanded": "false", "aria-controls": "rut-globo-panel" });
    btn.appendChild(el("img", "rut-globo-umbrella", { src: GLOBO.imagen, alt: "", width: "44", height: "44" }));
    btn.appendChild(icon(X, "rut-globo-x"));
    row.appendChild(bubble); row.appendChild(btn);

    root.appendChild(panel); root.appendChild(row);
    document.body.appendChild(root);

    /* ---- Frases intermitentes ---- */
    var idx = -1, timer = null, abierto = false;
    function parar() { clearTimeout(timer); timer = null; bubble.classList.remove("is-visible"); }
    function mostrar() {
      if (abierto || document.hidden) return;
      idx = (idx + 1) % mensajes.length;
      bubble.textContent = mensajes[idx];
      bubble.classList.add("is-visible");
      timer = setTimeout(ocultar, T_VISIBLE);
    }
    function ocultar() {
      bubble.classList.remove("is-visible");
      timer = setTimeout(mostrar, T_ENTRE);
    }
    function iniciar(demora) { clearTimeout(timer); timer = setTimeout(mostrar, demora); }

    /* ---- Abrir / cerrar ---- */
    function abrir(porTeclado) {
      abierto = true; parar();
      root.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      btn.setAttribute("aria-label", "Cerrar preguntas frecuentes");
      if (porTeclado) { var q = panel.querySelector(".rut-globo-q"); if (q) q.focus({ preventScroll: true }); }
    }
    function cerrarPanel(devolverFoco) {
      abierto = false;
      root.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Abrir preguntas frecuentes");
      if (devolverFoco) btn.focus({ preventScroll: true });
      iniciar(1500);
    }

    btn.addEventListener("click", function (e) { abierto ? cerrarPanel(false) : abrir(e.detail === 0); });
    bubble.addEventListener("click", function () { if (!abierto) abrir(false); });
    cerrar.addEventListener("click", function () { cerrarPanel(true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && abierto) cerrarPanel(true); });
    document.addEventListener("click", function (e) { if (abierto && !root.contains(e.target)) cerrarPanel(false); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) parar(); else if (!abierto) iniciar(800);
    });

    iniciar(1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
