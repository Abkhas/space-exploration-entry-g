// LOWLIGHT — hud.js
// The interface chrome: top bar, resource strip, ship's log, ledger table,
// route-decision panel and front log. Every figure comes from state.js.

import { SAVE, SYSTEMS, LOG, FRONT_LOG, TRADEOFF, HAVEN } from './state.js';
import { PALETTE, panel, text, label, hbar } from './renderer.js';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const F = {
  big: `700 15px ${MONO}`,
  med: `700 13px ${MONO}`,
  reg: `13px ${MONO}`,
  small: `11px ${MONO}`,
  tiny: `600 10px ${MONO}`,
};

// Top bar: ship, day, clock, Gloam countdown, score — identical in all shots.
export function topBar(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, 34, w, 1);
  text(ctx, 'SS LOWLIGHT', 14, 22, { font: F.big, color: PALETTE.amber });
  text(ctx, `DAY ${SAVE.day}`, 150, 22, { font: F.med });
  text(ctx, SAVE.clock + ' SHIP-TIME', 225, 22, { font: F.med, color: PALETTE.dim });
  // Gloam countdown — the number that matters
  text(ctx, 'GLOAM', 430, 22, { font: F.med, color: PALETTE.violet });
  text(ctx, SAVE.gloam, 490, 22, { font: `700 17px ${MONO}`, color: '#c9aaff' });
  text(ctx, 'SCORE ' + SAVE.score.toLocaleString('en-US'), 640, 22, { font: F.med });
  text(ctx, 'BEST ' + SAVE.best.toLocaleString('en-US'), 790, 22, { font: F.med, color: PALETTE.dim });
  text(ctx, 'HAVEN GATE — OPEN BEFORE 03:47', 950, 22, { font: F.tiny, color: PALETTE.amber, spacing: 1 });
  ctx.restore();
}

// Resource strip: one budget, all claimants visible beside it.
export function resourceStrip(ctx, x, y, w) {
  const items = [
    ['FUEL', `${SAVE.fuel}/${SAVE.fuelMax}`, SAVE.fuel / SAVE.fuelMax, PALETTE.amber],
    ['HULL', `${SAVE.hull}%`, SAVE.hull / 100, PALETTE.green],
    ['SALVAGE', SAVE.salvage.toLocaleString('en-US'), null, PALETTE.ink],
    ['SITES', `${SAVE.sitesDone}/${SAVE.sitesTotal}`, null, PALETTE.ink],
    ['CONTRACTS', `${SAVE.contractsDone}/${SAVE.contractsTotal}`, null, PALETTE.ink],
    ['CREW', `${SAVE.crew}`, null, PALETTE.ink],
    ['RELIC', `${SAVE.relicDone}/${SAVE.relicTotal}`, null, PALETTE.violet],
  ];
  let cx = x;
  const colW = w / items.length;
  for (const [name, val, frac, color] of items) {
    label(ctx, name, cx + 4, y + 10);
    text(ctx, val, cx + 4, y + 28, { font: F.med, color });
    if (frac !== null) hbar(ctx, cx + 4, y + 34, colW - 24, 4, frac, color);
    cx += colW;
  }
}

// Ship's log panel.
export function logPanel(ctx, x, y, w, h, title = "SHIP'S LOG", entries = LOG) {
  panel(ctx, x, y, w, h);
  label(ctx, title, x + 12, y + 18, PALETTE.amber);
  let ly = y + 40;
  for (const e of entries) {
    text(ctx, e.time, x + 12, ly, { font: F.small, color: PALETTE.dim });
    text(ctx, e.text, x + 62, ly, { font: F.small });
    ly += 20;
  }
}

