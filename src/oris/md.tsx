import { useState, type ReactNode } from 'react';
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

function Code({ code, lang }: { code: string; lang: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="my-2 overflow-hidden rounded-xl border border-white/10 bg-black/50">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/50">
        <span>{lang || 'code'}</span>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(code).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }).catch(() => undefined); }} className="hover:text-white">{done ? 'Copied' : 'Copy'}</button>
      </div>
      <pre className="overflow-x-auto p-3 text-[13px] leading-relaxed text-white/90"><code>{code}</code></pre>
    </div>
  );
}

export function Md({ text, sources }: { text: string; sources?: Source[] }) {
  const lines = text.split('\n');
  const nodes: ReactNode[] = [];
  let list: ReactNode[] = [], ordered = false;
  const flush = (k: number) => { if (list.length) { nodes.push(ordered ? <ol key={'l' + k} className="my-1 ml-5 list-decimal space-y-1">{list}</ol> : <ul key={'l' + k} className="my-1 ml-5 list-disc space-y-1">{list}</ul>); list = []; } };
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const fence = ln.match(/^\s*```\s*([\w+#.-]*)/);
    if (fence) { // fenced code block (an unfinished one, while the answer is still streaming, is shown as code too)
      flush(i);
      const body: string[] = [];
      let j = i + 1;
      while (j < lines.length && !/^\s*```/.test(lines[j])) body.push(lines[j++]);
      nodes.push(<Code key={'c' + i} code={body.join('\n')} lang={fence[1]} />);
      i = j; continue;
    }
    const h = ln.match(/^\s{0,3}(#{1,4})\s+(.*)/);
    const b = ln.match(/^\s*(?:[-*•]\s+)(.*)/), n = ln.match(/^\s*\d+[.)]\s+(.*)/);
    if (b || n) { const o = !!n; if (list.length && o !== ordered) flush(i); ordered = o; list.push(<li key={i}>{inline((b || n)![1], 'i' + i, sources)}</li>); continue; }
    flush(i);
    if (h) nodes.push(<p key={i} className="mb-1 mt-3 font-semibold text-white">{inline(h[2], 'h' + i, sources)}</p>);
    else if (ln.trim()) nodes.push(<p key={i} className="my-1">{inline(ln, 'p' + i, sources)}</p>);
  }
  flush(lines.length);
  return <>{nodes}</>;
}
