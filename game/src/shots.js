// LOWLIGHT — shots.js
// The four deterministic ?shot= scenes. All four share the same save state
// (state.js) and the same ship silhouette; only the view changes.

import { SAVE, SYSTEMS, LOG, HAVEN } from './state.js';
import { MAP, EDGES, SHIP_POS, GLOAM, SYSTEM_LOOK, posOf, systemById } from './systems.js';
import {
  PALETTE, starfield, nebula, planet, ship, gloamMass, scanPulse,
  panel, text, label, hbar,
} from './renderer.js';
import { topBar, resourceStrip, logPanel, decisionPanel, ledgerTable, budgetPanel, frontLogPanel } from './hud.js';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const W = 1280, H = 720;

function base(ctx, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070b1a');
  g.addColorStop(0.6, '#05070f');
  g.addColorStop(1, '#03040a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  nebula(ctx, W, H, seed);
  starfield(ctx, W, H, seed, 240);
  topBar(ctx, W);
  // bottom resource strip
  ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
  ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, H - 44, W, 1);
  resourceStrip(ctx, 14, H - 42, W - 28);
}

function nodeColor(id) {
  const s = systemById(id);
  if (!s) return PALETTE.ink;
  if (s.status === 'LOST') return '#6a5a8a';
  if (s.status === 'DIM') return '#b9a5e8';
  return PALETTE.ink;
}

// Mini chart for shots 2–4: the whole web shrunk into a box, with the
// Gloam corner, the ship, and the current next-waypoint arrow.
export function miniMap(ctx, x, y, w, h, opts = {}) {
  const { highlight = null, waypoint = 'HAVEN', waypointLabel = 'NEXT WAYPOINT' } = opts;
  panel(ctx, x, y, w, h);
  label(ctx, 'CHART — 10 SYSTEMS', x + 12, y + 16, PALETTE.amber);
  // fit the map into the box, centred horizontally
  const mx = 60, my = 60, mw = 1080, mh = 620;
  const sx = (w - 40) / mw, sy = (h - 56) / mh;
  const s = Math.min(sx, sy);
  const ox = x + 20 + ((w - 40) - mw * s) / 2 - mx * s, oy = y + 30 - my * s;
  const P = (id) => { const p = posOf(id); return { x: ox + p.x * s, y: oy + p.y * s }; };
  // gloam corner
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.clip();
  const gg = ctx.createRadialGradient(x + w + 30, y - 30, 10, x + w + 30, y - 30, w * 0.55);
  gg.addColorStop(0, 'rgba(23, 18, 38, 0.95)');
  gg.addColorStop(1, 'rgba(23, 18, 38, 0)');
  ctx.fillStyle = gg;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  // edges
  for (const [a, b, kind] of EDGES) {
    const pa = P(a), pb = P(b);
    ctx.save();
    if (kind === 'cut') { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255, 106, 94, 0.8)'; }
    else if (kind === 'taken') { ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)'; ctx.lineWidth = 2; }
    else ctx.strokeStyle = 'rgba(127, 212, 232, 0.25)';
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.restore();
  }
  // nodes
  for (const sys of SYSTEMS) {
    const p = P(sys.id);
    const look = SYSTEM_LOOK[sys.id];
    ctx.fillStyle = sys.status === 'LOST' ? '#4a3a68' : sys.status === 'DIM' ? '#8a76c8' : look.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, sys.id === 'NIMBUS' ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    if (sys.id === highlight) {
      ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '◆ NEW', p.x + 12, p.y - 6, { font: `700 10px ${MONO}`, color: PALETTE.amber });
    }
  }
  const hp = P('HAVEN');
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(hp.x, hp.y, 7, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'HAVEN GATE', hp.x + 10, hp.y + 3, { font: `600 9px ${MONO}`, color: '#ffd98a' });
  // ship
  const sp = { x: ox + SHIP_POS.x * s, y: oy + SHIP_POS.y * s };
  ship(ctx, sp.x, sp.y, 0, { scale: 0.55 });
  // waypoint arrow: ship -> waypoint
  const wp = P(waypoint);
  ctx.save();
  ctx.strokeStyle = PALETTE.amber; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(wp.x, wp.y); ctx.stroke();
  ctx.restore();
  text(ctx, `${waypointLabel}: ${systemById(waypoint).label}`, x + 12, y + h - 10, { font: `700 10px ${MONO}`, color: PALETTE.amber });
}

