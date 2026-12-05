// LOWLIGHT — state.js
// One constants table. Every number on screen derives from here, so the HUD
// totals and the ledger can never disagree. The ledger rows below are checked
// against the HUD totals by the sums at the bottom of this file.

export const SAVE = {
  ship: 'SS LOWLIGHT',
  day: 6,
  clock: '09:14',
  gloam: '03:47',            // countdown until the front reaches Haven Gate
  score: 33800,
  best: 35900,
  fuel: 47, fuelMax: 100,
  hull: 81,
  salvage: 2640,
  sitesDone: 41, sitesTotal: 48,
  contractsDone: 19, contractsTotal: 30,
  crew: 14,
  relicDone: 2, relicTotal: 3,
  relicName: 'ATLAS OF ILYRA',
  evacToday: 3,              // evacuation dues due today (Day 6)
  evacTomorrow: 2,           // evacuation dues due Day 7
};

// Ten systems. fuel = burn to reach from the ship's current drift lane.
// salvage = salvage already banked from that system. risk is the draft/field risk.
export const SYSTEMS = [
  { id: 'BRAETH',      label: 'BRAETH',       status: 'LIT',  fuel: 0,  salvage: 480, risk: 'LOW',  sites: [6, 6], contracts: [3, 3], note: 'HOME PORT' },
  { id: 'SOLENNE',     label: 'SOLENNE',      status: 'LIT',  fuel: 6,  salvage: 310, risk: 'LOW',  sites: [5, 5], contracts: [2, 2], note: 'SIGNAL CACHE' },
  { id: 'QUARROW',     label: 'QUARROW',      status: 'LIT',  fuel: 8,  salvage: 260, risk: 'MED',  sites: [4, 6], contracts: [2, 3], note: 'DERELICT FOUND' },
  { id: 'VELMARA',     label: 'VELMARA',      status: 'LIT',  fuel: 7,  salvage: 340, risk: 'LOW',  sites: [5, 5], contracts: [3, 3], note: 'EVAC SIGNED' },
  { id: 'OSTRYN',      label: 'OSTRYN',       status: 'LIT',  fuel: 9,  salvage: 290, risk: 'MED',  sites: [4, 4], contracts: [2, 2], note: 'JUNCTION' },
  { id: 'KELLDOR',     label: 'KELLDOR',      status: 'DIM',  fuel: 11, salvage: 210, risk: 'HIGH', sites: [3, 5], contracts: [2, 5], note: 'CLOSES IN 01:12' },
  { id: 'YARROW',      label: 'YARROW DEEP',  status: 'DIM',  fuel: 12, salvage: 180, risk: 'HIGH', sites: [4, 4], contracts: [1, 4], note: 'CLOSES IN 02:05' },
  { id: 'SABLE',       label: 'SABLE MARCH',  status: 'LIT',  fuel: 10, salvage: 230, risk: 'MED',  sites: [4, 6], contracts: [2, 3], note: 'FIELD BELT' },
  { id: 'NIMBUS',      label: 'NIMBUS REACH', status: 'LIT',  fuel: 13, salvage: 190, risk: 'MED',  sites: [4, 5], contracts: [2, 3], note: 'RINGED GIANT' },
  { id: 'THRENODY',    label: 'THRENODY',     status: 'LOST', fuel: 16, salvage: 150, risk: '—',    sites: [2, 2], contracts: [0, 2], note: 'TAKEN 03:10' },
];

// The goal node — not a system, so it never enters the ledger sums.
export const HAVEN = { id: 'HAVEN', label: 'HAVEN GATE', fuel: 24, note: 'OPEN BEFORE 03:47' };

// The route decision on the cover. Drafting rides the Gloam's edge current:
// zero fuel, salvage from the front's debris, hull at risk.
export const ROUTE_DECISION = {
  burn:  { key: '1', title: 'BURN 14 FUEL', sub: 'DIRECT — ARRIVE NOW — HULL SAFE' },
  draft: { key: '2', title: 'DRAFT THE GLOAM', sub: '0 FUEL — RIDE THE EDGE — HULL −10% RISK — +50 SALVAGE' },
};

// Ship's log — identical in every shot.
export const LOG = [
  { time: '08:52', text: 'SCAN QUARROW — DERELICT, +60 SALVAGE' },
  { time: '08:31', text: 'EVAC SIGNED AT VELMARA — +40 FUEL' },
  { time: '08:14', text: 'BOARDED DERELICT — ATLAS FRAGMENT 2/3' },
  { time: '07:58', text: 'DRAFTED THE GLOAM — SAVED 14 FUEL' },
  { time: '07:41', text: 'ANOMALY SOLENNE — SIGNAL CACHE +85' },
];

// Front log — what the Gloam has already taken.
export const FRONT_LOG = [
  { time: '03:10', text: 'GLOAM TOOK THRENODY — SYSTEM LOST' },
  { time: '02:40', text: 'FRONT CROSSED THE OUTER RIM' },
  { time: '01:55', text: 'KELLDOR DIMMED — CLOSES IN 01:12' },
];

// The two objectives that cannot both be done on the fuel in hand:
// KELLDOR leg 11 + Haven leg 24 = 35 (fits alone); NIMBUS leg 13 + Haven 24 = 37
// (fits alone); both legs + Haven = 11 + 13 + 24 = 48 > 47 fuel held.
export const TRADEOFF = {
  a: { label: 'KELLDOR EVAC', cost: 11, payoff: 'SAVE 6 CREW' },
  b: { label: 'NIMBUS CONTRACT', cost: 13, payoff: 'PAYS +90 SALVAGE' },
  haven: 24,
  held: 47,
};

// --- ledger integrity: rows must sum to the HUD totals exactly -------------
export function ledgerSums() {
  const sum = (f) => SYSTEMS.reduce((a, s) => a + f(s), 0);
  return {
    salvage: sum((s) => s.salvage),
    sitesDone: sum((s) => s.sites[0]),
    sitesTotal: sum((s) => s.sites[1]),
    contractsDone: sum((s) => s.contracts[0]),
    contractsTotal: sum((s) => s.contracts[1]),
  };
}
export function ledgerChecksOut() {
  const s = ledgerSums();
  return s.salvage === SAVE.salvage
    && s.sitesDone === SAVE.sitesDone && s.sitesTotal === SAVE.sitesTotal
    && s.contractsDone === SAVE.contractsDone && s.contractsTotal === SAVE.contractsTotal;
}
