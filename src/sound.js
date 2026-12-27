// sound.js - makes a soft rain sound with code, so no sound file is needed.
'use strict';

function makeRainSound() {
  const audio = new AudioContext();
  // Rain is close to random noise, so fill 3 seconds with random numbers.
  const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const soften = audio.createBiquadFilter(); // removes the harsh, hissy part
  soften.type = 'lowpass';
  soften.frequency.value = 1400;

  const volume = audio.createGain();
  volume.gain.value = 0;

  noise.connect(soften).connect(volume).connect(audio.destination);
  noise.start();

  return {
    set: (level) => volume.gain.setTargetAtTime(level * 0.12, audio.currentTime, 0.4),
    close: () => audio.close(),
  };
}

module.exports = { makeRainSound };
