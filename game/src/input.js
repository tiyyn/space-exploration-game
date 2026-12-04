// input.js — keyboard and mouse, kept apart from the mission logic so the
// game can be driven by a real pilot, a test, or a screenshot preset.

(function (global) {
  'use strict';

  var KEYS = {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight']
  };

  function createInput() {
    return {
      up: false, down: false, left: false, right: false,
      // Edge-triggered actions, consumed by the loop once each.
      scanPressed: false,
      landPressed: false,
      liftPressed: false,
      startPressed: false,
      click: null // {x, y} in canvas pixels, consumed once
    };
  }

  function keyDown(input, code) {
    if (KEYS.up.indexOf(code) !== -1) input.up = true;
    if (KEYS.down.indexOf(code) !== -1) input.down = true;
    if (KEYS.left.indexOf(code) !== -1) input.left = true;
    if (KEYS.right.indexOf(code) !== -1) input.right = true;
    if (code === 'KeyE') input.scanPressed = true;
    if (code === 'KeyL') input.landPressed = true;
    if (code === 'Space') input.liftPressed = true;
    if (code === 'Enter') input.startPressed = true;
  }

  function keyUp(input, code) {
    if (KEYS.up.indexOf(code) !== -1) input.up = false;
    if (KEYS.down.indexOf(code) !== -1) input.down = false;
    if (KEYS.left.indexOf(code) !== -1) input.left = false;
    if (KEYS.right.indexOf(code) !== -1) input.right = false;
  }

  function attach(canvas, input, onClick) {
    window.addEventListener('keydown', function (e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1) {
        e.preventDefault();
      }
      keyDown(input, e.code);
    });
    window.addEventListener('keyup', function (e) { keyUp(input, e.code); });
    canvas.addEventListener('click', function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (canvas.width / rect.width);
      var y = (e.clientY - rect.top) * (canvas.height / rect.height);
      input.click = { x: x, y: y };
      if (onClick) onClick(input.click);
    });
    window.addEventListener('blur', function () {
      input.up = input.down = input.left = input.right = false;
    });
  }

  // A mouse click picks the nearest site within reach and makes it the
  // nav target; clicking empty space clears the course.
  function resolveClick(state, click, cam) {
    var wx = click.x + cam.x;
    var wy = click.y + cam.y;
    var best = null, bestD = Infinity;
    for (var i = 0; i < state.sites.length; i++) {
      var site = state.sites[i];
      var d = Math.hypot(site.x - wx, site.y - wy);
      if (d < bestD) { bestD = d; best = site; }
    }
    if (best && bestD < best.radius + 90) {
      state.navTarget = best.id;
      global.StarlightState.setMessage(state, 'Course set: ' + best.name + '.');
      return best.id;
    }
    state.navTarget = null;
    return null;
  }

  global.StarlightInput = {
    createInput: createInput,
    keyDown: keyDown,
    keyUp: keyUp,
    attach: attach,
    resolveClick: resolveClick
  };
})(typeof window !== 'undefined' ? window : globalThis);