// ---- shot 1: COVER — the chart + the route decision -----------------------
export function shot1(ctx) {
  base(ctx, 11);
  // Gloam mass eating the top-right corner of the map — drawn after the
  // base so it darkens the corner, then the top bar is re-drawn over it.
  gloamMass(ctx, GLOAM.cx, GLOAM.cy, GLOAM.r, W, H);
  topBar(ctx, W);
  // projected front line
  ctx.save();
  ctx.strokeStyle = 'rgba(165, 130, 255, 0.85)';
  ctx.setLineDash([10, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(GLOAM.line[0].x, GLOAM.line[0].y);
  ctx.lineTo(GLOAM.line[1].x, GLOAM.line[1].y);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'PROJECTED FRONT', 712, 88, { font: `600 10px ${MONO}`, color: '#c9aaff', spacing: 2 });
  // edges
  for (const [a, b, kind] of EDGES) {
    const pa = posOf(a), pb = posOf(b);
    ctx.save();
    if (kind === 'cut') {
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = 'rgba(255, 106, 94, 0.9)';
      ctx.lineWidth = 2;
    } else if (kind === 'taken') {
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.95)';
      ctx.lineWidth = 3;
    } else {
      ctx.strokeStyle = 'rgba(127, 212, 232, 0.30)';
      ctx.lineWidth = 1.5;
    }
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.restore();
    if (kind === 'cut') {
      const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
      text(ctx, '✕ CUT', mx - 6, my - 8, { font: `700 12px ${MONO}`, color: PALETTE.red });
    }
  }
  // branch tags — three open branches, three objective types
  text(ctx, 'NORTH — RELIC', 430, 108, { font: `600 10px ${MONO}`, color: PALETTE.cyan, spacing: 1 });
  text(ctx, 'EAST — SCAN', 600, 265, { font: `600 10px ${MONO}`, color: PALETTE.cyan, spacing: 1 });
  text(ctx, 'SOUTH — EVAC', 430, 590, { font: `600 10px ${MONO}`, color: PALETTE.cyan, spacing: 1 });
  // nodes
  for (const sys of SYSTEMS) {
    const p = posOf(sys.id);
    const look = SYSTEM_LOOK[sys.id];
    if (look.kind === 'giant') {
      planet(ctx, p.x, p.y, look.size, look.color, { band: '#b98a4a', ring: true });
    } else if (look.kind === 'belt') {
      planet(ctx, p.x, p.y, look.size, look.color);
      ctx.save();
      ctx.strokeStyle = 'rgba(176, 138, 90, 0.6)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 8, -0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (look.kind === 'lost') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      planet(ctx, p.x, p.y, look.size, look.color);
      ctx.restore();
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y - 8); ctx.lineTo(p.x + 8, p.y + 8);
      ctx.moveTo(p.x + 8, p.y - 8); ctx.lineTo(p.x - 8, p.y + 8);
      ctx.stroke();
    } else if (look.kind === 'gate') {
      // handled below (HAVEN drawn separately)
    } else {
      planet(ctx, p.x, p.y, look.size, look.color);
    }
    // status ring for DIM systems
    if (sys.status === 'DIM') {
      ctx.save();
      ctx.strokeStyle = 'rgba(165, 130, 255, 0.8)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(p.x, p.y, look.size + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // label — THRENODY labels to the left (the right is panel), HAVEN
    // right-aligns to stay clear of the panel edge
    if (sys.id === 'THRENODY') {
      // label below the node — the severed route strikes through the line
      // above it; a dark plate keeps the front line off the glyphs
      ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
      ctx.fillRect(725, 134, 122, 36);
      ctx.strokeStyle = 'rgba(255, 106, 94, 0.5)';
      ctx.strokeRect(725.5, 134.5, 122, 36);
      text(ctx, sys.label, p.x - look.size - 8, p.y + 30, { font: `700 12px ${MONO}`, color: nodeColor(sys.id), align: 'right' });
      text(ctx, 'LOST — TAKEN 03:10', p.x - look.size - 8, p.y + 44, { font: `600 10px ${MONO}`, color: PALETTE.red, align: 'right' });
    } else {
      const lx = p.x + look.size + (sys.status === 'DIM' ? 14 : 8);
      const ly = p.y + 4;
      text(ctx, sys.label, lx, ly, { font: `700 12px ${MONO}`, color: nodeColor(sys.id) });
      if (sys.status === 'DIM') {
        const t = sys.id === 'KELLDOR' ? 'CLOSES IN 01:12' : 'CLOSES IN 02:05';
        text(ctx, t, lx, ly + 14, { font: `600 10px ${MONO}`, color: '#c9aaff' });
      }
    }
  }
  // Haven Gate — label right-aligned, clear of the panel edge
  const hp = posOf('HAVEN');
  ctx.save();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hp.x, hp.y, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.4)';
  ctx.beginPath(); ctx.arc(hp.x, hp.y, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, 'HAVEN GATE', 900, hp.y + 4, { font: `700 12px ${MONO}`, color: '#ffd98a', align: 'right' });
  text(ctx, `OPEN BEFORE ${SAVE.gloam}`, 900, hp.y + 18, { font: `600 10px ${MONO}`, color: PALETTE.amber, align: 'right' });
  // the ship, mid-map, plume lit, drift vector bending east around the cut
  ship(ctx, SHIP_POS.x, SHIP_POS.y, 0.35, { plume: 0.7, drift: { x: 74, y: -30 } });
  text(ctx, 'SS LOWLIGHT', SHIP_POS.x - 34, SHIP_POS.y + 34, { font: `700 11px ${MONO}`, color: PALETTE.amber });
  // right column: decision + log
  decisionPanel(ctx, 916, 48, 348, 200);
  logPanel(ctx, 916, 264, 348, 150);
  // front bite strip under the log
  panel(ctx, 916, 430, 348, 96);
  label(ctx, 'THE GLOAM BITES', 928, 448, '#c9aaff');
  text(ctx, '03:10  GLOAM TOOK THRENODY', 928, 470, { font: `13px ${MONO}`, color: PALETTE.red });
  text(ctx, 'KELLDOR CLOSES IN 01:12', 928, 492, { font: `13px ${MONO}` });
  text(ctx, 'YARROW DEEP CLOSES IN 02:05', 928, 512, { font: `13px ${MONO}` });
  // cover caption
  text(ctx, 'THE GLOAM EATS THE RIM — TEN SYSTEMS, ONE BUDGET, ONE GATE', 16, 664, { font: `600 11px ${MONO}`, color: PALETTE.dim, spacing: 1 });
}

