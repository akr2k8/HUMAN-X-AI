import { ORIS_PLATFORM } from '../brand';

// Destinations for the homepage artboard. Keys are the supplied file's link targets, with &nbsp; and trailing dashes removed.
// Anything not listed here is left with no action (marked data-todo) until the destination is confirmed.
export const LINKS: Record<string, string> = {
  '#home': '/',
  '#developers': '/guides',
  '#documentation': '/guides',
  '#support': '/contact',
  '#sign-in': '/login',
  '#contact-sales': '/contact',
  '#solutions': '/solutions',
  '#human-x-ai': '/solutions#human-x-ai',
  '#oris-ai': '/oris',
  '#vectra': '/vectra',
  '#research-&-labs': '/research',
  '#pricing': '/pricing',
  '#launch-platform': ORIS_PLATFORM,
  '#request-demo': '/demo',
  '#explore-module': '/solutions#human-x-ai',
  '#view-specs': '/vectra',
  '#view-labs': '/research',
  '#privacy-policy': '/privacy',
  '#cookie-policy': '/privacy',
  '#terms-of-use': '/terms',
  '#social-x': 'https://x.com/AKRGENESIS',
  '#social-instagram': 'https://www.instagram.com/akr.genesis/',
  '#social-facebook': 'https://www.facebook.com/akr.genesis',
  '#social-email': 'mailto:akr.genesis0@gmail.com',
};

export const normHref = (h: string) => h.replace(/&nbsp;|\u00a0/g, '').replace(/-+$/, '').toLowerCase();
export const destFor = (h: string) => LINKS[normHref(h)];
