import SiteNav, { NAV } from './SiteNav';
import SiteHome from './SiteHome';
import SitePage from './SitePage';
import { usePath } from './router';
import { lazy, Suspense } from 'react';
import './site.css';

const Oris = lazy(() => import('../oris/OrisApp'));
const Vectra = lazy(() => import('../vectra/VectraPage'));

export default function Site() {
  const path = usePath();
  const page = NAV.find(([, to]) => to === path);
  if (path === '/oris') return <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07080c' }} />}><Oris /></Suspense>;
  const dark = path === '/vectra';
  return (
    <div className={`site${dark ? ' site-dark' : ''}`}>
      <SiteNav path={path} dark={dark} />
      <main>
        {path === '/' ? <SiteHome /> : dark ? <Suspense fallback={<div style={{ minHeight: '100svh' }} />}><Vectra /></Suspense> : <SitePage title={page ? page[0] : 'Page not found'} />}
      </main>
    </div>
  );
}
