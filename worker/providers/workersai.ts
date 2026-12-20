import { CUT_MARK, type Msg, type Provider } from './types';

// Cloudflare Workers AI (free daily allowance). Key-less: it uses the "AI" binding set in wrangler.jsonc.
type AiBinding = { run: (model: string, input: unknown, opts?: unknown) => Promise<unknown> };

// `models` is a list: if one is removed or unavailable, the next one is tried.
export function workersAI(ai: AiBinding, models: string[], maxTokens = 800): Provider {
  return {
    name: 'workers-ai:' + models[0],
    async stream(messages: Msg[]) {
      let out: ReadableStream<Uint8Array> | { response?: string } | undefined;
      let lastErr: unknown;
      for (const model of models) {
        try {
          out = (await ai.run(model, { messages, stream: true, max_tokens: maxTokens, temperature: 0.7 })) as ReadableStream<Uint8Array> | { response?: string };
          break;
        } catch (e) {
          lastErr = e;
          const m = String((e as Error)?.message || e);
          if (!/deprecat|not found|no such model|unknown model|5028|5007|5006/i.test(m)) throw e; // real problem: stop
          console.error('Model unavailable, trying next:', model, m.slice(0, 120));
        }
      }
      if (!out) throw lastErr;
      if (!(out instanceof ReadableStream)) {
        const text = (out as { response?: string })?.response ?? '';
        return new ReadableStream<string>({ start(c) { if (text) c.enqueue(text); c.close(); } });
      }
      // Workers AI sends server-sent events:  data: {"response":"Hel"}  ...  data: [DONE]
      const dec = new TextDecoder();
      let buf = '', pieces = 0;   // each streamed piece is about one token
      return out.pipeThrough(new TransformStream<Uint8Array, string>({
        transform(chunk, ctl) {
          buf += dec.decode(chunk, { stream: true });
          let i: number;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line.startsWith('data:')) continue;
            const d = line.slice(5).trim();
            if (!d || d === '[DONE]') continue;
            try { const j = JSON.parse(d); const t = j.response ?? j.choices?.[0]?.delta?.content; if (t) { pieces++; ctl.enqueue(t); } } catch { /* partial line */ }
          }
        },
        flush(ctl) { if (pieces >= maxTokens * 0.96) ctl.enqueue(CUT_MARK); },   // reached the limit = very likely cut off
      }));
    },
  };
}
