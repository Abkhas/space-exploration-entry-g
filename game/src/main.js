// LOWLIGHT — main.js
// Boot + game loop. With ?shot=1..4 the canvas renders one fixed scene
// deterministically (the screenshot states). Without it, the game is
// playable: WASD thrusts with real drift, SPACE scans the nearest system,
// and the Gloam edge can be drafted for free at hull risk.

import { SAVE, SYSTEMS, LOG, ledgerChecksOut } from './state.js';
import { MAP, EDGES, SHIP_POS, GLOAM, posOf } from './systems.js';
import { SHOTS } from './shots.js';
import { topBar, logPanel } from './hud.js';
import { starfield, nebula, planet, ship, gloamMass, scanPulse, panel, text, label } from './renderer.js';
import { SYSTEM_LOOK } from './systems.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

// --- live game state (playable mode only; shots use the fixed SAVE) --------
const live = {
  x: SHIP_POS.x + 120, y: SHIP_POS.y + 60,
  vx: 0, vy: 0, angle: 0,
  fuel: SAVE.fuel, hull: SAVE.hull, salvage: SAVE.salvage,
  scanCooldown: 0, scanFlash: 0, scanText: '',
  drafting: false,
  log: LOG.map((e) => ({ ...e })),
  message: 'WASD THRUST — SPACE SCAN — RIDE THE VIOLET EDGE',
};

const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space') doScan();
  if (e.code === 'Digit1') chooseRoute('burn');
  if (e.code === 'Digit2') chooseRoute('draft');
});
addEventListener('keyup', (e) => keys.delete(e.code));

function nearestSystem() {
  let best = null, bd = 1e9;
  for (const s of SYSTEMS) {
    const p = posOf(s.id);
    const d = Math.hypot(p.x - live.x, p.y - live.y);
    if (d < bd) { bd = d; best = { sys: s, d }; }
  }
  return best;
}

const SCAN_FINDS = {
  QUARROW: 'DERELICT, +60 SALVAGE',
  SOLENNE: 'SIGNAL CACHE +85',
  VELMARA: 'EVAC SIGNED — +40 FUEL',
  KELLDOR: 'ATLAS FRAGMENT 2/3',
  NIMBUS: 'RINGED GIANT — ICE MOON CHARTED',
  YARROW: 'EVAC DUE DAY 7 — 2 CREW',
  SABLE: 'FIELD BELT — ORE VEIN +40',
  OSTRYN: 'JUNCTION CHARTED — 3 LANES',
  BRAETH: 'HOME PORT — CREW RESTED',
  THRENODY: 'STATIC — THE GLOAM HAS IT',
};

function doScan() {
  if (live.scanCooldown > 0) return;
  const near = nearestSystem();
  if (!near || near.d > 130) {
    live.scanText = 'SCAN — NOTHING IN RANGE — CLOSE ON A SYSTEM';
    live.scanCooldown = 30;
    return;
  }
  const find = SCAN_FINDS[near.sys.id] || 'ANOMALY LOGGED';
  live.scanText = `SCAN ${near.sys.label} — ${find}`;
  live.scanFlash = 50;
  live.scanCooldown = 60;
  live.log.unshift({ time: SAVE.clock, text: `SCAN ${near.sys.label} — ${find}` });
  live.log.length = Math.min(live.log.length, 5);
  if (near.sys.id === 'QUARROW') live.salvage += 60;
  if (near.sys.id === 'VELMARA') live.fuel = Math.min(100, live.fuel + 40);
}

function chooseRoute(kind) {
  if (kind === 'burn') {
    live.fuel = Math.max(0, live.fuel - 14);
    live.message = 'BURN 14 FUEL — DIRECT — HULL SAFE';
  } else {
    live.message = 'DRAFT THE GLOAM — 0 FUEL — HULL −10% — +50 SALVAGE';
    live.salvage += 50;
    live.hull = Math.max(0, live.hull - 10);
  }
}

function step() {
  const thrust = 0.12;
  let ax = 0, ay = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ay -= thrust;
  if (keys.has('KeyS') || keys.has('ArrowDown')) ay += thrust;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ax -= thrust;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ax += thrust;
  const burning = ax !== 0 || ay !== 0;
  if (burning) {
    live.vx += ax; live.vy += ay;
    live.fuel = Math.max(0, live.fuel - 0.02);
    live.angle = Math.atan2(live.vy, live.vx);
  }
  // drift: velocity persists, space drag is nearly nothing
  live.vx *= 0.995; live.vy *= 0.995;
  live.x += live.vx; live.y += live.vy;
  live.x = Math.max(30, Math.min(W - 30, live.x));
  live.y = Math.max(60, Math.min(H - 80, live.y));
  // drafting: inside the Gloam's glowing edge band, the front's current
  // carries the ship for free — and scrapes the hull
  const dGloam = Math.hypot(live.x - GLOAM.cx, live.y - GLOAM.cy);
  live.drafting = dGloam < GLOAM.r * 0.98 && dGloam > GLOAM.r * 0.80;
  if (live.drafting) {
    live.vx += 0.05; live.vy += 0.02;
    live.hull = Math.max(0, live.hull - 0.01);
    live.salvage += 0.05;
  }
  if (live.scanCooldown > 0) live.scanCooldown--;
  if (live.scanFlash > 0) live.scanFlash--;
}

