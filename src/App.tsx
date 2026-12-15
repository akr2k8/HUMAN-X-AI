import { useState } from 'react';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import Intro from './pages/Intro';

export default function App() {
  const [introDone, setIntroDone] = useState(false);

  if (!introDone) return <Intro onFinish={() => setIntroDone(true)} />;

  return (
    <MainLayout>
      <Home />
    </MainLayout>
  );
}
