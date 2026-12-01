// PRELOAD SCRIPT
// Runs before the window's page loads, in a small privileged context that can
// talk to the main process. contextBridge copies a fixed, typed API onto
// `window.hostApi`. The page gets these four functions and nothing else: no
// ipcRenderer, no Node.js, no way to send arbitrary messages.

import { contextBridge, ipcRenderer } from 'electron';
import { Channels, type HostApi } from './ipc';

const hostApi: HostApi = {
  start: () => ipcRenderer.invoke(Channels.start),
  stop: () => ipcRenderer.invoke(Channels.stop),
  status: () => ipcRenderer.invoke(Channels.status),
  publicIp: () => ipcRenderer.invoke(Channels.publicIp),
};

contextBridge.exposeInMainWorld('hostApi', hostApi);
