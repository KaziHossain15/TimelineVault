import { PHRASE_SESSION_KEY } from './phrase';

export const INTRO_SESSION_KEY = 'valentine_intro_seen';

type SessionFlag = typeof PHRASE_SESSION_KEY | typeof INTRO_SESSION_KEY;

export function readFlag(key: SessionFlag): boolean {
  try {
    return sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeFlag(key: SessionFlag, value: boolean): void {
  try {
    if (value) sessionStorage.setItem(key, '1');
    else sessionStorage.removeItem(key);
  } catch {
    // Storage can be unavailable (e.g. blocked); the flag then lasts only for this page view.
  }
}
