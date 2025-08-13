// Electron main.js — hardened window + safe external link handling
// Drop this file next to your index.html and package.json

const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

function createWindow () {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    title: 'Potatos Shiny Tracker',
    autoHideMenuBar: true, // cleaner UI
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      enableRemoteModule: false
      // webSecurity stays true by default
    }
  });

  // Load local index.html using a proper file:// URL (handles Windows paths & spaces)
  const fileUrl = pathToFileURL(path.join(__dirname, 'index.html')).toString();
  win.loadURL(fileUrl);

  // Open external links in the user's browser; never in the app window
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });

  // Helpful logging if a load ever fails
  win.webContents.on('did-fail-load', (e, code, desc, url) => {
    console.error('Failed to load:', { code, desc, url });
  });

  // Uncomment while debugging:
  // win.webContents.openDevTools({ mode: 'detach' });
}

// Single-instance lock (double-launch focuses the existing app)
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.potato.shinytracker');
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
