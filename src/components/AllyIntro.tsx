import { useEffect, useState } from 'react';

// ALLY's self-introduction. A fixed script: it costs nothing and needs no AI call.
const cards = [
  ['✦', 'Hello, I am ALLY', 'I am the first AI assistant of HUMAN X AI and the official assistant of AKR Genesis. I am a friendly robot companion, here to help you learn, create and explore.'],
  ['◈', 'Who made me', 'I was created at AKR Genesis, a visionary technology company founded by Adith Kumar C., known as AKR. Our three words are Innovation, Intelligence and Infinity.'],
  ['◎', 'Our aim', 'We want to show that humans and AI can advance together, not against each other. HUMAN X AI is where that idea comes to life.'],
  ['➤', 'Our goal', 'We are building intelligent technologies that expand what people can do. It starts with me, and more specialist AIs are under development for the future.'],
  ['❖', 'My purpose', 'To be useful, honest and kind. I use AI models from leading providers, and I can make mistakes, so please double-check important things. People always stay in charge.'],
] as const;

export default function AllyIntro({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [icon, title, text] = cards[i];
  const done = n >= text.length;

  useEffect(() => {
    setN(0);
  }, [i]);
  useEffect(() => {
    if (done) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return setN(text.length);
    const t = setTimeout(() => setN((x) => x + 1), 22);
    return () => clearTimeout(t);
  }, [n, done, text]);

  return (
    <div className="ally-intro mt-6 rounded-2xl border border-cyan/30 bg-void/70 p-5 backdrop-blur-md" role="dialog" aria-label="ALLY introduces itself">
      <div className="flex items-center justify-between text-[10px] tracking-[0.3em] text-cyan">
        <span>ALLY SPEAKS</span>
        <button onClick={onClose} className="text-white/50 hover:text-white" aria-label="Close introduction">
          CLOSE ✕
        </button>
      </div>
      <div key={i} className="intro-card mt-4">
        <p className="intro-icon text-2xl text-gold">{icon}</p>
        <h3 className="mt-2 font-display text-xl tracking-wide text-white">{title}</h3>
        <p className="mt-3 min-h-[7.5rem] text-sm font-light leading-relaxed text-white/85">
          {text.slice(0, n)}
          {!done && <span className="intro-caret">|</span>}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-2" aria-hidden="true">
          {cards.map((_, k) => (
            <span key={k} className={`h-1.5 w-6 rounded-full ${k <= i ? 'bg-gold' : 'bg-white/20'}`} />
          ))}
        </div>
        <div className="flex gap-4 text-[11px] tracking-[0.25em]">
          {done && i > 0 && (
            <button onClick={() => setI(i - 1)} className="text-white/60 hover:text-white">BACK</button>
          )}
          {!done && (
            <button onClick={() => setN(text.length)} className="text-white/60 hover:text-white">SKIP</button>
          )}
          {done && (
            <button onClick={() => (i < cards.length - 1 ? setI(i + 1) : onClose())} className="text-gold hover:text-white">
              {i < cards.length - 1 ? 'NEXT' : 'DONE'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
