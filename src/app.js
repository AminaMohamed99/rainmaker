// app.js - connects everything: the buttons, the game rules, the drawing
// and the breathing readings. This is the best file to start reading.
'use strict';

const { newGame, addReading, step } = require('./rain');
const { makeScene } = require('./scene');
const { startBreath } = require('./breath');
const { startPractice } = require('./practice');
const { makeRainSound } = require('./sound');

const $ = (id) => document.getElementById(id); // short way to find something on the page
const draw = makeScene($('scene'));

let game = newGame();
let mode = 'menu';      // 'menu', 'camera', 'practice' or 'end'
let chest = 0.5;        // latest chest movement, 0 to 1
let hint = '';          // latest advice from the camera
let stopInput = null;   // switches the camera (or keyboard) off
let sound = null;
let muted = false;

// ---------- screens ----------
function show(name) {
  for (const id of ['menu', 'playing', 'end']) $(id).hidden = id !== name;
}

// The camera button only works when the box is ticked and a key is typed in.
function checkForm() {
  $('start').disabled = !($('agree').checked && $('key').value.trim());
}
$('agree').addEventListener('change', checkForm);
$('key').addEventListener('input', checkForm);

// If you asked us to, remember your key on THIS computer only.
$('key').value = localStorage.getItem('presage-key') || '';
$('remember').checked = Boolean($('key').value);

// ---------- starting ----------
const listeners = {
  onRate: (rate) => addReading(game, rate),
  onChest: (value) => { chest = value; },
  onHint: (text) => { hint = text; },
};

function begin(newMode) {
  game = newGame();
  mode = newMode;
  hint = '';
  chest = 0.5;
  $('error').hidden = true;
  $('source').textContent = newMode === 'camera'
    ? 'Camera mode: breathing from Presage SmartSpectra'
    : 'Practice mode: keyboard only, no camera';
  $('camera').hidden = newMode !== 'camera';
  sound = makeRainSound();
  show('playing');
}

$('start').addEventListener('click', async () => {
  const apiKey = $('key').value.trim();
  if ($('remember').checked) localStorage.setItem('presage-key', apiKey);
  else localStorage.removeItem('presage-key');

  $('start').disabled = true; // stops a double click opening the camera twice
  begin('camera');
  try {
    const stop = await startBreath({
      ...listeners,
      apiKey,
      onStream: (stream) => { $('camera').srcObject = stream; $('camera').play().catch(() => {}); },
      onError: fail,
    });
    // If the player pressed Stop while the camera was opening, close it now.
    if (mode === 'camera') stopInput = stop;
    else await stop();
  } catch (error) {
    await fail(error.message);
  }
  checkForm();
});

$('practice').addEventListener('click', () => {
  $('practice').blur(); // so SPACE controls the game and not this button
  begin('practice');
  stopInput = startPractice(listeners);
});

// ---------- stopping ----------
async function stopEverything() {
  const stop = stopInput;
  stopInput = null;
  $('camera').srcObject = null;
  if (sound) { sound.close(); sound = null; }
  if (stop) await stop();
}

async function fail(message) {
  if (mode !== 'camera') return;
  mode = 'menu';
  show('menu');
  $('error').textContent = `The camera reading stopped: ${message}`;
  $('error').hidden = false;
  await stopEverything();
}

async function backToMenu() {
  mode = 'menu';
  game = newGame();
  show('menu');
  await stopEverything();
}
$('stop').addEventListener('click', backToMenu);
$('again').addEventListener('click', backToMenu);
$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').textContent = muted ? 'Sound on' : 'Sound off';
  $('mute').blur();
});

function finish() {
  const minutes = Math.floor(game.seconds / 60);
  const seconds = String(Math.floor(game.seconds % 60)).padStart(2, '0');
  $('result').textContent = mode === 'practice'
    ? `Practice finished in ${minutes}:${seconds}. Now try it with your real breathing.`
    : `Your breathing brought the land back in ${minutes}:${seconds}.`;
  mode = 'end';
  show('end');
  stopEverything();
}

// ---------- the message under the cloud ----------
function message() {
  if (hint && game.rate == null) return hint;
  if (!game.hadReading) return 'The clouds are gathering. Sit still and breathe normally';
  if (game.rate == null) return "I lost your breathing. Sit still, and the rain will come back";
  if (game.rain < 0.15) return 'Let each breath out be a little longer';
  if (game.rain < 0.6) return 'It is starting to rain. Stay easy';
  return 'The land is drinking. Keep going gently';
}

// ---------- the loop: draws about 30 times a second ----------
// The screen offers 60, but every other turn is skipped so that slower laptops
// have more time left for reading the camera.
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 30) return; // less than 30 ms since the last picture: skip
  const dt = Math.min(0.1, (now - last) / 1000); // seconds since the last picture
  last = now;

  if (mode === 'camera' || mode === 'practice') {
    step(game, dt);
    $('message').textContent = message();
    $('rate').textContent = game.rate == null ? '--' : Math.round(game.rate);
    $('bar').value = game.green;
    if (sound) sound.set(muted ? 0 : game.rain);
    if (game.finished) finish();
  }

  // Until the first reading (about 30 seconds) the cloud slowly gathers.
  const gather = game.hadReading ? 1 : Math.min(1, game.seconds / 35);
  draw({ green: game.green, rain: game.rain, chest, gather }, dt);
}

checkForm();
show('menu');
requestAnimationFrame(frame);
