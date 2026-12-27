// breath.js - the ONLY file that talks to Presage SmartSpectra.
// It turns camera readings into three simple messages for the game:
//   onRate(number)  a breathing rate the SDK marked as "stable"
//   onChest(0 to 1) how far the chest has moved, used to swell the cloud
//   onHint(text)    advice such as "Move a little closer"
'use strict';

const {
  SmartSpectraSDK, ValidationCode, breathingMetrics,
} = require('@smartspectra/node-sdk/renderer');
const { decodeMetrics } = require('@smartspectra/node-sdk/messages');

// Friendly words for the SDK's camera checks.
const HINTS = {
  [ValidationCode.kOk]: '',
  [ValidationCode.kNoFaceFound]: "I can't see your face yet",
  [ValidationCode.kMultipleFacesFound]: 'One person at a time, please',
  [ValidationCode.kFaceNotCentered]: 'Move to the middle of the picture',
  [ValidationCode.kTooDark]: 'It is too dark. Turn on a light in front of you',
  [ValidationCode.kTooBright]: 'It is too bright. Turn away from the light',
  [ValidationCode.kChestNotVisible]: 'Tilt the screen so I can see your chest',
  [ValidationCode.kCameraTuning]: 'The camera is adjusting. Hold still',
  [ValidationCode.kFrameRateTooLow]: 'The camera is slow. Add light or close other apps',
  [ValidationCode.kExcessiveMotion]: 'Try to sit still',
  [ValidationCode.kFaceTooClose]: 'Move back a little',
  [ValidationCode.kFaceTooFar]: 'Move a little closer',
  [ValidationCode.kFaceTooHigh]: 'Tilt the screen up a little',
  [ValidationCode.kFaceTooLow]: 'Tilt the screen down a little',
  [ValidationCode.kFaceNotForward]: 'Look towards the screen',
};

// Picks the newest reading the SDK is confident about, or null if none.
function newestStableRate(metrics) {
  const rates = metrics.breathing?.rate || [];
  for (let i = rates.length - 1; i >= 0; i--) {
    if (rates[i].stable) return rates[i].value;
  }
  return null;
}

// The chest signal has no fixed size, so we compare each value with the
// smallest and largest seen recently and turn it into a number from 0 to 1.
function makeChestScaler(keep = 300) {
  const recent = [];
  return (value) => {
    recent.push(value);
    if (recent.length > keep) recent.shift();
    const low = Math.min(...recent);
    const high = Math.max(...recent);
    return high - low < 1e-6 ? 0.5 : (value - low) / (high - low);
  };
}

// A smaller picture than the SDK's usual 1280x720, so slower laptops can keep up.
const CAMERA = {
  width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user',
};

// In dim light a webcam takes longer over each picture, which drops it to 10 or
// 15 a second: too slow for the SDK. This asks for 1/32 of a second per picture.
// That makes the picture darker, so we also turn the webcam's brightness up.
// Webcams without these settings are left alone. Returns a function that puts
// the webcam's settings back.
async function keepCameraFast(stream) {
  const track = stream.getVideoTracks()[0];
  const can = track.getCapabilities();
  const before = track.getSettings();
  const change = (settings) => track.applyConstraints({ advanced: [settings] })
    .catch(() => { /* the webcam refused, so carry on with its own setting */ });
  if (can.exposureMode?.includes('manual') && can.exposureTime) {
    const { min, max } = can.exposureTime;
    const exposureTime = Math.max(min, Math.min(max, 312.5)); // counted in 0.0001 s
    const settings = { exposureMode: 'manual', exposureTime };
    if (can.brightness) {
      const { min: low, max: high } = can.brightness;
      settings.brightness = Math.round(low + (high - low) * 0.67);
    }
    await change(settings);
  }
  return async () => {
    const settings = {};
    if (can.exposureMode?.includes('continuous')) settings.exposureMode = 'continuous';
    if (before.brightness != null) settings.brightness = before.brightness;
    await change(settings);
  };
}

// Starts the camera. Returns a function that stops it again.
async function startBreath({ apiKey, onRate, onChest, onHint, onStream, onError }) {
  const scaleChest = makeChestScaler();
  let stream = null;
  let restoreCamera = null;

  const sdk = new SmartSpectraSDK({
    apiKey,
    requestedMetrics: [...breathingMetrics], // breathing only: we ask for nothing else
    enableTelemetry: false,                  // do not send usage reports to Presage
  });

  sdk.on('validationStatus', (code, time, hint) => onHint(HINTS[code] ?? hint ?? ''));
  sdk.on('error', (code, message) => onError(`${message} (code ${code})`));

  // This runs every time the SDK sends new readings.
  sdk.on('metrics', (bytes) => {
    const metrics = decodeMetrics(bytes);
    const rate = newestStableRate(metrics);
    if (rate != null) onRate(rate);
    for (const point of metrics.breathing?.upperTrace || []) {
      onChest(scaleChest(point.value));
    }
  });

  const stop = async () => {
    if (restoreCamera) await restoreCamera();
    // We opened the camera, so we must switch it off ourselves.
    if (stream) stream.getTracks().forEach((track) => track.stop());
    try { await sdk.stop(); } catch { /* it was already stopped */ }
    sdk.destroy(); // frees memory
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: CAMERA });
    onStream(stream);
    restoreCamera = await keepCameraFast(stream);
    sdk.useMediaStream(stream);
    await sdk.start();
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}

module.exports = { startBreath, newestStableRate, makeChestScaler };
