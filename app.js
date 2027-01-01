import { mountKalaGallery3D } from "./gallery3d.js";
import { mountMuralStudio } from "./muralStudio.js";

const SHOPIFY_ORIGIN = "https://01eewh-be.myshopify.com";

const CUSTOM_PRODUCT = {
  id: "lamina-personalizada",
  title: "Mi obra personalizada",
  variants: [
    { id: "62493891723598", label: "30×40 cm · Lámina mate", price: 32.9 },
    { id: "62493891756366", label: "50×70 cm · Lámina mate", price: 42.9 },
    { id: "62493891789134", label: "30×40 cm · Con marco negro", price: 44.9 },
    { id: "62493891821902", label: "50×70 cm · Con marco negro", price: 58.9 },
  ],
};

const PRODUCTS = [
  {
    id: "arcos-en-calma",
    title: "Arcos en Calma",
    fullTitle: "Lámina Minimalista — Arcos en Calma",
    framed: false,
    formatLabel: "Lámina sin marco · Papel artístico mate 200 g/m²",
    description:
      "Composición arquitectónica en arena, piedra y terracota con luna creciente en carbón. Impresa sobre papel mate sin reflejos para estancias luminosas.",
    artworkImage: "./assets/arcos-artwork.webp",
    studioImage: "./assets/kala-studio-arcos.webp",
    variants: [
      { id: "61943685120334", label: "30×40 cm", price: 25.99 },
      { id: "61943685153102", label: "50×70 cm", price: 39.99 },
    ],
  },
  {
    id: "lamina-silencio",
    title: "Lámina Silencio",
    fullTitle: "Lámina Silencio — Cuadro Enmarcado",
    framed: true,
    formatLabel: "Cuadro enmarcado negro mate · Listo para colgar",
    description:
      "Línea continua en carbón sobre volúmenes arena suaves, montada en marco de madera negro mate con frontal protector antirreflejo.",
    artworkImage: "./assets/silencio-artwork.webp",
    studioImage: "./assets/kala-studio-silencio.webp",
    variants: [
      { id: "61944194335054", label: "30×40 cm", price: 25.8 },
      { id: "61944194367822", label: "50×70 cm", price: 39.99 },
    ],
  },
  {
    id: "forma-organica",
    title: "Forma Orgánica",
    fullTitle: "Lámina Minimalista — Forma Orgánica",
    framed: false,
    formatLabel: "Lámina sin marco · Papel artístico mate 200 g/m²",
    description:
      "Dos volúmenes serenos en arena y verde oliva unidos por un trazo fino en carbón. Funciona en solitario o en díptico junto a Arcos en Calma.",
    artworkImage: "./assets/organica-artwork.webp",
    studioImage: "./assets/kala-studio-organica.webp",
    variants: [
      { id: "61944371937614", label: "30×40 cm", price: 26.0 },
      { id: "61944371970382", label: "50×70 cm", price: 39.0 },
    ],
  },
];

const formatEur = (value) => `${value.toFixed(2).replace(".", ",")} €`;

const selectedVariantByProduct = Object.fromEntries(PRODUCTS.map((p) => [p.id, 1]));
const cart = [];

// Estado del comparador de escala en pared
let scalePieceId = "arcos-en-calma";
let scaleVariantIdx = 1; // 50x70 cm por defecto

// Elementos DOM
const stageEl = document.getElementById("gallery-3d-stage");
const canvasEl = document.getElementById("kala-3d-canvas");
const fallbackEl = document.getElementById("stage-fallback");
const stageTitleEl = document.getElementById("stage-title");
const stageMetaEl = document.getElementById("stage-meta");
const flipBtn = document.getElementById("flip-work");
const prevBtn = document.getElementById("prev-work");
const nextBtn = document.getElementById("next-work");
const heroAddActiveBtn = document.getElementById("hero-add-active");
const stageTabs = [...document.querySelectorAll("#stage-tabs .stage-tab")];

const exhibitionEl = document.getElementById("collection-exhibition");

const scaleWallEl = document.querySelector(".scale-wall");
const scaleArtFrameEl = document.getElementById("scale-art-frame");
const scaleArtImgEl = document.getElementById("scale-art-img");
const scaleDimLabelEl = document.getElementById("scale-dim-label");
const furnitureSofaEl = document.getElementById("furniture-sofa");
const furnitureDeskEl = document.getElementById("furniture-desk");
const scaleSelectedNameEl = document.getElementById("scale-selected-name");
const scaleSelectedFormatEl = document.getElementById("scale-selected-format");
const scaleSelectedPriceEl = document.getElementById("scale-selected-price");
const scaleAddBtn = document.getElementById("scale-add-btn");

