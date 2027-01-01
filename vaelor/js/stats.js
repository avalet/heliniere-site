import { ROLE_ORDER } from './config.js?v=19';

const STORAGE_KEY = 'vaelor_balance_stats_v1';
const MAX_HISTORY = 20;

function emptyRoleAgg() {
  return {
    games: 0,
    wins: 0,
    sumKills: 0,
    sumDeaths: 0,
    sumAssists: 0,
    sumHeroDamage: 0,
    sumDpm: 0,
    sumDamageTaken: 0,
    sumShieldAbsorbed: 0,
    sumHealingDone: 0,
    sumBasicFired: 0,
    sumBasicHit: 0,
    sumTowerDamage: 0,
    sumCenterUses: 0,
    sumJungleKills: 0,
  };
}

function emptyStore() {
  const roles = {};
  ROLE_ORDER.forEach((r) => {
    roles[r] = emptyRoleAgg();
  });
  return { version: 1, roles, history: [] };
}

export class BalanceStatsTracker {
  constructor() {
    this.store = this._load();
  }

  _load() {
    try {
      if (typeof localStorage === 'undefined') return emptyStore();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw);
      const store = emptyStore();
      if (parsed && typeof parsed === 'object') {
        if (parsed.roles && typeof parsed.roles === 'object') {
          ROLE_ORDER.forEach((r) => {
            if (parsed.roles[r]) {
              store.roles[r] = { ...emptyRoleAgg(), ...parsed.roles[r] };
            }
          });
        }
        if (Array.isArray(parsed.history)) {
          store.history = parsed.history.slice(-MAX_HISTORY);
        }
      }
      return store;
    } catch {
      return emptyStore();
    }
  }

  _save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store));
      }
    } catch {
      // Ignore storage quota or sandbox restrictions
    }
  }

  initHeroStats(hero) {
    hero.stats = {
      heroDamage: 0,
      totalDamage: 0,
      damageTaken: 0,
      shieldAbsorbed: 0,
      healingDone: 0,
      towerDamage: 0,
      basicFired: 0,
      basicHit: 0,
      skillsUsed: 0,
      centerUses: 0,
      jungleKills: 0,
    };
  }

  buildMatchRows(game, winnerTeam = null) {
    const minutes = Math.max(0.25, (game.matchTime || 0) / 60);
    return (game.heroes || []).map((h) => {
      const s = h.stats || {};
      const heroDamage = Math.round(s.heroDamage || 0);
      const fired = s.basicFired || 0;
      const hit = s.basicHit || 0;
      return {
        role: h.classId,
        name: h.name,
        team: h.team,
        isPlayer: Boolean(h.isPlayer),
        won: winnerTeam ? h.team === winnerTeam : null,
        level: h.level || 1,
        kills: h.kills || 0,
        deaths: h.deaths || 0,
        assists: h.assists || 0,
        heroDamage,
        totalDamage: Math.round(s.totalDamage || 0),
        dpm: Math.round(heroDamage / minutes),
        damageTaken: Math.round(s.damageTaken || 0),
        shieldAbsorbed: Math.round(s.shieldAbsorbed || 0),
        healingDone: Math.round(s.healingDone || 0),
        accuracyPct: fired > 0 ? Math.round((hit / fired) * 100) : 0,
        basicFired: fired,
        basicHit: hit,
        towerDamage: Math.round(s.towerDamage || 0),
        cs: h.minionKills || 0,
        jungleKills: s.jungleKills || 0,
        skillsUsed: s.skillsUsed || 0,
        centerUses: s.centerUses || 0,
        gold: Math.round(h.totalGold || h.gold || 0),
      };
    });
  }

  recordMatch(game, winnerTeam = null, isSnapshot = false) {
    const rows = this.buildMatchRows(game, winnerTeam);
    rows.forEach((row) => {
      if (!this.store.roles[row.role]) this.store.roles[row.role] = emptyRoleAgg();
      const agg = this.store.roles[row.role];
      agg.games += 1;
      if (row.won === true) agg.wins += 1;
      agg.sumKills += row.kills;
      agg.sumDeaths += row.deaths;
      agg.sumAssists += row.assists;
      agg.sumHeroDamage += row.heroDamage;
      agg.sumDpm += row.dpm;
      agg.sumDamageTaken += row.damageTaken;
      agg.sumShieldAbsorbed += row.shieldAbsorbed;
      agg.sumHealingDone += row.healingDone;
      agg.sumBasicFired += row.basicFired;
      agg.sumBasicHit += row.basicHit;
      agg.sumTowerDamage += row.towerDamage;
      agg.sumCenterUses += row.centerUses;
      agg.sumJungleKills += row.jungleKills;
    });

    this.store.history.push({
      ts: new Date().toISOString(),
      mode: game.mode || '3v3',
      durationSec: Math.round(game.matchTime || 0),
      winnerTeam: winnerTeam || 'snapshot',
      isSnapshot: Boolean(isSnapshot),
      rows,
    });
    if (this.store.history.length > MAX_HISTORY) {
      this.store.history = this.store.history.slice(-MAX_HISTORY);
    }
    this._save();
    return rows;
  }

  getRoleSummary() {
    const active = ROLE_ORDER.map((r) => this.store.roles[r] || emptyRoleAgg());
    const played = active.filter((a) => a.games > 0);
    const meanDpm = played.length > 0
      ? played.reduce((acc, a) => acc + a.sumDpm / a.games, 0) / played.length
      : 0;

    return ROLE_ORDER.map((role) => {
      const a = this.store.roles[role] || emptyRoleAgg();
      const g = a.games;
      const avgDpm = g > 0 ? Math.round(a.sumDpm / g) : 0;
      const deltaPct = g > 0 && meanDpm > 0 ? Math.round(((avgDpm - meanDpm) / meanDpm) * 100) : 0;
      let flag = 'NODATA';
      if (g > 0) {
        if (deltaPct > 18) flag = 'STRONG';
        else if (deltaPct < -18) flag = 'WEAK';
        else flag = 'BALANCED';
      }
      return {
        role,
        games: g,
        winRate: g > 0 ? Math.round((a.wins / g) * 100) : 0,
        avgKills: g > 0 ? +(a.sumKills / g).toFixed(1) : 0,
        avgDeaths: g > 0 ? +(a.sumDeaths / g).toFixed(1) : 0,
        avgHeroDmg: g > 0 ? Math.round(a.sumHeroDamage / g) : 0,
        avgDpm,
        avgTaken: g > 0 ? Math.round(a.sumDamageTaken / g) : 0,
        accuracyPct: a.sumBasicFired > 0 ? Math.round((a.sumBasicHit / a.sumBasicFired) * 100) : 0,
        avgTowerDmg: g > 0 ? Math.round(a.sumTowerDamage / g) : 0,
        avgCenterUses: g > 0 ? +(a.sumCenterUses / g).toFixed(1) : 0,
        deltaPct,
        flag,
      };
    });
  }

  getMatchCount() {
    return this.store.history.length;
  }

  exportJson(game) {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        matchesRecorded: this.store.history.length,
        liveMatch: game ? this.buildMatchRows(game, null) : [],
        roleSummary: this.getRoleSummary(),
        history: this.store.history.slice(-10),
      },
      null,
      2
    );
  }

  exportCsv(game) {
    const header = [
      'scope', 'role', 'name', 'team', 'kills', 'deaths', 'assists',
      'heroDamage', 'dpm', 'damageTaken', 'accuracyPct', 'towerDamage',
      'cs', 'jungleKills', 'centerUses', 'gold', 'flag', 'winRate', 'games',
    ].join(',');
    const lines = [header];

    if (game) {
      this.buildMatchRows(game, null).forEach((r) => {
        lines.push([
          'live', r.role, `"${String(r.name).replace(/"/g, '""')}"`, r.team,
          r.kills, r.deaths, r.assists, r.heroDamage, r.dpm, r.damageTaken,
          r.accuracyPct, r.towerDamage, r.cs, r.jungleKills, r.centerUses, r.gold,
          '', '', 1,
        ].join(','));
      });
    }

    this.getRoleSummary().forEach((s) => {
      lines.push([
        'alltime', s.role, s.role, 'all',
        s.avgKills, s.avgDeaths, 0, s.avgHeroDmg, s.avgDpm, s.avgTaken,
        s.accuracyPct, s.avgTowerDmg, 0, 0, s.avgCenterUses, 0,
        s.flag, s.winRate, s.games,
      ].join(','));
    });

    return lines.join('\n');
  }

  resetSaved() {
    this.store = emptyStore();
    this._save();
  }
}
