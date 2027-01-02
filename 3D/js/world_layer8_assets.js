import * as THREE from 'three';

function makeCanvasTex(w, h, drawFn, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  return tex;
}

export function createLayer8Textures() {
  const T = {};

  // ---- FRENCH ROAD SIGNAGE (100% PROCEDURAL) ----
  const makeSpeed = (num) => makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 14; ctx.strokeStyle = '#d41c24';
    ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#181a1d'; ctx.font = 'bold 54px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 64, 67);
  });
  T.speed30 = makeSpeed(30);
  T.speed50 = makeSpeed(50);
  T.speed70 = makeSpeed(70);
  T.speed80 = makeSpeed(80);

  const makeVillageSign = (exit) => makeCanvasTex(256, 80, (ctx) => {
    ctx.fillStyle = '#f6f6f2'; ctx.fillRect(0, 0, 256, 80);
    ctx.lineWidth = 8; ctx.strokeStyle = '#cc1e24'; ctx.strokeRect(5, 5, 246, 70);
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 21px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VILLIERS-', 128, 28);
    ctx.fillText('CHARLEMAGNE', 128, 54);
    if (exit) {
      ctx.strokeStyle = '#cc1e24'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(16, 72); ctx.lineTo(240, 8); ctx.stroke();
    }
  });
  T.villageIn = makeVillageSign(false);
  T.villageOut = makeVillageSign(true);

  const makeDanger = (sym) => makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(64, 10); ctx.lineTo(118, 114); ctx.lineTo(10, 114); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#d41c24'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sym, 64, 82);
  });
  T.dangerCurve = makeDanger('↰');
  T.dangerDeer = makeDanger('🦌');
  T.dangerTractor = makeDanger('🚜');
  T.dangerBridge = makeDanger(')( ');

  T.yieldTri = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(10, 14); ctx.lineTo(118, 14); ctx.lineTo(64, 118); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 13; ctx.strokeStyle = '#d41c24'; ctx.lineJoin = 'round'; ctx.stroke();
  });

  T.priorityDiam = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.save(); ctx.translate(64, 64); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-42, -42, 84, 84);
    ctx.lineWidth = 4; ctx.strokeStyle = '#222'; ctx.strokeRect(-40, -40, 80, 80);
    ctx.fillStyle = '#f2be18'; ctx.fillRect(-26, -26, 52, 52);
    ctx.restore();
  });

  T.sensInterdit = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#d41c24';
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(20, 52, 88, 24);
  });

  T.noOvertake = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#d41c24'; ctx.stroke();
    ctx.fillStyle = '#d41c24'; ctx.fillRect(30, 50, 26, 28);
    ctx.fillStyle = '#1a1c20'; ctx.fillRect(72, 50, 26, 28);
  });

  T.parkingP = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#1452a8'; ctx.fillRect(4, 4, 120, 120);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 84px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('P', 64, 68);
  });

  T.schoolWarn = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#e8f028';
    ctx.beginPath(); ctx.moveTo(64, 10); ctx.lineTo(118, 114); ctx.lineTo(10, 114); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#d41c24'; ctx.stroke();
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('🚸', 64, 92);
  });

  T.chevronJ4 = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#124ca6'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(28, 16); ctx.lineTo(68, 16); ctx.lineTo(108, 64); ctx.lineTo(68, 112); ctx.lineTo(28, 112); ctx.lineTo(68, 64);
    ctx.closePath(); ctx.fill();
  });

  T.keepRightB21 = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#1254b0';
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 68px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('↘', 64, 66);
  });

  const makeRoute = (lbl) => makeCanvasTex(160, 64, (ctx) => {
    ctx.fillStyle = '#f2c018'; ctx.fillRect(0, 0, 160, 64);
    ctx.lineWidth = 5; ctx.strokeStyle = '#181a1e'; ctx.strokeRect(4, 4, 152, 56);
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 34px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, 80, 34);
  });
  T.routeD962 = makeRoute('D 962');
  T.routeD109 = makeRoute('D 109');

  T.bridgeJ3 = makeCanvasTex(64, 160, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 64, 160);
    ctx.fillStyle = '#181a1d';
    for (let y = -40; y < 200; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(64, y + 24); ctx.lineTo(64, y + 42); ctx.lineTo(0, y + 18);
      ctx.closePath(); ctx.fill();
    }
  });

  T.hydrantPI = makeCanvasTex(128, 96, (ctx) => {
    ctx.fillStyle = '#124aa0'; ctx.fillRect(0, 0, 128, 96);
    ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.strokeRect(4, 4, 120, 88);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('PI 100', 64, 58);
  });

  T.streetPlaque = makeCanvasTex(256, 96, (ctx) => {
    ctx.fillStyle = '#103472'; ctx.fillRect(0, 0, 256, 96);
    ctx.lineWidth = 5; ctx.strokeStyle = '#f4f6fa'; ctx.strokeRect(6, 6, 244, 84);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ROUTE DE', 128, 34);
    ctx.fillText('LA HÉLINIÈRE', 128, 64);
  });

  T.houseNum = makeCanvasTex(96, 64, (ctx) => {
    ctx.fillStyle = '#103472'; ctx.fillRect(0, 0, 96, 64);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.strokeRect(5, 5, 86, 54);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('2', 48, 34);
  });

  T.dogWarn = makeCanvasTex(128, 80, (ctx) => {
    ctx.fillStyle = '#f8e642'; ctx.fillRect(0, 0, 128, 80);
    ctx.lineWidth = 5; ctx.strokeStyle = '#cc1c24'; ctx.strokeRect(4, 4, 120, 72);
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('ATTENTION', 64, 30);
    ctx.fillText('AU CHIEN', 64, 56);
  });

  T.elecTag = makeCanvasTex(128, 80, (ctx) => {
    ctx.fillStyle = '#f4c818'; ctx.fillRect(0, 0, 128, 80);
    ctx.lineWidth = 4; ctx.strokeStyle = '#181a1e'; ctx.strokeRect(4, 4, 120, 72);
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('⚡', 64, 50);
  });

  T.farmSign = makeCanvasTex(256, 80, (ctx) => {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(0, 0, 256, 80);
    ctx.fillStyle = '#5c3c20'; ctx.fillRect(0, 0, 256, 8); ctx.fillRect(0, 72, 256, 8);
    ctx.fillStyle = '#f6eedc'; ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LA HÉLINIÈRE', 128, 42);
  });

  T.farmStand = makeCanvasTex(256, 128, (ctx) => {
    ctx.fillStyle = '#8a623c'; ctx.fillRect(0, 0, 256, 128);
    ctx.lineWidth = 6; ctx.strokeStyle = '#f2e8d0'; ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = '#fff8e2'; ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ŒUFS FRAIS', 128, 52);
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('VENTE DIRECTE', 128, 92);
  });

  T.travaux = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#f4c818';
    ctx.beginPath(); ctx.moveTo(64, 10); ctx.lineTo(118, 114); ctx.lineTo(10, 114); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#d41c24'; ctx.stroke();
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('🚧', 64, 92);
  });

  T.michelin = makeCanvasTex(128, 160, (ctx) => {
    ctx.fillStyle = '#dfd9ca'; ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#d62626'; ctx.fillRect(0, 0, 128, 42);
    ctx.fillStyle = '#181a1e'; ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D 109', 64, 84);
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('MAYENNE', 64, 124);
  });

  T.trailMap = makeCanvasTex(256, 160, (ctx) => {
    ctx.fillStyle = '#d8e4c8'; ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#2e6834'; ctx.fillRect(0, 0, 256, 28);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('SENTIERS DE LA MAYENNE', 18, 19);
    ctx.strokeStyle = '#d42424'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(30, 130); ctx.quadraticCurveTo(110, 45, 220, 120); ctx.stroke();
    ctx.strokeStyle = '#2a6cb8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, 70); ctx.lineTo(240, 88); ctx.stroke();
  });

  T.noticeBoard = makeCanvasTex(192, 128, (ctx) => {
    ctx.fillStyle = '#d8d2c2'; ctx.fillRect(0, 0, 192, 128);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 14, 50, 68); ctx.fillRect(72, 14, 48, 52); ctx.fillRect(128, 18, 50, 76);
    ctx.fillStyle = '#485260';
    for (let y = 24; y < 74; y += 10) ctx.fillRect(20, y, 36, 4);
  });

  // ---- GROUND MARKINGS & SURFACE WEAR DECALS ----
  T.zebra = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(244,244,238,0.88)';
    for (let x = 8; x < 120; x += 24) ctx.fillRect(x, 12, 12, 104);
  });

  T.yieldLine = makeCanvasTex(128, 64, (ctx) => {
    ctx.clearRect(0, 0, 128, 64);
    ctx.fillStyle = 'rgba(244,244,238,0.9)';
    for (let x = 6; x < 122; x += 24) ctx.fillRect(x, 16, 14, 32);
  });

  T.turnArrow = makeCanvasTex(128, 256, (ctx) => {
    ctx.clearRect(0, 0, 128, 256);
    ctx.fillStyle = 'rgba(244,244,238,0.86)';
    ctx.fillRect(54, 70, 20, 168);
    ctx.beginPath(); ctx.moveTo(64, 18); ctx.lineTo(108, 86); ctx.lineTo(20, 86); ctx.closePath(); ctx.fill();
  });

  T.busBay = makeCanvasTex(128, 256, (ctx) => {
    ctx.clearRect(0, 0, 128, 256);
    ctx.strokeStyle = 'rgba(246,216,40,0.88)'; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, 12); ctx.lineTo(114, 52); ctx.lineTo(14, 92); ctx.lineTo(114, 132);
    ctx.lineTo(14, 172); ctx.lineTo(114, 212); ctx.lineTo(14, 244);
    ctx.stroke();
  });

  T.mudTrack = makeCanvasTex(128, 256, (ctx) => {
    ctx.clearRect(0, 0, 128, 256);
    for (const cx of [34, 94]) {
      for (let y = 10; y < 246; y += 16) {
        const alpha = 0.58 * (1 - y / 260);
        ctx.fillStyle = `rgba(98,74,46,${alpha.toFixed(2)})`;
        ctx.fillRect(cx - 14, y, 28, 9);
      }
    }
  });

  T.puddle = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 56);
    g.addColorStop(0, 'rgba(64,88,108,0.72)');
    g.addColorStop(0.7, 'rgba(46,66,82,0.48)');
    g.addColorStop(1, 'rgba(46,66,82,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(64, 64, 56, 38, 0.2, 0, Math.PI * 2); ctx.fill();
  });

  T.gravelSpill = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 140; i++) {
      const a = (i * 2.3999) % 6.28;
      const r = Math.sqrt(i / 140) * 52;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r * 0.72;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218,212,196,0.68)' : 'rgba(176,170,156,0.58)';
      ctx.fillRect(x, y, 3, 3);
    }
  });

  T.leavesDrift = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const cols = ['rgba(154,102,42,0.82)', 'rgba(178,128,48,0.78)', 'rgba(116,74,34,0.80)'];
    for (let i = 0; i < 85; i++) {
      const a = (i * 2.4) % 6.28;
      const r = Math.sqrt(i / 85) * 54;
      ctx.fillStyle = cols[i % 3];
      ctx.beginPath();
      ctx.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.55, 4, 2.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  T.mossPatch = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 52);
    g.addColorStop(0, 'rgba(92,126,52,0.78)');
    g.addColorStop(0.65, 'rgba(128,142,56,0.50)');
    g.addColorStop(1, 'rgba(92,126,52,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(64, 64, 54, 34, 0, 0, Math.PI * 2); ctx.fill();
  });

  T.strawWisp = makeCanvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(222,194,104,0.85)'; ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const x = 16 + ((i * 31) % 96);
      const y = 16 + ((i * 47) % 96);
      const ang = (i * 0.7) % 3.14;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14);
      ctx.lineTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14);
      ctx.stroke();
    }
  });

  return T;
}

