/**
 * Kala Estudio — Estudio Interactivo «Crea tu propio mural»
 * 1) Compositor de mural (1 a 4 piezas) con colección Kala Estudio + pared/ambiente real en cm
 * 2) Diseñador de obra propia (composiciones minimalistas en papel 200 g/m² o foto subida)
 * Exporta PNG HD (1200×1685) e integra todas las piezas en el checkout real de Shopify.
 */

const WALL_COLORS = [
  { id: "cal", name: "Cal cálida", hex: "#EFEAE0", dark: false },
  { id: "lino", name: "Arena lino", hex: "#E2D8C8", dark: false },
  { id: "salvia", name: "Salvia suave", hex: "#D2DBD0", dark: false },
  { id: "arcilla", name: "Arcilla clara", hex: "#E2CFC2", dark: false },
  { id: "oliva", name: "Oliva galería", hex: "#293025", dark: true },
];

const ROOM_CONTEXTS = [
  { id: "sofa", label: "Sofá (220 cm)", widthCm: 220 },
  { id: "bed", label: "Cabecero (160 cm)", widthCm: 160 },
  { id: "desk", label: "Escritorio (140 cm)", widthCm: 140 },
];

const COMPOSITIONS = [
  { id: "arches", label: "Arcos en calma" },
  { id: "organic", label: "Volúmenes orgánicos" },
  { id: "horizon", label: "Horizonte sereno" },
  { id: "line", label: "Línea continua" },
  { id: "botanical", label: "Botánica minimal" },
];

const PALETTES = [
  { id: "terracota", label: "Terracota & Arena", paper: "#F5EFE6", soft: "#DECBB5", primary: "#B06042", ink: "#242621" },
  { id: "oliva", label: "Oliva & Marfil", paper: "#F4F1E9", soft: "#CFD5C5", primary: "#4A5A45", ink: "#21261F" },
  { id: "carbon", label: "Carbón & Cal", paper: "#F6F3EC", soft: "#DDD7CB", primary: "#8A8276", ink: "#1E1F1D" },
  { id: "ocre", label: "Ocre & Piedra", paper: "#F5EFE3", soft: "#E1CCA8", primary: "#BA8443", ink: "#2D2720" },
  { id: "noche", label: "Arcilla & Noche", paper: "#EFE9E0", soft: "#C8896E", primary: "#2E352B", ink: "#1B1C19" },
];

const PHOTO_FILTERS = [
  { id: "original", label: "Original", css: "none" },
  { id: "warm", label: "Editorial cálido", css: "sepia(0.18) saturate(0.92) contrast(1.04) brightness(1.02)" },
  { id: "bw", label: "Blanco y negro", css: "grayscale(1) contrast(1.1) brightness(1.02)" },
  { id: "muted", label: "Mate galería", css: "saturate(0.75) contrast(0.96) brightness(1.03)" },
];

