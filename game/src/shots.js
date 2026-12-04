// shots.js — deterministic screenshot scenes. ?shot=<name>&seed=<n> puts the
// game straight into a staged moment and freezes the clock, so a screenshot
// is a real render of the game's own code, taken twice, byte for byte.

(function (global) {
  'use strict';

  var State = global.StarlightState;

  var SCENES = ['title', 'flight', 'landing', 'log'];

  function seedFrom(params) {
    var raw = parseInt(params.get('seed') || '20261204', 10);
    return isNaN(raw) ? 20261204 : raw;
  }

  function applyShot(state, name) {
    if (SCENES.indexOf(name) === -1) return null;
    state.frozen = true;
    if (name === 'title') {
      state.phase = 'title';
      return 'title';
    }
    State.startMission(state);
    if (name === 'flight') {
      // Mid-leg closing on Glaciem: thrust on, the ice moon in frame, a scan
      // answered, one sample aboard, course set for the next site.
      state.ship.x = 2050;
      state.ship.y = 1750;
      state.ship.vx = 130;
      state.ship.vy = -40;
      state.ship.angle = -0.3;
      state.ship.thrusting = true;
      state.fuel = 71;
      state.oxygen = 204;
      state.samples = ['Ferric glass'];
      state.navTarget = 'glaciem';
      var ember = state.sites[1];
      ember.scanned = true;
      ember.visited = true;
      // Log entries are added oldest first: the newest ends up on top.
      state.time = 58;
      State.addLog(state, 'SCAN — EMBERFALL: A volcanic world. Rivers of cooling lava leave ferric glass that the foundry wants.');
      state.time = 74;
      State.addLog(state, 'LAND — EMBERFALL: collected Ferric glass (+30 fuel). 1/5 samples aboard.');
      state.time = 96;
      State.setMessage(state, 'Course set: GLACIEM. Blue ice cores ahead.');
      return 'flight';
    }
    if (name === 'landing') {
      // Docked at Emberfall just after the first sample.
      state.ship.x = 1500;
      state.ship.y = 620 - 88 - 26;
      state.ship.vx = 0;
      state.ship.vy = 0;
      state.fuel = 88;
      state.oxygen = 214;
      state.samples = ['Ferric glass'];
      state.dockedAt = 'emberfall';
      var site = state.sites[1];
      site.scanned = true;
      site.visited = true;
      state.time = 55;
      State.addLog(state, 'SCAN — EMBERFALL: A volcanic world. Rivers of cooling lava leave ferric glass that the foundry wants.');
      state.time = 70;
      State.addLog(state, 'LAND — EMBERFALL: collected Ferric glass (+30 fuel). 1/5 samples aboard.');
      state.time = 74;
      State.setMessage(state, 'Ferric glass aboard. Liftoff when ready — SPACE.');
      return 'landing';
    }
    // 'log': late mission, four samples, log full, array calibrated.
    state.ship.x = 2200;
    state.ship.y = 2050;
    state.ship.vx = 60;
    state.ship.vy = 20;
    state.ship.angle = 0.4;
    state.fuel = 46;
    state.oxygen = 96;
    state.samples = ['Ferric glass', 'Blue ice core', 'Spore lantern', 'Archive core'];
    state.calibrated = true;
    state.navTarget = 'choir';
    state.sites[1].scanned = true; state.sites[1].visited = true;
    state.sites[2].scanned = true; state.sites[2].visited = true;
    state.sites[3].scanned = true; state.sites[3].visited = true;
    state.sites[4].scanned = true; state.sites[4].visited = true;
    // Oldest first, each stamped at the time it happened.
    state.time = 140;
    State.addLog(state, 'SCAN — GLACIEM: An ice moon. Its blue cores hold water the waystation can crack for oxygen.');
    state.time = 152;
    State.addLog(state, 'LAND — GLACIEM: collected Blue ice core (+25 fuel). 2/5 samples aboard.');
    state.time = 258;
    State.addLog(state, 'LAND — THISTLEDOWN: collected Spore lantern (+20 fuel). 3/5 samples aboard.');
    state.time = 258;
    State.addLog(state, 'Survey array calibrated: scan range doubled. The far sites just got cheaper to read.');
    state.time = 380;
    State.addLog(state, 'SCAN — THE HOLLOW: A dead survey station, dark for forty years. Its archive core still hums.');
    state.time = 395;
    State.addLog(state, 'LAND — THE HOLLOW: collected Archive core (+15 fuel). 4/5 samples aboard.');
    state.time = 402;
    State.setMessage(state, 'One sample left: the Pale Choir. Then home.');
    return 'log';
  }

  global.StarlightShots = {
    SCENES: SCENES,
    seedFrom: seedFrom,
    applyShot: applyShot
  };
})(typeof window !== 'undefined' ? window : globalThis);
