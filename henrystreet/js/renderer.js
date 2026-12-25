// Stylized 2.5D Henry Street Perspective Renderer
window.HSD = window.HSD || {};

window.HSD.Renderer = (function () {
  const W = 1280;
  const H = 720;
  const HORIZON_Y = 276;
  const ROAD_HALF_BOTTOM = 475;
  const ROAD_HALF_TOP = 52;

  const skylineImg = new Image();
  let skylineReady = false;
  skylineImg.onload = () => { skylineReady = true; };
  skylineImg.src = 'assets/dublin_skyline.jpg';

  const LEFT_SHOPS = [
    { name: 'ARNOTTS', wall: '#efe7d6', trim: '#c8b99e', signBg: '#14532d', signFg: '#fde68a', awning: '#166534', glow: 'rgba(253, 224, 71, 0.25)', height: 220 },
    { name: 'ILAC CENTRE', wall: '#cbd5e1', trim: '#94a3b8', signBg: '#1e3a8a', signFg: '#ffffff', awning: '#2563eb', glow: 'rgba(96, 165, 250, 0.22)', height: 195 },
    { name: 'DUNNES', wall: '#d6d3d1', trim: '#a8a29e', signBg: '#111827', signFg: '#f8fafc', awning: '#334155', glow: 'rgba(248, 250, 252, 0.18)', height: 205 },
    { name: 'BUTLERS CHOC', wall: '#7c2d12', trim: '#9a3412', signBg: '#451a03', signFg: '#fcd34d', awning: '#b45309', glow: 'rgba(251, 191, 36, 0.28)', height: 185 }
  ];

  const RIGHT_SHOPS = [
    { name: 'PENNEYS', wall: '#e2e8f0', trim: '#cbd5e1', signBg: '#0284c7', signFg: '#ffffff', awning: '#0369a1', glow: 'rgba(56, 189, 248, 0.30)', height: 215 },
    { name: 'JERVIS', wall: '#991b1b', trim: '#7f1d1d', signBg: '#1f2937', signFg: '#fbbf24', awning: '#b91c1c', glow: 'rgba(251, 191, 36, 0.22)', height: 205 },
    { name: 'CARROLLS', wall: '#166534', trim: '#14532d', signBg: '#052e16', signFg: '#fde047', awning: '#15803d', glow: 'rgba(74, 222, 128, 0.24)', height: 190 },
    { name: 'DELI & ROLLS', wall: '#78350f', trim: '#92400e', signBg: '#b91c1c', signFg: '#fef08a', awning: '#ea580c', glow: 'rgba(251, 146, 60, 0.28)', height: 185 }
  ];

  function createProjector(camXOffset) {
    const vanishX = W / 2 + camXOffset;
    return function project(lane, z, yOffset = 0) {
      const p = Math.pow(Math.max(0.001, z), 1.62);
      const y = HORIZON_Y + p * (H - HORIZON_Y);
      const roadHalf = ROAD_HALF_TOP + p * (ROAD_HALF_BOTTOM - ROAD_HALF_TOP);
      const x = vanishX + lane * (roadHalf * 0.62);
      const scale = 0.14 + p * 1.18;
      return { x, y: y - yOffset * scale, scale, roadHalf, p, vanishX };
    };
  }

  function drawSky(ctx, camXOffset) {
    if (skylineReady) {
      // Draw custom stylized Dublin skyline with subtle parallax sway
      const drawW = W * 1.08;
      const drawH = HORIZON_Y + 95;
      const dx = -W * 0.04 + camXOffset * 0.45;
      ctx.drawImage(skylineImg, dx, -18, drawW, drawH);

      // Soft horizon atmospheric blend
      const mist = ctx.createLinearGradient(0, HORIZON_Y - 55, 0, HORIZON_Y + 12);
      mist.addColorStop(0, 'rgba(251, 191, 36, 0)');
      mist.addColorStop(0.75, 'rgba(254, 215, 170, 0.32)');
      mist.addColorStop(1, 'rgba(30, 41, 59, 0.85)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, HORIZON_Y - 55, W, 68);
    } else {
      // Fallback atmospheric sunset + Spire
      const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.55, '#334155');
      skyGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, HORIZON_Y);

      const vx = W / 2 + camXOffset;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(vx, 22);
      ctx.lineTo(vx - 6, HORIZON_Y);
      ctx.lineTo(vx + 6, HORIZON_Y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawStreet(ctx, project, worldScroll, camXOffset) {
    const vx = W / 2 + camXOffset;

    // Wet side pavement base
    const baseGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
    baseGrad.addColorStop(0, '#1e293b');
    baseGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

    // Main pedestrianized Henry Street granite promenade
    ctx.beginPath();
    ctx.moveTo(vx - ROAD_HALF_TOP, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_TOP, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_BOTTOM, H);
    ctx.lineTo(vx - ROAD_HALF_BOTTOM, H);
    ctx.closePath();
    const roadGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
    roadGrad.addColorStop(0, '#334155');
    roadGrad.addColorStop(0.45, '#293548');
    roadGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = roadGrad;
    ctx.fill();

    // Wet sunset reflection down center of street
    const sheen = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
    sheen.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    sheen.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
    sheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(vx - ROAD_HALF_TOP * 0.4, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_TOP * 0.4, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_BOTTOM * 0.35, H);
    ctx.lineTo(vx - ROAD_HALF_BOTTOM * 0.35, H);
    ctx.closePath();
    ctx.fill();

    // Scrolling granite paving bands
    const strips = 16;
    for (let i = 0; i < strips; i++) {
      const z1 = (i + (worldScroll % 1)) / strips;
      const z2 = Math.min(1, z1 + 0.48 / strips);
      const p1 = project(0, z1);
      const p2 = project(0, z2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.beginPath();
      ctx.moveTo(vx - p1.roadHalf, p1.y);
      ctx.lineTo(vx + p1.roadHalf, p1.y);
      ctx.lineTo(vx + p2.roadHalf, p2.y);
      ctx.lineTo(vx - p2.roadHalf, p2.y);
      ctx.closePath();
      ctx.fill();
    }

    // Curb edge highlights (Arnotts amber left, Penneys sky-blue right wet reflections)
    const leftGlow = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
    leftGlow.addColorStop(0, 'rgba(251, 191, 36, 0.05)');
    leftGlow.addColorStop(1, 'rgba(251, 191, 36, 0.25)');
    ctx.fillStyle = leftGlow;
    ctx.beginPath();
    ctx.moveTo(vx - ROAD_HALF_TOP, HORIZON_Y);
    ctx.lineTo(vx - ROAD_HALF_TOP * 0.72, HORIZON_Y);
    ctx.lineTo(vx - ROAD_HALF_BOTTOM * 0.72, H);
    ctx.lineTo(vx - ROAD_HALF_BOTTOM, H);
    ctx.closePath();
    ctx.fill();

    const rightGlow = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
    rightGlow.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    rightGlow.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
    ctx.fillStyle = rightGlow;
    ctx.beginPath();
    ctx.moveTo(vx + ROAD_HALF_TOP * 0.72, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_TOP, HORIZON_Y);
    ctx.lineTo(vx + ROAD_HALF_BOTTOM, H);
    ctx.lineTo(vx + ROAD_HALF_BOTTOM * 0.72, H);
    ctx.closePath();
    ctx.fill();

    // Subtle 3-lane granite divider lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.lineWidth = 2.5;
    for (const laneEdge of [-0.5, 0.5]) {
      const top = project(laneEdge, 0.02);
      const bot = project(laneEdge, 1.0);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
      ctx.stroke();
    }
  }

  function drawBuildings(ctx, project, worldScroll, camXOffset) {
    const count = 8;
    const offset = worldScroll % 1;
    const vx = W / 2 + camXOffset;

    for (let i = 0; i < count; i++) {
      const zNear = (i + offset) / count;
      const zFar = Math.max(0.015, zNear - 1 / count);
      if (zNear < 0.04) continue;

      const idx = (Math.floor(worldScroll) - i + 1000) % LEFT_SHOPS.length;
      drawFacade(ctx, -1, LEFT_SHOPS[idx], zFar, zNear, project, vx);
      drawFacade(ctx, 1, RIGHT_SHOPS[idx], zFar, zNear, project, vx);

      // Street lamps & bollards every second segment
      if ((Math.floor(worldScroll) - i) % 2 === 0 && zNear > 0.12) {
        drawStreetLamp(ctx, -1, zNear, project, vx);
        drawStreetLamp(ctx, 1, zNear, project, vx);
      }
    }
  }

  function drawFacade(ctx, side, shop, zFar, zNear, project, vx) {
    const pFar = project(0, zFar);
    const pNear = project(0, zNear);

    const xFar = vx + side * (pFar.roadHalf + 6);
    const xNear = vx + side * (pNear.roadHalf + 6);
    const hFar = shop.height * pFar.scale * 1.45;
    const hNear = shop.height * pNear.scale * 1.45;

    // Main building wall
    ctx.fillStyle = shop.wall;
    ctx.beginPath();
    ctx.moveTo(xFar, pFar.y);
    ctx.lineTo(xNear, pNear.y);
    ctx.lineTo(xNear, pNear.y - hNear);
    ctx.lineTo(xFar, pFar.y - hFar);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = Math.max(1.2, 2.2 * pNear.scale);
    ctx.stroke();

    // Upper-floor Georgian sash windows
    for (let row = 0; row < 2; row++) {
      const topFrac = 0.62 + row * 0.17;
      const botFrac = topFrac + 0.11;
      for (let col = 0; col < 2; col++) {
        const t1 = 0.18 + col * 0.42;
        const t2 = t1 + 0.24;
        const wx1 = xFar + (xNear - xFar) * t1;
        const wx2 = xFar + (xNear - xFar) * t2;
        const yBase1 = pFar.y + (pNear.y - pFar.y) * t1;
        const yBase2 = pFar.y + (pNear.y - pFar.y) * t2;
        const h1 = hFar + (hNear - hFar) * t1;
        const h2 = hFar + (hNear - hFar) * t2;

        ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(254, 240, 138, 0.5)' : 'rgba(30, 41, 59, 0.72)';
        ctx.beginPath();
        ctx.moveTo(wx1, yBase1 - h1 * topFrac);
        ctx.lineTo(wx2, yBase2 - h2 * topFrac);
        ctx.lineTo(wx2, yBase2 - h2 * botFrac);
        ctx.lineTo(wx1, yBase1 - h1 * botFrac);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Ground-floor warm illuminated shopfront window
    ctx.fillStyle = 'rgba(254, 243, 199, 0.48)';
    ctx.beginPath();
    ctx.moveTo(xFar, pFar.y - hFar * 0.03);
    ctx.lineTo(xNear, pNear.y - hNear * 0.03);
    ctx.lineTo(xNear, pNear.y - hNear * 0.34);
    ctx.lineTo(xFar, pFar.y - hFar * 0.34);
    ctx.closePath();
    ctx.fill();

    // Shopfront awning trim
    ctx.fillStyle = shop.awning;
    ctx.beginPath();
    ctx.moveTo(xFar, pFar.y - hFar * 0.34);
    ctx.lineTo(xNear, pNear.y - hNear * 0.34);
    ctx.lineTo(xNear, pNear.y - hNear * 0.39);
    ctx.lineTo(xFar, pFar.y - hFar * 0.39);
    ctx.closePath();
    ctx.fill();

    // Bold Shop Sign Fascia
    ctx.fillStyle = shop.signBg;
    ctx.beginPath();
    ctx.moveTo(xFar, pFar.y - hFar * 0.39);
    ctx.lineTo(xNear, pNear.y - hNear * 0.39);
    ctx.lineTo(xNear, pNear.y - hNear * 0.55);
    ctx.lineTo(xFar, pFar.y - hFar * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = Math.max(1, 1.8 * pNear.scale);
    ctx.stroke();

    // Crisp sign text
    if (zNear > 0.22) {
      const mx = (xFar + xNear) / 2;
      const my = (pFar.y - hFar * 0.47 + pNear.y - hNear * 0.47) / 2;
      const fontSize = Math.max(11, Math.min(26, Math.floor(20 * pNear.scale)));
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(side * -0.14);
      ctx.fillStyle = shop.signFg;
      ctx.font = `900 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shop.name, 0, 0);
      ctx.restore();
    }
  }

  function drawStreetLamp(ctx, side, z, project, vx) {
    const p = project(0, z);
    const s = p.scale;
    const x = vx + side * (p.roadHalf - 4 * s);
    const poleH = 128 * s;

    // Dark iron Victorian lamppost
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(2, 5 * s);
    ctx.beginPath();
    ctx.moveTo(x, p.y);
    ctx.lineTo(x, p.y - poleH);
    ctx.stroke();

    // Warm lantern glow
    const gx = x - side * 8 * s;
    const gy = p.y - poleH;
    const glow = ctx.createRadialGradient(gx, gy, 2 * s, gx, gy, 34 * s);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(0.4, 'rgba(251, 191, 36, 0.35)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, 34 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAtmosphereAndFX(ctx, rainDrops, particles, popups, speedRatio, rushActive, flashRed) {
    // Light Dublin drizzle
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const r of rainDrops) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + r.len);
    }
    ctx.stroke();

    // Comic anime speed lines at high speed or Spice Bag Rush!
    if (speedRatio > 1.45 || rushActive) {
      ctx.save();
      ctx.strokeStyle = rushActive ? 'rgba(253, 224, 71, 0.32)' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = rushActive ? 3 : 2;
      const t = performance.now() * 0.015;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + Math.sin(t + i) * 0.08;
        const r1 = 360 + ((t * 90 + i * 73) % 160);
        const r2 = r1 + 140;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(ang) * r1, H / 2 + Math.sin(ang) * r1);
        ctx.lineTo(W / 2 + Math.cos(ang) * r2, H / 2 + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles (feathers, stars, coins, sparks, notes)
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.shape === 'feather') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.8, pt.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'note') {
        ctx.fillStyle = pt.color;
        ctx.font = `900 ${Math.floor(pt.size * 3)}px sans-serif`;
        ctx.fillText('♪', 0, 0);
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
      }
      ctx.restore();
    }

    // Comic popups (BAM!, G'WAY!, EXCUSE ME!)
    for (const p of popups) {
      ctx.save();
      const alpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      const popScale = p.life > p.maxLife * 0.8 ? 1.25 : 1.0;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.scale(popScale, popScale);
      ctx.font = `900 ${p.big ? 30 : 22}px 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0b1020';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }

    // Damage vignette
    if (flashRed > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${flashRed * 0.42})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return {
    W,
    H,
    createProjector,
    drawSky,
    drawStreet,
    drawBuildings,
    drawAtmosphereAndFX
  };
})();
