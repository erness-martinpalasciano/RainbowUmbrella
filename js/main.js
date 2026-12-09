/* =====================================================================
   MAIN.JS — Lógica de renderizado. No hace falta editar este archivo
   para actualizar contenido: todo el contenido vive en data.js.
   Todas las fichas se arman con el mismo componente.
   ===================================================================== */

function buildWhatsappUrl(numero, mensaje) {
  const texto = encodeURIComponent(mensaje || "Hola, quería consultar por " + SITE_INFO.nombreMarca);
  return `https://wa.me/${numero}?text=${texto}`;
}

function applySiteInfo() {
  document.querySelectorAll("[data-brand-name]").forEach(el => el.textContent = SITE_INFO.nombreMarca);
  document.querySelectorAll("[data-brand-desc]").forEach(el => el.textContent = SITE_INFO.descripcionCorta);
  document.querySelectorAll("[data-whatsapp-link]").forEach(el => {
    const mensaje = el.getAttribute("data-whatsapp-msg");
    el.href = buildWhatsappUrl(SITE_INFO.whatsappNumero, mensaje);
  });
  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
  // Redes sociales del footer: se toman de SITE_INFO (si falta una, se oculta)
  document.querySelectorAll("[data-social]").forEach(el => {
    const url = SITE_INFO[el.getAttribute("data-social")];
    if (url) el.href = url; else (el.closest("li") || el).hidden = true;
  });
}

/* Si una foto todavía no existe en la carpeta, se muestra un aviso
   en lugar de una imagen rota. */
function imgFallback(img) {
  const d = document.createElement("div");
  d.className = "card-image-pending";
  d.textContent = "Fotos próximamente";
  img.replaceWith(d);
}

const EMOJI_RE = /^\p{Extended_Pictographic}/u;
function renderListItem(texto) {
  return `<li${EMOJI_RE.test(texto) ? ' class="has-emoji"' : ""}>${texto}</li>`;
}

/* ---------------- Página principal (index.html) ---------------- */

function categoryLabel(id) {
  const cat = CATEGORIES.find(c => c.id === id);
  return cat ? cat.label : id;
}

function renderCard(item) {
  const precioHtml = item.precio
    ? `<span class="card-price">${item.precio}</span>`
    : `<span class="card-price">Consultar</span>`;

  const imageHtml = item.imagenPrincipal
    ? `<img src="${item.imagenPrincipal}" alt="${item.nombre}" loading="lazy" onerror="imgFallback(this)">`
    : `<div class="card-image-pending">Fotos próximamente</div>`;

  const tipoHtml = item.tipo ? `<p class="card-type">${item.tipo}</p>` : "";

  return `
    <a class="card" href="ficha.html?id=${encodeURIComponent(item.id)}">
      <div class="card-image">
        ${imageHtml}
        <span class="card-tag">${categoryLabel(item.categoria)}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.nombre}</h3>
        ${tipoHtml}
        <p class="card-desc">${item.descripcionBreve}</p>
        <div class="card-footer">
          ${precioHtml}
          <span class="card-link">Ver más →</span>
        </div>
      </div>
    </a>
  `;
}

function renderCatalog(filter) {
  const root = document.getElementById("catalog-root");
  if (!root) return;

  const activeFilter = filter || "todas";
  root.innerHTML = "";

  const categoriesToRender = activeFilter === "todas"
    ? CATEGORIES
    : CATEGORIES.filter(c => c.id === activeFilter);

  let renderedAny = false;

  categoriesToRender.forEach(cat => {
    const itemsInCat = ITEMS.filter(i => i.categoria === cat.id);
    if (itemsInCat.length === 0) return;
    renderedAny = true;

    const section = document.createElement("div");
    section.innerHTML = `
      <h2 class="category-heading">${cat.label}</h2>
      <div class="card-grid">${itemsInCat.map(renderCard).join("")}</div>
    `;
    root.appendChild(section);
  });

  if (!renderedAny) {
    root.innerHTML = `<p class="empty-state">Todavía no hay elementos cargados en esta zona.</p>`;
  }
}

function renderCategoryNav() {
  const nav = document.getElementById("category-scroll");
  if (!nav) return;

  const pills = [{ id: "todas", label: "Todas" }, ...CATEGORIES];

  nav.innerHTML = pills.map(cat =>
    `<button class="category-pill${cat.id === "todas" ? " active" : ""}" data-category="${cat.id}">${cat.label}</button>`
  ).join("");

  nav.addEventListener("click", (e) => {
    const btn = e.target.closest(".category-pill");
    if (!btn) return;
    nav.querySelectorAll(".category-pill").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    renderCatalog(btn.getAttribute("data-category"));
  });
}

