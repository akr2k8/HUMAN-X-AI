import { lazy, Suspense, useCallback, useState } from 'react';
import Layer from './Layer';
import AllyPlayer from '../components/AllyPlayer';
import AllyIntro from '../components/AllyIntro';
import type { AllyMode } from '../components/AllyPlayer';

const ChatApp = lazy(() => import('../chat/ChatApp'));

const h2 = 'reveal mt-5 font-display text-3xl leading-tight tracking-wide text-white sm:text-5xl';
const body = 'reveal mt-5 max-w-xl font-light leading-relaxed text-white/80';

/** Layer 3. Only shown after login. `arrive` = just came through the gateway. */
export default function AllySection({ arrive }: { arrive: boolean }) {
  const [intro, setIntro] = useState(false);
  const [chat, setChat] = useState(false);
  const [chatMode, setChatMode] = useState<AllyMode>('life');
  const closeChat = useCallback(() => setChat(false), []);
  return (
    <Layer n={3} id="ally" title="MEET ALLY" className="justify-end sm:justify-center">
      <AllyPlayer arrive={arrive} mode={chat ? chatMode : intro ? 'talk' : 'life'} />
      <div className="mt-2">
        <div className="max-w-xl">
          <h2 className={h2}>
            Meet <span className="text-cyan">ALLY</span>
          </h2>
          <p className={body}>Your intelligent companion from AKR Genesis.</p>
          <p className="reveal mt-3 max-w-xl font-light leading-relaxed text-white/70">
            A friendly AI assistant designed to help you learn, explore, create and discover.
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
              onClick={() => setChat(true)}
              className="rounded-full border border-cyan/80 bg-cyan/15 px-7 py-3 text-xs tracking-[0.25em] text-white shadow-[0_0_22px_rgba(79,216,232,.3)] hover:bg-cyan/30"
            >
              💬 CHAT WITH ALLY
            </button>
          </div>
          {intro && <AllyIntro onClose={() => setIntro(false)} />}
        </div>
      </div>
      {chat && (
        <Suspense fallback={null}>
          <ChatApp onClose={closeChat} onMode={setChatMode} />
        </Suspense>
      )}
    </Layer>
  );
}
