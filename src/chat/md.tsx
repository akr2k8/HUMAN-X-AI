import type { ReactNode } from 'react';
import type { Source } from './api';

// Tiny, safe formatter (no HTML injection): **bold**, `code`, - lists, 1. lists, links.
function inline(s: string, k: string, src?: Source[]): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+|\[\d{1,2}\])/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const x = m[0];
    if (x.startsWith('**')) out.push(<strong key={k + i} className="font-semibold text-white">{x.slice(2, -2)}</strong>);
    else if (x.startsWith('`')) out.push(<code key={k + i} className="rounded bg-white/10 px-1 text-[.9em] text-cyan">{x.slice(1, -1)}</code>);
    else if (x.startsWith('[')) {
      const s = src?.[Number(x.slice(1, -1)) - 1];
      out.push(s ? <a key={k + i} href={s.url} target="_blank" rel="noopener noreferrer" title={`${s.title}${s.domain ? ' · ' + s.domain : ''}${s.date ? ' · ' + s.date : ''}`} className="mx-0.5 rounded bg-cyan/15 px-1 align-baseline text-[.8em] text-cyan no-underline hover:bg-cyan/30">{x.slice(1, -1)}</a> : x);
    }
    else out.push(<a key={k + i} href={x} target="_blank" rel="noopener noreferrer" className="break-all text-cyan underline">{x}</a>);
    last = m.index + x.length; i++;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export function Md({ text, sources }: { text: string; sources?: Source[] }) {
  const lines = text.split('\n');
  const nodes: ReactNode[] = [];
  let list: ReactNode[] = [], ordered = false;
  const flush = (k: number) => { if (list.length) { nodes.push(ordered ? <ol key={'l' + k} className="my-1 ml-5 list-decimal space-y-1">{list}</ol> : <ul key={'l' + k} className="my-1 ml-5 list-disc space-y-1">{list}</ul>); list = []; } };
  lines.forEach((ln, i) => {
    const b = ln.match(/^\s*(?:[-*•]\s+)(.*)/), n = ln.match(/^\s*\d+[.)]\s+(.*)/);
    if (b || n) { const o = !!n; if (list.length && o !== ordered) flush(i); ordered = o; list.push(<li key={i}>{inline((b || n)![1], 'i' + i, sources)}</li>); return; }
    flush(i);
    if (ln.trim()) nodes.push(<p key={i} className="my-1">{inline(ln, 'p' + i, sources)}</p>);
  });
  flush(lines.length);
  return <>{nodes}</>;
}