const orderPreviewImg = document.getElementById("order-preview-img");
const orderHeadingEl = document.getElementById("order-heading");
const orderTermsEl = document.getElementById("order-terms");
const orderDirectCheckout = document.getElementById("order-direct-checkout");
const orderOpenBagBtn = document.getElementById("order-open-bag");
const orderBagCountEl = document.getElementById("order-bag-count");
const navCartLink = document.getElementById("nav-cart-link");
const navCartCountEl = document.getElementById("nav-cart-count");

const cartDrawer = document.getElementById("cart-drawer");
const drawerBackdrop = document.getElementById("drawer-backdrop");
const cartCloseBtn = document.getElementById("cart-close-btn");
const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const checkoutLinkEl = document.getElementById("checkout-link");
const toastEl = document.getElementById("bag-toast");

let toastTimer = 0;
let gallery3d = null;

function showToast(msg) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.hidden = false;
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id) || PRODUCTS[0];
}

function syncHeroMeta(index) {
  const product = PRODUCTS[index] || PRODUCTS[0];
  const minPrice = product.variants[0].price;
  stageTitleEl.textContent = product.title;
  stageMetaEl.textContent = `${product.framed ? "Cuadro enmarcado" : "Lámina mate 200 g/m²"} · Desde ${formatEur(minPrice)}`;
  heroAddActiveBtn.textContent = `Añadir ${product.title} · ${formatEur(minPrice)}`;

  stageTabs.forEach((tab, idx) => {
    tab.setAttribute("aria-selected", idx === index ? "true" : "false");
  });
}

function renderCollection() {
  exhibitionEl.innerHTML = "";
  PRODUCTS.forEach((product, prodIdx) => {
    const varIdx = selectedVariantByProduct[product.id];
    const variant = product.variants[varIdx];

    const article = document.createElement("article");
    article.className = "exhibit-item";
    article.dataset.productId = product.id;

    article.innerHTML = `
      <div class="exhibit-media" data-view="studio">
        <img src="${product.studioImage}" alt="${product.fullTitle} en fotografía de estudio" loading="lazy" />
        <div class="view-toggle-bar" role="group" aria-label="Cambiar vista de ${product.title}">
          <button type="button" class="view-toggle-btn" data-mode="studio" aria-pressed="true">En estudio</button>
          <button type="button" class="view-toggle-btn" data-mode="flat" aria-pressed="false">Obra plana</button>
        </div>
      </div>

      <div class="exhibit-info">
        <div class="exhibit-title-row">
          <h3>${product.title}</h3>
          <strong class="exhibit-price tabular">${formatEur(variant.price)}</strong>
        </div>
        <p class="exhibit-format">${product.formatLabel}</p>
        <p class="exhibit-desc">${product.description}</p>

        <div class="variant-pills" role="group" aria-label="Formato para ${product.title}">
          ${product.variants
            .map(
              (v, vIdx) => `
              <button
                type="button"
                class="variant-pill tabular"
                data-vidx="${vIdx}"
                aria-pressed="${vIdx === varIdx ? "true" : "false"}"
              >
                ${v.label} · ${formatEur(v.price)}
              </button>`
            )
            .join("")}
        </div>

        <div class="exhibit-actions">
          <button type="button" class="ts-button add-piece-btn">
            Añadir a la bolsa · ${formatEur(variant.price)}
          </button>
          <button type="button" class="text-action inspect-3d-btn">
            Ver en 3D
          </button>
        </div>
      </div>
    `;

    // Alternar vista Estudio / Obra plana
    const mediaBox = article.querySelector(".exhibit-media");
    const mediaImg = mediaBox.querySelector("img");
    article.querySelectorAll(".view-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        mediaBox.dataset.view = mode;
        mediaImg.src = mode === "flat" ? product.artworkImage : product.studioImage;
        article.querySelectorAll(".view-toggle-btn").forEach((b) => {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
      });
    });

    // Cambiar medida 30x40 / 50x70
    article.querySelectorAll(".variant-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        const vIdx = Number(pill.dataset.vidx);
        selectedVariantByProduct[product.id] = vIdx;
        const chosen = product.variants[vIdx];
        article.querySelector(".exhibit-price").textContent = formatEur(chosen.price);
        article.querySelector(".add-piece-btn").textContent = `Añadir a la bolsa · ${formatEur(chosen.price)}`;
        article.querySelectorAll(".variant-pill").forEach((p, idx) => {
          p.setAttribute("aria-pressed", idx === vIdx ? "true" : "false");
        });
        scalePieceId = product.id;
        scaleVariantIdx = vIdx;
        syncScaleAndOrder();
      });
    });

    // Añadir a bolsa
    article.querySelector(".add-piece-btn").addEventListener("click", () => {
      const vIdx = selectedVariantByProduct[product.id];
      addToCart(product.id, vIdx);
    });

    // Enfocar en galería 3D arriba
    article.querySelector(".inspect-3d-btn").addEventListener("click", () => {
      if (gallery3d) gallery3d.setActiveIndex(prodIdx);
      document.getElementById("inicio").scrollIntoView({ behavior: "smooth" });
    });

    exhibitionEl.appendChild(article);
  });
}

