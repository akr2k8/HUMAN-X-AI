import Layer from '../sections/Layer';
import NeuralCanvas from '../sections/NeuralCanvas';
import { ConvergeArcs } from '../sections/Art';
import AllySection from '../sections/AllySection';
import Portal, { PortalTravel, TRAVEL_FLAG } from '../sections/Portal';
import { useAuth } from '../hooks/useAuth';
import { useReveal } from '../hooks/useLayers';
import { useEffect, useState } from 'react';

const h2 = 'reveal mt-5 font-display text-3xl leading-tight tracking-wide text-white sm:text-5xl';
const body = 'reveal mt-5 max-w-xl font-light leading-relaxed text-white/80';

const pillars = [
  ['Communicate', 'Humans and AI understand each other clearly.'],
  ['Learn', 'People and AI learn from one another.'],
  ['Create', 'New ideas are built together.'],
  ['Work', 'Each does what it does best, side by side.'],
];

const uses = [
  ['Education and learning', 'Explaining hard ideas in a way each learner can follow.'],
  ['Engineering and innovation', 'Helping builders test, debug and improve designs.'],
  ['Healthcare support', 'Sharing general information, always alongside real professionals.'],
  ['Business and productivity', 'Planning, drafting and organising everyday work.'],
  ['Creativity and design', 'Exploring concepts and refining creative ideas.'],
  ['Sports and performance', 'Understanding training, technique and routines.'],
  ['Agriculture and nature', 'Learning about plants, farming and the environment.'],
  ['Geography and exploration', 'Discovering places, cultures and the wider world.'],
  ['Everyday household help', 'Small daily tasks made simpler.'],
];

const social: [string, string][] = [
  ['Instagram · @akr.genesis', 'https://www.instagram.com/akr.genesis'],
  ['Facebook · Akr Genesis', 'https://www.facebook.com/akr.genesis'],
  ['X · @AKRGENESIS', 'https://x.com/AKRGENESIS'],
];

const future = [
  ['ARIES', 'Education and learning', 'To make learning clearer, more personal and more curious.', 'A patient study companion.', 'Understand a hard topic and learn at your own pace.'],
  ['FORGE', 'Engineering and technical innovation', 'To support builders and problem-solvers.', 'A technical thinking partner.', 'Plan, debug and improve ideas into working designs.'],
  ['NOVA', 'Creativity and design', 'To spark and shape creative work.', 'A creative collaborator.', 'Explore concepts and bring ideas to life.'],
  ['VITAL', 'Health and wellness', 'To share general wellness information.', 'A supportive guide, never a replacement for a doctor.', 'Understand wellness basics and know when to seek professional help.'],
  ['ATLAS', 'Business and productivity', 'To help people organise work and ideas.', 'A planning and productivity partner.', 'Plan projects and make steady progress.'],
  ['APEX', 'Universe and exploration', 'To bring space and science closer.', 'An exploration guide.', 'Follow your curiosity about the cosmos.'],
  ['BOLT', 'Sports and performance', 'To support fitness and sport.', 'A training companion.', 'Understand sport and build better routines.'],
  ['SPROUT', 'Nature and agriculture', 'To help people understand and care for the living world.', 'A nature and growing guide.', 'Learn about plants, farming and the environment.'],
  ['TERRALORE', 'Places and geography', 'To make places and cultures easier to discover.', 'A guide to the world.', 'Explore regions, history and travel ideas.'],
];