const PRINT_W = 1200;
const PRINT_H = 1685;

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Renderiza la obra personalizada a alta resolución (1200×1685) sobre un canvas. */
function renderCustomArtwork(canvas, design) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const pal = PALETTES.find((p) => p.id === design.paletteId) || PALETTES[0];

  // Fondo papel artístico mate 200 g/m²
  ctx.save();
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);

  const hasCaption = Boolean(design.caption.trim());
  const padX = Math.round(W * 0.085);
  const padTop = Math.round(H * 0.075);
  const padBottom = hasCaption ? Math.round(H * 0.145) : Math.round(H * 0.075);
  const artW = W - padX * 2;
  const artH = H - padTop - padBottom;

  if (design.source === "photo" && design.photoImg) {
    const img = design.photoImg;
    const filterObj = PHOTO_FILTERS.find((f) => f.id === design.photoFilter) || PHOTO_FILTERS[0];
    ctx.filter = filterObj.css;

    const targetX = design.photoMargin ? padX : 0;
    const targetY = design.photoMargin ? padTop : 0;
    const targetW = design.photoMargin ? artW : W;
    const targetH = design.photoMargin ? artH : hasCaption ? H - padBottom : H;

    ctx.save();
    ctx.beginPath();
    ctx.rect(targetX, targetY, targetW, targetH);
    ctx.clip();

    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = targetW / targetH;
    let drawW = targetW;
    let drawH = targetH;
    let drawX = targetX;
    let drawY = targetY;

    if (imgRatio > boxRatio) {
      drawH = targetH;
      drawW = targetH * imgRatio;
      drawX = targetX - (drawW - targetW) / 2;
    } else {
      drawW = targetW;
      drawH = targetW / imgRatio;
      drawY = targetY - (drawH - targetH) / 2;
    }
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
    ctx.filter = "none";
  } else {
    // Generador minimalista arquitectónico Kala Estudio
    const rng = seededRand(design.seed * 7919 + 31);
    const shiftX = (rng() - 0.5) * artW * 0.1;
    const shiftY = (rng() - 0.5) * artH * 0.06;

    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padTop, artW, artH);
    ctx.clip();

    // Base ligeramente más cálida dentro del área de obra
    ctx.fillStyle = pal.paper;
    ctx.fillRect(padX, padTop, artW, artH);

    if (design.composition === "arches") {
      // Arco posterior amplio en tono suave
      ctx.fillStyle = pal.soft;
      const a1x = padX + artW * 0.14 + shiftX * 0.5;
      const a1w = artW * 0.72;
      const a1Top = padTop + artH * 0.22 + shiftY;
      ctx.beginPath();
      ctx.arc(a1x + a1w / 2, a1Top + a1w / 2, a1w / 2, Math.PI, 0);
      ctx.lineTo(a1x + a1w, padTop + artH);
      ctx.lineTo(a1x, padTop + artH);
      ctx.closePath();
      ctx.fill();

      // Arco principal en pigmento protagonista
      ctx.fillStyle = pal.primary;
      const a2x = padX + artW * 0.28 - shiftX * 0.4;
      const a2w = artW * 0.52;
      const a2Top = padTop + artH * 0.36;
      ctx.beginPath();
      ctx.arc(a2x + a2w / 2, a2Top + a2w / 2, a2w / 2, Math.PI, 0);
      ctx.lineTo(a2x + a2w, padTop + artH);
      ctx.lineTo(a2x, padTop + artH);
      ctx.closePath();
      ctx.fill();

      // Sol / luna sutil en carbón o papel
      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.arc(padX + artW * (0.28 + rng() * 0.44), padTop + artH * 0.16, artW * 0.085, 0, Math.PI * 2);
      ctx.fill();

      // Arco interior luminoso
      ctx.fillStyle = pal.paper;
      const a3w = a2w * 0.46;
      const a3x = a2x + (a2w - a3w) / 2;
      const a3Top = padTop + artH * 0.58;
      ctx.beginPath();
      ctx.arc(a3x + a3w / 2, a3Top + a3w / 2, a3w / 2, Math.PI, 0);
      ctx.lineTo(a3x + a3w, padTop + artH);
      ctx.lineTo(a3x, padTop + artH);
      ctx.closePath();
      ctx.fill();
    } else if (design.composition === "organic") {
      // Dos volúmenes orgánicos suaves estilo piedra de río
      const drawBlob = (cx, cy, rx, ry, rot, fill) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.bezierCurveTo(rx * 1.15, -ry * 0.85, rx * 1.05, ry * 0.85, 0, ry);
        ctx.bezierCurveTo(-rx * 1.1, ry * 0.9, -rx * 0.95, -ry * 0.9, 0, -ry);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawBlob(padX + artW * 0.42 + shiftX, padTop + artH * 0.36, artW * 0.34, artH * 0.22, -0.25 + rng() * 0.4, pal.soft);
      drawBlob(padX + artW * 0.6 - shiftX, padTop + artH * 0.64, artW * 0.33, artH * 0.24, 0.2 - rng() * 0.35, pal.primary);

      // Trazo minimalista en tinta que conecta ambas formas
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = Math.max(4, W * 0.0085);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(padX + artW * 0.22, padTop + artH * 0.78);
      ctx.bezierCurveTo(
        padX + artW * 0.16,
        padTop + artH * 0.44,
        padX + artW * 0.82,
        padTop + artH * 0.5,
        padX + artW * 0.72,
        padTop + artH * 0.18,
      );
      ctx.stroke();
    } else if (design.composition === "horizon") {
      // Cielo superior suave + disco solar + franjas de tierra en calma
      ctx.fillStyle = pal.soft;
      ctx.fillRect(padX, padTop, artW, artH * 0.58);

      ctx.fillStyle = pal.paper;
      ctx.beginPath();
      ctx.arc(padX + artW * (0.5 + (rng() - 0.5) * 0.22), padTop + artH * 0.36, artW * 0.21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.moveTo(padX, padTop + artH * 0.56);
      ctx.quadraticCurveTo(padX + artW * 0.45, padTop + artH * (0.48 + rng() * 0.08), padX + artW, padTop + artH * 0.58);
      ctx.lineTo(padX + artW, padTop + artH);
      ctx.lineTo(padX, padTop + artH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.moveTo(padX, padTop + artH * 0.78);
      ctx.quadraticCurveTo(padX + artW * 0.55, padTop + artH * (0.72 + rng() * 0.06), padX + artW, padTop + artH * 0.8);
      ctx.lineTo(padX + artW, padTop + artH);
      ctx.lineTo(padX, padTop + artH);
      ctx.closePath();
      ctx.fill();
    } else if (design.composition === "line") {
      // Bloques suaves de fondo + gesto arquitectónico de trazo único
      ctx.fillStyle = pal.soft;
      ctx.fillRect(padX + artW * 0.1, padTop + artH * 0.12, artW * 0.56, artH * 0.46);
      ctx.fillStyle = pal.primary;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.arc(padX + artW * 0.66, padTop + artH * 0.64, artW * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = Math.max(5, W * 0.011);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(padX + artW * 0.24, padTop + artH * 0.86);
      ctx.bezierCurveTo(
        padX + artW * 0.2,
        padTop + artH * 0.3,
        padX + artW * 0.78,
        padTop + artH * 0.2,
        padX + artW * 0.68,
        padTop + artH * 0.52,
      );
      ctx.bezierCurveTo(
        padX + artW * 0.58,
        padTop + artH * 0.76,
        padX + artW * 0.34,
        padTop + artH * 0.58,
        padX + artW * (0.72 + (rng() - 0.5) * 0.14),
        padTop + artH * 0.84,
      );
      ctx.stroke();
    } else {
      // Botánica minimalista: campo de color + rama de olivo serena en tinta
      ctx.fillStyle = pal.soft;
      ctx.beginPath();
      ctx.roundRect(padX + artW * 0.08, padTop + artH * 0.08, artW * 0.84, artH * 0.84, artW * 0.42);
      ctx.fill();

      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(padX + artW * 0.5, padTop + artH * 0.66, artW * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Tallo curvo
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = Math.max(4, W * 0.008);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(padX + artW * 0.48, padTop + artH * 0.86);
      ctx.quadraticCurveTo(padX + artW * (0.44 + (rng() - 0.5) * 0.1), padTop + artH * 0.5, padX + artW * 0.56, padTop + artH * 0.16);
      ctx.stroke();

      // Hojas simétricas suaves
      const leaves = [
        [0.48, 0.7, -0.75],
        [0.5, 0.64, 0.68],
        [0.48, 0.54, -0.72],
        [0.51, 0.47, 0.65],
        [0.51, 0.37, -0.66],
        [0.54, 0.31, 0.58],
        [0.55, 0.22, -0.52],
      ];
      ctx.fillStyle = pal.ink;
      leaves.forEach(([lx, ly, ang]) => {
        ctx.save();
        ctx.translate(padX + artW * lx, padTop + artH * ly);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(artW * 0.075, 0, artW * 0.08, artW * 0.028, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  // Textura sutil de papel mate de 200 g/m² (grano fino determinista)
  ctx.save();
  ctx.fillStyle = "rgba(34, 38, 31, 0.022)";
  const grainRng = seededRand(104729);
  const dots = Math.min(900, Math.round((W * H) / 1800));
  for (let i = 0; i < dots; i++) {
    ctx.fillRect(Math.floor(grainRng() * W), Math.floor(grainRng() * H), 2, 2);
  }
  ctx.restore();

  // Dedicatoria / título inferior opcional estilo galería europea
  if (hasCaption) {
    ctx.save();
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = Math.round(W * 0.032);
    ctx.font = `500 ${fontSize}px "Figtree", system-ui, sans-serif`;
    const spaced = design.caption.trim().toUpperCase().split("").join(" ");
    ctx.fillText(spaced, W / 2, H - padBottom * 0.48, W - padX * 2);
    ctx.restore();
  }

  ctx.restore();
}

export function mountMuralStudio({ rootEl, products, customProduct, formatEur, onAddItem, onToast }) {
  if (!rootEl) return;

  // Estado del compositor de mural
  const state = {
    tab: "compose", // "compose" | "create"
    wallId: "cal",
    roomId: "sofa",
    layoutCount: 3, // 1 | 2 | 3 | 4
    selectedSlot: 0,
    slots: [
      { kind: "product", productId: "arcos-en-calma", sizeIdx: 1, framed: false },
      { kind: "product", productId: "lamina-silencio", sizeIdx: 1, framed: true },
      { kind: "product", productId: "forma-organica", sizeIdx: 1, framed: false },
      { kind: "custom", productId: "custom", sizeIdx: 0, framed: true },
    ],
    design: {
      source: "minimal", // "minimal" | "photo"
      composition: "arches",
      paletteId: "terracota",
      seed: 1,
      caption: "KALA ESTUDIO",
      framed: true,
      sizeIdx: 1, // 0 = 30x40, 1 = 50x70
      photoImg: null,
      photoName: "",
      photoFilter: "warm",
      photoMargin: true,
    },
    customDataUrl: "",
  };

  // Canvas oculto a resolución de vista previa (420×590) para render instantáneo y export 1200×1685 bajo demanda
  const previewCanvas = document.createElement("canvas");
  previewCanvas.width = 420;
  previewCanvas.height = 590;

  function refreshCustomPreview() {
    renderCustomArtwork(previewCanvas, state.design);
    state.customDataUrl = previewCanvas.toDataURL("image/png");
  }

  function customVariantFor(sizeIdx, framed) {
    // 0: 30x40 sin marco, 1: 50x70 sin marco, 2: 30x40 con marco, 3: 50x70 con marco
    const idx = (framed ? 2 : 0) + (sizeIdx === 1 ? 1 : 0);
    return customProduct.variants[idx] || customProduct.variants[0];
  }

  function describeCustomDesign(sizeIdx, framed) {
    const v = customVariantFor(sizeIdx, framed);
    if (state.design.source === "photo") {
      const f = PHOTO_FILTERS.find((x) => x.id === state.design.photoFilter)?.label || "Original";
      const cap = state.design.caption.trim() ? ` · Texto: "${state.design.caption.trim()}"` : "";
      return `Foto propia (${state.design.photoName || "imagen subida"}, filtro ${f}, ${state.design.photoMargin ? "con margen" : "completa"}${cap}) · ${v.label} — responde al correo del pedido adjuntando el PNG descargado.`;
    }
    const comp = COMPOSITIONS.find((c) => c.id === state.design.composition)?.label || state.design.composition;
    const pal = PALETTES.find((p) => p.id === state.design.paletteId)?.label || state.design.paletteId;
    const cap = state.design.caption.trim() ? ` · Texto: "${state.design.caption.trim()}"` : "";
    return `Obra propia Kala (${comp} · Paleta ${pal} · Var. #${state.design.seed}${cap}) · ${v.label}`;
  }

  function slotDetails(slot) {
    if (slot.kind === "custom") {
      const variant = customVariantFor(slot.sizeIdx, slot.framed);
      return {
        title: "Mi obra personalizada",
        image: state.customDataUrl,
        framed: slot.framed,
        sizeIdx: slot.sizeIdx,
        widthCm: slot.sizeIdx === 1 ? 50 : 30,
        heightCm: slot.sizeIdx === 1 ? 70 : 40,
        price: variant.price,
        variantId: variant.id,
        label: variant.label,
        isCustom: true,
        customNote: describeCustomDesign(slot.sizeIdx, slot.framed),
      };
    }
    const prod = products.find((p) => p.id === slot.productId) || products[0];
    const variant = prod.variants[slot.sizeIdx] || prod.variants[1];
    return {
      title: prod.title,
      image: prod.artworkImage,
      framed: prod.framed,
      sizeIdx: slot.sizeIdx,
      widthCm: slot.sizeIdx === 1 ? 50 : 30,
      heightCm: slot.sizeIdx === 1 ? 70 : 40,
      price: variant.price,
      variantId: variant.id,
      label: variant.label,
      isCustom: false,
      productId: prod.id,
      studioImage: prod.studioImage,
    };
  }

  function downloadHighResPng() {
    const hiCanvas = document.createElement("canvas");
    hiCanvas.width = PRINT_W;
    hiCanvas.height = PRINT_H;
    renderCustomArtwork(hiCanvas, state.design);
    const link = document.createElement("a");
    const slug = (state.design.caption.trim() || state.design.composition).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    link.download = `kala-estudio-obra-${slug || "personalizada"}-1200x1685.png`;
    link.href = hiCanvas.toDataURL("image/png");
    link.click();
    onToast("Lámina descargada en alta resolución (1200×1685 px)");
  }

  function addFullMuralToCart() {
    const active = state.slots.slice(0, state.layoutCount);
    let includesPhoto = false;
    active.forEach((slot, idx) => {
      const info = slotDetails(slot);
      if (info.isCustom && state.design.source === "photo") includesPhoto = true;
      onAddItem(
        {
          productId: info.isCustom ? `custom-${info.variantId}` : info.productId,
          title: info.title,
          label: info.label,
          price: info.price,
          variantId: info.variantId,
          image: info.isCustom ? info.image : info.studioImage,
          customNote: info.isCustom ? info.customNote : undefined,
        },
        { openAfter: idx === active.length - 1 },
      );
    });
    if (includesPhoto) {
      onToast("Mural añadido · Descarga también tu PNG HD para enviarlo al confirmar el pedido");
    }
  }

  function addCustomPieceToCart() {
    const variant = customVariantFor(state.design.sizeIdx, state.design.framed);
    onAddItem(
      {
        productId: `custom-${variant.id}`,
        title: "Mi obra personalizada",
        label: variant.label,
        price: variant.price,
        variantId: variant.id,
        image: state.customDataUrl,
        customNote: describeCustomDesign(state.design.sizeIdx, state.design.framed),
      },
      { openAfter: true },
    );
  }

  function render() {
    refreshCustomPreview();

    const wall = WALL_COLORS.find((w) => w.id === state.wallId) || WALL_COLORS[0];
    const room = ROOM_CONTEXTS.find((r) => r.id === state.roomId) || ROOM_CONTEXTS[0];
    const activeSlots = state.slots.slice(0, state.layoutCount);
    if (state.selectedSlot >= state.layoutCount) state.selectedSlot = 0;

    const detailsList = activeSlots.map(slotDetails);
    const gapCm = 6;
    const totalWidthCm =
      state.layoutCount === 4
        ? Math.max(detailsList[0].widthCm + detailsList[1].widthCm, detailsList[2].widthCm + detailsList[3].widthCm) + gapCm
        : detailsList.reduce((sum, d) => sum + d.widthCm, 0) + gapCm * Math.max(0, state.layoutCount - 1);
    const totalPrice = detailsList.reduce((sum, d) => sum + d.price, 0);

    const curSlot = state.slots[state.selectedSlot];
    const curCustomVar = customVariantFor(state.design.sizeIdx, state.design.framed);

    rootEl.innerHTML = `
      <div class="mural-layout">
        <!-- Pared interactiva en vivo -->
        <div class="mural-stage-col">
          <div
            class="mural-wall"
            data-dark="${wall.dark ? "true" : "false"}"
            data-count="${state.layoutCount}"
            style="--wall-bg: ${wall.hex}"
          >
            <div class="mural-wall-topbar">
              <span class="mural-wall-badge tabular">Ancho mural: ${totalWidthCm} cm · Separación ${gapCm} cm</span>
              <span class="mural-wall-hint">Toca una pieza para editarla</span>
            </div>

            <div class="mural-frames-grid" data-count="${state.layoutCount}">
              ${detailsList
                .map(
                  (d, idx) => `
                  <button
                    type="button"
                    class="mural-slot-btn"
                    data-slot="${idx}"
                    data-size="${d.sizeIdx === 1 ? "50x70" : "30x40"}"
                    data-framed="${d.framed ? "true" : "false"}"
                    aria-pressed="${idx === state.selectedSlot ? "true" : "false"}"
                    aria-label="Pieza ${idx + 1}: ${d.title}, ${d.widthCm}×${d.heightCm} cm"
                  >
                    <span class="mural-frame-shell">
                      <img src="${d.image}" alt="${d.title}" />
                    </span>
                    <span class="mural-slot-tag tabular">${idx + 1}. ${d.widthCm}×${d.heightCm}</span>
                  </button>`,
                )
                .join("")}
            </div>

            <div class="mural-furniture" data-room="${room.id}" aria-hidden="true">
              <div class="mural-furniture-shape">
                <span class="mural-furniture-ruler tabular">${room.label}</span>
              </div>
            </div>
          </div>

          <!-- Barra rápida de ambiente y color de pared bajo el lienzo -->
          <div class="mural-env-bar">
            <div class="mural-swatches" role="group" aria-label="Color de pared">
              <span class="mural-mini-label">Pared</span>
              ${WALL_COLORS.map(
                (w) => `
                <button
                  type="button"
                  class="wall-swatch"
                  data-wall="${w.id}"
                  title="${w.name}"
                  aria-label="Pared ${w.name}"
                  aria-pressed="${w.id === state.wallId ? "true" : "false"}"
                  style="--swatch: ${w.hex}"
                ></button>`,
              ).join("")}
            </div>
            <div class="mural-rooms" role="group" aria-label="Mueble de referencia">
              ${ROOM_CONTEXTS.map(
                (r) => `
                <button
                  type="button"
                  class="mural-pill"
                  data-room="${r.id}"
                  aria-pressed="${r.id === state.roomId ? "true" : "false"}"
                >${r.label.split(" ")[0]}</button>`,
              ).join("")}
            </div>
          </div>
        </div>

        <!-- Panel de control dual: Componer mural | Diseñar mi obra -->
        <div class="mural-controls-col">
          <div class="mural-mode-tabs" role="tablist" aria-label="Modo del estudio de mural">
            <button type="button" class="mural-mode-tab" role="tab" data-tab="compose" aria-selected="${state.tab === "compose"}">
              Componer mural
            </button>
            <button type="button" class="mural-mode-tab" role="tab" data-tab="create" aria-selected="${state.tab === "create"}">
              Diseñar mi obra
            </button>
          </div>

          ${
            state.tab === "compose"
              ? `
            <div class="mural-panel-body">
              <div class="mural-block">
                <span class="control-label">Composición en pared</span>
                <div class="mural-pills-row" role="group" aria-label="Número de piezas del mural">
                  ${[
                    [1, "1 pieza"],
                    [2, "Díptico (2)"],
                    [3, "Tríptico (3)"],
                    [4, "Galería (4)"],
                  ]
                    .map(
                      ([n, label]) => `
                      <button type="button" class="mural-pill" data-layout="${n}" aria-pressed="${state.layoutCount === n}">
                        ${label}
                      </button>`,
                    )
                    .join("")}
                </div>
              </div>

              <div class="mural-block">
                <div class="mural-block-head">
                  <span class="control-label">Editando pieza ${state.selectedSlot + 1} de ${state.layoutCount}</span>
                  ${
                    state.layoutCount > 1
                      ? `<div class="mural-order-btns">
                          <button type="button" class="mural-mini-btn" data-move="-1" ${state.selectedSlot === 0 ? "disabled" : ""} aria-label="Mover a la izquierda">←</button>
                          <button type="button" class="mural-mini-btn" data-move="1" ${state.selectedSlot === state.layoutCount - 1 ? "disabled" : ""} aria-label="Mover a la derecha">→</button>
                        </div>`
                      : ""
                  }
                </div>

                <div class="mural-art-grid" role="group" aria-label="Elegir obra para la pieza ${state.selectedSlot + 1}">
                  ${products
                    .map(
                      (p) => `
                      <button
                        type="button"
                        class="mural-art-option"
                        data-pick-product="${p.id}"
                        aria-pressed="${curSlot.kind === "product" && curSlot.productId === p.id}"
                      >
                        <img src="${p.artworkImage}" alt="${p.title}" />
                        <span>${p.title}</span>
                      </button>`,
                    )
                    .join("")}
                  <button
                    type="button"
                    class="mural-art-option"
                    data-pick-custom="true"
                    aria-pressed="${curSlot.kind === "custom"}"
                  >
                    <img src="${state.customDataUrl}" alt="Mi obra personalizada" />
                    <span>Mi diseño</span>
                  </button>
                </div>
              </div>

              <div class="mural-block">
                <span class="control-label">Medida de la pieza ${state.selectedSlot + 1}</span>
                <div class="mural-pills-row" role="group" aria-label="Medida de la pieza seleccionada">
                  <button type="button" class="mural-pill" data-slot-size="0" aria-pressed="${curSlot.sizeIdx === 0}">30×40 cm</button>
                  <button type="button" class="mural-pill" data-slot-size="1" aria-pressed="${curSlot.sizeIdx === 1}">50×70 cm</button>
                  ${
                    curSlot.kind === "custom"
                      ? `<button type="button" class="mural-pill" data-slot-frame="toggle" aria-pressed="${curSlot.framed}">
                          ${curSlot.framed ? "Con marco negro" : "Sin marco (200 g/m²)"}
                        </button>`
                      : ""
                  }
                </div>
              </div>

              <div class="mural-summary">
                <div class="mural-summary-list">
                  ${detailsList
                    .map(
                      (d, i) => `
                      <div class="mural-summary-row">
                        <span>${i + 1}. ${d.title} · ${d.widthCm}×${d.heightCm} cm</span>
                        <strong class="tabular">${formatEur(d.price)}</strong>
                      </div>`,
                    )
                    .join("")}
                </div>
                <div class="mural-summary-total">
                  <span>Mural completo (${state.layoutCount} ${state.layoutCount === 1 ? "pieza" : "piezas"})</span>
                  <strong class="tabular">${formatEur(totalPrice)}</strong>
                </div>
                <button type="button" class="ts-button mural-cta" id="mural-add-all">
                  Añadir mural completo a la bolsa · ${formatEur(totalPrice)}
                </button>
                <button type="button" class="text-action mural-secondary-link" data-switch-create="true">
                  ¿Quieres incluir una lámina diseñada por ti? Abre el estudio →
                </button>
              </div>
            </div>
          `
              : `
            <div class="mural-panel-body">
              <div class="mural-pills-row" role="group" aria-label="Origen del diseño">
                <button type="button" class="mural-pill" data-source="minimal" aria-pressed="${state.design.source === "minimal"}">
                  Estudio minimalista
                </button>
                <button type="button" class="mural-pill" data-source="photo" aria-pressed="${state.design.source === "photo"}">
                  Subir mi foto
                </button>
              </div>

              ${
                state.design.source === "minimal"
                  ? `
                <div class="mural-block">
                  <div class="mural-block-head">
                    <span class="control-label">Composición</span>
                    <button type="button" class="mural-mini-btn" id="mural-shuffle-seed">Otra variación ↻</button>
                  </div>
                  <div class="mural-pills-row">
                    ${COMPOSITIONS.map(
                      (c) => `
                      <button type="button" class="mural-pill" data-comp="${c.id}" aria-pressed="${state.design.composition === c.id}">
                        ${c.label}
                      </button>`,
                    ).join("")}
                  </div>
                </div>

                <div class="mural-block">
                  <span class="control-label">Paleta de pigmentos</span>
                  <div class="mural-palettes-row">
                    ${PALETTES.map(
                      (pal) => `
                      <button type="button" class="palette-chip" data-pal="${pal.id}" aria-pressed="${state.design.paletteId === pal.id}">
                        <span class="palette-dots" aria-hidden="true">
                          <i style="background:${pal.paper}"></i>
                          <i style="background:${pal.soft}"></i>
                          <i style="background:${pal.primary}"></i>
                          <i style="background:${pal.ink}"></i>
                        </span>
                        <span>${pal.label}</span>
                      </button>`,
                    ).join("")}
                  </div>
                </div>
              `
                  : `
                <div class="mural-block">
                  <span class="control-label">Tu fotografía o ilustración</span>
                  <label class="mural-upload-box">
                    <input type="file" id="mural-photo-input" accept="image/*" />
                    <strong>${state.design.photoName ? `Cargada: ${state.design.photoName}` : "Elegir foto desde tu móvil u ordenador"}</strong>
                    <span>Se procesa en tu dispositivo · Formato vertical 30×40 o 50×70 cm</span>
                  </label>
                </div>

                <div class="mural-block">
                  <span class="control-label">Tratamiento de galería</span>
                  <div class="mural-pills-row">
                    ${PHOTO_FILTERS.map(
                      (f) => `
                      <button type="button" class="mural-pill" data-filter="${f.id}" aria-pressed="${state.design.photoFilter === f.id}">
                        ${f.label}
                      </button>`,
                    ).join("")}
                    <button type="button" class="mural-pill" id="mural-photo-margin" aria-pressed="${state.design.photoMargin}">
                      ${state.design.photoMargin ? "Con margen blanco" : "Imagen completa"}
                    </button>
                  </div>
                </div>
              `
              }

              <div class="mural-block">
                <label class="control-label" for="mural-caption-input">Título o dedicatoria inferior (opcional)</label>
                <input
                  id="mural-caption-input"
                  class="mural-text-input"
                  type="text"
                  maxlength="32"
                  placeholder="Ej.: MADRID · 2027 o dejar vacío"
                  value="${state.design.caption.replace(/"/g, "&quot;")}"
                />
              </div>

              <div class="mural-block">
                <span class="control-label">Formato y acabado de tu obra</span>
                <div class="mural-pills-row">
                  <button type="button" class="mural-pill" data-custom-size="0" aria-pressed="${state.design.sizeIdx === 0}">30×40 cm</button>
                  <button type="button" class="mural-pill" data-custom-size="1" aria-pressed="${state.design.sizeIdx === 1}">50×70 cm</button>
                  <button type="button" class="mural-pill" data-custom-frame="false" aria-pressed="${!state.design.framed}">Lámina mate</button>
                  <button type="button" class="mural-pill" data-custom-frame="true" aria-pressed="${state.design.framed}">Marco negro</button>
                </div>
              </div>

              <div class="mural-summary">
                <div class="mural-summary-total">
                  <span>Mi obra personalizada · ${curCustomVar.label}</span>
                  <strong class="tabular">${formatEur(curCustomVar.price)}</strong>
                </div>
                <button type="button" class="ts-button mural-cta" id="mural-add-custom">
                  Añadir mi obra a la bolsa · ${formatEur(curCustomVar.price)}
                </button>
                <div class="mural-custom-secondary">
                  <button type="button" class="mural-pill" id="mural-put-in-slot">
                    Colocar en pieza ${state.selectedSlot + 1} del mural
                  </button>
                  <button type="button" class="mural-pill" id="mural-download-hd">
                    Descargar PNG HD
                  </button>
                </div>
              </div>
            </div>
          `
          }
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    rootEl.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSlot = Number(btn.dataset.slot);
        render();
      });
    });

    rootEl.querySelectorAll("[data-wall]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.wallId = btn.dataset.wall;
        render();
      });
    });

    rootEl.querySelectorAll("[data-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.roomId = btn.dataset.room;
        render();
      });
    });

    rootEl.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        if (state.tab === "create" && state.slots[state.selectedSlot].kind !== "custom") {
          // Colocar vista previa en el hueco seleccionado o último hueco para que el cambio se vea en vivo en la pared
          state.slots[state.selectedSlot] = {
            kind: "custom",
            productId: "custom",
            sizeIdx: state.design.sizeIdx,
            framed: state.design.framed,
          };
        }
        render();
      });
    });

    rootEl.querySelector("[data-switch-create]")?.addEventListener("click", () => {
      state.tab = "create";
      state.slots[state.selectedSlot] = {
        kind: "custom",
        productId: "custom",
        sizeIdx: state.design.sizeIdx,
        framed: state.design.framed,
      };
      render();
    });

    rootEl.querySelectorAll("[data-layout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.layoutCount = Number(btn.dataset.layout);
        if (state.selectedSlot >= state.layoutCount) state.selectedSlot = 0;
        render();
      });
    });

    rootEl.querySelectorAll("[data-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = Number(btn.dataset.move);
        const nextIdx = state.selectedSlot + delta;
        if (nextIdx < 0 || nextIdx >= state.layoutCount) return;
        const tmp = state.slots[state.selectedSlot];
        state.slots[state.selectedSlot] = state.slots[nextIdx];
        state.slots[nextIdx] = tmp;
        state.selectedSlot = nextIdx;
        render();
      });
    });

    rootEl.querySelectorAll("[data-pick-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prodId = btn.dataset.pickProduct;
        const prod = products.find((p) => p.id === prodId) || products[0];
        state.slots[state.selectedSlot] = {
          kind: "product",
          productId: prod.id,
          sizeIdx: state.slots[state.selectedSlot].sizeIdx,
          framed: prod.framed,
        };
        render();
      });
    });

    rootEl.querySelector("[data-pick-custom]")?.addEventListener("click", () => {
      state.slots[state.selectedSlot] = {
        kind: "custom",
        productId: "custom",
        sizeIdx: state.design.sizeIdx,
        framed: state.design.framed,
      };
      render();
    });

    rootEl.querySelectorAll("[data-slot-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sizeIdx = Number(btn.dataset.slotSize);
        state.slots[state.selectedSlot].sizeIdx = sizeIdx;
        if (state.slots[state.selectedSlot].kind === "custom") state.design.sizeIdx = sizeIdx;
        render();
      });
    });

    rootEl.querySelector("[data-slot-frame]")?.addEventListener("click", () => {
      const next = !state.slots[state.selectedSlot].framed;
      state.slots[state.selectedSlot].framed = next;
      state.design.framed = next;
      render();
    });

    rootEl.querySelector("#mural-add-all")?.addEventListener("click", addFullMuralToCart);

    // Eventos del diseñador de obra propia
    rootEl.querySelectorAll("[data-source]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.source = btn.dataset.source;
        render();
      });
    });

    rootEl.querySelectorAll("[data-comp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.composition = btn.dataset.comp;
        render();
      });
    });

    rootEl.querySelector("#mural-shuffle-seed")?.addEventListener("click", () => {
      state.design.seed = (state.design.seed % 24) + 1;
      render();
    });

    rootEl.querySelectorAll("[data-pal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.paletteId = btn.dataset.pal;
        render();
      });
    });

    rootEl.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.photoFilter = btn.dataset.filter;
        render();
      });
    });

    rootEl.querySelector("#mural-photo-margin")?.addEventListener("click", () => {
      state.design.photoMargin = !state.design.photoMargin;
      render();
    });

    rootEl.querySelector("#mural-photo-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          state.design.photoImg = img;
          state.design.photoName = file.name.slice(0, 28);
          state.design.source = "photo";
          state.slots[state.selectedSlot] = {
            kind: "custom",
            productId: "custom",
            sizeIdx: state.design.sizeIdx,
            framed: state.design.framed,
          };
          render();
          onToast("Foto cargada en la vista previa del mural");
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

    const captionInput = rootEl.querySelector("#mural-caption-input");
    if (captionInput) {
      captionInput.addEventListener("input", () => {
        state.design.caption = captionInput.value;
        refreshCustomPreview();
        rootEl.querySelectorAll('.mural-slot-btn img').forEach((img, idx) => {
          if (state.slots[idx]?.kind === "custom") img.src = state.customDataUrl;
        });
      });
    }

    rootEl.querySelectorAll("[data-custom-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.sizeIdx = Number(btn.dataset.customSize);
        if (state.slots[state.selectedSlot].kind === "custom") {
          state.slots[state.selectedSlot].sizeIdx = state.design.sizeIdx;
        }
        render();
      });
    });

    rootEl.querySelectorAll("[data-custom-frame]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.design.framed = btn.dataset.customFrame === "true";
        if (state.slots[state.selectedSlot].kind === "custom") {
          state.slots[state.selectedSlot].framed = state.design.framed;
        }
        render();
      });
    });

    rootEl.querySelector("#mural-put-in-slot")?.addEventListener("click", () => {
      state.slots[state.selectedSlot] = {
        kind: "custom",
        productId: "custom",
        sizeIdx: state.design.sizeIdx,
        framed: state.design.framed,
      };
      state.tab = "compose";
      render();
      onToast(`Tu diseño colocado en la pieza ${state.selectedSlot + 1} del mural`);
    });

    rootEl.querySelector("#mural-download-hd")?.addEventListener("click", downloadHighResPng);
    rootEl.querySelector("#mural-add-custom")?.addEventListener("click", addCustomPieceToCart);
  }

  render();
}
