// data.js — the Kestrel Reach: every place worth reaching, and the numbers
// that make a route a decision. All names, colours and finds are original.

(function (global) {
  'use strict';

  var WORLD = {
    width: 4200,
    height: 2800,
    // Mission clock: oxygen is the hard clock. 300 units drain 1 per second.
    oxygenMax: 300,
    fuelMax: 100,
    // Thrust burns fuel; drifting is free, so a good pilot plans coasts.
    thrustBurn: 7.5,
    scanCost: 4,
    landingCost: 12,
    scanRange: 260,
    dockRange: 130,
    // After three samples the survey array is calibrated and scans further.
    scanRangeCalibrated: 520
  };

  // Each site: a place with a name, a look, a find, and a reason to go.
  // x/y are world coordinates; radius is the drawn body; refuel is the
  // fuel a landing there restores (the waystation restores everything).
  var SITES = [
    {
      id: 'waystation',
      name: 'WAYSTATION VIREO',
      kind: 'station',
      x: 600, y: 1400, radius: 46,
      colour: '#9fd8ff', glow: '#3f8cff',
      find: 'Home berth',
      detail: 'Mothership of the survey. Full refuel, oxygen refill, mission debrief.',
      sample: null,
      approach: 'Dock slow — the ring spins, the berth does not.',
      refuel: 100
    },
    {
      id: 'emberfall',
      name: 'EMBERFALL',
      kind: 'planet',
      x: 1500, y: 620, radius: 88,
      colour: '#ff7a3c', glow: '#ff3d00',
      find: 'Ferric glass',
      detail: 'A volcanic world. Rivers of cooling lava leave ferric glass that the foundry wants.',
      sample: 'Ferric glass',
      approach: 'Come in high over the lava rivers; the glass fields are on the dark side.',
      refuel: 30
    },
    {
      id: 'glaciem',
      name: 'GLACIEM',
      kind: 'moon',
      x: 2350, y: 2050, radius: 64,
      colour: '#cfe9ff', glow: '#7fb7e8',
      find: 'Blue ice cores',
      detail: 'An ice moon. Its blue cores hold water the waystation can crack for oxygen.',
      sample: 'Blue ice core',
      approach: 'Mind the glare. The cores read clearest from the shadowed pole.',
      refuel: 25
    },
    {
      id: 'thistledown',
      name: 'THISTLEDOWN',
      kind: 'planet',
      x: 3100, y: 700, radius: 104,
      colour: '#7fe08a', glow: '#2fae5f',
      find: 'Spore lanterns',
      detail: 'A green world under a spore haze. Its lantern spores glow when touched — a living light.',
      sample: 'Spore lantern',
      approach: 'Spores clog intakes — scan first, land once, lift off clean.',
      refuel: 20
    },
    {
      id: 'hollow',
      name: 'THE HOLLOW',
      kind: 'derelict',
      x: 3650, y: 1750, radius: 58,
      colour: '#d8c98a', glow: '#a8892f',
      find: 'Derelict archive',
      detail: 'A dead survey station, dark for forty years. Its archive core still hums.',
      sample: 'Archive core',
      approach: 'No power, no beacon. Dock by sight and keep a burn in reserve.',
      refuel: 15
    },
    {
      id: 'choir',
      name: 'PALE CHOIR',
      kind: 'asteroids',
      x: 2850, y: 1500, radius: 72,
      colour: '#c9a7ff', glow: '#8a5cf6',
      find: 'Choir crystals',
      detail: 'A crystal asteroid field. The stones ring faintly when the skiff passes — a pale choir.',
      sample: 'Choir crystal',
      approach: 'Thread the field slow. The crystals ring louder the closer you drift.',
      refuel: 15
    }
  ];

  var SAMPLES_NEEDED = SITES.filter(function (s) { return s.sample; }).length;

  var HINTS = {
    start: 'Survey skiff KESTREL-9 away. Visit every site, gather each sample, and come home.',
    firstScan: 'Scan answered. The find is logged — it changes what the next leg is worth.',
    calibrated: 'Survey array calibrated: scan range doubled. The far sites just got cheaper to read.',
    allSamples: 'Every sample is aboard. Bring KESTREL-9 home to Waystation Vireo to finish the survey.',
    fuelLow: 'Fuel low. Coast, or land somewhere that can spare some.',
    oxygenLow: 'Oxygen low. The waystation is the only refill — plan the leg home now.'
  };

  global.StarlightData = {
    WORLD: WORLD,
    SITES: SITES,
    SAMPLES_NEEDED: SAMPLES_NEEDED,
    HINTS: HINTS
  };
})(typeof window !== 'undefined' ? window : globalThis);
