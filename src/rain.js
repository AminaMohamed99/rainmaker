// rain.js - the RULES of the game. No drawing and no camera in here.
// Change the numbers below to make the game easier or harder.
'use strict';

const FAST_BREATHING = 18;  // breaths per minute: at this speed or faster, no rain
const CALM_BREATHING = 8;   // breaths per minute: at this speed, the heaviest rain
const SECONDS_TO_BLOOM = 75; // seconds of the heaviest rain needed to finish
const READING_EXPIRES = 8;  // seconds: after this, an old reading is ignored

// Turns a breathing rate into a rain strength from 0 (none) to 1 (heavy).
// Going slower than CALM_BREATHING gives nothing extra, so nobody is
// rewarded for holding their breath.
function rainStrength(rate) {
  if (rate == null) return 0;
  const strength = (FAST_BREATHING - rate) / (FAST_BREATHING - CALM_BREATHING);
  return Math.max(0, Math.min(1, strength));
}

// A brand new game.
function newGame() {
  return {
    green: 0,       // how alive the land is, from 0 (dry) to 1 (full bloom)
    rain: 0,        // how hard it is raining right now, 0 to 1
    rate: null,     // the latest breathing rate we trust
    rateAge: 0,     // seconds since that reading arrived
    seconds: 0,     // how long this game has been running
    hadReading: false,
    finished: false,
  };
}

// Called when a new, trustworthy breathing rate arrives.
function addReading(game, rate) {
  game.rate = rate;
  game.rateAge = 0;
  game.hadReading = true;
}

// Called many times a second. dt = seconds since the last call.
function step(game, dt) {
  if (game.finished) return;
  game.seconds += dt;
  game.rateAge += dt;

  // If the camera lost you, stop the rain but keep all the grass you grew.
  if (game.rateAge > READING_EXPIRES) game.rate = null;

  // Move the rain gently towards its target so it never jumps.
  const target = rainStrength(game.rate);
  game.rain += (target - game.rain) * Math.min(1, dt * 0.8);

  game.green = Math.min(1, game.green + (game.rain * dt) / SECONDS_TO_BLOOM);
  if (game.green >= 1) game.finished = true;
}

module.exports = { newGame, addReading, step, rainStrength, READING_EXPIRES };
