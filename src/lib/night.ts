/**
 * ALLY sleeps at night by INDIA time, not by the visitor's phone clock: from 22:00 to 06:00 IST.
 * India has no daylight saving, so IST is always UTC + 5:30.
 * For testing only: add ?night=1 (force night) or ?night=0 (force day) to the address.
 */
export const NIGHT_START_HOUR = 22;
export const NIGHT_END_HOUR = 6;

export function istHour(d: Date = new Date()): number {
  const minutes = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
  return Math.floor(minutes / 60);
}

export const isNightHour = (h: number) => h >= NIGHT_START_HOUR || h < NIGHT_END_HOUR;

export function isNightIST(d: Date = new Date(), search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  const m = /[?&]night=([01])(?:&|$)/.exec(search);
  if (m) return m[1] === '1';
  return isNightHour(istHour(d));
}

/** Keeps <html data-night="1|0"> up to date, so every part of the page (3D ALLY, the picture, the chat) agrees. */
export function startNightWatch(): void {
  const set = () => { document.documentElement.dataset.night = isNightIST() ? '1' : '0'; };
  set();
  window.setInterval(set, 30000);
}
