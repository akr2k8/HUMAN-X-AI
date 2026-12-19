import { useEffect, useState } from 'react';
import { ALLY_INTRO } from '../components/AllyIntro';
import { PRESETS, DEFAULT_SETTING, canSpeak, englishVoices, loadSetting, saveSetting, speak, stopSpeaking, type VoiceSetting } from '../voice/allyVoice';

const LINE = ALLY_INTRO.split('!').slice(0, 2).join('!') + '!';

/** Open the website with #voicelab at the end of the address. Hidden page for choosing ALLY's voice. */
export default function VoiceLab() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [s, setS] = useState<VoiceSetting>(loadSetting());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!canSpeak()) return;
    const f = () => setVoices(englishVoices());
    f();
    speechSynthesis.addEventListener('voiceschanged', f);
    return () => { speechSynthesis.removeEventListener('voiceschanged', f); stopSpeaking(); };
  }, []);

  const set = (p: Partial<VoiceSetting>) => { setS((x) => ({ ...x, ...p })); setSaved(false); };
  const play = (x: VoiceSetting) => speak(LINE, x);

  return (
    <div className="min-h-screen bg-void px-5 py-8 text-white" style={{ position: 'relative', zIndex: 70 }}>
      <div className="mx-auto max-w-xl">
        <p className="text-[10px] tracking-[0.3em] text-cyan">ALLY VOICE LAB</p>
        <h1 className="mt-2 font-display text-2xl text-gold">Choose ALLY's voice</h1>
        <p className="mt-2 text-sm text-white/60">Turn the phone volume up. Tap a voice to hear it. Then tap "Use this voice".</p>
        {!canSpeak() && <p className="mt-4 rounded-lg border border-red-400/40 p-3 text-sm text-red-300">This browser cannot speak. Try Chrome.</p>}

        <div className="mt-6 grid gap-3">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => { const x = { ...s, ...p.s }; setS(x); setSaved(false); play(x); }}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left active:bg-white/10">
              <span className="text-gold">▶ {p.name}</span>
              <span className="ml-2 text-xs text-white/50">{p.note}</span>
            </button>
          ))}
        </div>

        <div className="mt-8 rounded-xl border border-white/15 p-4">
          <p className="text-[10px] tracking-[0.3em] text-cyan">YOUR OWN MIX</p>
          <label className="mt-3 block text-xs text-white/60">Device voice
            <select value={s.voiceURI} onChange={(e) => set({ voiceURI: e.target.value })} className="mt-1 w-full rounded bg-void p-2 text-sm text-white ring-1 ring-white/20">
              <option value="">Automatic</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
            </select>
          </label>
          <label className="mt-3 block text-xs text-white/60">Pitch: {s.pitch.toFixed(2)}
            <input type="range" min="0.8" max="1.8" step="0.05" value={s.pitch} onChange={(e) => set({ pitch: +e.target.value })} className="w-full" />
          </label>
          <label className="mt-3 block text-xs text-white/60">Speed: {s.rate.toFixed(2)}
            <input type="range" min="0.7" max="1.3" step="0.05" value={s.rate} onChange={(e) => set({ rate: +e.target.value })} className="w-full" />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm text-white/80">
            <input type="checkbox" checked={s.chime} onChange={(e) => set({ chime: e.target.checked })} /> Small "bwip" sound before ALLY speaks
          </label>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <button onClick={() => play(s)} className="rounded-full border border-cyan/50 px-5 py-2 text-cyan">▶ PLAY</button>
            <button onClick={stopSpeaking} className="rounded-full border border-white/20 px-5 py-2 text-white/70">STOP</button>
            <button onClick={() => { saveSetting(s); setSaved(true); }} className="rounded-full bg-gold px-5 py-2 font-medium text-void">USE THIS VOICE</button>
            <button onClick={() => { setS(DEFAULT_SETTING); setSaved(false); }} className="px-2 py-2 text-white/50">Reset</button>
          </div>
          {saved && <p className="mt-3 text-sm text-cyan">✓ Saved on this phone. ALLY's intro and chat reading will use it.</p>}
        </div>

        <p className="mt-6 text-xs leading-relaxed text-white/40">
          These voices come from your phone, so they are free. Different phones have different voices. Tell the developer which preset or voice name you like best.
        </p>
        <a href="#" onClick={() => location.reload()} className="mt-4 inline-block text-xs tracking-[0.25em] text-white/60">← BACK TO WEBSITE</a>
      </div>
    </div>
  );
}
