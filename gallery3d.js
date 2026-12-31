// Galería 3D interactiva real en WebGL (Three.js) — Kala Estudio
// Combina 3d-product-carousel-hero (arrastrar fondo = cambiar obra; arrastrar obra activa = girar 360°)
// con física de resortes interrumpibles estilo Apple Fluid Interfaces.

const THREE_URL = "https://esm.sh/three@0.170.0";

function createBackCanvasTexture(THREE, piece) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 1024;
  const ctx = c.getContext("2d");

  if (piece.framed) {
    // Trasera de cuadro enmarcado: tablero kraft mate + herraje de cuelgue
    ctx.fillStyle = "#D4C6AE";
    ctx.fillRect(0, 0, c.width, c.height);

    // Marco interior visible por detrás
    ctx.strokeStyle = "#222321";
    ctx.lineWidth = 42;
    ctx.strokeRect(21, 21, c.width - 42, c.height - 42);

    // 4 pestañas metálicas discretas
    ctx.fillStyle = "#1E1F1D";
    const clips = [
      [c.width / 2 - 22, 46, 44, 14],
      [c.width / 2 - 22, c.height - 60, 44, 14],
      [46, c.height / 2 - 22, 14, 44],
      [c.width - 60, c.height / 2 - 22, 14, 44],
    ];
    clips.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));

    // Colgador dentado superior centrado
    ctx.fillStyle = "#3A3B38";
    ctx.fillRect(c.width / 2 - 64, 130, 128, 20);
    ctx.fillStyle = "#1F201E";
    for (let i = -48; i <= 48; i += 16) {
      ctx.beginPath();
      ctx.arc(c.width / 2 + i, 140, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Reverso de papel artístico de algodón mate 200 g/m²
    ctx.fillStyle = "#F4EFE6";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgba(34, 38, 31, 0.08)";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, c.width - 96, c.height - 96);
  }

  // Sello editorial discreto de estudio
  ctx.fillStyle = piece.framed ? "#3B362E" : "#3E4339";
  ctx.textAlign = "center";
  ctx.font = "500 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("KALA ESTUDIO", c.width / 2, 485);

  ctx.font = "400 20px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = piece.framed ? "#4E473D" : "#5E6358";
  ctx.fillText(piece.title.toUpperCase(), c.width / 2, 532);
  ctx.fillText(
    piece.framed ? "CUADRO ENMARCADO · LISTO PARA COLGAR" : "PAPEL ARTÍSTICO MATE 200 g/m² · SIN MARCO",
    c.width / 2,
    572
  );
  ctx.fillText("30×40 CM · 50×70 CM · IMPRESIÓN ESPAÑA / UE", c.width / 2, 610);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export async function mountKalaGallery3D({
  stageEl,
  canvasEl,
  fallbackEl,
  products,
  onActiveChange,
  onFlipChange,
}) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let THREE;
  try {
    THREE = await import(THREE_URL);
  } catch (err) {
    console.warn("Three.js unavailable, using clean static fallback:", err);
    if (fallbackEl) fallbackEl.hidden = false;
    return createFallbackController(products, fallbackEl, onActiveChange, onFlipChange);
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("WebGL unavailable, using clean static fallback:", err);
    if (fallbackEl) fallbackEl.hidden = false;
    return createFallbackController(products, fallbackEl, onActiveChange, onFlipChange);
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.2, 5.25);
  camera.lookAt(0, -0.05, 0);

  // Luz solar de estudio mediterráneo (suave, cálida y con sombra física sobre suelo de piedra)
  const hemi = new THREE.HemisphereLight(0xfffdf8, 0xe2d9ca, 1.65);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff6e8, 1.45);
  sun.position.set(3.2, 4.4, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 16;
  sun.shadow.camera.left = -4.5;
  sun.shadow.camera.right = 4.5;
  sun.shadow.camera.top = 3.5;
  sun.shadow.camera.bottom = -3.5;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xeef2eb, 0.55);
  rim.position.set(-3.8, 1.8, -2.5);
  scene.add(rim);

  // Suelo receptor de sombra suave (mismo plano arquitectónico para las 3 piezas)
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.17, color: 0x26241f });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.32;
  floor.receiveShadow = true;
  scene.add(floor);

  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const pieceGroups = [];
  const hitMeshes = [];

  products.forEach((piece, index) => {
    const slotGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    slotGroup.add(spinGroup);

    const artW = 1.52;
    const artH = 2.13;

    const frontTex = loader.load(piece.artworkImage, () => {
      needsRender = true;
    });
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = maxAniso;

    const backTex = createBackCanvasTexture(THREE, piece);
    backTex.anisotropy = maxAniso;

    if (piece.framed) {
      // Cuadro real enmarcado en madera negro mate con profundidad física (Lámina Silencio)
      const depth = 0.085;
      const border = 0.068;
      const outerW = artW + border * 2;
      const outerH = artH + border * 2;

      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x1d1f1c,
        roughness: 0.62,
        metalness: 0.06,
      });

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(outerW, border, depth), woodMat);
      topBar.position.set(0, artH / 2 + border / 2, 0);
      topBar.castShadow = true;

      const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(outerW, border, depth), woodMat);
      bottomBar.position.set(0, -(artH / 2 + border / 2), 0);
      bottomBar.castShadow = true;

      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(border, artH, depth), woodMat);
      leftBar.position.set(-(artW / 2 + border / 2), 0, 0);
      leftBar.castShadow = true;

      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(border, artH, depth), woodMat);
      rightBar.position.set(artW / 2 + border / 2, 0, 0);
      rightBar.castShadow = true;

      const artPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(artW - 0.14, artH - 0.14),
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.9, metalness: 0.0 })
      );
      artPlane.position.z = depth * 0.12;

      // Paspartú marfil real dentro del marco negro mate
      const matBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.94, metalness: 0.0 })
      );
      matBoard.position.z = depth * 0.06;

      // Frontal protector antirreflejo muy sutil delante de la lámina
      const glassPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(artW, artH),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.05,
          roughness: 0.25,
          reflectivity: 0.3,
          clearcoat: 0.4,
        })
      );
      glassPlane.position.z = depth * 0.34;

      // Trasera física de galería
      const backBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(outerW - 0.01, outerH - 0.01),
        new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.9, metalness: 0.02 })
      );
      backBoard.rotation.y = Math.PI;
      backBoard.position.z = -depth / 2 - 0.002;

      // Núcleo rígido trasero (siempre DETRÁS de matBoard y artPlane)
      const innerCore = new THREE.Mesh(
        new THREE.BoxGeometry(artW + 0.01, artH + 0.01, depth * 0.42),
        new THREE.MeshStandardMaterial({ color: 0x262624, roughness: 0.85 })
      );
      innerCore.position.z = -depth * 0.26;
      innerCore.castShadow = true;

      spinGroup.add(topBar, bottomBar, leftBar, rightBar, innerCore, matBoard, artPlane, glassPlane, backBoard);

      // Caja invisible para raycast preciso
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(outerW, outerH, depth + 0.04),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.userData.index = index;
      spinGroup.add(hitBox);
      hitMeshes.push(hitBox);
    } else {
      // Lámina física sin marco sobre papel de algodón mate 200 g/m² con grosor real y cantos limpios
      const sheetDepth = 0.024;
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xe9e2d4,
        roughness: 0.95,
        metalness: 0.0,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.92,
        metalness: 0.0,
      });
      const backMat = new THREE.MeshStandardMaterial({
        map: backTex,
        roughness: 0.95,
        metalness: 0.0,
      });

      const sheet = new THREE.Mesh(new THREE.BoxGeometry(artW, artH, sheetDepth), [
        edgeMat,
        edgeMat,
        edgeMat,
        edgeMat,
        frontMat,
        backMat,
      ]);
      sheet.castShadow = true;
      sheet.receiveShadow = true;
      sheet.userData.index = index;
      spinGroup.add(sheet);
      hitMeshes.push(sheet);
    }

    slotGroup.position.set((index - 0) * 2.55, 0.05, 0);
    scene.add(slotGroup);
    pieceGroups.push({
      slotGroup,
      spinGroup,
      rotY: 0,
      rotYTarget: 0,
      rotYVel: 0,
      rotX: 0,
      rotXTarget: 0,
      posX: index * 2.55,
      posZ: index === 0 ? 0.35 : -0.95,
      scale: index === 0 ? 1 : 0.78,
    });
  });

  // Estado interactivo del carrusel y física de resorte Apple
  let activeIndex = 0;
  let stageDragPx = 0;
  let stageOffsetCurrent = 0;
  let dragMode = null; // "piece" | "stage" | null
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastTime = 0;
  let velX = 0;
  let moved = false;
  let isVisible = true;
  let needsRender = true;
  let rafId = 0;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(360, Math.floor(rect.height));
    camera.aspect = w / h;
    // Ajustar distancia de cámara en móviles para que la obra quepa con aire
    camera.position.z = w < 520 ? 5.95 : 5.15;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    needsRender = true;
  }

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stageEl);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
      if (isVisible) scheduleTick();
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(stageEl);

  function pickPiece(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  function isShowingBack(idx) {
    const norm = (((pieceGroups[idx].rotYTarget % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    return norm > Math.PI * 0.5 && norm < Math.PI * 1.5;
  }

  function notifyFlip() {
    if (onFlipChange) onFlipChange(isShowingBack(activeIndex));
  }

  function setActiveIndex(nextIdx) {
    const count = products.length;
    activeIndex = ((nextIdx % count) + count) % count;
    if (onActiveChange) onActiveChange(activeIndex);
    notifyFlip();
    needsRender = true;
    scheduleTick();
  }

  function flipActive() {
    const item = pieceGroups[activeIndex];
    const turns = Math.round(item.rotYTarget / Math.PI);
    item.rotYTarget = (turns + 1) * Math.PI;
    item.rotXTarget = 0;
    notifyFlip();
    needsRender = true;
    scheduleTick();
  }

  stageEl.addEventListener("pointerdown", (e) => {
    // No interceptar clics sobre los botones del HUD
    if (e.target.closest(".stage-hud")) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    lastTime = performance.now();
    velX = 0;
    moved = false;

    const hitIdx = pickPiece(e.clientX, e.clientY);
    if (hitIdx === activeIndex) {
      dragMode = "piece";
      pieceGroups[activeIndex].rotYVel = 0;
    } else if (hitIdx >= 0) {
      dragMode = "click-other";
      stageEl.dataset.pendingIndex = String(hitIdx);
    } else {
      dragMode = "stage";
    }
    stageEl.setPointerCapture(e.pointerId);
    scheduleTick();
  });

  stageEl.addEventListener("pointermove", (e) => {
    if (pointerId !== e.pointerId || !dragMode) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastTime);
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(e.clientX - startX) > 6 || Math.abs(e.clientY - startY) > 6) {
      moved = true;
    }

    velX = (dx / dt) * 1000;
    lastX = e.clientX;
    lastY = e.clientY;
    lastTime = now;

    if (dragMode === "piece") {
      const item = pieceGroups[activeIndex];
      item.rotYTarget += dx * 0.0115;
      item.rotY = item.rotYTarget;
      item.rotXTarget = Math.max(-0.26, Math.min(0.26, item.rotXTarget + dy * 0.0045));
      item.rotX = item.rotXTarget;
      notifyFlip();
    } else {
      if (dragMode === "click-other" && moved) {
        dragMode = "stage";
      }
      if (dragMode === "stage") {
        stageDragPx = e.clientX - startX;
      }
    }
    needsRender = true;
    scheduleTick();
  });

  const endPointer = (e) => {
    if (pointerId !== e.pointerId) return;
    const mode = dragMode;
    dragMode = null;
    pointerId = null;

    if (mode === "piece") {
      const item = pieceGroups[activeIndex];
      if (!moved) {
        flipActive();
      } else {
        // Proyección suave de inercia en rotación 360°
        const projected = item.rotYTarget + (velX / 1000) * 0.55;
        item.rotYTarget = projected;
        item.rotXTarget = 0;
        notifyFlip();
      }
    } else if (mode === "click-other" && !moved) {
      const target = Number(stageEl.dataset.pendingIndex);
      if (!Number.isNaN(target)) setActiveIndex(target);
    } else if (mode === "stage") {
      // Proyección exponencial estilo Apple para decidir el salto de carrusel
      const projectedPx = stageDragPx + (velX / 1000) * 170;
      stageDragPx = 0;
      if (projectedPx < -65) {
        setActiveIndex(activeIndex + 1);
      } else if (projectedPx > 65) {
        setActiveIndex(activeIndex - 1);
      }
    }
    needsRender = true;
    scheduleTick();
  };

  stageEl.addEventListener("pointerup", endPointer);
  stageEl.addEventListener("pointercancel", endPointer);

  stageEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveIndex(activeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveIndex(activeIndex - 1);
    } else if (e.key === " " || e.key === "Enter") {
      if (e.target === stageEl) {
        e.preventDefault();
        flipActive();
      }
    }
  });

  let prevFrameTime = performance.now();

  function tick(now) {
    rafId = 0;
    if (!isVisible) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - prevFrameTime) / 1000));
    prevFrameTime = now;

    const lerpRate = prefersReducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);
    const stageTarget = (stageDragPx / Math.max(280, stageEl.clientWidth)) * 2.4;
    stageOffsetCurrent += (stageTarget - stageOffsetCurrent) * lerpRate;

    let stillMoving = dragMode !== null || Math.abs(stageTarget - stageOffsetCurrent) > 0.001;
    const count = products.length;
    const spread = stageEl.clientWidth < 520 ? 2.18 : 2.52;

    pieceGroups.forEach((item, idx) => {
      let rel = idx - activeIndex;
      if (rel > 1) rel -= count;
      if (rel < -1) rel += count;

      const targetX = rel * spread + stageOffsetCurrent;
      const targetZ = rel === 0 ? 0.42 : -0.95;
      const targetScale = rel === 0 ? 1.0 : 0.78;
      const slotTilt = rel * -0.26;

      item.posX += (targetX - item.posX) * lerpRate;
      item.posZ += (targetZ - item.posZ) * lerpRate;
      item.scale += (targetScale - item.scale) * lerpRate;

      // Suave flotación respiratoria solo cuando está quieto y sin reduced-motion
      const floatY = prefersReducedMotion ? 0.06 : 0.06 + Math.sin(now * 0.0014 + idx * 1.4) * 0.025;

      item.slotGroup.position.set(item.posX, floatY, item.posZ);
      item.slotGroup.scale.setScalar(item.scale);
      item.slotGroup.rotation.y += (slotTilt - item.slotGroup.rotation.y) * lerpRate;

      if (dragMode !== "piece" || idx !== activeIndex) {
        item.rotY += (item.rotYTarget - item.rotY) * lerpRate;
        item.rotX += (item.rotXTarget - item.rotX) * lerpRate;
      }
      item.spinGroup.rotation.set(item.rotX, item.rotY, 0);

      if (
        Math.abs(targetX - item.posX) > 0.002 ||
        Math.abs(targetZ - item.posZ) > 0.002 ||
        Math.abs(item.rotYTarget - item.rotY) > 0.002 ||
        Math.abs(item.rotXTarget - item.rotX) > 0.002
      ) {
        stillMoving = true;
      }
    });

    renderer.render(scene, camera);
    needsRender = false;

    if (stillMoving || !prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleTick() {
    if (!rafId && isVisible) {
      prevFrameTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  scheduleTick();

  return {
    getActiveIndex: () => activeIndex,
    setActiveIndex,
    next: () => setActiveIndex(activeIndex + 1),
    prev: () => setActiveIndex(activeIndex - 1),
    flipActive,
  };
}

function createFallbackController(products, fallbackEl, onActiveChange, onFlipChange) {
  let activeIndex = 0;
  let flipped = false;
  const img = fallbackEl?.querySelector("img");

  function sync() {
    const p = products[activeIndex];
    if (img) {
      img.src = flipped ? p.studioImage : p.artworkImage;
      img.alt = p.title;
    }
    if (onActiveChange) onActiveChange(activeIndex);
    if (onFlipChange) onFlipChange(flipped);
  }

  return {
    getActiveIndex: () => activeIndex,
    setActiveIndex(nextIdx) {
      activeIndex = ((nextIdx % products.length) + products.length) % products.length;
      flipped = false;
      sync();
    },
    next() {
      this.setActiveIndex(activeIndex + 1);
    },
    prev() {
      this.setActiveIndex(activeIndex - 1);
    },
    flipActive() {
      flipped = !flipped;
      sync();
    },
  };
}