export default function Home({ onWatch, entering }: { onWatch: () => void; entering: boolean }) {
  useReveal();
  const { user, loading } = useAuth();
  const [phase, setPhase] = useState<'locked' | 'travel' | 'open'>('locked');
  const [arrive, setArrive] = useState(false);

  // The gate only opens for a signed-in user. (This is for the visitor's experience;
  // real protection comes from checking the login on the server when ALLY chats.)
  useEffect(() => {
    if (loading) return;
    if (!user) {
      setPhase('locked');
      return;
    }
    let fresh = false;
    try {
      fresh = sessionStorage.getItem(TRAVEL_FLAG) === '1';
      sessionStorage.removeItem(TRAVEL_FLAG);
    } catch { /* ignore */ }
    if (!fresh) {
      setPhase('open');
      return;
    }
    setPhase('travel');
    setArrive(true);
    const t1 = setTimeout(() => setPhase('open'), 2300);
    const t2 = setTimeout(() => document.getElementById('ally')?.scrollIntoView({ behavior: 'auto' }), 2500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [user, loading]);
  // Layer 1 text waits for the camera to arrive, then rises in.
  const show = entering ? 'opacity-0' : 'rise';
  useEffect(() => {
    document.documentElement.dataset.layer = '1';
    return () => {
      delete document.documentElement.dataset.layer;
    };
  }, []);

  return (
    <>
      {/* 01 — THE UNIVERSE */}
      <section id="top" data-layer={1} className="relative flex min-h-screen flex-col justify-center px-6 pb-24 pt-24 sm:px-14">
        <div className={`max-w-2xl ${show}`}>
          <p className="flex items-center gap-4 text-[11px] tracking-[0.4em] text-white/70">
            <span className="h-px w-10 bg-white/40" />
            AKR GENESIS PRESENTS
          </p>
          <h1 className="mt-5 font-display text-[2.6rem] font-medium leading-tight tracking-[0.08em] text-white sm:text-7xl sm:tracking-[0.12em]">
            HUMAN <span className="text-gold">X</span> AI
          </h1>
          <div className="mt-4 h-px w-64 bg-gradient-to-r from-gold via-gold/60 to-transparent" />
          <p className="mt-6 text-xs tracking-[0.35em] text-white/85 sm:text-sm">INTELLIGENCE AMPLIFIED BY HUMANITY</p>
          <p className="mt-5 max-w-md font-light leading-relaxed text-white/75">
            A new era of coexistence — where humans, robots and AI advance together, build together, and dream
            together.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <button
              onClick={onWatch}
              className="rounded-full border border-gold/80 bg-void/40 px-7 py-3 text-xs tracking-[0.25em] text-white backdrop-blur-sm hover:bg-gold/20"
            >
              ▶ WATCH THE JOURNEY
            </button>
            <a
              href="#philosophy"
              className="rounded-full border border-white/30 bg-void/30 px-7 py-3 text-xs tracking-[0.25em] text-white/90 backdrop-blur-sm hover:border-white/60"
            >
              EXPLORE OUR WORLD
            </a>
          </div>
        </div>
        <a href="#philosophy" aria-label="Scroll down" className={`absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.35em] text-white/60 ${show}`}>
          SCROLL
          <span className="scroll-line h-8 w-px bg-gradient-to-b from-white/70 to-transparent" />
        </a>
      </section>

      {/* 02 — OUR PHILOSOPHY */}
      <Layer n={2} id="philosophy" title="OUR PHILOSOPHY">
        <h2 className={h2}>
          The future is not humans versus machines.
          <span className="block text-gold">It is humans and AI advancing together.</span>
        </h2>
        <div className="mt-10 grid gap-10 sm:grid-cols-2 sm:items-center">
          <ul className="space-y-5">
            {pillars.map(([t, d]) => (
              <li key={t} className="reveal border-l border-gold/60 pl-5">
                <p className="font-display text-lg tracking-widest text-white">{t.toUpperCase()}</p>
                <p className="mt-1 font-light text-white/70">{d}</p>
              </li>
            ))}
          </ul>
          <ConvergeArcs />
        </div>
        <p className={body}>
          We believe AI should be developed responsibly and meaningfully, with people guiding where it goes.
        </p>
      </Layer>

      {/* THE GATEWAY: login portal, between layers 2 and 3 */}
      <Portal />

      {phase === 'travel' && <PortalTravel />}

      {phase === 'locked' ? (
        <PublicContact />
      ) : (
        <>
          {/* 03 — MEET ALLY (after login only) */}
          <AllySection arrive={arrive} />

      {/* 04 — THE INTELLIGENCE */}
      <Layer n={4} id="intelligence" title="THE INTELLIGENCE">
        <h2 className={h2}>How ALLY thinks</h2>
        <div className="mt-6 grid gap-10 sm:grid-cols-2 sm:items-center">
          <div className="space-y-4 font-light leading-relaxed text-white/80">
            <p className="reveal">
              ALLY is powered by large language models: AI systems trained on huge amounts of text so they can
              understand and write language.
            </p>
            <p className="reveal">
              HUMAN X AI connects those models to our own guidance, knowledge and safeguards, so that ALLY speaks and
              behaves the way we intend. People stay in charge of how it is built, tested and improved.
            </p>
            <p className="reveal text-sm text-white/55">
              We use AI models from leading providers through secure connections. We have not trained our own model.
            </p>
            <ul className="reveal grid grid-cols-2 gap-x-4 gap-y-2 pt-2 text-sm tracking-wide text-gold">
              <li>Language models</li>
              <li>Secure APIs</li>
              <li>Human-guided design</li>
              <li>Continuous improvement</li>
            </ul>
          </div>
          <div className="reveal flex justify-center">
            <NeuralCanvas />
          </div>
        </div>
      </Layer>

      {/* 05 — HUMANITY IN ACTION */}
      <Layer n={5} id="action" title="HUMANITY IN ACTION">
        <h2 className={h2}>Where humans and AI can work together</h2>
        <p className={body}>Practical ways coexistence can look in everyday life and across industries.</p>
        <ul className="mt-10 grid gap-x-10 sm:grid-cols-2">
          {uses.map(([t, d]) => (
            <li key={t} className="reveal border-t border-white/15 py-4">
              <p className="font-display tracking-widest text-gold">{t.toUpperCase()}</p>
              <p className="mt-1 text-sm font-light text-white/70">{d}</p>
            </li>
          ))}
        </ul>
      </Layer>

      {/* 06 — THE FUTURE OF HUMAN X AI */}
      <Layer n={6} id="future" title="THE FUTURE OF HUMAN X AI">
        <h2 className={h2}>Our upcoming AI vision</h2>
        <p className={body}>
          Nine specialist AI projects are planned for the future. They are under development and are not available
          yet.
        </p>
        <ul className="mt-10 grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {future.map(([name, field, purpose, role, help]) => (
            <li key={name} className="reveal border-t border-white/15 py-5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-display text-xl tracking-[0.2em] text-white">{name}</p>
                <span className="text-[9px] tracking-[0.25em] text-gold/90">COMING SOON</span>
              </div>
              <p className="mt-1 text-xs tracking-widest text-cyan">{field.toUpperCase()}</p>
              <p className="mt-3 text-sm font-light text-white/80">{purpose}</p>
              <p className="mt-2 text-sm font-light text-white/60">Role: {role}</p>
              <p className="mt-2 text-sm font-light text-white/60">May help you: {help}</p>
              <p className="mt-3 text-[10px] tracking-[0.25em] text-white/35">UNDER DEVELOPMENT</p>
            </li>
          ))}
        </ul>
      </Layer>

      {/* 07 — AKR GENESIS */}
      <Layer n={7} id="genesis" title="AKR GENESIS">
        <h2 className={`${h2} tracking-[0.15em]`}>
          AKR <span className="text-gold">GENESIS</span>
        </h2>
        <p className="reveal mt-2 text-xs tracking-[0.4em] text-white/60">INNOVATION · INTELLIGENCE · INFINITY</p>
        <p className={body}>
          AKR Genesis is the parent company. HUMAN X AI is its first major project, and ALLY is the first AI
          assistant within HUMAN X AI.
        </p>
        <div className="mt-10 grid gap-10 sm:grid-cols-2">
          <div className="reveal">
            <p className="text-xs tracking-[0.3em] text-cyan">VISION</p>
            <p className="mt-2 font-light text-white/80">A future where humans and AI advance together.</p>
            <p className="mt-6 text-xs tracking-[0.3em] text-cyan">MISSION</p>
            <p className="mt-2 font-light text-white/80">To build intelligent products that amplify human potential.</p>
            <p className="mt-6 text-xs tracking-[0.3em] text-cyan">AMBITION</p>
            <p className="mt-2 font-light text-white/80">
              Starting with HUMAN X AI and ALLY, to keep building technology that serves people.
            </p>
          </div>
          <div className="reveal">
            <p className="text-xs tracking-[0.3em] text-cyan">FOUNDER</p>
            <p className="mt-2 font-display text-xl tracking-wide text-white">Adith Kumar C. (AKR)</p>
            <p className="font-light text-white/60">Founder, AKR Genesis</p>
            <p className="mt-6 text-xs tracking-[0.3em] text-cyan">CONNECT</p>
            <ul className="mt-2 space-y-1 font-light text-white/80">
              {social.map(([label, href]) => (
                <li key={label}>
                  <a className="text-gold underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs tracking-[0.3em] text-cyan">CONTACT AND BUSINESS ENQUIRIES</p>
            <p className="mt-2 font-light text-white/80">
              <a className="text-gold underline-offset-4 hover:underline" href="mailto:akr.genesis0@gmail.com">
                akr.genesis0@gmail.com
              </a>
            </p>
          </div>
        </div>
        <p className="reveal mt-14 font-display text-sm tracking-[0.3em] text-white/70">BUILT BY HUMANS. ACCELERATED BY AI.</p>
      </Layer>
        </>
      )}
    </>
  );
}

/** Visible to everyone before login: official contact and copyright stay public. */
function PublicContact() {
  return (
    <section id="contact" className="relative mx-auto max-w-5xl scroll-mt-24 px-6 py-16 text-center sm:px-10">
      <p className="text-[11px] tracking-[0.4em] text-cyan">AKR GENESIS</p>
      <p className="mt-3 text-xs tracking-[0.35em] text-white/60">INNOVATION · INTELLIGENCE · INFINITY</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 font-light text-white/80">
        {social.map(([label, href]) => (
          <li key={label}>
            <a className="text-gold underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-light text-white/80">
        <a className="text-gold underline-offset-4 hover:underline" href="mailto:akr.genesis0@gmail.com">
          akr.genesis0@gmail.com
        </a>
      </p>
    </section>
  );
}