// The route decision: burn fuel now, or draft the Gloam for free at hull risk.
export function decisionPanel(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h);
  label(ctx, 'ROUTE DECISION — HAVEN GATE', x + 12, y + 18, PALETTE.amber);
  text(ctx, `FUEL ${SAVE.fuel} · GLOAM ${SAVE.gloam}`, x + 12, y + 38, { font: F.med, color: PALETTE.cyan });
  // option 1 — burn
  ctx.fillStyle = 'rgba(255, 179, 71, 0.10)';
  ctx.fillRect(x + 12, y + 50, w - 24, 52);
  ctx.strokeStyle = PALETTE.amber;
  ctx.strokeRect(x + 12.5, y + 50.5, w - 25, 52);
  text(ctx, '[1]', x + 22, y + 72, { font: F.big, color: PALETTE.amber });
  text(ctx, 'BURN 14 FUEL', x + 52, y + 70, { font: F.big });
  text(ctx, 'DIRECT — ARRIVE NOW — HULL SAFE', x + 52, y + 90, { font: F.small, color: PALETTE.dim });
  // option 2 — draft
  ctx.fillStyle = 'rgba(138, 111, 216, 0.12)';
  ctx.fillRect(x + 12, y + 112, w - 24, 52);
  ctx.strokeStyle = PALETTE.violet;
  ctx.strokeRect(x + 12.5, y + 112.5, w - 25, 52);
  text(ctx, '[2]', x + 22, y + 134, { font: F.big, color: '#c9aaff' });
  text(ctx, 'DRAFT THE GLOAM', x + 52, y + 132, { font: F.big });
  text(ctx, '0 FUEL — RIDE THE EDGE — HULL −10%', x + 52, y + 152, { font: F.small, color: PALETTE.dim });
  text(ctx, 'DRAFT SAVED 14 FUEL AT 07:58 — EDGE PAYS +50', x + 12, y + 184, { font: F.small, color: PALETTE.green });
}

// The 10-system ledger table. Rows come from SYSTEMS; the footer sums must
// match the HUD totals (state.js ledgerChecksOut proves it).
export function ledgerTable(ctx, x, y, w, rowH = 26) {
  const cols = [
    { name: 'SYSTEM', x: x + 12, w: 150 },
    { name: 'STATUS', x: x + 170, w: 80 },
    { name: 'FUEL', x: x + 258, w: 60 },
    { name: 'SALVAGE', x: x + 326, w: 80 },
    { name: 'RISK', x: x + 414, w: 60 },
    { name: 'SITES', x: x + 482, w: 70 },
    { name: 'CONTRACTS', x: x + 560, w: 90 },
    { name: 'NOTE', x: x + 660, w: 170 },
  ];
  label(ctx, 'SYSTEM LEDGER — 10 SYSTEMS', x + 12, y + 16, PALETTE.amber);
  let hy = y + 38;
  for (const c of cols) label(ctx, c.name, c.x, hy, PALETTE.faint);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 12, hy + 6, w - 24, 1);
  let ry = hy + 28;
  for (const s of SYSTEMS) {
    const lost = s.status === 'LOST';
    const dimmed = s.status === 'DIM';
    if (lost) { ctx.fillStyle = 'rgba(90, 60, 130, 0.18)'; ctx.fillRect(x + 4, ry - 15, w - 8, rowH - 2); }
    else if (dimmed) { ctx.fillStyle = 'rgba(138, 111, 216, 0.08)'; ctx.fillRect(x + 4, ry - 15, w - 8, rowH - 2); }
    const nameColor = lost ? '#8a7aa8' : dimmed ? '#c9aaff' : PALETTE.ink;
    const statusColor = s.status === 'LIT' ? PALETTE.green : s.status === 'DIM' ? '#c9aaff' : PALETTE.red;
    text(ctx, s.label, cols[0].x, ry, { font: F.med, color: nameColor });
    text(ctx, s.status, cols[1].x, ry, { font: F.med, color: statusColor });
    text(ctx, s.status === 'LOST' ? '—' : String(s.fuel), cols[2].x, ry, { font: F.med });
    text(ctx, s.salvage.toLocaleString('en-US'), cols[3].x, ry, { font: F.med });
    text(ctx, s.risk, cols[4].x, ry, { font: F.med, color: s.risk === 'HIGH' ? PALETTE.red : s.risk === 'MED' ? PALETTE.amber : PALETTE.dim });
    text(ctx, `${s.sites[0]}/${s.sites[1]}`, cols[5].x, ry, { font: F.med });
    text(ctx, `${s.contracts[0]}/${s.contracts[1]}`, cols[6].x, ry, { font: F.med });
    text(ctx, s.note, cols[7].x, ry, { font: F.small, color: lost ? PALETTE.red : PALETTE.dim });
    ry += rowH;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 12, ry - 8, w - 24, 1);
  text(ctx, 'TOTALS', cols[0].x, ry + 12, { font: F.med, color: PALETTE.amber });
  text(ctx, `${SAVE.sitesDone}/${SAVE.sitesTotal}`, cols[5].x, ry + 12, { font: F.med, color: PALETTE.amber });
  text(ctx, `${SAVE.contractsDone}/${SAVE.contractsTotal}`, cols[6].x, ry + 12, { font: F.med, color: PALETTE.amber });
  text(ctx, `SALVAGE ${SAVE.salvage.toLocaleString('en-US')}`, cols[3].x, ry + 12, { font: F.med, color: PALETTE.amber });
  return ry + 30;
}

