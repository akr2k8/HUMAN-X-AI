import { useEffect } from 'react';
// Shared data for the Knowledge Hub. Article text lives in ../articles.json (converted from the supplied drafts).
import ARTICLES from '../articles.json';

export type Block = [string, any];
export type Article = { num: number; slug: string; title: string; category: string; intro: string | null; summary: string | null; blocks: Block[]; minutes: number };

export const ARTS = ARTICLES as Article[];
export const CATS = Array.from(new Set(ARTS.map((a) => a.category)));
export const pad = (n: number) => String(n).padStart(2, '0');
export const findArticle = (path: string) => ARTS.find((a) => `/guides/${a.slug}` === path);

// Set the page title and description for search engines and browser tabs.
export function setPageMeta(title: string, description: string, jsonLd?: object) {
  document.title = title;
  let m = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
  m.content = description;
  const old = document.getElementById('guide-jsonld');
  if (old) old.remove();
  if (jsonLd) {
    const s = document.createElement('script');
    s.type = 'application/ld+json'; s.id = 'guide-jsonld'; s.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(s);
  }
}

// Fades elements in as they scroll into view. Everything shows at once if the browser can't do it.
export function useReveal(deps: unknown[]) {
  useEffect(() => {
  const frame = requestAnimationFrame(() => {
    const els = document.querySelectorAll<HTMLElement>('.rv-g:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
  });
  return () => cancelAnimationFrame(frame);
  }, deps);
}
