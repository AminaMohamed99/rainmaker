// practice.js - play with no camera and no key.
// Hold SPACE to breathe in, let go to breathe out.
// These readings are PRETEND: they come from the keyboard, not from Presage.
'use strict';

function startPractice({ onRate, onChest, onHint }) {
  let holding = false;
  let chest = 0;
  const breaths = []; // the time of each recent breath in, in seconds

  const down = (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (holding) return; // ignore the keyboard's automatic repeats
    holding = true;
    breaths.push(performance.now() / 1000);
    if (breaths.length > 4) breaths.shift();
    if (breaths.length >= 2) {
      // average time between breaths, turned into breaths per minute
      const gap = (breaths.at(-1) - breaths[0]) / (breaths.length - 1);
      onRate(60 / gap);
    }
  };
  const up = (event) => { if (event.code === 'Space') holding = false; };

  const timer = setInterval(() => {
    chest += ((holding ? 1 : 0) - chest) * 0.04;
    onChest(chest);
  }, 33);

  addEventListener('keydown', down);
  addEventListener('keyup', up);
  onHint('Hold SPACE to breathe in. Let go to breathe out');

  return async () => {
    clearInterval(timer);
    removeEventListener('keydown', down);
    removeEventListener('keyup', up);
  };
}

module.exports = { startPractice };
