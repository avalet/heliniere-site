import { MAP_CONFIG, getUpgradeCost } from './config.js?v=21';
import { createMinionMesh } from './entities.js?v=16';

export function getActiveLanes(mode) {
  return mode === '1v1' ? ['mid'] : ['mid', 'top', 'bot'];
}

export function spawnMinionWave(game) {
  const lanes = getActiveLanes(game.mode);
  lanes.forEach((lane) => {
    const basePts = MAP_CONFIG.lanes[lane];
    ['blue', 'red'].forEach((team) => {
      const pts = team === 'blue' ? basePts : [...basePts].reverse();
      const start = pts[0];
      // 2-row medieval formation: 3 Halberdiers in front + 3 Longbows behind
      const formation = [
        { kind: 'melee', col: -1, row: 0 },
        { kind: 'melee', col: 0, row: 0 },
        { kind: 'melee', col: 1, row: 0 },
        { kind: 'ranged', col: -1, row: 1 },
        { kind: 'ranged', col: 0, row: 1 },
        { kind: 'ranged', col: 1, row: 1 },
      ];
      const fdx = pts[1].x - start.x;
      const fdz = pts[1].z - start.z;
      const flen = Math.hypot(fdx, fdz) || 1;
      const fx = fdx / flen;
      const fz = fdz / flen;
      const rx = -fz;
      const rz = fx;
      formation.forEach(({ kind, col, row }) => {
        const x = start.x + rx * (col * 2.1) - fx * (row * 2.4);
        const z = start.z + rz * (col * 2.1) - fz * (row * 2.4);
        const visual = createMinionMesh(team, kind);
        visual.root.position.set(x, game.world.getGroundY(x, z), z);
        game.scene.add(visual.root);

        const maxHp = kind === 'melee' ? 230 : 155;
        game.minions.push({
          id: `m-${game.nextId++}`,
          kind: 'minion',
          minionType: kind,
          team,
          lane,
          waypoints: pts,
          wpIndex: 1,
          x,
          z,
          radius: 0.72,
          bodyHeight: 1.0,
          hp: maxHp,
          maxHp,
          damage: kind === 'melee' ? 18 : 24,
          range: kind === 'melee' ? 2.8 : 11.5,
          speed: 5.6,
          fireInterval: 1.25,
          cooldown: Math.random() * 0.4,
          alive: true,
          visual,
        });
      });
    });
  });
}

function getAllEnemiesFor(game, team) {
  const opp = team === 'blue' ? 'red' : 'blue';
  const out = [];
  for (const h of game.heroes) {
    if (h.alive && h.team === opp) out.push(h);
  }
  for (const m of game.minions) {
    if (m.alive && m.team === opp) out.push(m);
  }
  for (const t of game.world.towers) {
    if (t.alive && t.team === opp) out.push(t);
  }
  if (game.world.nexuses[opp].alive) out.push(game.world.nexuses[opp]);
  return out;
}

