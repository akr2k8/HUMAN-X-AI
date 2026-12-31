import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { glassNavigate } from './transition/glassNav';
import { shatterNavigate } from './transition/shatter';

// A very small router: it only needs the address bar path. Cloudflare serves index.html for every path.
export function usePath(): string {
  const [path, setPath] = useState(() => (typeof location === 'undefined' ? '/' : location.pathname));
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

export function go(to: string) {
  if (location.pathname === to) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  history.pushState({}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}

export function Link({ to, onClick, shatter, ...rest }: { to: string; shatter?: boolean } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    // Only a real nav click plays the glass change; scrolling and back/forward never do.
    if (shatter) shatterNavigate(() => go(to), { x: e.clientX, y: e.clientY });
    else glassNavigate(() => go(to), { x: e.clientX, y: e.clientY });
  };
  return <a href={to} onClick={click} {...rest} />;
}
