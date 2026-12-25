// Stylized 2.5D Cel-Shaded Comic Character & Obstacle Art Renderer
window.HSD = window.HSD || {};

window.HSD.Characters = (function () {
  const INK = '#0b1020';

  function roundRect(ctx, x, y, w, h, r, fill, stroke = true, lw = 2.5) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, r, fill, stroke = true, lw = 2.5) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  // Draw the player (back/3-quarter view sprinting down Henry Street)
  function drawPlayer(ctx, player, groundPos, pos, rushActive) {
    const s = pos.scale;
    const isDucking = player.duckTimer > 0;
    const isPunching = player.punchTimer > 0;
    const isJumping = player.y > 6;

    // Ground contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    const shadowScale = Math.max(0.55, 1 - player.y / 320);
    ctx.beginPath();
    ctx.ellipse(groundPos.x, groundPos.y + 5 * s, 38 * s * shadowScale, 12 * s * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Invulnerability blink
    if (player.invulnTimer > 0 && Math.floor(performance.now() / 75) % 2 === 0) return;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    // Subtle lean into lane switch
    const lean = (player.targetLane - player.lane) * 0.24;
    ctx.rotate(lean);

    // Spice Bag Rush fiery aura!
    if (rushActive) {
      const pulse = 1 + Math.sin(performance.now() * 0.025) * 0.1;
      const grad = ctx.createRadialGradient(0, -55 * s, 10 * s, 0, -55 * s, 76 * s * pulse);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
      grad.addColorStop(0.55, 'rgba(249, 115, 22, 0.42)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -55 * s, 76 * s * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    const stride = isJumping ? 10 * s : Math.sin(player.runPhase) * 11 * s;
    const bob = isJumping ? 0 : Math.abs(Math.cos(player.runPhase)) * 5 * s;
    const lw = Math.max(1.8, 3 * s);

    // Legs & runners (sneakers)
    const legH = isDucking ? 24 * s : 38 * s;
    const leftLegY = -legH + stride * 0.45;
    const rightLegY = -legH - stride * 0.45;

    roundRect(ctx, -18 * s, leftLegY, 14 * s, legH, 5 * s, '#1e3a8a', true, lw);
    roundRect(ctx, 4 * s, rightLegY, 14 * s, legH, 5 * s, '#1d4ed8', true, lw);
    // White trainers
    roundRect(ctx, -20 * s, leftLegY + legH - 9 * s, 17 * s, 10 * s, 4 * s, '#f8fafc', true, lw);
    roundRect(ctx, 3 * s, rightLegY + legH - 9 * s, 17 * s, 10 * s, 4 * s, '#f8fafc', true, lw);

    const torsoH = isDucking ? 36 * s : 56 * s;
    const torsoTop = -legH - torsoH + 6 * s - bob;

    // Left arm clutching foil-wrapped Chicken Fillet Roll!
    ctx.save();
    ctx.translate(-26 * s, torsoTop + 14 * s);
    ctx.rotate(-0.25 - stride * 0.015);
    roundRect(ctx, -8 * s, 0, 14 * s, 30 * s, 6 * s, '#047857', true, lw);
    // Chicken fillet roll peeking out
    roundRect(ctx, -16 * s, 18 * s, 22 * s, 11 * s, 5 * s, '#e2e8f0', true, lw * 0.8);
    roundRect(ctx, -19 * s, 19 * s, 8 * s, 9 * s, 3 * s, '#d97706', true, lw * 0.7);
    ctx.restore();

    // Right arm (extends forward on punch!)
    ctx.save();
    ctx.translate(25 * s, torsoTop + 14 * s);
    if (isPunching) {
      ctx.rotate(-1.35);
      roundRect(ctx, -7 * s, -32 * s, 16 * s, 44 * s, 7 * s, '#10b981', true, lw);
      circle(ctx, 1 * s, -36 * s, 12 * s, '#fde68a', true, lw);
    } else {
      ctx.rotate(0.25 + stride * 0.015);
      roundRect(ctx, -6 * s, 0, 14 * s, 30 * s, 6 * s, '#047857', true, lw);
    }
    ctx.restore();

    // Emerald green Dublin puffer jacket (quilted ribs)
    roundRect(ctx, -27 * s, torsoTop, 54 * s, torsoH, 13 * s, '#059669', true, lw);
    // Puffer highlight
    ctx.fillStyle = 'rgba(110, 231, 183, 0.3)';
    ctx.beginPath();
    ctx.roundRect(-22 * s, torsoTop + 4 * s, 18 * s, torsoH - 8 * s, 8 * s);
    ctx.fill();
    // Puffer horizontal seams
    ctx.strokeStyle = 'rgba(6, 78, 59, 0.55)';
    ctx.lineWidth = Math.max(1.2, 2 * s);
    for (let r = 1; r <= 2; r++) {
      const sy = torsoTop + (torsoH * r) / 3;
      ctx.beginPath();
      ctx.moveTo(-24 * s, sy);
      ctx.lineTo(24 * s, sy);
      ctx.stroke();
    }

    // Dark backpack with Irish tricolour patch
    roundRect(ctx, -16 * s, torsoTop + 9 * s, 32 * s, torsoH * 0.68, 8 * s, '#1e293b', true, lw);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-7 * s, torsoTop + 17 * s, 4.5 * s, 7 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2.5 * s, torsoTop + 17 * s, 4.5 * s, 7 * s);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(2 * s, torsoTop + 17 * s, 4.5 * s, 7 * s);

    // Head + iconic yellow woolly beanie
    const headY = torsoTop - 15 * s;
    circle(ctx, 0, headY, 16 * s, '#fde68a', true, lw);
    // Beanie dome
    ctx.beginPath();
    ctx.arc(0, headY - 3 * s, 16.5 * s, Math.PI * 1.02, Math.PI * -0.02);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
    // Beanie cuff & pom-pom
    roundRect(ctx, -17 * s, headY - 7 * s, 34 * s, 7 * s, 3 * s, '#fbbf24', true, lw * 0.85);
    circle(ctx, 0, headY - 21 * s, 5.5 * s, '#fef08a', true, lw * 0.85);

    // Comic punch shockwave arc
    if (isPunching) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(4 * s, torsoTop - 4 * s, 56 * s, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.arc(4 * s, torsoTop - 4 * s, 66 * s, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Helper to draw a single tracksuit lad (used in Lads Blocking the Whole Path!)
  function drawTracksuitLad(ctx, xOff, s, lw, phase, jacketColor) {
    ctx.save();
    ctx.translate(xOff, 0);
    const sway = Math.sin(phase) * 3 * s;
    // Tracksuit bottoms
    roundRect(ctx, -13 * s, -36 * s, 11 * s, 36 * s, 4 * s, '#1f2937', true, lw);
    roundRect(ctx, 2 * s, -36 * s, 11 * s, 36 * s, 4 * s, '#111827', true, lw);
    // White side stripes
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-11 * s, -34 * s, 2.5 * s, 32 * s);
    ctx.fillRect(9 * s, -34 * s, 2.5 * s, 32 * s);
    // Hoodie / puffer
    roundRect(ctx, -20 * s, -80 * s + sway * 0.3, 40 * s, 48 * s, 10 * s, jacketColor, true, lw);
    // Head + fade haircut / hood
    circle(ctx, 0, -92 * s + sway * 0.3, 13 * s, '#fed7aa', true, lw);
    // Flat cap / baseball cap
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -95 * s + sway * 0.3, 13 * s, Math.PI, 0);
    ctx.fill();
    roundRect(ctx, -4 * s, -97 * s + sway * 0.3, 19 * s, 4 * s, 2 * s, '#0f172a', true, lw * 0.7);
    // Eyes
    ctx.fillStyle = INK;
    ctx.fillRect(-5 * s, -92 * s + sway * 0.3, 3 * s, 3 * s);
    ctx.fillRect(3 * s, -92 * s + sway * 0.3, 3 * s, 3 * s);
    ctx.restore();
  }

  // Draw any Dublin obstacle
  function drawObstacle(ctx, ob, project) {
    const t = ob.type.id;
    const now = performance.now();

    // Special case: Lads blocking the whole path (3 lads across lanes -1, 0, 1)
    if (t === 'lads_wall') {
      const colors = ['#334155', '#0f172a', '#475569'];
      for (let i = 0; i < 3; i++) {
        const lad = ob.lads[i];
        const laneVal = lad.lane;
        const pos = project(laneVal, ob.z, lad.yExtra);
        const gPos = project(laneVal, ob.z, 0);
        const s = pos.scale;
        const lw = Math.max(1.5, 2.6 * s);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(gPos.x, gPos.y + 3 * s, 26 * s, 8 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (lad.spin) ctx.rotate(lad.spin);
        drawTracksuitLad(ctx, 0, s, lw, now * 0.006 + i, colors[i]);
        ctx.restore();
      }

      // Big comic warning banner above the middle lad
      if (ob.z > 0.25 && ob.z < 0.86 && !ob.cleared) {
        const midPos = project(0, ob.z, 118);
        drawCalloutBubble(ctx, midPos.x, midPos.y, '"HOWYA LAD!"  [💥 PUNCH OR ↑ JUMP]', midPos.scale, '#ef4444');
      }
      return;
    }

    const yLift = (ob.type.yLift || 0) + ob.yExtra;
    const pos = project(ob.lane, ob.z, yLift);
    const groundPos = project(ob.lane, ob.z, 0);
    const s = pos.scale;
    const lw = Math.max(1.4, 2.6 * s);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(groundPos.x, groundPos.y + 3 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(pos.x, pos.y);
    if (ob.spin) ctx.rotate(ob.spin);

    if (t === 'hobo') {
      // Eccentric street character with oversized patchy coat, woolly hat, and shopping trolley
      // Trolley next to him
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = Math.max(1.5, 2.5 * s);
      ctx.strokeRect(14 * s, -44 * s, 28 * s, 26 * s);
      ctx.beginPath();
      ctx.moveTo(14 * s, -32 * s);
      ctx.lineTo(42 * s, -32 * s);
      ctx.moveTo(28 * s, -44 * s);
      ctx.lineTo(28 * s, -18 * s);
      ctx.stroke();
      circle(ctx, 18 * s, -12 * s, 4 * s, '#1e293b', true, lw * 0.6);
      circle(ctx, 38 * s, -12 * s, 4 * s, '#1e293b', true, lw * 0.6);

      // Boots & tattered long overcoat
      roundRect(ctx, -16 * s, -22 * s, 12 * s, 22 * s, 3 * s, '#3f2e21', true, lw);
      roundRect(ctx, 2 * s, -22 * s, 12 * s, 22 * s, 3 * s, '#3f2e21', true, lw);
      roundRect(ctx, -23 * s, -76 * s, 42 * s, 58 * s, 10 * s, '#78350f', true, lw);
      // Scarf
      roundRect(ctx, -18 * s, -76 * s, 34 * s, 11 * s, 4 * s, '#dc2626', true, lw * 0.8);
      // Head + bushy beard + woolly hat
      circle(ctx, -2 * s, -88 * s, 14 * s, '#fde68a', true, lw);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(-2 * s, -83 * s, 11 * s, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.7;
      ctx.stroke();
      roundRect(ctx, -16 * s, -104 * s, 28 * s, 12 * s, 6 * s, '#475569', true, lw);
      // Holding out tin cup
      roundRect(ctx, -34 * s, -58 * s, 13 * s, 14 * s, 3 * s, '#cbd5e1', true, lw * 0.8);
    } else if (t === 'busker') {
      // Henry Street Musician with acoustic guitar, amp, open guitar case & floating musical notes
      const strum = Math.sin(now * 0.018) * 5 * s;
      // Portable amp
      roundRect(ctx, -42 * s, -34 * s, 22 * s, 32 * s, 4 * s, '#1e293b', true, lw);
      circle(ctx, -31 * s, -18 * s, 7 * s, '#475569', true, lw * 0.7);
      // Open guitar case with coins
      roundRect(ctx, 18 * s, -14 * s, 26 * s, 12 * s, 4 * s, '#7f1d1d', true, lw * 0.8);
      circle(ctx, 27 * s, -9 * s, 3 * s, '#fbbf24', false);
      circle(ctx, 35 * s, -8 * s, 3 * s, '#fbbf24', false);

      // Legs & denim jacket
      roundRect(ctx, -13 * s, -36 * s, 11 * s, 36 * s, 4 * s, '#0f172a', true, lw);
      roundRect(ctx, 2 * s, -36 * s, 11 * s, 36 * s, 4 * s, '#0f172a', true, lw);
      roundRect(ctx, -20 * s, -78 * s, 40 * s, 45 * s, 9 * s, '#2563eb', true, lw);
      // Head + messy hair + sunglasses
      circle(ctx, 0, -90 * s, 13 * s, '#fed7aa', true, lw);
      roundRect(ctx, -12 * s, -93 * s, 24 * s, 6 * s, 2 * s, '#0f172a', true, lw * 0.6);
      // Acoustic guitar across chest
      ctx.save();
      ctx.translate(0, -54 * s);
      ctx.rotate(-0.35 + strum * 0.02);
      roundRect(ctx, -28 * s, -4 * s, 44 * s, 8 * s, 3 * s, '#78350f', true, lw * 0.8);
      circle(ctx, 14 * s, 0, 15 * s, '#d97706', true, lw);
      circle(ctx, 11 * s, 0, 5 * s, '#451a03', false);
      ctx.restore();

      // Floating musical notes
      const noteY = -108 * s - ((now * 0.04) % 24) * s;
      ctx.fillStyle = '#38bdf8';
      ctx.font = `900 ${Math.max(12, Math.floor(20 * s))}px sans-serif`;
      ctx.fillText('♪', -24 * s, noteY);
      ctx.fillStyle = '#f472b6';
      ctx.fillText('♫', 18 * s, noteY - 10 * s);
    } else if (t === 'seller') {
      // Henry Street Stall Seller (wrapping paper rolls & flowers: "5 EURO FOR 3!")
      // Stall table
      roundRect(ctx, -38 * s, -42 * s, 76 * s, 42 * s, 5 * s, '#dc2626', true, lw);
      roundRect(ctx, -40 * s, -46 * s, 80 * s, 10 * s, 3 * s, '#fef08a', true, lw * 0.8);
      // Colorful wrapping paper rolls & flowers sticking out
      const rollCols = ['#ec4899', '#22c55e', '#3b82f6', '#eab308'];
      for (let i = 0; i < 4; i++) {
        roundRect(ctx, (-30 + i * 16) * s, -66 * s, 11 * s, 22 * s, 4 * s, rollCols[i], true, lw * 0.7);
      }
      // Seller behind stall waving arms
      roundRect(ctx, -18 * s, -84 * s, 36 * s, 38 * s, 8 * s, '#7c3aed', true, lw);
      circle(ctx, 0, -96 * s, 13 * s, '#fde68a', true, lw);
      // Price sign on front of stall
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.max(8, Math.floor(12 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('€5 FOR 3!', 0, -19 * s);
    } else if (t === 'kids') {
      // Hyperactive kids darting across chasing a football!
      const hop = Math.abs(Math.sin(now * 0.015 + ob.z * 8)) * 12 * s;
      // Kid 1
      ctx.save();
      ctx.translate(-16 * s, -hop);
      roundRect(ctx, -9 * s, -22 * s, 18 * s, 22 * s, 5 * s, '#f97316', true, lw);
      roundRect(ctx, -12 * s, -46 * s, 24 * s, 26 * s, 7 * s, '#ef4444', true, lw);
      circle(ctx, 0, -56 * s, 11 * s, '#fed7aa', true, lw);
      ctx.restore();
      // Kid 2
      ctx.save();
      ctx.translate(16 * s, -(12 * s - hop));
      roundRect(ctx, -9 * s, -20 * s, 18 * s, 20 * s, 5 * s, '#0284c7', true, lw);
      roundRect(ctx, -11 * s, -43 * s, 22 * s, 25 * s, 7 * s, '#22c55e', true, lw);
      circle(ctx, 0, -53 * s, 10 * s, '#fde68a', true, lw);
      ctx.restore();
      // Rolling football
      circle(ctx, Math.sin(now * 0.012) * 18 * s, -10 * s, 9 * s, '#ffffff', true, lw * 0.8);
      circle(ctx, Math.sin(now * 0.012) * 18 * s, -10 * s, 3.5 * s, '#0f172a', false);
    } else if (t === 'seagull') {
      // Giant food-stealing Dublin seagull swooping right at head height!
      const flap = Math.sin(now * 0.026 + ob.z * 12) * 20 * s;
      // Wings
      ctx.beginPath();
      ctx.moveTo(-44 * s, -flap);
      ctx.quadraticCurveTo(-18 * s, -24 * s, 0, -4 * s);
      ctx.quadraticCurveTo(18 * s, -24 * s, 44 * s, -flap);
      ctx.lineTo(36 * s, -flap + 12 * s);
      ctx.quadraticCurveTo(14 * s, -6 * s, 0, 8 * s);
      ctx.quadraticCurveTo(-14 * s, -6 * s, -36 * s, -flap + 12 * s);
      ctx.closePath();
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Grey wingtips
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(-38 * s, -flap + 4 * s, 7 * s, 0, Math.PI * 2);
      ctx.arc(38 * s, -flap + 4 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();

      // Body & angry eyes
      circle(ctx, 0, 2 * s, 14 * s, '#ffffff', true, lw);
      // Angry furrowed eyebrows
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-9 * s, -5 * s);
      ctx.lineTo(-2 * s, -1 * s);
      ctx.moveTo(9 * s, -5 * s);
      ctx.lineTo(2 * s, -1 * s);
      ctx.stroke();
      // Sharp yellow/orange beak
      ctx.beginPath();
      ctx.moveTo(-7 * s, 4 * s);
      ctx.lineTo(7 * s, 4 * s);
      ctx.lineTo(0, 18 * s);
      ctx.closePath();
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.stroke();
    } else if (t === 'penneys_bags') {
      // Shopper buried behind 12 giant brown Penneys bags
      roundRect(ctx, -40 * s, -66 * s, 30 * s, 60 * s, 4 * s, '#b45309', true, lw);
      roundRect(ctx, 10 * s, -66 * s, 30 * s, 60 * s, 4 * s, '#92400e', true, lw);
      roundRect(ctx, -14 * s, -76 * s, 28 * s, 46 * s, 8 * s, '#0284c7', true, lw);
      circle(ctx, 0, -88 * s, 12 * s, '#fde68a', true, lw);
      ctx.fillStyle = '#fef3c7';
      ctx.font = `900 ${Math.max(7, Math.floor(10 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PENNEYS', -25 * s, -34 * s);
      ctx.fillText('PENNEYS', 25 * s, -34 * s);
    } else if (t === 'puddle') {
      // Glossy reflective Dublin rain puddle
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 48 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.stroke();
      // Ripple ring
      const rPulse = ((now * 0.025) % 18) * s;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 12 * s + rPulse, 4 * s + rPulse * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Comic callout speech bubble when approaching
    if (!ob.knocked && ob.z > 0.28 && ob.z < 0.85) {
      const hint = ob.type.kind === 'high' ? '↓ DUCK / 💥 PUNCH'
        : ob.type.kind === 'low' ? '↑ JUMP'
        : '💥 PUNCH';
      const labelPos = project(ob.lane, ob.z, (ob.type.yLift || 0) + ob.type.height + 24);
      drawCalloutBubble(ctx, labelPos.x, labelPos.y, `${ob.type.quote} [${hint}]`, labelPos.scale, ob.type.badgeColor || '#fde047');
    }
  }

  function drawCalloutBubble(ctx, x, y, text, scale, accentColor) {
    const fs = Math.max(10, Math.min(15, Math.floor(13 * scale)));
    ctx.save();
    ctx.font = `900 ${fs}px 'Segoe UI', system-ui, sans-serif`;
    const padX = 9;
    const w = ctx.measureText(text).width + padX * 2;
    const h = fs + 10;
    ctx.fillStyle = 'rgba(11, 16, 32, 0.9)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawCollectible(ctx, c, project) {
    const bob = Math.sin(performance.now() * 0.009 + c.z * 9) * 12;
    const pos = project(c.lane, c.z, 34 + bob);
    const s = pos.scale;
    const lw = Math.max(1.4, 2.2 * s);

    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (c.kind === 'spicebag') {
      // Glowing fiery Spice Bag power-up!
      const glow = ctx.createRadialGradient(0, 0, 4 * s, 0, 0, 36 * s);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 36 * s, 0, Math.PI * 2);
      ctx.fill();

      roundRect(ctx, -18 * s, -20 * s, 36 * s, 38 * s, 6 * s, '#d97706', true, lw);
      roundRect(ctx, -14 * s, -26 * s, 28 * s, 10 * s, 3 * s, '#fef08a', true, lw * 0.8);
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 ${Math.max(8, Math.floor(11 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('SPICE', 0, -2 * s);
      ctx.fillText('BAG🔥', 0, 10 * s);
    } else {
      // Chicken Fillet Roll collectible
      const glow = ctx.createRadialGradient(0, 0, 4 * s, 0, 0, 30 * s);
      glow.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
      glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-0.2);
      roundRect(ctx, -24 * s, -10 * s, 48 * s, 20 * s, 9 * s, '#d97706', true, lw);
      roundRect(ctx, -12 * s, -11 * s, 24 * s, 22 * s, 3 * s, '#e2e8f0', true, lw * 0.8);
    }

    ctx.restore();
  }

  return {
    drawPlayer,
    drawObstacle,
    drawCollectible
  };
})();
