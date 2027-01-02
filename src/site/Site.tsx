import OrisAbout from '../oris/OrisAbout';
import OrisHelp from '../oris/OrisHelp';
import SiteNav, { NAV } from './SiteNav';
import SiteHome from './SiteHome';
import SiteFooter from './SiteFooter';
import SiteUtilityBar from './SiteUtilityBar';
import DemoPage from './DemoPage';
import { SolutionsPage, PricingPage } from './SolutionsPage';
import HomeArtboard from './home3/HomeArtboard';
import SitePage from './SitePage';
import { findArticle } from './guides/shared';
import { useScrollFx } from './fx/useScrollFx';
import { useGlint } from './fx/useGlint';
import SiteBackdrop from './fx/SiteBackdrop';
import ScrollBar from './fx/ScrollBar';
import { usePath } from './router';
import { lazy, Suspense, useEffect } from 'react';
import './site.css';
import './chrome.css';

const Oris = lazy(() => import('../oris/OrisApp'));
const Vectra = lazy(() => import('../vectra/VectraPage'));
const Research = lazy(() => import('../research/Research'));
const GuideHub = lazy(() => import('./guides/GuideHub'));
const GuideArticle = lazy(() => import('./guides/GuideArticle'));

export default function Site() {
  const path = usePath();
  useScrollFx([path]);
  useGlint();
  // Links like /research#quantum-computing scroll to that section after the page draws.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => window.clearTimeout(t);
  }, [path]);
  const page = NAV.find((n) => n.to === path);
  // Homepage: the supplied artboard includes its own header and footer, so the site chrome is not shown here.
  if (path === '/') return <HomeArtboard />;
  if (path === '/oris/about') return <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}><OrisAbout /></Suspense>;
  if (path === '/oris/help') return <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}><OrisHelp /></Suspense>;
  if (path === '/oris' || path === '/login') return <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07080c' }} />}><Oris /></Suspense>;
  const vectra = path === '/vectra';
  const guideArticle = path.startsWith('/guides/') && !!findArticle(path);
  if (path === '/guides') return <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}><GuideHub /></Suspense>;
  if (guideArticle) return <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}><GuideArticle path={path} /></Suspense>;
  return (
    <div className="site">
      {path === '/' ? null : <SiteBackdrop />}
      <ScrollBar />
      <SiteUtilityBar />
      <SiteNav path={path} />
      <main>
        {path === '/' ? <SiteHome /> : path === '/demo' ? <DemoPage /> : path === '/solutions' ? <SolutionsPage /> : path === '/pricing' ? <PricingPage /> : path === '/research' || path.startsWith('/research/') ? <Suspense fallback={<div style={{ minHeight: '100svh' }} />}><Research path={path} /></Suspense> : vectra ? <Suspense fallback={<div style={{ minHeight: '100svh' }} />}><Vectra /></Suspense> : <SitePage path={path} title={page ? page.label : 'Page not found'} />}
      </main>
      <SiteFooter />
    </div>
  );
}
