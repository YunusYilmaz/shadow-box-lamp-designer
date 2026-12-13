import * as THREE from 'three';

const PRODUCT = {
  basePlate: { w: 150, h: 150, t: 3 },
  cavity: { w: 140, h: 140, depth: 55 },
  led: { diameter: 82, moduleHeight: 8, pirDia: 12, lensDia: 10 },
  plexi: { thickness: 3, height: 50 },
  groove: { width: 3.2, depth: 2 },
  cap: { w: 150, h: 150, t: 3 },
  screwHole: { dia: 3, inset: 8 },
  keyholeSlot: { dia: 7, slotW: 4, slotLen: 10 },
  magnetDia: 10,
  magnetDepth: 1.5,
};

const MAT = {
  basePLA: () => new THREE.MeshPhysicalMaterial({
    color: 0x2a2a4e, roughness: 0.6, metalness: 0.05,
    clearcoat: 0.3, clearcoatRoughness: 0.4,
    emissive: 0x111133, emissiveIntensity: 0.3,
  }),
  capPLA: () => new THREE.MeshPhysicalMaterial({
    color: 0x2a2a4e, roughness: 0.6, metalness: 0.05,
    clearcoat: 0.3, clearcoatRoughness: 0.4,
    emissive: 0x111133, emissiveIntensity: 0.3,
  }),
  plexi: () => new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness: 0.1, metalness: 0,
    transmission: 0.3, thickness: 3, ior: 1.49,
    transparent: true, opacity: 0.85,
    clearcoat: 1, clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
  }),
  plexiClear: () => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.05, metalness: 0,
    transmission: 0.9, thickness: 3, ior: 1.49,
    transparent: true, opacity: 0.15,
    clearcoat: 1, clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  }),
  ledBody: () => new THREE.MeshPhysicalMaterial({
    color: 0xf0f0f0, roughness: 0.3, metalness: 0.05,
    clearcoat: 0.5,
  }),
  ledLens: () => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.1, metalness: 0,
    transmission: 0.8, ior: 1.5, transparent: true, opacity: 0.4,
    emissive: 0xffee88, emissiveIntensity: 0.3,
  }),
  pirSensor: () => new THREE.MeshPhysicalMaterial({
    color: 0xe8e8e8, roughness: 0.2, metalness: 0.1,
    transmission: 0.3, transparent: true, opacity: 0.5,
  }),
  magnetPlate: () => new THREE.MeshStandardMaterial({
    color: 0x888888, roughness: 0.4, metalness: 0.8,
  }),
  usb: () => new THREE.MeshStandardMaterial({
    color: 0x222222, roughness: 0.5, metalness: 0.3,
  }),
  glow: () => new THREE.MeshBasicMaterial({
    color: 0xffee66, transparent: true, opacity: 0.6,
  }),
  dimLine: () => new THREE.LineBasicMaterial({ color: 0x44aaff, linewidth: 1 }),
  dimText: 0x44aaff,
  annotation: () => new THREE.LineBasicMaterial({ color: 0xff6688, linewidth: 1, transparent: true, opacity: 0.7 }),
};

export class ProductAssembly {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'product-assembly';
    this.group.visible = false;
    this._explode = 0;
    this._showDimensions = true;
    this._showSection = false;
    this._lightOn = true;
    this._parts = {};
    this._dimGroup = new THREE.Group();
    this._dimGroup.name = 'dimensions';

    this._buildAll();
    this.group.add(this._dimGroup);
    scene.add(this.group);