// ---- shot 2: ORBIT APPROACH — Nimbus Reach, scan answers -----------------
export function shot2(ctx) {
  base(ctx, 23);
  // the ringed giant, big in frame
  planet(ctx, 830, 330, 150, '#e8c98a', { band: '#b98a4a', ring: true });
  // ice moon
  planet(ctx, 560, 170, 42, '#bcd8e8', { light: [-0.4, -0.8] });
  text(ctx, 'ICE MOON — NIMBUS REACH', 470, 232, { font: `600 10px ${MONO}`, color: PALETTE.dim, spacing: 1 });
  // asteroid specks between ship and giant
  const rnd = (n) => { let a = n; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
  const r = rnd(42);
  ctx.fillStyle = '#8a7a5a';
  for (let i = 0; i < 26; i++) {
    const x = 620 + r() * 260, y = 430 + r() * 180, s = 1 + r() * 3;
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  // scan pulse on the derelict marker, clear of the giant's ring
  scanPulse(ctx, 590, 545, 46);
  ctx.fillStyle = '#7fd4e8';
  ctx.beginPath(); ctx.arc(590, 545, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'DERELICT — QUARROW', 606, 541, { font: `700 11px ${MONO}`, color: PALETTE.cyan });
  text(ctx, 'SCAN ANSWER — MARKED ON CHART', 606, 557, { font: `600 10px ${MONO}`, color: PALETTE.dim });
  // the ship, close, thrusting toward the giant, drift vector visible
  ship(ctx, 480, 420, 0.12, { plume: 1, scale: 1.25, drift: { x: 120, y: -46 } });
  text(ctx, 'SS LOWLIGHT — BURNING FOR NIMBUS REACH', 400, 486, { font: `700 11px ${MONO}`, color: PALETTE.amber });
  // scan answer panel
  panel(ctx, 16, 48, 420, 132);
  label(ctx, 'SCAN — QUARROW', 28, 66, PALETTE.cyan);
  text(ctx, 'DERELICT, +60 SALVAGE', 28, 96, { font: `700 17px ${MONO}`, color: PALETTE.cyan });
  text(ctx, '08:52  SCAN ANSWERED — NEW NODE MARKED', 28, 122, { font: `12px ${MONO}` });
  text(ctx, 'NEXT WAYPOINT CHANGED → QUARROW', 28, 144, { font: `700 12px ${MONO}`, color: PALETTE.amber });
  text(ctx, 'SCAN PULSE: SPACE — THRUST: WASD', 28, 166, { font: `11px ${MONO}`, color: PALETTE.dim });
  // mini chart, re-marked
  miniMap(ctx, 16, 200, 330, 250, { highlight: 'QUARROW', waypoint: 'QUARROW', waypointLabel: 'NEXT WAYPOINT — CHANGED' });
  // giant label — below the ring, clear of the scan marker
  text(ctx, 'NIMBUS REACH — RINGED GIANT', 700, 600, { font: `700 12px ${MONO}`, color: '#ffd98a' });
  text(ctx, 'FUEL 13 TO ORBIT — SITES 4/5 — CONTRACTS 2/3', 700, 620, { font: `11px ${MONO}`, color: PALETTE.dim });
}

// ---- shot 3: DISCOVERY LANDING — the derelict, the fragment ---------------
export function shot3(ctx) {
  base(ctx, 37);
  // derelict hull: a dark wreck, amber-lit, dominating the left
  ctx.save();
  ctx.translate(330, 380);
  ctx.rotate(-0.12);
  ctx.scale(1.15, 1.15);
  const hg = ctx.createLinearGradient(-260, 0, 260, 0);
  hg.addColorStop(0, '#0c0e18');
  hg.addColorStop(0.5, '#1a2032');
  hg.addColorStop(1, '#0a0c16');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-260, -30); ctx.lineTo(180, -64); ctx.lineTo(260, -18); ctx.lineTo(220, 40);
  ctx.lineTo(-120, 66); ctx.lineTo(-260, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // broken spine + ribs
  ctx.strokeStyle = 'rgba(138, 148, 168, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-200, -20); ctx.lineTo(-200, 40);
  ctx.moveTo(-80, -34); ctx.lineTo(-80, 52);
  ctx.moveTo(40, -46); ctx.lineTo(40, 56);
  ctx.stroke();
  // amber portholes, some dead
  for (let i = 0; i < 9; i++) {
    const px = -220 + i * 46, py = -8 + (i % 3) * 12;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 179, 71, 0.15)' : 'rgba(255, 179, 71, 0.9)';
    ctx.fillRect(px, py, 14, 5);
  }
  ctx.restore();
  // glow from the breached hold where the fragment was found
  const fg = ctx.createRadialGradient(430, 400, 4, 430, 400, 170);
  fg.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
  fg.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = fg;
  ctx.fillRect(260, 230, 340, 340);
  // a torn-off hull chunk, drifting with an amber-lit edge
  ctx.save();
  ctx.translate(560, 520);
  ctx.rotate(0.5);
  ctx.fillStyle = '#10141f';
  ctx.beginPath();
  ctx.moveTo(-46, -12); ctx.lineTo(30, -26); ctx.lineTo(52, 8); ctx.lineTo(-20, 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.6)';
  ctx.stroke();
  ctx.restore();
  // debris
  ctx.fillStyle = '#6a7488';
  const pts = [[180, 300], [240, 520], [520, 300], [560, 500], [120, 440], [600, 380]];
  for (const [dx, dy] of pts) { ctx.beginPath(); ctx.arc(dx, dy, 2 + (dx % 3), 0, Math.PI * 2); ctx.fill(); }
  // the ship, docked at the breach
  ship(ctx, 470, 400, -0.5, { scale: 0.9 });
  text(ctx, 'SS LOWLIGHT — DOCKED', 420, 446, { font: `700 11px ${MONO}`, color: PALETTE.amber });
  // event banner
  panel(ctx, 640, 48, 624, 92, { fill: 'rgba(40, 26, 8, 0.88)', line: 'rgba(255, 179, 71, 0.6)' });
  label(ctx, 'EVENT — 08:14', 656, 66, PALETTE.amber);
  text(ctx, 'DERELICT BOARDED — ATLAS FRAGMENT 2/3', 656, 96, { font: `700 19px ${MONO}`, color: PALETTE.amber });
  text(ctx, 'THE ATLAS OF ILYRA — ONE FRAGMENT LEFT, AT KELLDOR', 656, 120, { font: `12px ${MONO}`, color: PALETTE.dim });
  // unlocked contract card
  panel(ctx, 640, 156, 624, 86, { fill: 'rgba(8, 26, 18, 0.88)', line: 'rgba(127, 212, 168, 0.5)' });
  label(ctx, 'UNLOCKED BY THE FIND', 656, 174, PALETTE.green);
  text(ctx, 'NEW: EVAC DUE DAY 7', 656, 200, { font: `700 16px ${MONO}`, color: PALETTE.green });
  text(ctx, 'YARROW DEEP — 2 CREW — PAYS +40 FUEL ON SIGNING', 656, 222, { font: `12px ${MONO}` });
  // log, with the boarding entry highlighted
  panel(ctx, 640, 258, 624, 150);
  label(ctx, "SHIP'S LOG", 652, 276, PALETTE.amber);
  let ly = 298;
  for (const e of LOG) {
    const hot = e.time === '08:14';
    if (hot) { ctx.fillStyle = 'rgba(255, 179, 71, 0.14)'; ctx.fillRect(652, ly - 14, 600, 20); }
    text(ctx, e.time, 652, ly, { font: `12px ${MONO}`, color: PALETTE.dim });
    text(ctx, e.text, 702, ly, { font: `700 12px ${MONO}`, color: hot ? PALETTE.amber : PALETTE.ink });
    ly += 20;
  }
  // mini chart — next waypoint changed to Haven Gate
  miniMap(ctx, 640, 424, 624, 236, { waypoint: 'HAVEN', waypointLabel: 'NEXT WAYPOINT — CHANGED' });
  text(ctx, 'THE FIND REDIRECTS THE ROUTE — FRAGMENT 3 WAITS AT KELLDOR, THE GATE WAITS EAST', 16, 664, { font: `600 11px ${MONO}`, color: PALETTE.dim, spacing: 1 });
}

// ---- shot 4: LEDGER — one budget, four claimants ---------------------------
export function shot4(ctx) {
  base(ctx, 53);
  // ledger table, left
  panel(ctx, 12, 46, 868, 372);
  ledgerTable(ctx, 12, 46, 868);
  // budget panel, right
  budgetPanel(ctx, 896, 46, 368, 300);
  // front log, right bottom
  frontLogPanel(ctx, 896, 362, 368, 168);
  // mini chart, bottom left — the web beside the numbers
  miniMap(ctx, 12, 428, 868, 224, { waypoint: 'HAVEN', waypointLabel: 'NEXT WAYPOINT: HAVEN GATE' });
  text(ctx, 'LEDGER SUMS CHECK: SALVAGE 2,640 · SITES 41/48 · CONTRACTS 19/30', 16, 664, { font: `600 11px ${MONO}`, color: PALETTE.dim, spacing: 1 });
}

export const SHOTS = { 1: shot1, 2: shot2, 3: shot3, 4: shot4 };