function syncScaleAndOrder() {
  const product = getProduct(scalePieceId);
  const variant = product.variants[scaleVariantIdx];
  const isSmall = scaleVariantIdx === 0;

  scaleWallEl.dataset.size = isSmall ? "30x40" : "50x70";
  scaleArtFrameEl.dataset.framed = product.framed ? "true" : "false";
  scaleArtImgEl.src = product.artworkImage;
  scaleArtImgEl.alt = `${product.title} en formato ${variant.label}`;
  scaleDimLabelEl.textContent = isSmall ? "30 × 40 cm" : "50 × 70 cm";
  furnitureSofaEl.hidden = isSmall;
  furnitureDeskEl.hidden = !isSmall;

  scaleSelectedNameEl.textContent = `${product.title} · ${variant.label}`;
  scaleSelectedFormatEl.textContent = product.formatLabel;
  scaleSelectedPriceEl.textContent = formatEur(variant.price);
  scaleAddBtn.textContent = `Añadir esta medida a la bolsa · ${formatEur(variant.price)}`;

  document.querySelectorAll("#scale-piece-group .seg-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.piece === scalePieceId ? "true" : "false");
  });
  document.querySelectorAll("#scale-size-group .seg-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", Number(btn.dataset.size) === scaleVariantIdx ? "true" : "false");
  });

  // Sincronizar también el cierre final (`piece-8`)
  orderPreviewImg.src = product.studioImage;
  orderPreviewImg.alt = `${product.title} en fotografía de estudio`;
  orderHeadingEl.textContent = `Lleva ${product.title} a tu pared.`;
  orderTermsEl.innerHTML = `Formato seleccionado: <strong>${variant.label}</strong> · <span class="tabular">${formatEur(variant.price)}</span> · Impresión local en España / UE y entrega estimada en 3–5 días laborables.`;
  orderDirectCheckout.href = `${SHOPIFY_ORIGIN}/cart/${variant.id}:1`;
  orderDirectCheckout.textContent = `Comprar ahora · ${formatEur(variant.price)}`;
}

// --- Bolsa de compra conectada al checkout oficial de Shopify ---
function addItemToCart(itemSpec, { openAfter = true } = {}) {
  const key = itemSpec.customNote ? `${itemSpec.variantId}::${itemSpec.customNote}` : itemSpec.variantId;
  const existing = cart.find((item) => item.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key,
      productId: itemSpec.productId,
      title: itemSpec.title,
      label: itemSpec.label,
      price: itemSpec.price,
      variantId: itemSpec.variantId,
      image: itemSpec.image,
      customNote: itemSpec.customNote || "",
      qty: 1,
    });
  }
  renderCart();
  if (openAfter) {
    openDrawer();
  } else {
    showToast(`${itemSpec.title} (${itemSpec.label}) añadido a tu bolsa`);
  }
}

function addToCart(productId, variantIdx, opts = { openAfter: true }) {
  const product = getProduct(productId);
  const variant = product.variants[variantIdx];
  addItemToCart(
    {
      productId: product.id,
      title: product.title,
      label: variant.label,
      price: variant.price,
      variantId: variant.id,
      image: product.studioImage,
    },
    opts,
  );
}

function updateCartQty(itemKey, delta) {
  const idx = cart.findIndex((i) => i.key === itemKey);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
}

function buildShopifyCheckoutUrl() {
  if (!cart.length) return `${SHOPIFY_ORIGIN}/cart`;
  // Agrupar cantidades si el cliente añade dos diseños personalizados con la misma variante
  const byVariant = new Map();
  const customNotes = [];
  cart.forEach((item) => {
    byVariant.set(item.variantId, (byVariant.get(item.variantId) || 0) + item.qty);
    if (item.customNote) {
      customNotes.push(`${item.qty}x ${item.customNote}`);
    }
  });
  const spec = [...byVariant.entries()].map(([id, qty]) => `${id}:${qty}`).join(",");
  if (!customNotes.length) return `${SHOPIFY_ORIGIN}/cart/${spec}`;
  const note = customNotes.join(" | ").slice(0, 600);
  return `${SHOPIFY_ORIGIN}/cart/${spec}?note=${encodeURIComponent(note)}`;
}

