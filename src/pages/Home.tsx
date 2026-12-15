import type { ReactNode } from 'react';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-3xl scroll-mt-16 px-6 py-16">
      <h2 className="font-display text-2xl text-gold sm:text-3xl">{title}</h2>
      <div className="mt-5 space-y-4 font-light leading-relaxed text-white/80">{children}</div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <section id="top" className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
        <p className="text-xs tracking-[0.4em] text-cyan">AKR GENESIS PRESENTS</p>
        <h1 className="mt-4 font-display text-4xl font-bold text-gold sm:text-6xl">HUMAN X AI</h1>
        <p className="mt-4 text-lg font-light">Intelligence amplified by humanity.</p>
        <p className="mt-2 text-sm text-white/60">Built by humans. Accelerated by AI.</p>
        <a
          href="#ally"
          className="mt-8 rounded-full border border-cyan/60 px-6 py-3 text-xs tracking-[0.3em] text-cyan hover:bg-cyan/10"
        >
          MEET ALLY
        </a>
      </section>

      <Section id="about" title="What is HUMAN X AI?">
        <p>
          HUMAN X AI is the first project from AKR Genesis, a technology company building a future in
          which people and artificial intelligence grow together instead of apart.
        </p>
        <p>
          AI is already part of everyday life. HUMAN X AI explores how it can stay useful, understandable
          and human-centred.
        </p>
      </Section>

      <Section id="vision" title="Coexistence">
        <p>
          We believe the best future is not humans against machines, or machines replacing humans. It is
          both, working together, each making the other stronger.
        </p>
        <p className="text-sm text-white/50">
          Draft wording. The founder will replace the mission and vision text with the final version.
        </p>
      </Section>

      <Section id="ally" title="Meet ALLY">
        <p>
          ALLY is the official assistant of AKR Genesis: a genderless, robot-like companion made to help
          you explore HUMAN X AI and ask questions.
        </p>
        <p className="rounded-lg border border-cyan/30 bg-cyan/5 px-4 py-3 text-sm text-cyan">
          ALLY is not live yet. Chat is being built and will open here.
        </p>
      </Section>
    </>
  );
}
