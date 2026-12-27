import { useEffect, useState } from 'react';
import Site from './site/Site';
import Intro from './pages/Intro';
import { startSmoothScroll } from './lib/smoothScroll';

// intro: film only. entering: film fades out over the new website. home: settled.
type Phase = 'intro' | 'entering' | 'home';

export default function App() {
  // The film is the homepage's welcome. Direct links (login, ORIS, a password reset, Google sign-in
  // coming back) go straight to the page.
  const [phase, setPhase] = useState<Phase>(() => (location.pathname === '/' ? 'intro' : 'home'));
  // Smooth scrolling for the whole site (off for reduced motion).
  useEffect(() => startSmoothScroll(), []);
  useEffect(() => {
    if (phase !== 'entering') return;
    const t = setTimeout(() => setPhase('home'), 2300);
    return () => clearTimeout(t);
  }, [phase]);

  return (
    <>
      {phase !== 'intro' && (
        <Site />
      )}
      {phase !== 'home' && (
        <div
          className={phase === 'entering' ? 'pointer-events-none opacity-0 transition-opacity duration-[2200ms]' : ''}
          style={{ position: 'relative', zIndex: 60 }}
        >
          <Intro leaving={phase === 'entering'} onFinish={() => setPhase('entering')} />
        </div>
      )}
    </>
  );
}
