/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
declare module '*.css';

// Tells TypeScript about the API the preload script puts on `window`.
interface Window {
  hostApi: import('./ipc').HostApi;
}