function findClosestInRange(x, z, list, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    const d = Math.hypot(e.x - x, e.z - z);
    if (d <= bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

export function updateMinions(game, dt) {
  for (let i = game.minions.length - 1; i >= 0; i--) {
    const m = game.minions[i];
    if (!m.alive) {
      game.scene.remove(m.visual.root);
      game.minions.splice(i, 1);
      continue;
    }
    m.cooldown = Math.max(0, m.cooldown - dt);

    const opp = m.team === 'blue' ? 'red' : 'blue';
    // Prioritize enemy minions, then enemy heroes, then towers/nexus
    let target = findClosestInRange(
      m.x,
      m.z,
      game.minions.filter((o) => o.team === opp && o.alive),
      12.5
    );
    if (!target) {
      target = findClosestInRange(
        m.x,
        m.z,
        game.heroes.filter((h) => h.team === opp && h.alive && !h.inBrush),
        11.0
      );
    }
    if (!target) {
      const structs = game.world.towers.filter((s) => s.team === opp && s.alive);
      target = findClosestInRange(m.x, m.z, structs, 15.0);
    }
    if (!target && game.world.nexuses[opp].alive) {
      const nx = game.world.nexuses[opp];
      if (Math.hypot(nx.x - m.x, nx.z - m.z) <= 32.0) target = nx;
    }

    let desiredDx = 0;
    let desiredDz = 0;
    let wantsMove = false;

    if (target) {
      const dx = target.x - m.x;
      const dz = target.z - m.z;
      const dist = Math.hypot(dx, dz);
      const effRange = m.range + (target.radius || 0.9);
      if (dist > effRange) {
        desiredDx = dx;
        desiredDz = dz;
        wantsMove = true;
      } else if (m.cooldown <= 0) {
        m.cooldown = m.fireInterval;
        if (m.minionType === 'ranged') {
          const sy = game.world.getGroundY(m.x, m.z);
          const tyBase = game.world.getGroundY(target.x, target.z);
          game.spawnProjectile({
            owner: m,
            team: m.team,
            x: m.x,
            y: sy + 1.2,
            z: m.z,
            tx: target.x,
            ty: tyBase + (target.bodyHeight ? target.bodyHeight * 0.5 : 1.0),
            tz: target.z,
            speed: 24,
            damage: m.damage,
            color: m.team === 'blue' ? 0x7dd3fc : 0xfda4af,
            radius: 0.25,
          });
        } else {
          game.applyDamage(target, m.damage, m, false);
        }
      }
      m.visual.root.rotation.y = Math.atan2(-dx, -dz);
    } else {
      const lastIdx = m.waypoints.length - 1;
      const onFinalWp = m.wpIndex >= lastIdx;
      const nx = game.world.nexuses[opp];
      const wp = onFinalWp && nx.alive && Math.hypot(m.waypoints[lastIdx].x - m.x, m.waypoints[lastIdx].z - m.z) < 18.0
        ? { x: nx.x, z: nx.z }
        : m.waypoints[Math.min(m.wpIndex, lastIdx)];
      const dx = wp.x - m.x;
      const dz = wp.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 9.0 && m.wpIndex < lastIdx) {
        m.wpIndex++;
      } else if (dist > 0.2) {
        desiredDx = dx;
        desiredDz = dz;
        wantsMove = true;
      }
    }

    if (wantsMove) {
      const dLen = Math.hypot(desiredDx, desiredDz) || 1;
      let mx = desiredDx / dLen;
      let mz = desiredDz / dLen;

      // Smooth obstacle-avoidance slalom around castles, trees & buildings in front of the minion
      if (m._unstuckTimer > 0) {
        m._unstuckTimer = Math.max(0, m._unstuckTimer - dt);
        mx = m._unstuckX;
        mz = m._unstuckZ;
      } else {
        const cols = game.world.colliders || [];
        for (let ci = 0; ci < cols.length; ci++) {
          const c = cols[ci];
          const cx = c.x !== undefined ? c.x : (c.minX + c.maxX) * 0.5;
          const cz = c.z !== undefined ? c.z : (c.minZ + c.maxZ) * 0.5;
          const cRad = c.r !== undefined
            ? c.r
            : c.hx !== undefined
              ? Math.max(c.hx, c.hz)
              : Math.max((c.maxX - c.minX) * 0.5, (c.maxZ - c.minZ) * 0.5);
          const vx = cx - m.x;
          const vz = cz - m.z;
          const proj = vx * mx + vz * mz;
          if (proj <= 0 || proj > cRad + 7.5 || proj > dLen + 1.0) continue;
          const perp = vx * -mz + vz * mx;
          const clearR = cRad + m.radius + 1.65;
          if (Math.abs(perp) < clearR) {
            if (!m._avoidSide) m._avoidSide = (perp >= 0 ? -1 : 1);
            const side = m._avoidSide;
            const detX = cx + (-mz * side) * (clearR + 1.2);
            const detZ = cz + (mx * side) * (clearR + 1.2);
            const ddx = detX - m.x;
            const ddz = detZ - m.z;
            const ddl = Math.hypot(ddx, ddz) || 1;
            mx = ddx / ddl;
            mz = ddz / ddl;
            break;
          }
        }
        // Lightweight stuck recovery if a minion gets pinned on any corner
        m._stuckCheck = (m._stuckCheck ?? 0.6) - dt;
        if (m._stuckCheck <= 0) {
          if (m._stuckX !== undefined) {
            if (Math.hypot(m.x - m._stuckX, m.z - m._stuckZ) < 0.65) {
              m._avoidSide = -(m._avoidSide || (Math.random() < 0.5 ? 1 : -1));
              m._unstuckX = -mz * m._avoidSide;
              m._unstuckZ = mx * m._avoidSide;
              m._unstuckTimer = 0.75;
            }
          }
          m._stuckCheck = 0.6;
          m._stuckX = m.x;
          m._stuckZ = m.z;
        }
      }

      m.x += mx * m.speed * dt;
      m.z += mz * m.speed * dt;
      if (!target) m.visual.root.rotation.y = Math.atan2(-mx, -mz);
    } else {
      m._unstuckTimer = 0;
      m._stuckX = m.x;
      m._stuckZ = m.z;
    }

    const pos = { x: m.x, z: m.z };
    game.world.resolveCollision(pos, m.radius);
    m.x = pos.x;
    m.z = pos.z;
    const gy = game.world.getGroundY(m.x, m.z);
    m.y = gy;
    m.visual.root.position.set(m.x, gy, m.z);
    m.visual.bar.update(m.hp / m.maxHp, m.team === 'blue' ? '#38bdf8' : '#f87171');
  }
}

export function updateAiHero(game, hero, dt) {
  if (!hero.alive) return;

  const diff = hero.aiDiff || null;

  // Auto-buy Armory upgrades (lower skill AIs delay spending gold like beginners)
  const order = ['blade', 'boots', 'armor'];
  const pick = order[(hero.upgrades.blade + hero.upgrades.boots + hero.upgrades.armor) % order.length];
  const cost = getUpgradeCost(pick, hero.upgrades[pick]);
  const goldBuffer = diff ? (diff.upgradeDelay || 0) : 0;
  if (hero.gold >= cost + goldBuffer) {
    game.buyUpgrade(hero, pick, true);
  }

  const opp = hero.team === 'blue' ? 'red' : 'blue';
  const fountain = game.world.fountains[hero.team];
  const basePts = MAP_CONFIG.lanes[hero.lane || 'mid'];
  const lanePts = hero.team === 'blue' ? basePts : [...basePts].reverse();

  // Check if any enemy tower is currently targeting this hero
  const dangerousTower = [...game.world.towers, game.world.nexuses[opp]].find(
    (s) => s.alive && s.team === opp && s.target === hero
  );

  let moveTx = hero.x;
  let moveTz = hero.z;
  let run = false;
  let attackTarget = null;

  // 1) Retreat when low HP or tanking tower shot without safety
  const retreatHp = diff ? diff.retreatHp : 0.28;
  if (hero.hp / hero.maxHp < retreatHp || dangerousTower) {
    moveTx = fountain.x;
    moveTz = fountain.z;
    run = true;
    // Use heal spell if available (beginners forget clutch Heal)
    if ((!diff || diff.useHealSpell) && hero.hp / hero.maxHp < retreatHp + 0.1 && hero.spellCooldowns.right <= 0) {
      game.castSpell(hero, 'right');
    }
  } else {
    // 2) Seek nearby combat target (paced by AI reaction interval & awareness range)
    const reactIv = diff ? (diff.reactInterval || 0) : 0;
    const awareMult = diff ? (diff.visionAwareness || 1.0) : 1.0;
    const aiRange = Math.min(hero.attackRange, 40);
    const scanDist = (aiRange + 11.0) * awareMult;

    hero._aiReactTimer = (hero._aiReactTimer ?? 0) - dt;
    const cached = hero._aiTarget;
    const cachedValid = cached && cached.alive && !(cached.kind === 'hero' && cached.inBrush)
      && Math.hypot(cached.x - hero.x, cached.z - hero.z) <= scanDist + 2.0;

    if (reactIv > 0 && hero._aiReactTimer > 0 && cachedValid) {
      attackTarget = cached;
    } else {
      hero._aiReactTimer = reactIv;
      const enemies = getAllEnemiesFor(game, hero.team).filter((e) => {
        if (e.kind === 'hero' && e.inBrush) return false;
        // Don't bonk a Royal-Warded King or dive enemy castle/King alone unless friendly minions are close enough to tank
        if (e.isNexus && game.isKingVulnerable && !game.isKingVulnerable(e.team)) return false;
        if (e.isNexus || e.turretOrigin) {
          const tankRadius = e.isNexus ? e.range + 4.0 : e.range - 1.5;
          const allyMinionsNear = game.minions.some(
            (m) => m.alive && m.team === hero.team && Math.hypot(m.x - e.x, m.z - e.z) < tankRadius
          );
          return allyMinionsNear || e.hp < e.maxHp * (e.isNexus ? 0.4 : 0.25);
        }
        return true;
      });
      attackTarget = findClosestInRange(hero.x, hero.z, enemies, scanDist);
      hero._aiTarget = attackTarget;
    }

    if (attackTarget) {
      const dist = Math.hypot(attackTarget.x - hero.x, attackTarget.z - hero.z);
      const isSword = hero.classId === 'sword';
      const isSniper = hero.classId === 'sniper';
      const desiredRange = isSword ? 4.2 : isSniper ? 26.5 : hero.attackRange * 0.82;
      const canKite = !diff || diff.canKite !== false;
      const kiteDist = !canKite ? 0 : (isSniper ? 13.5 : isSword ? 0 : hero.attackRange * 0.42);

      if (dist > desiredRange) {
        moveTx = attackTarget.x;
        moveTz = attackTarget.z;
      } else if (kiteDist > 0 && dist < kiteDist && attackTarget.kind !== 'minion') {
        // Sideways strafe-kite instead of backing straight away (keeps gun firing forward/sideways)
        const toX = (attackTarget.x - hero.x) / Math.max(0.01, dist);
        const toZ = (attackTarget.z - hero.z) / Math.max(0.01, dist);
        hero.strafeTimer = (hero.strafeTimer ?? 2.0) - dt;
        if (hero.strafeTimer <= 0) {
          hero.strafeDir = -(hero.strafeDir || 1);
          hero.strafeTimer = 1.8 + Math.random() * 1.1;
        }
        const sDir = hero.strafeDir || 1;
        const sx = -toZ * sDir - toX * 0.1;
        const sz = toX * sDir - toZ * 0.1;
        const sLen = Math.max(0.01, Math.hypot(sx, sz));
        moveTx = hero.x + (sx / sLen) * 6;
        moveTz = hero.z + (sz / sLen) * 6;
      } else {
        moveTx = hero.x;
        moveTz = hero.z;
      }
    } else {
      // Advance safely along assigned lane, then push into the enemy King once past the final waypoint
      const lastIdx = lanePts.length - 1;
      const wp = lanePts[Math.min(hero.wpIndex, lastIdx)];
      const enemyNx = game.world.nexuses[opp];
      if (hero.wpIndex >= lastIdx && Math.hypot(wp.x - hero.x, wp.z - hero.z) < 16 && enemyNx.alive) {
        moveTx = enemyNx.x;
        moveTz = enemyNx.z;
      } else {
        moveTx = wp.x;
        moveTz = wp.z;
        if (Math.hypot(wp.x - hero.x, wp.z - hero.z) < 12 && hero.wpIndex < lastIdx) {
          hero.wpIndex++;
        }
      }
      // If far behind front, sprint
      run = Math.hypot(moveTx - hero.x, moveTz - hero.z) > 26;
    }
  }

  // Proactive Nexus avoidance + reactive stuck recovery so AI never pins on base cores or walls
  const dxRaw = moveTx - hero.x;
  const dzRaw = moveTz - hero.z;
  const dRaw = Math.hypot(dxRaw, dzRaw);
  let moveNx = dRaw > 0.001 ? dxRaw / dRaw : 0;
  let moveNz = dRaw > 0.001 ? dzRaw / dRaw : 0;
  let detoured = false;

  if (dRaw > 0.7 && !hero.chargeState && !hero.cloudRide) {
    // 1) Keep routing smoothly around Nexuses when passing by (don't detour away from an enemy King we're sieging!)
    const allNexuses = [game.world.nexuses.blue, game.world.nexuses.red];
    for (const nxObj of allNexuses) {
      if (!nxObj || !nxObj.alive || nxObj === attackTarget) continue;
      const clearR = 6.4 + (hero.radius || 0.9) + 2.6;
      const vx = nxObj.x - hero.x;
      const vz = nxObj.z - hero.z;
      const proj = vx * moveNx + vz * moveNz;
      if (proj <= -clearR * 0.15 || proj >= Math.min(dRaw, 34)) continue;
      const perp = vx * -moveNz + vz * moveNx;
      if (Math.abs(perp) < clearR) {
        if (hero._avoidNexusId !== nxObj.id || !hero._avoidSide) {
          hero._avoidNexusId = nxObj.id;
          if (Math.abs(perp) >= 0.8) {
            hero._avoidSide = perp > 0 ? -1 : 1;
          } else {
            hero._avoidSide = hero.lane === 'top' ? -1 : hero.lane === 'bot' ? 1 : ((hero.seed || 0) > 3 ? 1 : -1);
          }
        }
        const side = hero._avoidSide;
        const detX = nxObj.x + (-moveNz * side) * (clearR + 1.8);
        const detZ = nxObj.z + (moveNx * side) * (clearR + 1.8);
        const ddx = detX - hero.x;
        const ddz = detZ - hero.z;
        const ddl = Math.hypot(ddx, ddz);
        if (ddl > 0.05) {
          moveNx = ddx / ddl;
          moveNz = ddz / ddl;
          detoured = true;
        }
        break;
      }
    }
    if (!detoured) {
      hero._avoidNexusId = null;
    }

    // 2) Reactive stuck detection (handles towers, walls, custom buildings & corner pins)
    if (hero._unstuckTimer > 0) {
      hero._unstuckTimer = Math.max(0, hero._unstuckTimer - dt);
      moveNx = hero._unstuckX;
      moveNz = hero._unstuckZ;
    } else if (dRaw > 2.2) {
      hero._stuckCheckTimer = (hero._stuckCheckTimer ?? 0.55) - dt;
      if (hero._stuckCheckTimer <= 0) {
        if (hero._stuckX !== undefined && hero._stuckZ !== undefined) {
          const moved = Math.hypot(hero.x - hero._stuckX, hero.z - hero._stuckZ);
          if (moved < 1.2) {
            hero._avoidSide = -(hero._avoidSide || (Math.random() < 0.5 ? 1 : -1));
            const s = hero._avoidSide;
            let ex = -moveNz * s;
            let ez = moveNx * s;
            // Bias slightly away from the closest blocking collider if one is right next to us
            let closestCol = null;
            let closestD = 12;
            const cols = game.world.colliders || [];
            for (let i = 0; i < cols.length; i++) {
              const c = cols[i];
              const cx = c.x !== undefined ? c.x : (c.minX + c.maxX) * 0.5;
              const cz = c.z !== undefined ? c.z : (c.minZ + c.maxZ) * 0.5;
              const cd = Math.hypot(hero.x - cx, hero.z - cz);
              if (cd < closestD) {
                closestD = cd;
                closestCol = { cx, cz };
              }
            }
            if (closestCol && closestD > 0.05) {
              ex += ((hero.x - closestCol.cx) / closestD) * 0.45;
              ez += ((hero.z - closestCol.cz) / closestD) * 0.45;
            }
            const el = Math.max(0.01, Math.hypot(ex, ez));
            hero._unstuckX = ex / el;
            hero._unstuckZ = ez / el;
            hero._unstuckTimer = 0.9;
            moveNx = hero._unstuckX;
            moveNz = hero._unstuckZ;
          }
        }
        hero._stuckCheckTimer = 0.55;
        hero._stuckX = hero.x;
        hero._stuckZ = hero.z;
      }
    } else {
      hero._stuckCheckTimer = 0.55;
      hero._stuckX = hero.x;
      hero._stuckZ = hero.z;
    }
  } else {
    hero._unstuckTimer = 0;
    hero._stuckCheckTimer = 0.55;
    hero._stuckX = hero.x;
    hero._stuckZ = hero.z;
  }

  // Apply AI movement
  const d = dRaw;
  if (d > 0.7 && !hero.chargeState && !hero.cloudRide) {
    const nx = moveNx;
    const nz = moveNz;
    const isShooting = hero.fireAimTimer > 0;
    const aimDirX = -Math.sin(hero.aimYaw ?? hero.yaw);
    const aimDirZ = -Math.cos(hero.aimYaw ?? hero.yaw);
    const mv = game._computeShootMoveSpeed(hero, run, nx, nz, aimDirX, aimDirZ, isShooting);
    const fbMult = hero.fireballTimer > 0 ? hero.cls.centerSkill.speedMult : 1;
    const scopeMult = (hero.classId === 'sniper' && hero.scopeTimer > 0) ? (hero.cls.centerSkill.moveMult || 0.72) : 1;
    const spd = mv.baseSpeed * fbMult * scopeMult * (hero.homeguardTimer > 0 ? 1.24 : 1) * (hero.hasteTimer > 0 ? 1.22 : 1) * (hero.slowTimer > 0 ? 0.65 : 1);
    hero.x += nx * spd * dt;
    hero.z += nz * spd * dt;
    hero.yaw = isShooting ? (hero.aimYaw ?? hero.yaw) : Math.atan2(-nx, -nz);
    hero.isMoving = true;
    hero.moveDirX = nx;
    hero.moveDirZ = nz;
    hero.moveRelDot = isShooting ? mv.dot : 1;
    hero.animSpeed = spd;
    hero.animMode = mv.effectiveMode;
  } else {
    hero.isMoving = false;
    hero.moveDirX = 0;
    hero.moveDirZ = 0;
    hero.moveRelDot = 1;
    hero.animSpeed = 0;
    hero.animMode = 'idle';
  }

  // Execute role-aware attack & skills
  if (attackTarget) {
    const tx = attackTarget.x;
    const tz = attackTarget.z;
    const dist = Math.hypot(tx - hero.x, tz - hero.z);
    if (!hero.isMoving) {
      hero.yaw = Math.atan2(-(tx - hero.x), -(tz - hero.z));
    }

    const allowCenter = !diff || (diff.useCenterSkill && Math.random() < (diff.centerChance ?? 1));
    if (allowCenter && hero.classId === 'sword' && attackTarget.kind === 'hero' && dist > 7.5 && dist < 15.5) {
      if (hero.centerCooldown <= 0) game.castCenterSkill(hero);
    }
    if (allowCenter && hero.classId === 'auto' && attackTarget.kind === 'hero' && dist < 12.0 && hero.centerCooldown <= 0) {
      game.castCenterSkill(hero);
    }
    if (hero.classId === 'sniper' && hero.scopeTimer > 0 && (dist < 14.0 || hero.hp / hero.maxHp < retreatHp)) {
      hero.scopeTimer = 0;
    }
    if (allowCenter && hero.classId === 'sniper' && attackTarget.kind === 'hero' && dist > 18.0 && dist < 38.0 && hero.scopeTimer <= 0 && hero.centerCooldown <= 0) {
      game.castCenterSkill(hero);
    }

    if (dist <= Math.min(hero.attackRange, 42) + (attackTarget.radius || 0.8)) {
      if (hero.attackCooldown <= 0) {
        if (diff && diff.aimMissChance > 0 && Math.random() < diff.aimMissChance) {
          // Beginner hesitation / missed opening (same damage & cooldown stats as player)
          hero.attackCooldown = hero.attackInterval * 0.65 + (diff.attackDelay || 0);
        } else {
          game.tryBasicAttack(hero, attackTarget);
          if (diff && diff.attackDelay > 0) {
            hero.attackCooldown += diff.attackDelay * (0.6 + Math.random() * 0.8);
          }
        }
      }
      if (attackTarget.kind === 'hero') {
        const skillChance = diff ? (diff.skillChance ?? 1) : 1;
        const allowUlt = !diff || diff.useUlt !== false;
        if (allowUlt && hero.skillCooldowns.left <= 0 && hero.mana >= 100 && attackTarget.hp / attackTarget.maxHp < 0.75 && Math.random() < skillChance) {
          game.castSkill(hero, 'left', attackTarget);
        } else if (hero.skillCooldowns.up <= 0 && hero.mana >= 45 && Math.random() < skillChance) {
          game.castSkill(hero, 'up', attackTarget);
        }
      }
    }
  } else if (hero.classId === 'sniper' && hero.scopeTimer > 0) {
    hero.scopeTimer = 0;
  }
}

export function updateJungleGolems(game, dt, time) {
  for (const g of game.golems) {
    if (!g.alive) {
      g.respawnTimer -= dt;
      if (g.respawnTimer <= 0) {
        g.alive = true;
        g.hp = g.maxHp;
        g.x = g.homeX;
        g.z = g.homeZ;
        g.target = null;
        g.visual.root.visible = true;
      }
      continue;
    }

    g.cooldown = Math.max(0, g.cooldown - dt);
    g.visual.core.rotation.y += dt * 1.6;
    g.visual.torso.position.y = 1.9 + Math.sin(time * 2.2 + g.homeX) * 0.1;

    if (g.target && (!g.target.alive || Math.hypot(g.target.x - g.homeX, g.target.z - g.homeZ) > 18)) {
      g.target = null;
    }

    if (g.target) {
      const dx = g.target.x - g.x;
      const dz = g.target.z - g.z;
      const d = Math.hypot(dx, dz);
      g.visual.root.rotation.y = Math.atan2(-dx, -dz);
      if (d > 3.6) {
        g.x += (dx / d) * 5.2 * dt;
        g.z += (dz / d) * 5.2 * dt;
      } else if (g.cooldown <= 0) {
        g.cooldown = 1.3;
        game.applyDamage(g.target, g.damage, g, false);
      }
    } else {
      const dx = g.homeX - g.x;
      const dz = g.homeZ - g.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.4) {
        g.x += (dx / d) * 4.5 * dt;
        g.z += (dz / d) * 4.5 * dt;
      } else if (g.hp < g.maxHp) {
        g.hp = Math.min(g.maxHp, g.hp + 45 * dt);
      }
    }

    const gy = game.world.getGroundY(g.x, g.z);
    g.y = gy;
    g.visual.root.position.set(g.x, gy, g.z);
    g.visual.bar.update(g.hp / g.maxHp, '#fbbf24');
  }
}