    this._clippingPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  }

  _buildAll() {
    this._parts.base = this._buildBasePlate();
    this._parts.led = this._buildLEDModule();
    this._parts.walls = this._buildPlexiWalls();
    this._parts.cap = this._buildFrontCap();
    this._parts.table = this._buildStudioTable();
    this._parts.lights = this._buildStudioLights();

    for (const p of Object.values(this._parts)) {
      if (Array.isArray(p)) p.forEach(m => this.group.add(m));
      else this.group.add(p);
    }

    this._buildDimensions();
  }

  _buildBasePlate() {
    const { basePlate: bp, cavity: cv, led, groove: gr, screwHole: sh, keyholeSlot: ks } = PRODUCT;
    const g = new THREE.Group();
    g.name = 'base-plate';

    const plateShape = new THREE.Shape();
    const r = 4;
    plateShape.moveTo(-bp.w / 2 + r, -bp.h / 2);
    plateShape.lineTo(bp.w / 2 - r, -bp.h / 2);
    plateShape.quadraticCurveTo(bp.w / 2, -bp.h / 2, bp.w / 2, -bp.h / 2 + r);
    plateShape.lineTo(bp.w / 2, bp.h / 2 - r);
    plateShape.quadraticCurveTo(bp.w / 2, bp.h / 2, bp.w / 2 - r, bp.h / 2);
    plateShape.lineTo(-bp.w / 2 + r, bp.h / 2);
    plateShape.quadraticCurveTo(-bp.w / 2, bp.h / 2, -bp.w / 2, bp.h / 2 - r);
    plateShape.lineTo(-bp.w / 2, -bp.h / 2 + r);
    plateShape.quadraticCurveTo(-bp.w / 2, -bp.h / 2, -bp.w / 2 + r, -bp.h / 2);

    const ledHole = new THREE.Path();
    const ledR = led.diameter / 2;
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const x = Math.cos(a) * ledR, y = Math.sin(a) * ledR;
      if (i === 0) ledHole.moveTo(x, y); else ledHole.lineTo(x, y);
    }
    plateShape.holes.push(ledHole);

    const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: bp.t, bevelEnabled: false });
    const plate = new THREE.Mesh(plateGeo, MAT.basePLA());
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0;
    g.add(plate);

    const rimShape = new THREE.Shape();
    const rr = 3;
    const rw = cv.w / 2, rh = cv.h / 2;
    rimShape.moveTo(-rw + rr, -rh);
    rimShape.lineTo(rw - rr, -rh);
    rimShape.quadraticCurveTo(rw, -rh, rw, -rh + rr);
    rimShape.lineTo(rw, rh - rr);
    rimShape.quadraticCurveTo(rw, rh, rw - rr, rh);
    rimShape.lineTo(-rw + rr, rh);
    rimShape.quadraticCurveTo(-rw, rh, -rw, rh - rr);
    rimShape.lineTo(-rw, -rh + rr);
    rimShape.quadraticCurveTo(-rw, -rh, -rw + rr, -rh);

    const innerHole = new THREE.Path();
    const iw = rw - gr.width, ih = rh - gr.width;
    innerHole.moveTo(-iw + rr, -ih);
    innerHole.lineTo(iw - rr, -ih);
    innerHole.quadraticCurveTo(iw, -ih, iw, -ih + rr);
    innerHole.lineTo(iw, ih - rr);
    innerHole.quadraticCurveTo(iw, ih, iw - rr, ih);
    innerHole.lineTo(-iw + rr, ih);
    innerHole.quadraticCurveTo(-iw, ih, -iw, ih - rr);
    innerHole.lineTo(-iw, -ih + rr);
    innerHole.quadraticCurveTo(-iw, -ih, -iw + rr, -ih);
    rimShape.holes.push(innerHole);

    const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: gr.depth, bevelEnabled: false });
    const rim = new THREE.Mesh(rimGeo, MAT.basePLA());
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = bp.t;
    g.add(rim);

    const wallRimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 1.5, bevelEnabled: false });
    const wallRim = new THREE.Mesh(wallRimGeo, MAT.basePLA());
    wallRim.rotation.x = -Math.PI / 2;
    wallRim.position.y = bp.t + cv.depth - 1.5;
    g.add(wallRim);

    const screwPositions = [
      [-bp.w / 2 + sh.inset, -bp.h / 2 + sh.inset],
      [bp.w / 2 - sh.inset, -bp.h / 2 + sh.inset],
      [bp.w / 2 - sh.inset, bp.h / 2 - sh.inset],
      [-bp.w / 2 + sh.inset, bp.h / 2 - sh.inset],
    ];

    screwPositions.forEach(([sx, sz]) => {
      const holeGeo = new THREE.CylinderGeometry(sh.dia / 2, sh.dia / 2, bp.t + 2, 16);
      const hole = new THREE.Mesh(holeGeo, new THREE.MeshBasicMaterial({
        color: 0x050510, transparent: true, opacity: 0.9,
      }));
      hole.position.set(sx, bp.t / 2, sz);
      g.add(hole);
    });

    const khPositions = [[-25, 0], [25, 0]];
    khPositions.forEach(([kx, kz]) => {
      const khGeo = new THREE.CylinderGeometry(ks.dia / 2, ks.dia / 2, 1, 16);
      const kh = new THREE.Mesh(khGeo, new THREE.MeshBasicMaterial({ color: 0x050510 }));
      kh.position.set(kx, 0.5, kz);
      kh.rotation.x = 0;
      g.add(kh);
      const slotGeo = new THREE.BoxGeometry(ks.slotW, 1, ks.slotLen);
      const slot = new THREE.Mesh(slotGeo, new THREE.MeshBasicMaterial({ color: 0x050510 }));
      slot.position.set(kx, 0.5, kz + ks.slotLen / 2);
      g.add(slot);
    });

    return g;
  }

  _buildLEDModule() {
    const { led, basePlate: bp, cavity: cv, cap } = PRODUCT;
    const g = new THREE.Group();
    g.name = 'led-module';

    const capBottom = bp.t + cv.depth;
    const ledY = capBottom;

    const bodyGeo = new THREE.CylinderGeometry(led.diameter / 2, led.diameter / 2, led.moduleHeight, 48);
    const body = new THREE.Mesh(bodyGeo, MAT.ledBody());
    body.position.y = ledY - led.moduleHeight / 2;
    g.add(body);

    const bottomGeo = new THREE.CylinderGeometry(led.diameter / 2, led.diameter / 2 - 1, 1, 48);
    const bottom = new THREE.Mesh(bottomGeo, MAT.ledBody());
    bottom.position.y = ledY - led.moduleHeight - 0.5;
    g.add(bottom);

    const lensGeo = new THREE.SphereGeometry(led.lensDia / 2, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const lens = new THREE.Mesh(lensGeo, MAT.ledLens());
    lens.position.y = ledY - led.moduleHeight - 1;
    g.add(lens);

    const pirGeo = new THREE.SphereGeometry(led.pirDia / 2, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const pir = new THREE.Mesh(pirGeo, MAT.pirSensor());
    pir.position.set(0, ledY - led.moduleHeight - 1, -led.diameter / 2 + led.pirDia);
    g.add(pir);

    const usbGeo = new THREE.BoxGeometry(8, 3, 4);
    const usb = new THREE.Mesh(usbGeo, MAT.usb());
    usb.position.set(led.diameter / 2 - 1, ledY - led.moduleHeight / 2, 0);
    g.add(usb);

    const plateGeo = new THREE.BoxGeometry(30, 0.5, 30);
    const magnetPlate = new THREE.Mesh(plateGeo, MAT.magnetPlate());
    magnetPlate.position.y = ledY - 0.25;
    g.add(magnetPlate);

    const glowGeo = new THREE.SphereGeometry(5, 16, 12);
    const glow = new THREE.Mesh(glowGeo, MAT.glow());
    glow.position.y = ledY - led.moduleHeight - 2;
    glow.name = 'led-glow';
    g.add(glow);

    const pointLight = new THREE.PointLight(0xffee66, 400, 400, 2);
    pointLight.position.y = ledY - led.moduleHeight - 1;
    pointLight.name = 'led-point-light';
    g.add(pointLight);

    return g;
  }

  _buildPlexiWalls() {
    const { cavity: cv, plexi: pl, basePlate: bp, groove: gr } = PRODUCT;
    const walls = new THREE.Group();
    walls.name = 'plexi-walls';

    this._wallConfigs = [
      { name: 'front', pos: [0, 0, -cv.h / 2 + pl.thickness / 2], size: [cv.w, pl.height, pl.thickness], color: 0x4a9eff },
      { name: 'right', pos: [cv.w / 2 - pl.thickness / 2, 0, 0], size: [pl.thickness, pl.height, cv.h - pl.thickness * 2], color: 0xff6b9d },
      { name: 'back', pos: [0, 0, cv.h / 2 - pl.thickness / 2], size: [cv.w, pl.height, pl.thickness], color: 0x4aff9e },
      { name: 'left', pos: [-cv.w / 2 + pl.thickness / 2, 0, 0], size: [pl.thickness, pl.height, cv.h - pl.thickness * 2], color: 0xffd94a },
    ];
    this._wallMeshes = [];

    this._wallConfigs.forEach(wc => {
      const geo = new THREE.BoxGeometry(wc.size[0], wc.size[1], wc.size[2]);

      const mat = new THREE.MeshStandardMaterial({
        color: 0x0a0a0a,
        roughness: 0.1,
        metalness: 0.0,
        transparent: true,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      });

      const wall = new THREE.Mesh(geo, mat);
      wall.position.set(wc.pos[0], bp.t + gr.depth + pl.height / 2, wc.pos[2]);
      wall.name = `plexi-${wc.name}`;
      wall.userData.baseColor = wc.color;
      wall.castShadow = true;
      wall.receiveShadow = true;

      walls.add(wall);
      this._wallMeshes.push(wall);
    });

    return walls;
  }

  updateWallData(profiles, bitmapData) {
    if (!this._wallMeshes || this._wallMeshes.length === 0) return;
    if (!profiles && !bitmapData) return;

    const N = this._wallMeshes.length;
    for (let w = 0; w < N; w++) {
      const wall = this._wallMeshes[w];
      const profile = profiles ? profiles[w] : null;
      const bitmap = bitmapData ? bitmapData.bitmaps[w] : null;

      const { alphaMap, colorMap } = this._createWallTextures(
        profile, bitmap,
        bitmapData?.gridW, bitmapData?.gridH, bitmapData?.maxWallH
      );

      if (wall.material.alphaMap) wall.material.alphaMap.dispose();
      if (wall.material.map) wall.material.map.dispose();

      wall.material.alphaMap = alphaMap;
      wall.material.map = colorMap;
      wall.material.color.set(0xffffff);
      wall.material.needsUpdate = true;
    }

    this._updateShadowProjection(profiles, bitmapData);
  }

  _updateShadowProjection(profiles, bitmapData) {
    if (!this._wallMesh) return;

    const { cavity: cv, plexi: pl } = PRODUCT;
    const a = cv.w / 2;
    const hL = 70;
    const MAG = hL / (hL - pl.height);

    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const extent = a * MAG * 1.5;
    const cx = size / 2, cy = size / 2;
    const scale = size / (extent * 2);

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.55);
    grad.addColorStop(0, '#ffe8b0');
    grad.addColorStop(0.3, '#eedd99');
    grad.addColorStop(0.6, '#aa8844');
    grad.addColorStop(0.85, '#332200');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'destination-out';

    if (bitmapData && bitmapData.bitmaps) {
      const { bitmaps, gridW, gridH, maxWallH } = bitmapData;

      for (let w = 0; w < 4 && w < bitmaps.length; w++) {
        const bitmap = bitmaps[w];
        if (!bitmap) continue;

        for (let si = 0; si < gridW; si++) {
          for (let hi = 0; hi < gridH; hi++) {
            if (bitmap[hi * gridW + si] === 1) {
              const s = si / gridW;
              const h = (hi / gridH) * maxWallH;
              if (h >= hL) continue;
              const mag = hL / (hL - h);
              const wallPos = (s - 0.5) * a * 2;
              const projPos = wallPos * mag;
              const projDist = a * mag;

              let px, py;
              if (w === 0) { px = cx + projPos * scale; py = cy - projDist * scale; }
              else if (w === 1) { px = cx + projDist * scale; py = cy + projPos * scale; }
              else if (w === 2) { px = cx - projPos * scale; py = cy + projDist * scale; }
              else { px = cx - projDist * scale; py = cy - projPos * scale; }

              const cellSize = Math.max(2, Math.ceil(a * 2 / gridW * mag * scale * 1.1));
              const opacity = 0.6 + (h / maxWallH) * 0.4;
              ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
              ctx.fillRect(px - cellSize / 2, py - cellSize / 2, cellSize, cellSize);
            }
          }
        }
      }
    } else if (profiles) {
      for (let w = 0; w < 4 && w < profiles.length; w++) {
        const profile = profiles[w];
        if (!profile) continue;
        const pLen = profile.length;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.beginPath();

        const basePoints = [];
        for (let i = 0; i < pLen; i++) {
          const s = i / (pLen - 1);
          const h = Math.min(profile[i], hL - 1);
          const mag = hL / (hL - h);
          const wallPos = (s - 0.5) * a * 2;
          const projPos = wallPos * mag;
          const projDist = a * mag;

          let px, py;
          if (w === 0) { px = cx + projPos * scale; py = cy - projDist * scale; }
          else if (w === 1) { px = cx + projDist * scale; py = cy + projPos * scale; }
          else if (w === 2) { px = cx - projPos * scale; py = cy + projDist * scale; }
          else { px = cx - projDist * scale; py = cy - projPos * scale; }

          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          basePoints.push({ px, py });
        }

        const baseMag = hL / hL;
        const bDist = a * baseMag;
        const bEdge = a * baseMag;
        if (w === 0) {
          ctx.lineTo(cx - bEdge * scale, cy - bDist * scale);
        } else if (w === 1) {
          ctx.lineTo(cx + bDist * scale, cy - bEdge * scale);
        } else if (w === 2) {
          ctx.lineTo(cx + bEdge * scale, cy + bDist * scale);
        } else {
          ctx.lineTo(cx - bDist * scale, cy + bEdge * scale);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.globalCompositeOperation = 'source-over';

    const boxHalf = a * scale;
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(cx - boxHalf, cy - boxHalf, boxHalf * 2, boxHalf * 2);
    ctx.strokeStyle = '#444466';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - boxHalf, cy - boxHalf, boxHalf * 2, boxHalf * 2);

    const shadowTex = new THREE.CanvasTexture(canvas);
    shadowTex.minFilter = THREE.LinearFilter;

    if (this._wallMesh.material.map) this._wallMesh.material.map.dispose();
    if (this._wallMesh.material.emissiveMap) this._wallMesh.material.emissiveMap.dispose();

    this._wallMesh.material.map = shadowTex;
    this._wallMesh.material.emissive = new THREE.Color(0xffffff);
    this._wallMesh.material.emissiveMap = shadowTex;
    this._wallMesh.material.emissiveIntensity = 1.0;
    this._wallMesh.material.color.set(0xffffff);
    this._wallMesh.material.needsUpdate = true;
  }

  _createWallTextures(profile, bitmap, gridW, gridH, maxWallH) {
    const tw = 1024, th = 256;

    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = tw;
    alphaCanvas.height = th;
    const aCtx = alphaCanvas.getContext('2d');

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = tw;
    colorCanvas.height = th;
    const cCtx = colorCanvas.getContext('2d');

    aCtx.fillStyle = '#ffffff';
    aCtx.fillRect(0, 0, tw, th);
    cCtx.fillStyle = '#0a0a0a';
    cCtx.fillRect(0, 0, tw, th);

    if (bitmap && gridW && gridH) {
      const cellW = tw / gridW;
      const cellH = th / gridH;
      for (let si = 0; si < gridW; si++) {
        for (let hi = 0; hi < gridH; hi++) {
          if (bitmap[hi * gridW + si] === 0) {
            const x = si * cellW;
            const y = (gridH - 1 - hi) * cellH;
            const cw = Math.ceil(cellW);
            const ch = Math.ceil(cellH);
            aCtx.fillStyle = '#000000';
            aCtx.fillRect(x, y, cw, ch);
            cCtx.fillStyle = '#ffcc33';
            cCtx.fillRect(x, y, cw, ch);
          }
        }
      }
    } else if (profile) {
      const pLen = profile.length;
      const mH = maxWallH || 75;

      aCtx.fillStyle = '#000000';
      aCtx.beginPath();
      aCtx.moveTo(0, 0);
      for (let i = 0; i < pLen; i++) {
        const x = (i / (pLen - 1)) * tw;
        const y = th - (profile[i] / mH) * th;
        aCtx.lineTo(x, y);
      }
      aCtx.lineTo(tw, 0);
      aCtx.closePath();
      aCtx.fill();

      cCtx.fillStyle = '#ffcc33';
      cCtx.beginPath();
      cCtx.moveTo(0, 0);
      for (let i = 0; i < pLen; i++) {
        const x = (i / (pLen - 1)) * tw;
        const y = th - (profile[i] / mH) * th;
        cCtx.lineTo(x, y);
      }
      cCtx.lineTo(tw, 0);
      cCtx.closePath();
      cCtx.fill();
    }

    const alphaMap = new THREE.CanvasTexture(alphaCanvas);
    alphaMap.minFilter = THREE.LinearFilter;
    alphaMap.magFilter = THREE.LinearFilter;

    const colorMap = new THREE.CanvasTexture(colorCanvas);
    colorMap.minFilter = THREE.LinearFilter;
    colorMap.magFilter = THREE.LinearFilter;

    return { alphaMap, colorMap };
  }

  _buildFrontCap() {
    const { cap, cavity: cv, groove: gr, basePlate: bp, plexi: pl } = PRODUCT;
    const g = new THREE.Group();
    g.name = 'front-cap';

    const capShape = new THREE.Shape();
    const r = 4;
    capShape.moveTo(-cap.w / 2 + r, -cap.h / 2);
    capShape.lineTo(cap.w / 2 - r, -cap.h / 2);
    capShape.quadraticCurveTo(cap.w / 2, -cap.h / 2, cap.w / 2, -cap.h / 2 + r);
    capShape.lineTo(cap.w / 2, cap.h / 2 - r);
    capShape.quadraticCurveTo(cap.w / 2, cap.h / 2, cap.w / 2 - r, cap.h / 2);
    capShape.lineTo(-cap.w / 2 + r, cap.h / 2);
    capShape.quadraticCurveTo(-cap.w / 2, cap.h / 2, -cap.w / 2, cap.h / 2 - r);
    capShape.lineTo(-cap.w / 2, -cap.h / 2 + r);
    capShape.quadraticCurveTo(-cap.w / 2, -cap.h / 2, -cap.w / 2 + r, -cap.h / 2);

    const windowHole = new THREE.Path();
    const ww = cv.w - 10, wh = cv.h - 10;
    const wr = 3;
    windowHole.moveTo(-ww / 2 + wr, -wh / 2);
    windowHole.lineTo(ww / 2 - wr, -wh / 2);
    windowHole.quadraticCurveTo(ww / 2, -wh / 2, ww / 2, -wh / 2 + wr);
    windowHole.lineTo(ww / 2, wh / 2 - wr);
    windowHole.quadraticCurveTo(ww / 2, wh / 2, ww / 2 - wr, wh / 2);
    windowHole.lineTo(-ww / 2 + wr, wh / 2);
    windowHole.quadraticCurveTo(-ww / 2, wh / 2, -ww / 2, wh / 2 - wr);
    windowHole.lineTo(-ww / 2, -wh / 2 + wr);
    windowHole.quadraticCurveTo(-ww / 2, -wh / 2, -ww / 2 + wr, -wh / 2);
    capShape.holes.push(windowHole);

    const capGeo = new THREE.ExtrudeGeometry(capShape, { depth: cap.t, bevelEnabled: false });
    const capMesh = new THREE.Mesh(capGeo, MAT.capPLA());
    capMesh.rotation.x = -Math.PI / 2;

    const totalH = bp.t + cv.depth;
    capMesh.position.y = totalH;
    g.add(capMesh);

    const grooveShape = new THREE.Shape();
    const gw = cv.w / 2, gh = cv.h / 2;
    grooveShape.moveTo(-gw + r, -gh);
    grooveShape.lineTo(gw - r, -gh);
    grooveShape.quadraticCurveTo(gw, -gh, gw, -gh + r);
    grooveShape.lineTo(gw, gh - r);
    grooveShape.quadraticCurveTo(gw, gh, gw - r, gh);
    grooveShape.lineTo(-gw + r, gh);
    grooveShape.quadraticCurveTo(-gw, gh, -gw, gh - r);
    grooveShape.lineTo(-gw, -gh + r);
    grooveShape.quadraticCurveTo(-gw, -gh, -gw + r, -gh);

    const gInner = new THREE.Path();
    const giw = gw - gr.width, gih = gh - gr.width;
    gInner.moveTo(-giw + r, -gih);
    gInner.lineTo(giw - r, -gih);
    gInner.quadraticCurveTo(giw, -gih, giw, -gih + r);
    gInner.lineTo(giw, gih - r);
    gInner.quadraticCurveTo(giw, gih, giw - r, gih);
    gInner.lineTo(-giw + r, gih);
    gInner.quadraticCurveTo(-giw, gih, -giw, gih - r);
    gInner.lineTo(-giw, -gih + r);
    gInner.quadraticCurveTo(-giw, -gih, -giw + r, -gih);
    grooveShape.holes.push(gInner);

    const capGrooveGeo = new THREE.ExtrudeGeometry(grooveShape, { depth: gr.depth, bevelEnabled: false });
    const capGroove = new THREE.Mesh(capGrooveGeo, MAT.capPLA());
    capGroove.rotation.x = Math.PI / 2;
    capGroove.position.y = totalH;
    g.add(capGroove);

    const snapTabGeo = new THREE.BoxGeometry(8, 2, 1.5);
    const snapMat = MAT.basePLA();
    const tabPositions = [
      [-cap.w / 2 + 20, totalH + cap.t / 2, 0],
      [cap.w / 2 - 20, totalH + cap.t / 2, 0],
      [0, totalH + cap.t / 2, -cap.h / 2 + 20],
      [0, totalH + cap.t / 2, cap.h / 2 - 20],
    ];
    tabPositions.forEach(([tx, ty, tz], i) => {
      const tab = new THREE.Mesh(snapTabGeo, snapMat);
      tab.position.set(tx, ty, tz);
      if (i >= 2) tab.rotation.y = Math.PI / 2;
      g.add(tab);
    });

    return g;
  }

  _buildStudioTable() {
    const g = new THREE.Group();
    g.name = 'studio-wall';

    const wallGeo = new THREE.PlaneGeometry(800, 600);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xd4cbb8, roughness: 0.95, metalness: 0.0,
    });
    this._wallMesh = new THREE.Mesh(wallGeo, wallMat);
    this._wallMesh.rotation.x = -Math.PI / 2;
    this._wallMesh.position.y = -2;
    g.add(this._wallMesh);

    return g;
  }

  _buildStudioLights() {
    const g = new THREE.Group();
    g.name = 'studio-lights';

    const ambient = new THREE.AmbientLight(0x445566, 0.3);
    g.add(ambient);

    const fill = new THREE.DirectionalLight(0x8899aa, 0.4);
    fill.position.set(100, 200, 150);
    g.add(fill);

    return g;
  }

  _buildDimensions() {
    this._dimGroup.clear();

    const { basePlate: bp, cavity: cv, plexi: pl, led, cap, groove: gr } = PRODUCT;
    const totalH = bp.t + cv.depth + cap.t;

    this._addDimLine(
      new THREE.Vector3(-bp.w / 2 - 15, 0, -bp.h / 2),
      new THREE.Vector3(bp.w / 2 + 15, 0, -bp.h / 2),
      `${bp.w}mm`, 'x', -8
    );

    this._addDimLine(
      new THREE.Vector3(-bp.w / 2 - 15, 0, bp.h / 2),
      new THREE.Vector3(-bp.w / 2 - 15, 0, -bp.h / 2),
      `${bp.h}mm`, 'z', -8
    );

    this._addDimLine(
      new THREE.Vector3(bp.w / 2 + 15, 0, 0),
      new THREE.Vector3(bp.w / 2 + 15, totalH, 0),
      `${totalH.toFixed(0)}mm`, 'y', 8
    );

    this._addDimLine(
      new THREE.Vector3(-cv.w / 2, totalH + 8, -cv.h / 2 - 10),
      new THREE.Vector3(cv.w / 2, totalH + 8, -cv.h / 2 - 10),
      `${cv.w}mm cavity`, 'x', 5
    );

    const capBottom = bp.t + cv.depth;
    this._addCircleDim(0, capBottom - led.moduleHeight - 2, 0, led.diameter / 2, `Ø${led.diameter}mm LED`);

    this._addDimLine(
      new THREE.Vector3(bp.w / 2 + 25, bp.t + gr.depth, 0),
      new THREE.Vector3(bp.w / 2 + 25, bp.t + gr.depth + pl.height, 0),
      `${pl.height}mm wall`, 'y', 12
    );
  }

  _addDimLine(start, end, label, axis, offset) {
    const mat = MAT.dimLine();
    const pts = [start, end];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    this._dimGroup.add(new THREE.Line(lineGeo, mat));

    const ext1Start = start.clone();
    const ext1End = start.clone();
    const ext2Start = end.clone();
    const ext2End = end.clone();

    if (axis === 'x') {
      ext1Start.z -= 3; ext1End.z += 3;
      ext2Start.z -= 3; ext2End.z += 3;
    } else if (axis === 'y') {
      ext1Start.x -= 3; ext1End.x += 3;
      ext2Start.x -= 3; ext2End.x += 3;
    } else {
      ext1Start.x -= 3; ext1End.x += 3;
      ext2Start.x -= 3; ext2End.x += 3;
    }

    this._dimGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([ext1Start, ext1End]), mat
    ));
    this._dimGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([ext2Start, ext2End]), mat
    ));

    const mid = start.clone().add(end).multiplyScalar(0.5);
    const sprite = this._makeTextSprite(label, MAT.dimText);
    sprite.position.copy(mid);
    if (axis === 'x') sprite.position.z += offset;
    else if (axis === 'y') sprite.position.x += offset;
    else sprite.position.x += offset;
    this._dimGroup.add(sprite);
  }

  _addCircleDim(cx, cy, cz, radius, label) {
    const mat = MAT.dimLine();
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * radius, cy, cz + Math.sin(a) * radius));
    }
    const circleGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const circle = new THREE.Line(circleGeo, mat);
    this._dimGroup.add(circle);

    const sprite = this._makeTextSprite(label, MAT.dimText);
    sprite.position.set(cx + radius + 15, cy, cz);
    this._dimGroup.add(sprite);

    const leaderPts = [
      new THREE.Vector3(cx + radius, cy, cz),
      new THREE.Vector3(cx + radius + 12, cy, cz),
    ];
    this._dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(leaderPts), mat));
  }

  _makeTextSprite(text, color) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 28;
    canvas.width = 256;
    canvas.height = 48;
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.fillStyle = typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : '#44aaff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 24);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const spriteMat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(40, 8, 1);
    return sprite;
  }

  setExplode(factor) {
    this._explode = Math.max(0, Math.min(1, factor));
    const { basePlate: bp, cavity: cv, plexi: pl, groove: gr } = PRODUCT;
    const spread = this._explode * 80;

    if (this._parts.base) {
      this._parts.base.position.y = -spread;
    }

    if (this._parts.led) {
      this._parts.led.position.y = -spread * 0.3;
    }

    if (this._parts.walls) {
      const baseY = bp.t + gr.depth + pl.height / 2;
      const wallBasePositions = [
        [0, baseY, -cv.h / 2 + pl.thickness / 2],
        [cv.w / 2 - pl.thickness / 2, baseY, 0],
        [0, baseY, cv.h / 2 - pl.thickness / 2],
        [-cv.w / 2 + pl.thickness / 2, baseY, 0],
      ];
      const dirs = [
        [0, 0, -1],
        [1, 0, 0],
        [0, 0, 1],
        [-1, 0, 0],
      ];
      this._parts.walls.children.forEach((wall, i) => {
        if (wallBasePositions[i]) {
          wall.position.set(
            wallBasePositions[i][0] + dirs[i][0] * spread * 0.8,
            wallBasePositions[i][1] + spread * 0.1,
            wallBasePositions[i][2] + dirs[i][2] * spread * 0.8,
          );
        }
      });
    }

    if (this._parts.cap) {
      this._parts.cap.position.y = spread * 1.2;
    }

    this._dimGroup.visible = this._showDimensions && this._explode < 0.3;

    if (!this._labelGroup) {
      this._labelGroup = new THREE.Group();
      this._labelGroup.name = 'explode-labels';
      const labels = [
        { text: 'Alt Taban (3D Print)', color: 0xff8800 },
        { text: 'LED Modül Ø82mm', color: 0xffee66 },
        { text: '3mm Pleksi (UV Baskı)', color: 0x44aaff },
        { text: 'Üst Kapak (3D Print)', color: 0xff8800 },
      ];
      this._labels = labels.map((l, i) => {
        const s = this._makeTextSprite(l.text, l.color);
        s.scale.set(50, 10, 1);
        this._labelGroup.add(s);
        return s;
      });
      this.group.add(this._labelGroup);
    }

    this._labelGroup.visible = this._explode > 0.2;
    if (this._labels && this._explode > 0.2) {
      this._labels[0].position.set(90, -spread + 1, 0);
      this._labels[1].position.set(90, -spread * 0.3 + 10, 0);
      this._labels[2].position.set(90, spread * 0.1 + 5, 0);
      this._labels[3].position.set(90, spread * 1.2 + 2, 0);
    }
  }

  setDimensionsVisible(v) {
    this._showDimensions = v;
    this._dimGroup.visible = v && this._explode < 0.3;
  }

  setLightOn(on) {
    this._lightOn = on;
    if (this._parts.led) {
      const glow = this._parts.led.getObjectByName('led-glow');
      const light = this._parts.led.getObjectByName('led-point-light');
      if (glow) glow.visible = on;
      if (light) light.visible = on;
    }
  }

  setVisible(v) {
    this.group.visible = v;
  }

  dispose() {
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    this.scene.remove(this.group);
  }

  getProductDimensions() {
    return { ...PRODUCT };
  }
}