// One budget, four claimants — with the two objectives that cannot both fit.
export function budgetPanel(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h);
  label(ctx, 'ONE BUDGET — FOUR CLAIMANTS', x + 12, y + 18, PALETTE.amber);
  text(ctx, `FUEL ${SAVE.fuel}/100`, x + 12, y + 42, { font: `700 16px ${MONO}`, color: PALETTE.amber });
  text(ctx, `GLOAM ${SAVE.gloam}`, x + 150, y + 42, { font: `700 16px ${MONO}`, color: '#c9aaff' });
  hbar(ctx, x + 12, y + 52, w - 24, 6, SAVE.fuel / SAVE.fuelMax, PALETTE.amber);
  const rows = [
    ['CREW', '14 ABOARD — 6 WAIT AT KELLDOR', PALETTE.ink],
    ['EVAC DUES', '3 DUE TODAY · 2 DUE DAY 7', PALETTE.ink],
    ['RELIC', 'ATLAS OF ILYRA 2/3 — LAST AT KELLDOR', PALETTE.violet],
    ['CONTRACTS', '19/30 — NEXT DUE DAY 7, +90 SALVAGE', PALETTE.ink],
  ];
  let ry = y + 84;
  for (const [name, val, color] of rows) {
    text(ctx, name, x + 12, ry, { font: F.med, color });
    text(ctx, val, x + 118, ry, { font: `10px ${MONO}` });
    ry += 22;
  }
  // the tradeoff: two objectives, both reachable alone, not together
  ctx.fillStyle = 'rgba(255, 106, 94, 0.10)';
  ctx.fillRect(x + 12, ry + 4, w - 24, 86);
  ctx.strokeStyle = PALETTE.red;
  ctx.strokeRect(x + 12.5, ry + 4.5, w - 25, 86);
  text(ctx, 'PICK ONE — NOT BOTH (KELLDOR CLOSES 01:12)', x + 22, ry + 24, { font: F.med, color: PALETTE.red });
  text(ctx, `◇ ${TRADEOFF.a.label} — ${TRADEOFF.a.cost} FUEL — ${TRADEOFF.a.payoff}`, x + 22, ry + 44, { font: F.small });
  text(ctx, `◇ ${TRADEOFF.b.label} — ${TRADEOFF.b.cost} FUEL — ${TRADEOFF.b.payoff}`, x + 22, ry + 62, { font: F.small });
  text(ctx, `BOTH + HAVEN LEG ${HAVEN.fuel} = ${TRADEOFF.a.cost + TRADEOFF.b.cost + HAVEN.fuel} FUEL — YOU HOLD ${TRADEOFF.held}`, x + 22, ry + 80, { font: F.small, color: PALETTE.amber });
}

// What the front has already taken.
export function frontLogPanel(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h);
  label(ctx, 'THE GLOAM — FRONT LOG', x + 12, y + 18, '#c9aaff');
  let ly = y + 40;
  for (const e of FRONT_LOG) {
    text(ctx, e.time, x + 12, ly, { font: F.small, color: PALETTE.dim });
    text(ctx, e.text, x + 62, ly, { font: F.small });
    ly += 20;
  }
  text(ctx, 'NEXT: KELLDOR CLOSES IN 01:12', x + 12, ly + 4, { font: F.med, color: PALETTE.red });
  text(ctx, 'YARROW DEEP CLOSES IN 02:05', x + 12, ly + 24, { font: F.med, color: '#c9aaff' });
}
