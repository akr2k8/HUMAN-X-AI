// ALLY's voice: one shared place used by the intro, the chat and the Voice Lab.
// Uses the voices already on the user's device (free, no server, no cost).
export type VoiceSetting = { voiceURI: string; pitch: number; rate: number; chime: boolean };

export const PRESETS: { id: string; name: string; note: string; s: Omit<VoiceSetting, 'voiceURI'> }[] = [
  { id: 'soft', name: 'Soft & Gentle', note: 'calm, warm', s: { pitch: 1.25, rate: 0.95, chime: false } },
  { id: 'sweet', name: 'Sweet & Bright', note: 'light, friendly', s: { pitch: 1.4, rate: 1.0, chime: false } },
  { id: 'robot', name: 'Little Robot', note: 'cute, with a small beep', s: { pitch: 1.5, rate: 1.05, chime: true } },
  { id: 'play', name: 'Playful', note: 'quick and happy', s: { pitch: 1.3, rate: 1.12, chime: true } },
];

export const DEFAULT_SETTING: VoiceSetting = { voiceURI: '', ...PRESETS[2].s };
const KEY = 'hx-voice';

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function loadSetting(): VoiceSetting {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v.pitch === 'number') return { ...DEFAULT_SETTING, ...v };
  } catch { /* ignore */ }
  return DEFAULT_SETTING;
}
export function saveSetting(s: VoiceSetting) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
}

/** Best guess for a soft, female-sounding English voice when the user has not chosen one. */
export function autoVoice(): SpeechSynthesisVoice | null {
  const v = englishVoices();
  return v.find((x) => /female|samantha|zira|aria|jenny|google uk english female|google us english/i.test(x.name)) || v[0] || null;
}

let ctx: AudioContext | null = null;
/** A tiny two-note "bwip" — ALLY's signature sound. Quiet and clean (no distortion). */
export function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    [[1318.5, 1568], [1568, 2093]].forEach(([a, b], i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      const t = t0 + i * 0.09;
      o.type = 'sine';
      o.frequency.setValueAtTime(a, t);
      o.frequency.exponentialRampToValueAtTime(b, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g).connect(ctx!.destination);
      o.start(t); o.stop(t + 0.11);
    });
  } catch { /* no audio: fine */ }
}

export type SpeakHooks = { onBoundary?: (chars: number) => void; onEnd?: () => void; onError?: () => void };

export function speak(text: string, s: VoiceSetting = loadSetting(), h: SpeakHooks = {}) {
  if (!canSpeak()) { h.onError?.(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = speechSynthesis.getVoices().find((v) => v.voiceURI === s.voiceURI) || autoVoice();
  u.pitch = Math.min(1.8, Math.max(0.8, s.pitch));
  u.rate = Math.min(1.3, Math.max(0.7, s.rate));
  u.onboundary = (e) => h.onBoundary?.(e.charIndex + (e.charLength || 0));
  u.onend = () => h.onEnd?.();
  u.onerror = () => h.onError?.();
  if (s.chime) { chime(); setTimeout(() => speechSynthesis.speak(u), 260); } else speechSynthesis.speak(u);
}
export const stopSpeaking = () => { if (canSpeak()) speechSynthesis.cancel(); };
