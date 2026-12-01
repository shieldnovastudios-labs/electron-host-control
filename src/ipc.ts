// The one contract shared by all three parts of the app.
//
// main.ts implements these channels, preload.ts exposes them to the window,
// and renderer.ts calls them. Keeping the names and types in one place means
// a typo in a channel name is a compile error, not a silent bug.

export const Channels = {
  start: 'host:start',
  stop: 'host:stop',
  status: 'host:status',
  publicIp: 'host:public-ip',
} as const;

export type HostState = 'Stopped' | 'Starting' | 'Running' | 'Stopping';

export interface HostStatus {
  state: HostState;
  /** ISO timestamp of the last change, shown in the status panel. */
  changedAt: string;
}

/** The typed API the preload script puts on `window.hostApi`. */
export interface HostApi {
  start(): Promise<HostStatus>;
  stop(): Promise<HostStatus>;
  status(): Promise<HostStatus>;
  publicIp(): Promise<string>;
}
