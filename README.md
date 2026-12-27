# Rainmaker

The land is dry. Breathe slowly, and bring the rain back.

Rainmaker is a small desktop game. Your webcam reads your breathing through the
[Presage SmartSpectra SDK](https://presagetech.com/docs/smartspectra-sdk). Calm breathing fills a cloud,
the cloud rains, and a dry landscape inspired by northern Kenya turns green.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer (24 LTS recommended), a webcam, and a free API key from
[physiology.presagetech.com](https://physiology.presagetech.com/auth/register).

```
npm install
npm start
```

The first install and start download a few hundred MB, so give them time.

- **Start with camera:** paste your key, tick the box, sit still in good light with your face and chest visible.
  The first reading takes about 30 seconds.
- **Practice without camera:** no key needed. Hold SPACE to breathe in and let go to breathe out.
  These readings come from the keyboard, not from Presage.

### If the camera struggles

SmartSpectra needs a steady 25 frames a second or more, so:

- Plug in the charger. Laptops often slow down on battery.
- Put a lamp in front of you, lighting your face and chest.
- Use steady Wi-Fi. A short dropout can end the game with a network error.
- Close other apps, including screen recorders.

`npm test` checks the game rules without a camera.

## How breathing changes the game

| SmartSpectra signal | What it does |
| --- | --- |
| Breathing rate (`breathing.rate`, only readings marked `stable`) | Sets how hard it rains: none at 18 breaths a minute or more, heaviest at 8 |
| Chest movement (`breathing.upperTrace`) | Makes the cloud swell and shrink |
| Camera checks (`validationStatus`) | Shows advice, such as "Move a little closer" |

Breathing slower than 8 gives nothing extra, so the game never rewards holding your breath.
If the camera loses you, the rain pauses but the grass you grew stays.

All SDK code is in [`src/breath.js`](src/breath.js).

## Consent and data

- The camera starts only after the player confirms they are 18 or older and agrees. It stops on Stop or at the end.
- Rainmaker does not record video, save breathing readings, or send them anywhere.
- SmartSpectra processes the video on the device. It uses the internet to check the API key.
- SDK telemetry is on by default. Rainmaker turns it off (`enableTelemetry: false`).
- The API key is saved only if the player ticks "Remember my key", in the app's local storage on that computer.
  Untick the box and start again to delete it.
- The game itself uses no AI service.

Rainmaker is a game, not a medical tool. It does not diagnose or treat anything.

## Credits

Built with the Presage SmartSpectra SDK, Electron and esbuild.

Claude, an AI assistant by Anthropic, suggested the concept and wrote the first version of the code.
