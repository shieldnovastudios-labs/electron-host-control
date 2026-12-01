# Host Control: Electron + TypeScript starter (version 1)

A small, single-window desktop app with a clean, secure foundation to build on:
a status panel, three buttons (**Start**, **Stop**, **Status**) and a footer
showing the public IP. In version 1 everything is mocked, so there are no
network calls yet.

![Host Control running](docs/screenshot-running.png)

## Run it

```bash
npm install
npm start      # development, with hot reload
npm run make   # installers in out/make/
```

`npm run make` builds for the machine you run it on: a `.dmg` and `.zip` on a
Mac (Apple Silicon), a `Setup.exe` on Windows x64. Both are also built
automatically on every push by GitHub Actions
(`.github/workflows/build.yml`); download them from the run's **Artifacts**.

## How it is put together

Electron apps have three parts that run in separate places. This app keeps
each one small and gives it one job:

| File                                               | Runs in                       | Its job                                                                                 |
| -------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------- |
| `src/main.ts`                                      | **Main process** (Node.js)    | Owns the state and anything that touches the system. Answers the IPC channels.          |
| `src/preload.ts`                                   | **Preload** (isolated bridge) | Exposes a fixed, typed `window.hostApi` with four functions. Nothing else gets through. |
| `src/renderer.ts` + `index.html` + `src/index.css` | **Renderer** (the window)     | Plain DOM, no framework. Calls `window.hostApi` and shows the result.                   |
| `src/ipc.ts`                                       | shared                        | Channel names and types used by all three, so a typo is a compile error.                |

The flow for one click:

```
button click → window.hostApi.start()            (renderer)
             → ipcRenderer.invoke('host:start')  (preload)
             → ipcMain.handle('host:start')      (main: updates state)
             ← returns { state, changedAt }      → status panel updates
```

Channels: `host:start`, `host:stop`, `host:status`, `host:public-ip`.

### Security settings

- `contextIsolation: true`, `nodeIntegration: false` and `sandbox: true` on the
  window: the page cannot reach Node.js or Electron directly.
- The renderer only sees the four functions in `window.hostApi`, never
  `ipcRenderer` itself.
- A Content-Security-Policy in `index.html` allows only the app's own scripts.
- Electron Fuses (in `forge.config.mts`) turn off running the app as plain Node
  and check the packaged code's integrity.

## Replacing the mocks (phase 2)

Everything to change is in `src/main.ts`, in the "Mocked host" section. The
preload, the renderer and the channel names stay as they are.

1. **Real host control:** replace the bodies of the `host:start` / `host:stop`
   handlers with the real calls (they can be `async`; `ipcMain.handle` waits for
   the Promise). Set `Starting` / `Stopping` while a call is in progress if it
   takes a while; the types already include those states.
2. **Public IP:** replace `MOCK_PUBLIC_IP` with a fetch in the main process:

   ```ts
   ipcMain.handle(Channels.publicIp, async () => {
     const res = await fetch('https://checkip.amazonaws.com');
     return (await res.text()).trim();
   });
   ```

   Keep it in the main process: the window's Content-Security-Policy does not
   allow it to call other sites, on purpose.

## Notes

- Installers are not code-signed. macOS will ask to confirm on first open
  (right-click → Open), and Windows SmartScreen shows "More info → Run anyway".
  Signing needs an Apple Developer ID / Windows certificate and can be added to
  `forge.config.mts` later.
- Built with Electron Forge (Vite + TypeScript template), Electron 45.

---

Built by [ShieldNova Studios](https://shieldnovastudios.com) as a prototype for
an Upwork job post. MIT license.
