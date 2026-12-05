// LOWLIGHT — systems.js
// Where everything sits on the chart, and which routes join it.
// The chart is a web: from the ship, three open branches lead to three
// different objective types, and one branch is already severed by the Gloam.

import { SYSTEMS, HAVEN } from './state.js';

// Map positions on the 1280x720 cover canvas. The chart lives in the left
// 900px (the right column is panels); the Gloam eats the top-right corner,
// so THRENODY sits inside the dark and HAVEN GATE sits just ahead of it.
export const MAP = {
  BRAETH:   { x: 130, y: 560 },
  SOLENNE:  { x: 270, y: 370 },
  QUARROW:  { x: 380, y: 520 },
  VELMARA:  { x: 300, y: 175 },
  OSTRYN:   { x: 470, y: 280 },
  KELLDOR:  { x: 580, y: 140 },
  YARROW:   { x: 640, y: 470 },
  SABLE:    { x: 500, y: 620 },
  NIMBUS:   { x: 700, y: 330 },
  THRENODY: { x: 860, y: 120 },
  HAVEN:    { x: 800, y: 500 },
};

// Ship's fixed position on the cover (mid-map, on the drift lane).
export const SHIP_POS = { x: 330, y: 440 };

// Route edges. kind: 'lane' (open), 'taken' (the route actually flown),
// 'cut' (severed by the Gloam — dashed, marked CUT).
export const EDGES = [
  ['BRAETH', 'SOLENNE', 'lane'],
  ['BRAETH', 'QUARROW', 'lane'],
  ['SOLENNE', 'VELMARA', 'lane'],
  ['SOLENNE', 'OSTRYN', 'taken'],
  ['QUARROW', 'OSTRYN', 'lane'],
  ['QUARROW', 'SABLE', 'lane'],
  ['QUARROW', 'YARROW', 'lane'],
  ['OSTRYN', 'KELLDOR', 'lane'],
  ['OSTRYN', 'NIMBUS', 'taken'],
  ['VELMARA', 'KELLDOR', 'lane'],
  ['KELLDOR', 'THRENODY', 'cut'],
  ['KELLDOR', 'NIMBUS', 'lane'],
  ['YARROW', 'SABLE', 'lane'],
  ['YARROW', 'NIMBUS', 'lane'],
  ['SABLE', 'HAVEN', 'lane'],
  ['NIMBUS', 'HAVEN', 'taken'],
];

// The three open branches out of the ship's position, each to a different
// objective type — the web the judge reads on the cover.
export const BRANCHES = [
  { name: 'NORTH — RELIC', via: ['SOLENNE', 'VELMARA', 'KELLDOR'], goal: 'ATLAS FRAGMENT · KELLDOR' },
  { name: 'EAST — SCAN', via: ['OSTRYN', 'NIMBUS', 'HAVEN'], goal: 'RINGED GIANT · NIMBUS REACH' },
  { name: 'SOUTH — EVAC', via: ['QUARROW', 'SABLE', 'YARROW'], goal: 'EVAC DUES · YARROW DEEP' },
];

// The Gloam: a dimming front eating the map from the top-right rim inward.
// frontLine is the projected leading edge (drawn dashed violet); everything
// beyond it toward the corner is already dark.
export const GLOAM = {
  // centre of the dark mass, off-canvas toward the top-right corner
  cx: 1010, cy: -60, r: 380,
  // projected front line across the map (two points)
  line: [{ x: 640, y: 40 }, { x: 940, y: 300 }],
  // per-system closing timers, drawn beside the line
  timers: [
    { sys: 'KELLDOR', text: 'CLOSES IN 01:12', x: 580, y: 108 },
    { sys: 'YARROW', text: 'CLOSES IN 02:05', x: 640, y: 440 },
  ],
};

// Visual flavour per system — what the node looks like at a glance.
export const SYSTEM_LOOK = {
  BRAETH:   { kind: 'port',   color: '#e8b34a', size: 13 },
  SOLENNE:  { kind: 'planet', color: '#7fd4c1', size: 11 },
  QUARROW:  { kind: 'planet', color: '#d98a4a', size: 10 },
  VELMARA:  { kind: 'planet', color: '#8fb8e8', size: 11 },
  OSTRYN:   { kind: 'planet', color: '#c9a2e8', size: 10 },
  KELLDOR:  { kind: 'planet', color: '#9aa7bd', size: 11 },
  YARROW:   { kind: 'planet', color: '#7a8ba8', size: 10 },
  SABLE:    { kind: 'belt',   color: '#b08a5a', size: 12 },
  NIMBUS:   { kind: 'giant',  color: '#e8c98a', size: 26 },
  THRENODY: { kind: 'lost',   color: '#5a4a72', size: 11 },
  HAVEN:    { kind: 'gate',   color: '#ffd98a', size: 15 },
};

export function systemById(id) {
  if (id === 'HAVEN') return HAVEN;
  return SYSTEMS.find((s) => s.id === id);
}
export function posOf(id) { return MAP[id]; }
