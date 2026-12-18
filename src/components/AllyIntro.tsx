import { useEffect, useRef, useState } from 'react';

// ALLY's self-introduction (founder's master-note dialogue). Fixed script: costs nothing, no AI call.
export const ALLY_INTRO =
  "Hello there! My name is ALLY. I am the AI assistant of AKR Genesis and your companion in HUMAN X AI. I'm here to help you learn, explore, discover new ideas and make things easier. It's wonderful to meet you!";

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Speaks with the browser's built-in voice, pitched up to sound small and robot-like. Free; quality depends on the device. */
export default function AllyIntro({ onClose }: { onClose: () => void }) {
  const [n, setN] = useState(0);
  const [voice, setVoice] = useState(canSpeak());
  const spoke = useRef(false);
  const done = n >= ALLY_INTRO.length;

  // speak once; word boundaries (when the browser gives them) keep the text in sync with the voice
  useEffect(() => {
    if (!canSpeak()) return;
    const u = new SpeechSynthesisUtterance(ALLY_INTRO);
    u.pitch = 1.8;
    u.rate = 1.02;
    u.volume = 1;
    const pick = () => {
      const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith('en'));
      u.voice = v.find((x) => /female|samantha|zira|google uk english female|google us english/i.test(x.name)) || v[0] || null;
    };
    pick();
    u.onboundary = (e) => {
      spoke.current = true;
      setN(Math.min(ALLY_INTRO.length, e.charIndex + (e.charLength || 0)));
    };
    u.onend = () => setN(ALLY_INTRO.length);
    u.onerror = () => setVoice(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return () => speechSynthesis.cancel();
  }, []);

  // typewriter fallback (no voice, or the browser sends no word events); never goes backwards
  useEffect(() => {
    if (done) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return setN(ALLY_INTRO.length);
    const t = setTimeout(() => setN((x) => x + 1), voice ? 62 : 24);
    return () => clearTimeout(t);
  }, [n, done, voice]);

  return (
    <div className="ally-intro mt-6 rounded-2xl border border-cyan/30 bg-void/70 p-5 backdrop-blur-md" role="dialog" aria-label="ALLY introduces itself">
      <div className="flex items-center justify-between text-[10px] tracking-[0.3em] text-cyan">
        <span>{voice ? '🔊 ' : ''}ALLY SPEAKS</span>
        <button onClick={onClose} className="text-white/50 hover:text-white" aria-label="Close introduction">
          CLOSE ✕
        </button>
      </div>
      <p className="mt-4 min-h-[8rem] text-base font-light leading-relaxed text-white/90" aria-live="polite">
        {ALLY_INTRO.slice(0, n)}
        {!done && <span className="intro-caret">|</span>}
      </p>
      {!voice && <p className="mt-2 text-[11px] text-white/40">Voice is not available on this device, so ALLY shows the words.</p>}
      <div className="mt-3 flex justify-end gap-5 text-[11px] tracking-[0.25em]">
        {!done && (
          <button onClick={() => { speechSynthesis?.cancel?.(); setN(ALLY_INTRO.length); }} className="text-white/60 hover:text-white">
            SKIP
          </button>
        )}
        {done && (
          <button onClick={onClose} className="text-gold hover:text-white">DONE</button>
        )}
      </div>
    </div>
  );
}