/**
 * Lightweight multi-group GPU InstancedMesh batcher with dynamic terrain height refresh!
 * Keeps 2,693+ Layer 8 street micro-elements down to ~50 draw calls at 60 FPS.
 */
export class Layer8Batcher {
  constructor() {
    this.buckets = new Map();
    this.meshes = [];
    this.dummy = new THREE.Object3D();
    this.tmpCol = new THREE.Color();
  }

  add(parentGroup, geo, mat, x, z, yOff, rx, ry, rz, sx, sy, sz, colorHex = null, isGroundDecal = false) {
    const key = `${parentGroup.uuid}_${geo.uuid}_${mat.uuid}_${isGroundDecal ? 1 : 0}`;
    let b = this.buckets.get(key);
    if (!b) {
      b = { parentGroup, geo, mat, isGroundDecal, items: [] };
      this.buckets.set(key, b);
    }
    b.items.push({ x, z, yOff, rx, ry, rz, sx, sy, sz, colorHex });
  }

  finalize(getH) {
    const d = this.dummy;
    for (const b of this.buckets.values()) {
      const n = b.items.length;
      if (!n) continue;
      const im = new THREE.InstancedMesh(b.geo, b.mat, n);
      im.castShadow = !b.isGroundDecal;
      im.receiveShadow = true;
      im.userData.isGroundDecal = b.isGroundDecal;
      let hasColors = false;
      for (let i = 0; i < n; i++) {
        const it = b.items[i];
        d.position.set(it.x, getH(it.x, it.z) + it.yOff, it.z);
        d.rotation.set(it.rx, it.ry, it.rz, 'YXZ');
        d.scale.set(it.sx, it.sy, it.sz);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
        if (it.colorHex !== null) {
          this.tmpCol.setHex(it.colorHex);
          im.setColorAt(i, this.tmpCol);
          hasColors = true;
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (hasColors && im.instanceColor) im.instanceColor.needsUpdate = true;
      b.parentGroup.add(im);
      this.meshes.push({ im, items: b.items, isGroundDecal: b.isGroundDecal });
    }
  }

  refreshHeights(getH) {
    const d = this.dummy;
    for (const entry of this.meshes) {
      const { im, items } = entry;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        d.position.set(it.x, getH(it.x, it.z) + it.yOff, it.z);
        d.rotation.set(it.rx, it.ry, it.rz, 'YXZ');
        d.scale.set(it.sx, it.sy, it.sz);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }

  setGroundDecalsVisible(visible) {
    for (const entry of this.meshes) {
      if (entry.isGroundDecal) entry.im.visible = visible;
    }
  }
}
