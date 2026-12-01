// MAIN PROCESS
// Runs in Node.js, owns the app's state and is the only part allowed to touch
// the system (later: real host control and the network). The window never sees
// this code; it can only ask for things through the IPC channels below.

import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { Channels, type HostState, type HostStatus } from './ipc';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// ---------------------------------------------------------------------------
// Mocked host (version 1)
// All state lives here, in the main process. Phase 2 replaces setState and
// MOCK_PUBLIC_IP with real host control; nothing else in the app has to change.
// ---------------------------------------------------------------------------

let state: HostState = 'Stopped';
let changedAt = new Date().toISOString();

function setState(next: HostState): HostStatus {
  state = next;
  changedAt = new Date().toISOString();
  return { state, changedAt };
}

function getStatus(): HostStatus {
  return { state, changedAt };
}

/** Placeholder IP (a range reserved for documentation). Phase 2: fetch https://checkip.amazonaws.com here. */
const MOCK_PUBLIC_IP = '203.0.113.42';

// ---------------------------------------------------------------------------
// IPC handlers
// ipcMain.handle pairs with ipcRenderer.invoke: the window sends a request on a
// channel and gets back a Promise with whatever the handler returns.
// ---------------------------------------------------------------------------

function registerIpcHandlers(): void {
  ipcMain.handle(Channels.start, () => setState('Running'));
  ipcMain.handle(Channels.stop, () => setState('Stopped'));
  ipcMain.handle(Channels.status, () => getStatus());
  ipcMain.handle(Channels.publicIp, () => MOCK_PUBLIC_IP);
}

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 460,
    height: 300,
    resizable: false,
    title: 'Host Control',
    webPreferences: {
      // The preload script is the only bridge between the window and this process.
      preload: path.join(__dirname, 'preload.cjs'),
      // Security: the window's JavaScript runs in its own isolated world and has
      // no access to Node.js. It can only use what preload exposes.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // In development Vite serves the window from a local dev server (with hot
  // reload); in a packaged app it loads the built HTML file from disk.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  // macOS: re-create the window when the dock icon is clicked and none is open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS where apps usually stay
// active until the user quits with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
