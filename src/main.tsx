import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MainLayout>
      <Home />
    </MainLayout>
  </StrictMode>,
);
