// main.js — boot and the game loop. Reads ?shot= to stage a screenshot
// scene, otherwise runs the live mission at a fixed step.

(function (global) {
  'use strict';

  var State = global.StarlightState;
  var Input = global.StarlightInput;
  var Render = global.StarlightRender;
  var Shots = global.StarlightShots;

  var STEP = 1 / 60;
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(window.location.search);
  var shotName = params.get('shot');
  var seed = Shots.seedFrom(params);
  var state = State.createState(seed);
  var input = Input.createInput();
  var shotMode = null;

  // The camera is the same view the renderer uses, so a mouse click lands
  // on the world point the pilot sees.
  function currentCamera() {
    var x = state.ship.x - Render.VIEW_W / 2;
    var y = state.ship.y - Render.VIEW_H / 2;
    x = Math.max(0, Math.min(global.StarlightData.WORLD.width - Render.VIEW_W, x));
    y = Math.max(0, Math.min(global.StarlightData.WORLD.height - Render.VIEW_H, y));
    return { x: x, y: y };
  }

  Input.attach(canvas, input, function (click) {
    if (state.phase === 'flying' && !state.dockedAt) {
      Input.resolveClick(state, click, currentCamera());
    }
  });

  function consumeActions() {
    if (input.startPressed) {
      input.startPressed = false;
      if (state.phase === 'title') State.startMission(state);
      else if (state.phase === 'won' || state.phase === 'lost') {
        var fresh = State.createState(seed);
        state = fresh;
        State.startMission(state);
      }
    }
    if (state.phase !== 'flying') return;
    if (input.scanPressed) {
      input.scanPressed = false;
      State.tryScan(state);
    }
    if (input.landPressed) {
      input.landPressed = false;
      State.tryLand(state);
    }
    if (input.liftPressed) {
      input.liftPressed = false;
      State.liftOff(state);
    }
    if (input.click) {
      input.click = null; // resolved by the click handler already
    }
  }

  var last = performance.now();
  var acc = 0;
  var elapsed = 0;

  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (shotMode) {
      // A staged scene: render one frozen moment, no clock, no drift.
      Render.render(state, ctx, 0);
      return;
    }
    elapsed += dt;
    consumeActions();
    acc += dt;
    while (acc >= STEP) {
      State.step(state, input, STEP);
      acc -= STEP;
    }
    Render.render(state, ctx, elapsed);
    requestAnimationFrame(frame);
  }

  if (shotName) {
    shotMode = Shots.applyShot(state, shotName);
    if (!shotMode) {
      // An unknown ?shot= is not a crash: fall back to the title screen so
      // the page still shows the game.
      state.phase = 'title';
      shotMode = 'title';
    }
  }
  if (shotMode) {
    // Render the staged frame at once, then keep it still for the camera.
    Render.render(state, ctx, 0);
    document.title = 'Starlight Drift — shot: ' + shotMode;
  } else {
    requestAnimationFrame(frame);
  }
})(typeof window !== 'undefined' ? window : globalThis);
