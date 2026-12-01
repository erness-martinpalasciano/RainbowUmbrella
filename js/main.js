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

function renderGallery(item) {
  const galleryWrap = document.getElementById("ficha-gallery");
  const mainImg = document.getElementById("gallery-main-img");
  const thumbsWrap = document.getElementById("gallery-thumbs");
  if (!galleryWrap || !mainImg || !thumbsWrap) return;

  const galeria = (item.galeria && item.galeria.length)
    ? item.galeria
    : (item.imagenPrincipal ? [item.imagenPrincipal] : []);

  if (galeria.length === 0) { showGalleryPending(galleryWrap); return; }

  mainImg.onerror = () => showGalleryPending(galleryWrap);
  mainImg.src = galeria[0];
  mainImg.alt = item.nombre;

  // Una sola foto: se muestra completa, sin miniaturas repetidas
  if (galeria.length === 1) { galleryWrap.classList.add("is-single"); return; }

  thumbsWrap.innerHTML = galeria.slice(0, 4).map(src =>
    `<div><img src="${src}" alt="${item.nombre}" loading="lazy"></div>`
  ).join("");

  thumbsWrap.querySelectorAll("img").forEach(img => {
    img.addEventListener("error", () => img.parentElement.remove());
    img.addEventListener("click", () => { mainImg.src = img.src; });
  });
}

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
