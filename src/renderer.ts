// RENDERER
// The window's own code: plain DOM, no framework. It never changes the state
// itself; it asks the main process through window.hostApi and shows the answer.

import './index.css';
import type { HostStatus } from './ipc';

const statusText = document.getElementById('status-text') as HTMLElement;
const statusDot = document.getElementById('status-dot') as HTMLElement;
const statusTime = document.getElementById('status-time') as HTMLElement;
const ipText = document.getElementById('public-ip') as HTMLElement;
const buttons = {
  start: document.getElementById('btn-start') as HTMLButtonElement,
  stop: document.getElementById('btn-stop') as HTMLButtonElement,
  status: document.getElementById('btn-status') as HTMLButtonElement,
};

function render(status: HostStatus): void {
  statusText.textContent = `Status: ${status.state}`;
  statusDot.dataset.state = status.state.toLowerCase();
  statusTime.textContent = `Updated ${new Date(status.changedAt).toLocaleTimeString()}`;
  // Only offer the action that makes sense right now.
  buttons.start.disabled = status.state === 'Running';
  buttons.stop.disabled = status.state === 'Stopped';
}

/** Run one API call, disabling the buttons while it is in flight. */
async function run(call: () => Promise<HostStatus>): Promise<void> {
  Object.values(buttons).forEach((b) => (b.disabled = true));
  try {
    render(await call());
  } finally {
    buttons.status.disabled = false;
  }
}

buttons.start.addEventListener('click', () => run(window.hostApi.start));
buttons.stop.addEventListener('click', () => run(window.hostApi.stop));
buttons.status.addEventListener('click', () => run(window.hostApi.status));

// Initial load: current state and the public IP.
run(window.hostApi.status);
window.hostApi.publicIp().then((ip) => (ipText.textContent = ip));
