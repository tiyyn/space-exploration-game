// render.js — draws the whole game on one canvas: starfield, sites, the
// skiff, the HUD, the discovery log and the minimap. One function per
// layer, so the outline names what each layer does.

(function (global) {
  'use strict';

  var Data = global.StarlightData;
  var VIEW_W = 1280;
  var VIEW_H = 800;

  function cameraFor(state) {
    var x = state.ship.x - VIEW_W / 2;
    var y = state.ship.y - VIEW_H / 2;
    x = Math.max(0, Math.min(Data.WORLD.width - VIEW_W, x));
    y = Math.max(0, Math.min(Data.WORLD.height - VIEW_H, y));
    return { x: x, y: y };
  }

  function drawStars(ctx, state, cam, t) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    var nebulae = [
      { x: 900, y: 500, r: 620, c: 'rgba(64, 48, 140, 0.20)' },
      { x: 3300, y: 2100, r: 700, c: 'rgba(20, 90, 110, 0.18)' },
      { x: 2100, y: 900, r: 480, c: 'rgba(140, 60, 90, 0.14)' }
    ];
    for (var n = 0; n < nebulae.length; n++) {
      var nb = nebulae[n];
      var gx = nb.x - cam.x, gy = nb.y - cam.y;
      var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, nb.r);
      g.addColorStop(0, nb.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - nb.r, gy - nb.r, nb.r * 2, nb.r * 2);
    }
    for (var i = 0; i < state.stars.length; i++) {
      var s = state.stars[i];
      var sx = s.x - cam.x, sy = s.y - cam.y;
      if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
      var tw = 0.55 + 0.45 * Math.sin(t * 1.4 + s.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.warm ? '#ffe6c4' : '#dfeaff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(150, 170, 220, 0.10)';
    for (var j = 0; j < state.dust.length; j++) {
      var d = state.dust[j];
      var dx = d.x - cam.x, dy = d.y - cam.y;
      if (dx < -6 || dx > VIEW_W + 6 || dy < -6 || dy > VIEW_H + 6) continue;
      ctx.beginPath();
      ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSite(ctx, site, cam, state, t) {
    var x = site.x - cam.x, y = site.y - cam.y;
    if (x < -220 || x > VIEW_W + 220 || y < -220 || y > VIEW_H + 220) return;
    var glow = ctx.createRadialGradient(x, y, site.radius * 0.4, x, y, site.radius * 2.1);
    glow.addColorStop(0, site.glow + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    if (site.kind === 'station') {
      drawStation(ctx, x, y, site, t);
    } else if (site.kind === 'derelict') {
      drawDerelict(ctx, x, y, site, t);
    } else if (site.kind === 'asteroids') {
      drawAsteroids(ctx, x, y, site, t);
    } else {
      drawPlanet(ctx, x, y, site);
    }

    // Docking / scan rings around the nearest site, so the pilot can read range.
    var near = global.StarlightState.nearestSite(state, state.ship.x, state.ship.y);
    if (near.site === site && state.phase === 'flying' && !state.dockedAt) {
      ctx.strokeStyle = 'rgba(159, 216, 255, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, site.radius + Data.WORLD.dockRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, site.radius + global.StarlightState.scanRange(state), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(159, 216, 255, 0.22)';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Label under the body.
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = site.visited ? '#8fe3a8' : '#e8eefc';
    var mark = site.scanned ? ' ◈' : (site.visited ? ' ✓' : '');
    ctx.fillText(site.name + mark, x, y + site.radius + 22);
    if (site.sample && !site.scanned) {
      ctx.font = '11px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(232, 238, 252, 0.65)';
      ctx.fillText('unsurveyed', x, y + site.radius + 38);
    }
  }

  function drawPlanet(ctx, x, y, site) {
    var g = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, site.radius * 0.1, x, y, site.radius);
    g.addColorStop(0, site.colour);
    g.addColorStop(1, '#0a0d1c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface bands, clipped to the disc.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ffffff';
    var bandY = y - site.radius * 0.55;
    for (var i = 0; i < 3; i++) {
      ctx.fillRect(x - site.radius, bandY + i * site.radius * 0.45, site.radius * 2, site.radius * 0.16);
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + site.radius * 0.3, y + site.radius * 0.25, site.radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - site.radius * 0.45, y - site.radius * 0.1, site.radius * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = site.glow;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawStation(ctx, x, y, site, t) {
    ctx.strokeStyle = site.colour;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * site.radius * 0.55, y + Math.sin(a) * site.radius * 0.55);
      ctx.lineTo(x + Math.cos(a) * site.radius, y + Math.sin(a) * site.radius);
      ctx.stroke();
    }
    ctx.fillStyle = '#0a0d1c';
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = Math.sin(t * 3) > 0 ? '#9fd8ff' : '#3f8cff';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDerelict(ctx, x, y, site, t) {
    ctx.fillStyle = '#4a4232';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillRect(-site.radius, -14, site.radius * 2, 28);
    ctx.fillStyle = '#6b5f45';
    ctx.fillRect(-site.radius * 0.6, -26, site.radius * 0.7, 12);
    ctx.fillRect(site.radius * 0.1, 14, site.radius * 0.6, 10);
    ctx.restore();
    ctx.fillStyle = Math.sin(t * 2) > 0.6 ? '#ffd27f' : 'rgba(255, 210, 127, 0.25)';
    ctx.beginPath();
    ctx.arc(x + site.radius * 0.4, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAsteroids(ctx, x, y, site, t) {
    var rocks = [
      { dx: -34, dy: -18, r: 20 }, { dx: 26, dy: -30, r: 15 },
      { dx: 40, dy: 16, r: 22 }, { dx: -8, dy: 26, r: 17 },
      { dx: -44, dy: 22, r: 12 }, { dx: 6, dy: -6, r: 13 }
    ];
    for (var i = 0; i < rocks.length; i++) {
      var rk = rocks[i];
      var g = ctx.createRadialGradient(x + rk.dx - 4, y + rk.dy - 4, 2, x + rk.dx, y + rk.dy, rk.r);
      g.addColorStop(0, site.colour);
      g.addColorStop(1, '#241a3d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + rk.dx, y + rk.dy, rk.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(201, 167, 255, ' + (0.5 + 0.4 * Math.sin(t * 1.8)).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(x + 6, y - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShip(ctx, state, cam, t) {
    var ship = state.ship;
    var x = ship.x - cam.x, y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      // Deterministic flicker: a sine of the render clock, never Math.random,
      // so the same seed and the same frame always draw the same flame.
      var fl = 14 + 4 * Math.sin(t * 13) + 3 * Math.sin(t * 29);
      var fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
      fg.addColorStop(0, '#ffd27f');
      fg.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 12 + fl);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dfe8ff';
    ctx.strokeStyle = '#5a6b8f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 12);
    ctx.lineTo(4, 8);
    ctx.lineTo(-4, 8);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7fd8ff';
    ctx.beginPath();
    ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Nav course line to the clicked target.
    if (state.navTarget && state.phase === 'flying') {
      var target = state.sites.filter(function (s) { return s.id === state.navTarget; })[0];
      if (target) {
        ctx.strokeStyle = 'rgba(159, 216, 255, 0.5)';
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(target.x - cam.x, target.y - cam.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    // Scan pulse.
    if (state.scanFlash > 0) {
      ctx.strokeStyle = 'rgba(127, 216, 255, ' + state.scanFlash.toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, (1 - state.scanFlash) * 320 + 30, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function bar(ctx, x, y, w, h, frac, colour, label, text) {
    ctx.fillStyle = 'rgba(10, 16, 34, 0.75)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
    ctx.strokeStyle = 'rgba(232, 238, 252, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e8eefc';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 5);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w, y - 5);
  }

  function drawHud(ctx, state) {
    // Top bar.
    ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.fillStyle = '#e8eefc';
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KESTREL-9  ·  SURVEY OF THE KESTREL REACH', 18, 26);
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 238, 252, 0.7)';
    ctx.fillText('WASD / arrows thrust · E scan · L dock · click a site to set a course', 18, 46);

    bar(ctx, 640, 34, 150, 12, state.fuel / Data.WORLD.fuelMax,
      state.fuel < 20 ? '#ff5a4a' : '#ffb347', 'FUEL', Math.round(state.fuel) + '%');
    bar(ctx, 810, 34, 150, 12, state.oxygen / Data.WORLD.oxygenMax,
      state.oxygen < 60 ? '#ff5a4a' : '#7fd8ff', 'OXYGEN', Math.round(state.oxygen) + 's');
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e8eefc';
    ctx.textAlign = 'left';
    ctx.fillText('SAMPLES  ' + state.samples.length + '/' + Data.SAMPLES_NEEDED, 980, 26);
    ctx.fillText('TIME  ' + global.StarlightState.formatClock(state.time), 980, 46);
    ctx.fillStyle = state.calibrated ? '#8fe3a8' : 'rgba(232,238,252,0.55)';
    ctx.fillText(state.calibrated ? 'SURVEY ARRAY: CALIBRATED' : 'SURVEY ARRAY: STANDARD', 1100, 46);

    // Discovery log, right side.
    var lx = 1010, ly = 84, lw = 252;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.66)';
    ctx.fillRect(lx, ly, lw, 300);
    ctx.strokeStyle = 'rgba(232, 238, 252, 0.25)';
    ctx.strokeRect(lx, ly, lw, 300);
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', lx + 12, ly + 22);
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    var y = ly + 44;
    if (state.log.length === 0) {
      ctx.fillStyle = 'rgba(232, 238, 252, 0.55)';
      ctx.fillText('Nothing found yet.', lx + 12, y);
      ctx.fillText('Fly to a site and press E.', lx + 12, y + 18);
    }
    for (var i = 0; i < state.log.length; i++) {
      var entry = state.log[i];
      var wrapped = wrapText(ctx, entry.text, lw - 24);
      var entryH = 15 + 15 * wrapped.length + 4;
      if (y + entryH > ly + 292) break; // never spill past the panel
      ctx.fillStyle = i === 0 ? '#e8eefc' : 'rgba(232, 238, 252, 0.72)';
      ctx.fillText(entry.at, lx + 12, y);
      y += 15;
      for (var w = 0; w < wrapped.length; w++) {
        ctx.fillText(wrapped[w], lx + 12, y);
        y += 15;
      }
      y += 4;
    }

    // Samples collected, bottom-left chips.
    var cy = VIEW_H - 30;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e8eefc';
    ctx.textAlign = 'left';
    ctx.fillText('CARGO:', 18, cy);
    var cx = 78;
    for (var s = 0; s < state.samples.length; s++) {
      var chip = state.samples[s];
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      var tw = ctx.measureText(chip).width + 18;
      ctx.fillStyle = 'rgba(143, 227, 168, 0.16)';
      ctx.fillRect(cx, cy - 15, tw, 20);
      ctx.strokeStyle = 'rgba(143, 227, 168, 0.6)';
      ctx.strokeRect(cx, cy - 15, tw, 20);
      ctx.fillStyle = '#bff0cd';
      ctx.fillText(chip, cx + 9, cy);
      cx += tw + 8;
    }

    // Transient message, centre-bottom.
    if (state.message && state.time - state.messageAt < 6) {
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      var mw = ctx.measureText(state.message).width + 28;
      ctx.fillStyle = 'rgba(5, 8, 18, 0.78)';
      ctx.fillRect((VIEW_W - mw) / 2, VIEW_H - 84, mw, 30);
      ctx.strokeStyle = 'rgba(159, 216, 255, 0.5)';
      ctx.strokeRect((VIEW_W - mw) / 2, VIEW_H - 84, mw, 30);
      ctx.fillStyle = '#e8eefc';
      ctx.fillText(state.message, VIEW_W / 2, VIEW_H - 64);
    }

    if (state.dockedAt) {
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8fe3a8';
      ctx.fillText('DOCKED — press SPACE to lift off', VIEW_W / 2, 96);
    }

    drawMinimap(ctx, state);
  }

  function drawMinimap(ctx, state) {
    var mx = VIEW_W - 250, my = VIEW_H - 176, mw = 232, mh = 158;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.7)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(232, 238, 252, 0.3)';
    ctx.strokeRect(mx, my, mw, mh);
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.textAlign = 'left';
    ctx.fillText('STAR CHART', mx + 8, my + 15);
    var sx = mw / Data.WORLD.width, sy = (mh - 22) / Data.WORLD.height;
    for (var i = 0; i < state.sites.length; i++) {
      var site = state.sites[i];
      var px = mx + site.x * sx, py = my + 20 + site.y * sy;
      ctx.fillStyle = site.visited ? '#8fe3a8' : site.colour;
      ctx.beginPath();
      ctx.arc(px, py, site.id === 'waystation' ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, my + 20 + state.ship.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, my + 20 + state.ship.y * sy, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  function wrapText(ctx, text, maxWidth) {
    var words = text.split(' ');
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var trial = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(trial).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = trial;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawTitle(ctx, state, t) {
    var cam = { x: 0, y: 0 };
    drawStars(ctx, state, cam, t);
    // A hero planet and the skiff, framed for the cover shot.
    var hero = { x: 980, y: 560, radius: 150, colour: '#ff7a3c', glow: '#ff3d00' };
    drawPlanet(ctx, hero.x, hero.y, hero);
    var moon = { x: 330, y: 220, radius: 46, colour: '#cfe9ff', glow: '#7fb7e8' };
    drawPlanet(ctx, moon.x, moon.y, moon);
    ctx.save();
    ctx.translate(640, 380);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(18, 20);
    ctx.lineTo(7, 13);
    ctx.lineTo(-7, 13);
    ctx.lineTo(-18, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7fd8ff';
    ctx.beginPath();
    ctx.arc(0, -7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(5, 8, 18, 0.45)';
    ctx.fillRect(0, 120, VIEW_W, 260);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8eefc';
    ctx.font = '700 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STARLIGHT DRIFT', VIEW_W / 2, 210);
    ctx.font = '400 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('Survey of the Kestrel Reach', VIEW_W / 2, 252);
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 238, 252, 0.85)';
    ctx.fillText('Six sites. Five samples. One tank of fuel and a clock that never stops.', VIEW_W / 2, 296);
    ctx.fillText('Visit every site, gather each sample, and bring KESTREL-9 home.', VIEW_W / 2, 320);
    if (Math.sin(t * 2) > -0.4) {
      ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffd27f';
      ctx.fillText('PRESS ENTER TO LAUNCH', VIEW_W / 2, 360);
    }
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 238, 252, 0.6)';
    ctx.fillText('WASD / arrows — thrust    E — scan    L — dock    Click a site — set a course', VIEW_W / 2, 720);
  }

  function drawEnd(ctx, state) {
    ctx.fillStyle = state.phase === 'won' ? 'rgba(8, 30, 16, 0.82)' : 'rgba(30, 8, 8, 0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8eefc';
    ctx.font = '700 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.phase === 'won' ? 'SURVEY COMPLETE' : 'MISSION LOST', VIEW_W / 2, 300);
    ctx.font = '20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(state.reason, VIEW_W / 2, 350);
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232, 238, 252, 0.85)';
    ctx.fillText('Samples aboard: ' + state.samples.length + ' / ' + Data.SAMPLES_NEEDED +
      '   ·   Mission time: ' + global.StarlightState.formatClock(state.time), VIEW_W / 2, 400);
    ctx.fillStyle = '#ffd27f';
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO FLY AGAIN', VIEW_W / 2, 460);
  }

  function render(state, ctx, t) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (state.phase === 'title') {
      drawTitle(ctx, state, t);
      return;
    }
    var cam = cameraFor(state);
    drawStars(ctx, state, cam, t);
    for (var i = 0; i < state.sites.length; i++) {
      drawSite(ctx, state.sites[i], cam, state, t);
    }
    drawShip(ctx, state, cam, t);
    drawHud(ctx, state);
    if (state.phase === 'won' || state.phase === 'lost') {
      drawEnd(ctx, state);
    }
  }

  global.StarlightRender = { render: render, VIEW_W: VIEW_W, VIEW_H: VIEW_H };
})(typeof window !== 'undefined' ? window : globalThis);
