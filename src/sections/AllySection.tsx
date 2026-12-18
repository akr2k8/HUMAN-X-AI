import { useState } from 'react';
import Layer from './Layer';
import AllyPlayer from '../components/AllyPlayer';
import AllyIntro from '../components/AllyIntro';

const h2 = 'reveal mt-5 font-display text-3xl leading-tight tracking-wide text-white sm:text-5xl';
const body = 'reveal mt-5 max-w-xl font-light leading-relaxed text-white/80';

/** Layer 3. Only shown after login. `arrive` = just came through the gateway. */
export default function AllySection({ arrive }: { arrive: boolean }) {
  const [intro, setIntro] = useState(false);
  return (
    <Layer n={3} id="ally" title="MEET ALLY" className="justify-end sm:justify-center">
      <AllyPlayer arrive={arrive} mode={intro ? 'talk' : 'life'} />
      <div className="mt-2">
        <div className="max-w-xl">
          <h2 className={h2}>
            Meet <span className="text-cyan">ALLY</span>
          </h2>
          <p className={body}>
            ALLY is the first AI assistant of HUMAN X AI and the official assistant of AKR Genesis: a genderless,
            robot-like companion — professional, friendly and easy to talk to.
          </p>
          <ul className="reveal mt-5 hidden space-y-2 sm:block font-light text-white/75">
            <li>• Answers your questions and explains ideas simply</li>
            <li>• Helps you learn and explore</li>
            <li>• Guides you around AKR Genesis and HUMAN X AI</li>
          </ul>
          <div className="reveal mt-7 flex flex-wrap gap-4">
            <button
              onClick={() => setIntro(true)}
              disabled={intro}
              className="rounded-full border border-gold/80 bg-gold/10 px-7 py-3 text-xs tracking-[0.25em] text-white hover:bg-gold/25 disabled:opacity-50"
            >
              ✦ INTRODUCE YOURSELF
            </button>
            <button
              disabled
              aria-disabled="true"
              className="cursor-not-allowed rounded-full border border-cyan/40 bg-cyan/5 px-7 py-3 text-xs tracking-[0.25em] text-cyan/80"
            >
              CHAT OPENS SOON
            </button>
          </div>
          <p className="reveal mt-3 text-xs text-white/50">
            ALLY chat is being built. It will open here when it is ready. ALLY is our only active assistant.
          </p>
          {intro && <AllyIntro onClose={() => setIntro(false)} />}
        </div>
      </div>
    </Layer>
  );
}
