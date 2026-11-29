import type { SetupInfo } from '@thahaka/shared/setupParser';

// The voice setup is spoken on Home before /record opens the mic, so it waits here (per tab) until START.
const KEY = 'thahaka.setup';

export function loadSetup(): SetupInfo {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as SetupInfo;
  } catch {
    return {};
  }
}

export function saveSetup(s: SetupInfo) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the setup just isn't kept */
  }
}

export function clearSetup() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
