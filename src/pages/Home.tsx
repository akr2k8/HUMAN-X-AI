import type { ReactNode } from 'react';

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-3xl scroll-mt-20 px-5 py-10">
      <div className="rounded-2xl border border-white/10 bg-void/55 p-7 backdrop-blur-md sm:p-10">
        <h2 className="font-display text-2xl tracking-wide text-gold sm:text-3xl">{title}</h2>
        <div className="mt-5 space-y-4 font-light leading-relaxed text-white/85">{children}</div>
      </div>
    </section>
  );
}

export default function Home({ onWatch, entering }: { onWatch: () => void; entering: boolean }) {
  // Text waits for the camera to arrive, then rises in.
  const show = entering ? 'opacity-0' : 'rise';
  return (
    <>
      <section id="top" className="flex min-h-screen flex-col justify-center px-6 pb-16 pt-24 sm:px-14">
        <div className={`max-w-2xl ${show}`}>
          <p className="flex items-center gap-4 text-[11px] tracking-[0.4em] text-white/70">
            <span className="h-px w-10 bg-white/40" />
            AKR GENESIS PRESENTS
          </p>
          <h1 className="mt-5 font-display text-[2.6rem] font-medium leading-tight tracking-[0.08em] text-white sm:text-7xl sm:tracking-[0.12em]">
            HUMAN <span className="text-gold">X</span> AI
          </h1>
          <div className="mt-4 h-px w-64 bg-gradient-to-r from-gold via-gold/60 to-transparent" />
          <p className="mt-6 text-xs tracking-[0.35em] text-white/85 sm:text-sm">
            INTELLIGENCE AMPLIFIED BY HUMANITY
          </p>
          <p className="mt-5 max-w-md font-light leading-relaxed text-white/75">
            A new era of coexistence — where humans, robots and AI advance together, build together,
            and dream together.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <button
              onClick={onWatch}
              className="rounded-full border border-gold/80 bg-void/40 px-7 py-3 text-xs tracking-[0.25em] text-white backdrop-blur-sm hover:bg-gold/20"
            >
              ▶ WATCH THE JOURNEY
            </button>
            <a
              href="#about"
              className="rounded-full border border-white/30 bg-void/30 px-7 py-3 text-xs tracking-[0.25em] text-white/90 backdrop-blur-sm hover:border-white/60"
            >
              EXPLORE OUR WORLD
            </a>
          </div>
        </div>
        <p className={`absolute bottom-6 left-6 text-[10px] tracking-[0.35em] text-white/60 sm:left-14 ${show}`}>
          RESEARCH &nbsp;|&nbsp; INNOVATE &nbsp;|&nbsp; CO-CREATE
        </p>
      </section>

      <Panel id="about" title="What is HUMAN X AI?">
        <p>
          HUMAN X AI is the first project from AKR Genesis, a technology company building a future in
          which people and artificial intelligence grow together instead of apart.
        </p>
        <p>
          AI is already part of everyday life. HUMAN X AI explores how it can stay useful, understandable
          and human-centred.
        </p>
        <p className="text-sm text-white/50">Draft wording. The founder will replace it with the final text.</p>
      </Panel>

      <Panel id="ally" title="Meet ALLY">
        <p>
          ALLY is the official assistant of AKR Genesis: a genderless, robot-like companion made to help
          you explore HUMAN X AI and ask questions.
        </p>
        <p className="rounded-lg border border-cyan/30 bg-cyan/5 px-4 py-3 text-sm text-cyan">
          ALLY is not live yet. Chat is being built and will open here.
        </p>
      </Panel>
      <div className="h-10" />
    </>
  );
}
