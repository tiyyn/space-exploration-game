// state.js — the mission's pure logic: physics, scanning, landing, the
// discovery log and the win/lose rules. No DOM here, so a smoke test can
// run a whole mission in Node with no browser at all.

(function (global) {
  'use strict';

  var Rng = global.StarlightRng;
  var Data = global.StarlightData;

  function cloneSite(site) {
    return {
      id: site.id, name: site.name, kind: site.kind,
      x: site.x, y: site.y, radius: site.radius,
      colour: site.colour, glow: site.glow,
      find: site.find, detail: site.detail,
      sample: site.sample, refuel: site.refuel,
      approach: site.approach,
      scanned: false, visited: false
    };
  }

  function createState(seed) {
    var rng = Rng.makeRng(seed);
    var stars = [];
    for (var i = 0; i < 420; i++) {
      stars.push({
        x: Rng.range(rng, 0, Data.WORLD.width),
        y: Rng.range(rng, 0, Data.WORLD.height),
        r: Rng.range(rng, 0.6, 2.2),
        tw: Rng.range(rng, 0, Math.PI * 2),
        warm: rng() < 0.22
      });
    }
    var dust = [];
    for (var j = 0; j < 160; j++) {
      dust.push({
        x: Rng.range(rng, 0, Data.WORLD.width),
        y: Rng.range(rng, 0, Data.WORLD.height),
        r: Rng.range(rng, 1.5, 4.5)
      });
    }
    return {
      seed: seed,
      time: 0,
      phase: 'title', // title | flying | won | lost
      ship: { x: 660, y: 1400, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
      fuel: Data.WORLD.fuelMax,
      oxygen: Data.WORLD.oxygenMax,
      samples: [],
      sites: Data.SITES.map(cloneSite),
      log: [],
      stars: stars,
      dust: dust,
      navTarget: null, // site id the pilot clicked, or null
      message: '',
      messageAt: 0,
      scanFlash: 0,
      dockedAt: null,
      reason: '',
      calibrated: false,
      warnedFuel: false,
      warnedOxygen: false,
      hintedFirstScan: false
    };
  }

  function addLog(state, text) {
    var stamp = formatClock(state.time);
    state.log.unshift({ at: stamp, text: text });
    if (state.log.length > 14) state.log.length = 14;
  }

  function formatClock(seconds) {
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function nearestSite(state, x, y) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < state.sites.length; i++) {
      var site = state.sites[i];
      var d = Math.hypot(site.x - x, site.y - y) - site.radius;
      if (d < bestD) { bestD = d; best = site; }
    }
    return { site: best, gap: bestD };
  }

  function scanRange(state) {
    return state.calibrated ? Data.WORLD.scanRangeCalibrated : Data.WORLD.scanRange;
  }

  function tryScan(state) {
    if (state.phase !== 'flying' || state.dockedAt) return false;
    var near = nearestSite(state, state.ship.x, state.ship.y);
    if (!near.site || near.gap > scanRange(state)) {
      setMessage(state, 'Nothing in scan range. Fly closer to a site.');
      return false;
    }
    if (state.fuel < Data.WORLD.scanCost) {
      setMessage(state, 'Not enough fuel to run a scan.');
      return false;
    }
    state.fuel -= Data.WORLD.scanCost;
    state.scanFlash = 1;
    var site = near.site;
    if (!site.scanned) {
      site.scanned = true;
      addLog(state, 'SCAN — ' + site.name + ': ' + site.detail + ' ' + site.approach);
      if (site.sample) {
        setMessage(state, 'Scan answered: ' + site.find + ' here. Land to collect it.');
      } else {
        setMessage(state, 'Scan answered: ' + site.name + ' is home. Dock to finish the survey.');
      }
      if (!state.hintedFirstScan) {
        state.hintedFirstScan = true;
        addLog(state, Data.HINTS.firstScan);
      }
    } else {
      setMessage(state, site.name + ' already surveyed: ' + site.find + '.');
    }
    return true;
  }

  function tryLand(state) {
    if (state.phase !== 'flying' || state.dockedAt) return false;
    var near = nearestSite(state, state.ship.x, state.ship.y);
    if (!near.site || near.gap > Data.WORLD.dockRange) {
      setMessage(state, 'Too far to dock. Close to within the docking ring.');
      return false;
    }
    var site = near.site;
    if (state.oxygen < Data.WORLD.landingCost + 5) {
      setMessage(state, 'Not enough oxygen for a surface stop. Head home.');
      return false;
    }
    state.oxygen -= Data.WORLD.landingCost;
    state.dockedAt = site.id;
    state.ship.vx = 0;
    state.ship.vy = 0;
    if (site.id === 'waystation') {
      state.fuel = Data.WORLD.fuelMax;
      state.oxygen = Data.WORLD.oxygenMax;
      site.visited = true;
      addLog(state, 'DOCK — Waystation Vireo: tanks full, oxygen refilled, crew rested.');
      if (state.samples.length >= Data.SAMPLES_NEEDED) {
        finishMission(state, true, 'All samples delivered. Survey complete.');
      } else {
        setMessage(state, 'Refuelled at home. ' +
          (Data.SAMPLES_NEEDED - state.samples.length) + ' sample(s) still out there.');
      }
      return true;
    }
    site.visited = true;
    var gained = Math.min(site.refuel, Data.WORLD.fuelMax - state.fuel);
    state.fuel += gained;
    if (site.sample && state.samples.indexOf(site.sample) === -1) {
      state.samples.push(site.sample);
      addLog(state, 'LAND — ' + site.name + ': collected ' + site.sample +
        ' (+' + gained + ' fuel). ' + state.samples.length + '/' +
        Data.SAMPLES_NEEDED + ' samples aboard.');
      if (state.samples.length === 3 && !state.calibrated) {
        state.calibrated = true;
        addLog(state, Data.HINTS.calibrated);
      }
      if (state.samples.length >= Data.SAMPLES_NEEDED) {
        addLog(state, Data.HINTS.allSamples);
      }
    } else {
      addLog(state, 'LAND — ' + site.name + ': already sampled. Topped up +' + gained + ' fuel.');
    }
    return true;
  }

  function liftOff(state) {
    if (state.dockedAt) {
      state.dockedAt = null;
      setMessage(state, 'Liftoff. The Reach is open again.');
    }
  }

  function setMessage(state, text) {
    state.message = text;
    state.messageAt = state.time;
  }

  function finishMission(state, won, reason) {
    state.phase = won ? 'won' : 'lost';
    state.reason = reason;
    addLog(state, (won ? 'SURVEY COMPLETE — ' : 'MISSION LOST — ') + reason);
  }

  // One fixed step of the mission. input: {up,down,left,right} thrust keys.
  function step(state, input, dt) {
    if (state.phase !== 'flying') return;
    state.time += dt;
    state.oxygen -= dt;
    if (state.scanFlash > 0) state.scanFlash = Math.max(0, state.scanFlash - dt * 2);

    if (state.dockedAt) {
      // Docked: the ship rests on the site; nothing burns but oxygen.
      var docked = state.sites.filter(function (s) { return s.id === state.dockedAt; })[0];
      if (docked) {
        state.ship.x = docked.x;
        state.ship.y = docked.y - docked.radius - 26;
        state.ship.angle = -Math.PI / 2;
      }
    } else {
      var ax = 0, ay = 0;
      if (input.up) ay -= 1;
      if (input.down) ay += 1;
      if (input.left) ax -= 1;
      if (input.right) ax += 1;
      var mag = Math.hypot(ax, ay);
      state.ship.thrusting = false;
      if (mag > 0 && state.fuel > 0) {
        ax /= mag; ay /= mag;
        var accel = 260;
        state.ship.vx += ax * accel * dt;
        state.ship.vy += ay * accel * dt;
        state.ship.angle = Math.atan2(ay, ax);
        state.fuel = Math.max(0, state.fuel - Data.WORLD.thrustBurn * dt);
        state.ship.thrusting = true;
      }
      // Drift: a light drag so the ship settles, never stops dead.
      state.ship.vx *= Math.pow(0.35, dt);
      state.ship.vy *= Math.pow(0.35, dt);
      state.ship.x += state.ship.vx * dt;
      state.ship.y += state.ship.vy * dt;
      state.ship.x = Math.max(40, Math.min(Data.WORLD.width - 40, state.ship.x));
      state.ship.y = Math.max(40, Math.min(Data.WORLD.height - 40, state.ship.y));
    }

    if (state.fuel <= 0 && !state.dockedAt) {
      finishMission(state, false, 'Fuel spent. KESTREL-9 drifts, cold and quiet.');
      return;
    }
    if (state.oxygen <= 0) {
      finishMission(state, false, 'Oxygen gone. The crew made it home in the log only.');
      return;
    }
    if (!state.warnedFuel && state.fuel < 20) {
      state.warnedFuel = true;
      addLog(state, Data.HINTS.fuelLow);
    }
    if (!state.warnedOxygen && state.oxygen < 60) {
      state.warnedOxygen = true;
      addLog(state, Data.HINTS.oxygenLow);
    }
  }

  function startMission(state) {
    state.phase = 'flying';
    state.time = 0;
    addLog(state, Data.HINTS.start);
    setMessage(state, 'WASD / arrows to thrust · E to scan · L to dock · click a site to set a course.');
  }

  global.StarlightState = {
    createState: createState,
    step: step,
    startMission: startMission,
    tryScan: tryScan,
    tryLand: tryLand,
    liftOff: liftOff,
    nearestSite: nearestSite,
    scanRange: scanRange,
    formatClock: formatClock,
    addLog: addLog,
    setMessage: setMessage
  };
})(typeof window !== 'undefined' ? window : globalThis);
