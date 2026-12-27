// main.js - opens the app window. Electron runs this file first.
'use strict';

const path = require('path');
const { app, BrowserWindow, session } = require('electron');

// Presage's helper: it connects our window to the camera-reading engine.
const { bindSmartSpectraIpc } = require('@smartspectra/node-sdk/main');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 760,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#e9b872',
    autoHideMenuBar: true,
    webPreferences: {
      // The "preload" is a small safe bridge between the page and the engine.
      preload: require.resolve('@smartspectra/node-sdk/preload'),
      contextIsolation: true, // keeps the page separate from the bridge code
      sandbox: true,          // the page cannot touch files on the computer
      nodeIntegration: false,
    },
  });

  bindSmartSpectraIpc(win);

  // Safety: never open other windows or leave our own page.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());

  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  // Allow the camera only, only for our own page. The microphone is refused.
  session.defaultSession.setPermissionRequestHandler((contents, permission, allow, details) => {
    const types = details.mediaTypes || [];
    const cameraOnly = types.length === 1 && types[0] === 'video';
    const ourPage = (details.requestingUrl || '').startsWith('file://');
    allow(permission === 'media' && cameraOnly && ourPage);
  });
  createWindow();
});

app.on('window-all-closed', () => app.quit());
