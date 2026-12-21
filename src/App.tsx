import { useEffect, useState } from 'react';
import Site from './site/Site';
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