function renderCart() {
  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
  const totalPrice = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  navCartCountEl.textContent = String(totalQty);
  orderBagCountEl.textContent = String(totalQty);
  cartTotalEl.textContent = formatEur(totalPrice);
  checkoutLinkEl.href = buildShopifyCheckoutUrl();

  if (!cart.length) {
    cartItemsEl.innerHTML = `<p class="cart-empty">Tu bolsa está vacía. Selecciona cualquier obra en 30×40 cm o 50×70 cm, o diseña tu propio mural.</p>`;
    checkoutLinkEl.setAttribute("aria-disabled", "true");
    return;
  }

  checkoutLinkEl.removeAttribute("aria-disabled");
  cartItemsEl.innerHTML = "";
  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-line";
    row.innerHTML = `
      <img src="${item.image}" alt="${item.title}" />
      <div class="cart-line-info">
        <strong></strong>
        <span class="cart-line-meta"></span>
        <div class="cart-line-controls">
          <div class="qty-stepper" role="group">
            <button type="button" data-action="dec" aria-label="Quitar uno">−</button>
            <span class="tabular">${item.qty}</span>
            <button type="button" data-action="inc" aria-label="Añadir uno">+</button>
          </div>
          <strong class="tabular">${formatEur(item.price * item.qty)}</strong>
        </div>
      </div>
    `;
    const infoEl = row.querySelector(".cart-line-info");
    infoEl.querySelector("strong").textContent = item.title;
    infoEl.querySelector(".cart-line-meta").textContent = `${item.label} · ${formatEur(item.price)}`;
    if (item.customNote) {
      const noteEl = document.createElement("p");
      noteEl.className = "cart-line-custom";
      noteEl.textContent = item.customNote;
      infoEl.insertBefore(noteEl, infoEl.querySelector(".cart-line-controls"));
    }
    row.querySelector('[data-action="dec"]').addEventListener("click", () => updateCartQty(item.key, -1));
    row.querySelector('[data-action="inc"]').addEventListener("click", () => updateCartQty(item.key, 1));
    cartItemsEl.appendChild(row);
  });
}

function openDrawer() {
  drawerBackdrop.hidden = false;
  cartDrawer.hidden = false;
  requestAnimationFrame(() => {
    drawerBackdrop.classList.add("open");
    cartDrawer.classList.add("open");
  });
  cartCloseBtn.focus({ preventScroll: true });
}

function closeDrawer() {
  drawerBackdrop.classList.remove("open");
  cartDrawer.classList.remove("open");
  window.setTimeout(() => {
    if (!cartDrawer.classList.contains("open")) {
      drawerBackdrop.hidden = true;
      cartDrawer.hidden = true;
    }
  }, 300);
}

// --- Eventos globales ---
document.querySelectorAll("#scale-piece-group .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    scalePieceId = btn.dataset.piece;
    syncScaleAndOrder();
  });
});

document.querySelectorAll("#scale-size-group .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    scaleVariantIdx = Number(btn.dataset.size);
    syncScaleAndOrder();
  });
});

scaleAddBtn.addEventListener("click", () => addToCart(scalePieceId, scaleVariantIdx));

document.getElementById("add-diptych-btn").addEventListener("click", () => {
  addToCart("arcos-en-calma", 1, { openAfter: false });
  addToCart("forma-organica", 1, { openAfter: true });
});

navCartLink.addEventListener("click", (e) => {
  e.preventDefault();
  openDrawer();
});

orderOpenBagBtn.addEventListener("click", openDrawer);
cartCloseBtn.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", closeDrawer);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !cartDrawer.hidden) closeDrawer();
});

heroAddActiveBtn.addEventListener("click", () => {
  const idx = gallery3d ? gallery3d.getActiveIndex() : 0;
  const product = PRODUCTS[idx] || PRODUCTS[0];
  addToCart(product.id, 0);
});

prevBtn.addEventListener("click", () => gallery3d?.prev());
nextBtn.addEventListener("click", () => gallery3d?.next());
flipBtn.addEventListener("click", () => gallery3d?.flipActive());

stageTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    gallery3d?.setActiveIndex(Number(tab.dataset.index));
  });
});

// Inicialización
renderCollection();
syncHeroMeta(0);
syncScaleAndOrder();
renderCart();

mountMuralStudio({
  rootEl: document.getElementById("mural-studio-root"),
  products: PRODUCTS,
  customProduct: CUSTOM_PRODUCT,
  formatEur,
  onAddItem: addItemToCart,
  onToast: showToast,
});

mountKalaGallery3D({
  stageEl,
  canvasEl,
  fallbackEl,
  products: PRODUCTS,
  onActiveChange: (idx) => {
    syncHeroMeta(idx);
    scalePieceId = PRODUCTS[idx].id;
    syncScaleAndOrder();
  },
  onFlipChange: (isBack) => {
    flipBtn.textContent = isBack ? "Ver frente" : "Girar reverso 3D";
  },
}).then((controller) => {
  gallery3d = controller;
});
