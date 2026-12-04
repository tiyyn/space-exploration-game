// rng.js — a small seeded random number generator and helpers.
// The game uses one seeded stream so a screenshot seed always draws the
// same starfield, and so the smoke test can replay a fixed mission.

(function (global) {
  'use strict';

  // Mulberry32: a compact 32-bit seeded generator with a long period.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function range(rng, low, high) {
    return low + rng() * (high - low);
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length) % list.length];
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  global.StarlightRng = { makeRng: makeRng, range: range, pick: pick, hashSeed: hashSeed };
})(typeof window !== 'undefined' ? window : globalThis);
