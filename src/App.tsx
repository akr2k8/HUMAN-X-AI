import { useEffect, useState } from 'react';
import MainLayout from './layouts/MainLayout';
import Scene from './components/Scene';
import Home from './pages/Home';
import Intro from './pages/Intro';
import VoiceLab from './pages/VoiceLab';

// intro: film only. entering: film fades out while the camera pushes into the
// homepage world. home: settled.
type Phase = 'intro' | 'entering' | 'home';

export default function App() {
  const [phase, setPhase] = useState<Phase>('intro');
  if (typeof location !== 'undefined' && location.hash === '#voicelab') return <VoiceLab />;

  useEffect(() => {
    if (phase !== 'entering') return;
    const t = setTimeout(() => setPhase('home'), 3800);
    return () => clearTimeout(t);
  }, [phase]);

  return (
    <>
      {phase !== 'intro' && (
        <>
          <Scene entering={phase === 'entering'} />
          <MainLayout entering={phase === 'entering'}>
            <Home onWatch={() => setPhase('intro')} entering={phase === 'entering'} />
          </MainLayout>
        </>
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