function initIndexPage() {
  if (!document.getElementById("catalog-root")) return;
  renderCategoryNav();
  renderCatalog("todas");
}

/* ---------------- Página de ficha (ficha.html) ---------------- */

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function showGalleryPending(galleryWrap) {
  galleryWrap.innerHTML = `<div class="gallery-pending">Fotos próximamente — todavía no se cargaron las fotografías de este alojamiento.</div>`;
}

/* ---------------- Carrusel de fotografías ----------------
   Cada alojamiento arma su propio carrusel con SU lista de fotos
   (item.galeria, ver data.js). Las fotos que no existan en la carpeta
   se omiten solas; si no existe ninguna se muestra "Fotos próximamente". */
const CARRUSELES = [];   // todos los carruseles de la página

function probarImagen(src) {
  return new Promise(resolve => {
    const im = new Image();
    im.onload = () => resolve(src);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function renderGallery(item) {
  const galleryWrap = document.getElementById("ficha-gallery");
  if (!galleryWrap) return;

  const galeria = (item.galeria && item.galeria.length)
    ? item.galeria
    : (item.imagenPrincipal ? [item.imagenPrincipal] : []);

  if (galeria.length === 0) { showGalleryPending(galleryWrap); return; }

  galleryWrap.innerHTML = `<div class="gallery-stage"></div>`;   // reserva el espacio mientras cargan
  Promise.all(galeria.map(probarImagen)).then(res => {
    const fotos = res.filter(Boolean);
    if (!fotos.length) { showGalleryPending(galleryWrap); return; }
    buildCarousel(galleryWrap, fotos, item.nombre);
  });
}

function buildCarousel(wrap, fotos, nombre) {
  const n = fotos.length, multi = n > 1;
  const nom = String(nombre).replace(/"/g, "&quot;");
  const flecha = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  wrap.classList.toggle("is-single", !multi);
  wrap.innerHTML = `
    <div class="gallery-stage" role="group" aria-roledescription="carrusel" aria-label="Fotografías de ${nom}">
      <div class="gallery-track">
        ${fotos.map((src, i) => `<div class="gallery-slide"><img src="${src}" alt="${nom} — foto ${i + 1} de ${n}" decoding="async" draggable="false"></div>`).join("")}
      </div>
      ${multi ? `
        <button type="button" class="gallery-arrow gallery-arrow--prev" aria-label="Foto anterior">${flecha("M15 5l-7 7 7 7")}</button>
        <button type="button" class="gallery-arrow gallery-arrow--next" aria-label="Foto siguiente">${flecha("M9 5l7 7-7 7")}</button>` : ""}
    </div>
    ${multi ? `<div class="gallery-thumbs">
      ${fotos.map((src, i) => `<button type="button" class="gallery-thumb" aria-label="Ver foto ${i + 1} de ${n}"><img src="${src}" alt="" loading="lazy" draggable="false"></button>`).join("")}
    </div>` : ""}`;

  if (!multi) {   // una sola foto: también se puede ampliar
    activarAmpliar(wrap.querySelector(".gallery-track"), () => ({ fotos, nombre, indice: 0, alCambiar() {} }));
    return;
  }

  const track = wrap.querySelector(".gallery-track");
  const prev = wrap.querySelector(".gallery-arrow--prev");
  const next = wrap.querySelector(".gallery-arrow--next");
  const strip = wrap.querySelector(".gallery-thumbs");
  const thumbs = Array.from(wrap.querySelectorAll(".gallery-thumb"));
  const reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let idx = 0, objetivo = null, raf = 0, espera = 0;

  function comportamiento(suave) { return suave !== false && !(reduce && reduce.matches) ? "smooth" : "auto"; }

  function marcar(i) {
    idx = i;
    thumbs.forEach((t, k) => k === i ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current"));
    prev.setAttribute("aria-disabled", String(i === 0));
    next.setAttribute("aria-disabled", String(i === n - 1));
    // la miniatura activa siempre queda a la vista dentro de su fila (sin mover la página)
    const r = thumbs[i].getBoundingClientRect(), sr = strip.getBoundingClientRect();
    if (r.left < sr.left) strip.scrollBy({ left: r.left - sr.left - 8, behavior: comportamiento() });
    else if (r.right > sr.right) strip.scrollBy({ left: r.right - sr.right + 8, behavior: comportamiento() });
  }

  function ir(i, suave) {
    i = Math.max(0, Math.min(n - 1, i));
    objetivo = i;
    clearTimeout(espera);
    espera = setTimeout(() => { objetivo = null; }, 700);
    track.scrollTo({ left: i * track.clientWidth, behavior: comportamiento(suave) });
    marcar(i);
  }

  // Deslizar con el dedo (o arrastrar la barra) también actualiza la miniatura activa
  track.addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const w = track.clientWidth || 1;
      if (objetivo !== null) {
        if (Math.abs(track.scrollLeft - objetivo * w) < 2) objetivo = null;
        return;
      }
      const i = Math.round(track.scrollLeft / w);
      if (i !== idx) marcar(i);
    });
  });
  track.addEventListener("touchstart", () => { objetivo = null; }, { passive: true });

  prev.addEventListener("click", () => ir(idx - 1));
  next.addEventListener("click", () => ir(idx + 1));
  thumbs.forEach((t, k) => t.addEventListener("click", () => ir(k)));
  window.addEventListener("resize", () => track.scrollTo({ left: idx * track.clientWidth, behavior: "auto" }));

  activarAmpliar(track, () => ({ fotos, nombre, indice: idx, alCambiar: i => ir(i, false) }));

  const api = { wrap, hover: false, mover: d => ir(idx + d) };
  wrap.addEventListener("mouseenter", () => { api.hover = true; });
  wrap.addEventListener("mouseleave", () => { api.hover = false; });
  CARRUSELES.push(api);
  marcar(0);
}

/* ---------------- Visor ampliado (lightbox) ----------------
   Computadora: doble clic sobre la foto principal. Celular: un toque.
   Queda sincronizado con el carrusel: lo que se ve en el visor es lo que
   queda seleccionado en el carrusel al cerrarlo. */
function activarAmpliar(el, datos) {
  const tactil = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  el.addEventListener("click", () => { if (tactil()) abrirVisor(datos()); });
  el.addEventListener("dblclick", () => { if (!tactil()) abrirVisor(datos()); });
}

let VISOR = null;

function abrirVisor(opc) {
  if (!VISOR) VISOR = construirVisor();
  VISOR.abrir(opc);
}

function construirVisor() {
  const icono = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const el = document.createElement("div");
  el.className = "gallery-lightbox";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.innerHTML = `
    <span class="lightbox-count" role="status" aria-live="polite"></span>
    <button type="button" class="lightbox-close" aria-label="Cerrar visor">${icono("M6 6l12 12M18 6L6 18")}</button>
    <button type="button" class="lightbox-arrow lightbox-arrow--prev" aria-label="Foto anterior">${icono("M15 5l-7 7 7 7")}</button>
    <button type="button" class="lightbox-arrow lightbox-arrow--next" aria-label="Foto siguiente">${icono("M9 5l7 7-7 7")}</button>
    <div class="lightbox-stage"><img alt="" draggable="false"></div>
    <div class="lightbox-thumbs"></div>`;
  document.body.appendChild(el);

  const img = el.querySelector(".lightbox-stage img");
  const count = el.querySelector(".lightbox-count");
  const btnCerrar = el.querySelector(".lightbox-close");
  const prev = el.querySelector(".lightbox-arrow--prev");
  const next = el.querySelector(".lightbox-arrow--next");
  const strip = el.querySelector(".lightbox-thumbs");
  let fotos = [], nombre = "", i = 0, alCambiar = null, previo = null, thumbs = [];

  function mostrar(k) {
    const n = fotos.length;
    i = Math.max(0, Math.min(n - 1, k));
    const src = fotos[i];
    if (img.getAttribute("src") !== src) {
      img.classList.add("is-changing");
      img.onload = img.onerror = () => img.classList.remove("is-changing");
      img.src = src;
    }
    img.alt = `${nombre} — foto ${i + 1} de ${n}`;
    count.textContent = `${i + 1} / ${n}`;
    prev.setAttribute("aria-disabled", String(i === 0));
    next.setAttribute("aria-disabled", String(i === n - 1));
    thumbs.forEach((t, j) => j === i ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current"));
    if (thumbs[i]) {
      const r = thumbs[i].getBoundingClientRect(), sr = strip.getBoundingClientRect();
      if (r.left < sr.left) strip.scrollBy({ left: r.left - sr.left - 8 });
      else if (r.right > sr.right) strip.scrollBy({ left: r.right - sr.right + 8 });
    }
    if (alCambiar) alCambiar(i);   // mantiene el carrusel sincronizado
  }
  function mover(d) { if (fotos.length > 1) mostrar(i + d); }

  function abrir(opc) {
    fotos = opc.fotos; nombre = opc.nombre; alCambiar = opc.alCambiar;
    const multi = fotos.length > 1;
    el.setAttribute("aria-label", `Fotografías de ${nombre}`);
    el.classList.toggle("is-single", !multi);
    strip.innerHTML = multi
      ? fotos.map((src, j) => `<button type="button" class="lightbox-thumb" aria-label="Ver foto ${j + 1} de ${fotos.length}"><img src="${src}" alt="" draggable="false"></button>`).join("")
      : "";
    thumbs = Array.from(strip.querySelectorAll(".lightbox-thumb"));
    thumbs.forEach((t, j) => t.addEventListener("click", () => mostrar(j)));
    previo = document.activeElement;
    el.hidden = false;
    document.documentElement.classList.add("lightbox-open");
    mostrar(opc.indice || 0);
    btnCerrar.focus({ preventScroll: true });
  }
  function cerrar() {
    if (el.hidden) return;
    el.hidden = true;
    document.documentElement.classList.remove("lightbox-open");
    if (previo && previo.focus && document.contains(previo)) previo.focus({ preventScroll: true });
  }

  btnCerrar.addEventListener("click", cerrar);
  prev.addEventListener("click", () => mover(-1));
  next.addEventListener("click", () => mover(1));

  // Clic fuera de la fotografía (fondo, márgenes) cierra; sobre la foto o los botones, no.
  el.addEventListener("click", e => {
    if (e.target.closest("button")) return;
    if (e.target === img && img.naturalWidth) {
      const r = img.getBoundingClientRect();
      const esc = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const w = img.naturalWidth * esc, h = img.naturalHeight * esc;
      const l = r.left + (r.width - w) / 2, t = r.top + (r.height - h) / 2;
      if (e.clientX >= l && e.clientX <= l + w && e.clientY >= t && e.clientY <= t + h) return;
    }
    cerrar();
  });

  // Deslizar con el dedo para pasar de foto
  let x0 = null, y0 = null;
  el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = y0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) mover(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Teclado: Esc cierra, ← → cambian de foto, Tab queda dentro del visor
  document.addEventListener("keydown", e => {
    if (el.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); cerrar(); return; }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)) {
      e.preventDefault(); mover(e.key === "ArrowRight" ? 1 : -1); return;
    }
    if (e.key === "Tab") {
      const f = Array.from(el.querySelectorAll("button")).filter(b => b.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
      else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  return { abrir };
}

/* Flechas ← / → del teclado: cambian la foto SOLO de la galería con la que se está
   interactuando (la que tiene el foco o, si no, la que tiene el puntero encima).
   Se ignora en campos de texto, selectores, buscador abierto y con teclas modificadoras. */
(function () {
  var USA_FLECHAS = 'input, textarea, select, option, [contenteditable=""], [contenteditable="true"],' +
    '[role="listbox"], [role="menu"], [role="menubar"], [role="slider"], [role="spinbutton"],' +
    '[role="combobox"], [role="tablist"], [role="radiogroup"], [role="grid"], [role="tree"], [aria-modal="true"]';

  document.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    if (document.documentElement.classList.contains("search-open")) return;
    var t = e.target;
    if (t && t.nodeType === 1 && (t.isContentEditable || t.closest(USA_FLECHAS))) return;
    var foco = document.activeElement;
    var c = CARRUSELES.find(function (x) { return x.wrap.contains(foco); }) ||
            CARRUSELES.find(function (x) { return x.hover; });
    if (!c) return;
    e.preventDefault();
    c.mover(e.key === "ArrowRight" ? 1 : -1);
  });
})();

function renderSection(titulo, items) {
  if (!items || !items.length) return "";
  return `
    <div class="ficha-features">
      <h3>${titulo}</h3>
      <ul>${items.map(renderListItem).join("")}</ul>
    </div>`;
}

function initFichaPage() {
  const root = document.getElementById("ficha-root");
  if (!root) return;

  const id = getQueryParam("id");
  const item = ITEMS.find(i => i.id === id);

  if (!item) {
    root.innerHTML = `<div class="container"><p class="empty-state">No encontramos ese elemento. <a href="index.html">Volver al catálogo</a>.</p></div>`;
    return;
  }

  document.title = `${item.nombre} — ${SITE_INFO.nombreMarca}`;

  renderGallery(item);

  document.getElementById("ficha-tag").textContent = categoryLabel(item.categoria);
  document.getElementById("ficha-etiquetas").innerHTML =
    (item.etiquetas || []).map(e => `<span class="ficha-tag ficha-tag--badge">${e}</span>`).join("");
  document.getElementById("ficha-title").textContent = item.nombre;

  const subtitleEl = document.getElementById("ficha-subtitle");
  subtitleEl.textContent = item.tipo || "";
  subtitleEl.style.display = item.tipo ? "" : "none";

  const locEl = document.getElementById("ficha-location");
  locEl.textContent = item.ubicacion ? `Ubicación: ${item.ubicacion}` : "";
  locEl.style.display = item.ubicacion ? "" : "none";

  const descEl = document.getElementById("ficha-desc");
  descEl.textContent = item.descripcionCompleta || "";
  descEl.style.display = item.descripcionCompleta ? "" : "none";

  document.getElementById("ficha-sections").innerHTML =
    (item.secciones || []).map(s => renderSection(s.titulo, s.items)).join("");

  document.getElementById("contact-price").textContent = item.precio || "Consultar";
  document.getElementById("contact-whatsapp").href = buildWhatsappUrl(
    SITE_INFO.whatsappNumero,
    `Hola! Quería consultar por "${item.nombre}"`
  );

  let detailsHtml = "";
  if (SITE_INFO.ubicacion) detailsHtml += `<div class="contact-detail"><strong>Ubicación:</strong> ${SITE_INFO.ubicacion}</div>`;
  if (SITE_INFO.horario) detailsHtml += `<div class="contact-detail"><strong>Horario:</strong> ${SITE_INFO.horario}</div>`;
  document.getElementById("contact-details").innerHTML = detailsHtml;

  let socialHtml = "";
  if (SITE_INFO.instagram) socialHtml += `<a href="${SITE_INFO.instagram}" target="_blank" rel="noopener">Instagram</a>`;
  if (SITE_INFO.facebook) socialHtml += `<a href="${SITE_INFO.facebook}" target="_blank" rel="noopener">Facebook</a>`;
  document.getElementById("social-links").innerHTML = socialHtml;
}

document.addEventListener("DOMContentLoaded", () => {
  applySiteInfo();
  initIndexPage();
  initFichaPage();
});

/* ---------------- Desplazamiento con flechas ↑ / ↓ ----------------
   Equivale a la rueda del mouse: no cambia de sección ni activa botones.
   Se ignora dentro de campos de texto, selectores y controles que usan
   las flechas, con el buscador abierto y con teclas modificadoras. */
(function () {
  var TAP = 56;        // px por pulsación
  var SPEED = 900;     // px/s al mantener la tecla
  var dir = 0, raf = 0, last = 0;
  var USA_FLECHAS = 'input, textarea, select, option, [contenteditable=""], [contenteditable="true"],' +
    '[role="listbox"], [role="menu"], [role="menubar"], [role="slider"], [role="spinbutton"],' +
    '[role="combobox"], [role="tablist"], [role="radiogroup"], [role="grid"], [role="tree"], [aria-modal="true"]';

  function bloqueado(e) {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return true;
    if (document.documentElement.classList.contains("search-open")) return true;
    var t = e.target;
    if (t && t.nodeType === 1 && (t.isContentEditable || t.closest(USA_FLECHAS))) return true;
    return false;
  }
  function mover(px, instantaneo) {
    try {
      window.scrollBy({ top: px, left: 0, behavior: instantaneo ? "instant" : "auto" });
    } catch (err) { window.scrollBy(0, px); }
  }
  function paso(t) {
    if (!dir) { raf = 0; return; }
    var dt = Math.min(t - last, 50);
    last = t;
    mover(dir * SPEED * dt / 1000, true);
    raf = requestAnimationFrame(paso);
  }
  function parar() { dir = 0; }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    if (bloqueado(e)) return;
    e.preventDefault();
    var d = e.key === "ArrowDown" ? 1 : -1;
    if (!e.repeat) { mover(d * TAP, false); return; }   // pulsación simple
    dir = d;                                            // tecla mantenida: avance continuo
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(paso); }
  });
  document.addEventListener("keyup", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") parar();
  });
  window.addEventListener("blur", parar);
})();