function drawLive() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070b1a'); g.addColorStop(1, '#03040a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  nebula(ctx, W, H, 11);
  starfield(ctx, W, H, 11, 240);
  gloamMass(ctx, GLOAM.cx, GLOAM.cy, GLOAM.r, W, H);
  topBar(ctx, W);
  // edges + nodes
  for (const [a, b, kind] of EDGES) {
    const pa = posOf(a), pb = posOf(b);
    ctx.save();
    if (kind === 'cut') { ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(255, 106, 94, 0.9)'; ctx.lineWidth = 2; }
    else if (kind === 'taken') { ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)'; ctx.lineWidth = 2.5; }
    else { ctx.strokeStyle = 'rgba(127, 212, 232, 0.30)'; ctx.lineWidth = 1.5; }
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.restore();
  }
  for (const s of SYSTEMS) {
    const p = posOf(s.id);
    const look = SYSTEM_LOOK[s.id];
    if (look.kind === 'giant') planet(ctx, p.x, p.y, look.size, look.color, { band: '#b98a4a', ring: true });
    else if (look.kind === 'lost') { ctx.save(); ctx.globalAlpha = 0.55; planet(ctx, p.x, p.y, look.size, look.color); ctx.restore(); }
    else planet(ctx, p.x, p.y, look.size, look.color);
    text(ctx, s.label, p.x + look.size + 6, p.y + 4, { font: `700 11px ${MONO}`, color: s.status === 'LOST' ? '#6a5a8a' : '#e8e4d8' });
  }
  const hp = posOf('HAVEN');
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hp.x, hp.y, 16, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'HAVEN GATE', hp.x + 24, hp.y + 4, { font: `700 11px ${MONO}`, color: '#ffd98a' });
  // ship + drift vector
  const burning = keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD')
    || keys.has('ArrowUp') || keys.has('ArrowDown') || keys.has('ArrowLeft') || keys.has('ArrowRight');
  ship(ctx, live.x, live.y, live.angle, {
    plume: burning ? 1 : 0,
    drift: { x: live.vx * 60, y: live.vy * 60 },
  });
  if (live.scanFlash > 0) scanPulse(ctx, live.x, live.y, 60 + (50 - live.scanFlash) * 2);
  if (live.drafting) {
    text(ctx, 'DRAFTING THE GLOAM — 0 FUEL — HULL SCRAPING', live.x - 140, live.y - 34, { font: `700 12px ${MONO}`, color: '#c9aaff' });
  }
  // scan answer + controls
  if (live.scanText) {
    panel(ctx, 16, 48, 460, 44);
    text(ctx, live.scanText, 28, 76, { font: `700 13px ${MONO}`, color: '#7fd4e8' });
  }
  panel(ctx, 16, 560, 420, 96);
  label(ctx, 'CONTROLS', 28, 578, '#ffb347');
  text(ctx, 'WASD THRUST — SPACE SCAN — [1] BURN 14 FUEL', 28, 600, { font: `12px ${MONO}` });
  text(ctx, '[2] DRAFT THE GLOAM — 0 FUEL, HULL RISK', 28, 620, { font: `12px ${MONO}` });
  text(ctx, live.message, 28, 644, { font: `12px ${MONO}`, color: '#8a94a8' });
  logPanel(ctx, 900, 520, 364, 140, "SHIP'S LOG — LIVE", live.log);
  // live resource strip (same figures as the fixed save, moved by play)
  ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
  ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(0, H - 44, W, 1);
  const strip = { ...SAVE, fuel: Math.round(live.fuel), hull: Math.round(live.hull), salvage: Math.floor(live.salvage) };
  const items = [
    ['FUEL', `${strip.fuel}/100`], ['HULL', `${strip.hull}%`],
    ['SALVAGE', strip.salvage.toLocaleString('en-US')], ['SITES', '41/48'],
    ['CONTRACTS', '19/30'], ['CREW', '14'], ['RELIC', '2/3'],
  ];
  let cx = 14;
  for (const [name, val] of items) {
    label(ctx, name, cx + 4, H - 32);
    text(ctx, val, cx + 4, H - 14, { font: `700 13px ${MONO}` });
    cx += (W - 28) / items.length;
  }
}

// --- boot -------------------------------------------------------------------
if (!ledgerChecksOut()) {
  document.title = 'LOWLIGHT — LEDGER MISMATCH (see console)';
  console.error('LOWLIGHT: ledger rows do not sum to the HUD totals', SAVE);
} else if (SHOTS[shot]) {
  SHOTS[shot](ctx);
  document.title = `LOWLIGHT — shot ${shot}`;
} else {
  document.title = 'LOWLIGHT — SS LOWLIGHT crosses the Gloam';
  const loop = () => { step(); drawLive(); requestAnimationFrame(loop); };
  loop();
}
