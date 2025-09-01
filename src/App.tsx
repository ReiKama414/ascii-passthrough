import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULTS, Engine, Params } from './engine';
import { CHARSETS } from './atlas';
import { PACK_IDS, packLabel, makePackCanvas } from './tilepacks';

type Src = 'model' | 'lotus' | 'cells' | 'camera';
interface Preset { caption: string; src: 'model' | 'lotus' | 'cells'; p: Partial<Params> }

const PRESETS: Preset[] = [
  { caption: 'Compositor Effect as Collectible Card', src: 'lotus', p: { cols: 26, mode: 3, invert: false, charset: CHARSETS.card, glow: 1.1, density: 0.6 } },
  { caption: 'Compositor Effect as Collectible Card', src: 'lotus', p: { cols: 46, mode: 3, glow: 1.2 } },
  { caption: 'ASCII - the 2nd card of the PASSTHRU collection', src: 'cells', p: { cols: 40, mode: 1, charset: CHARSETS.card, glow: 1 } },
  { caption: "Interactive 'physical' controls", src: 'model', p: { cols: 78, mode: 2, charset: CHARSETS.dots, glow: 0.6, density: 0.7 } },
  { caption: 'Change the resolution', src: 'model', p: { cols: 14, mode: 3, charset: CHARSETS.card, glow: 1.2, density: 0.55 } },
  { caption: 'Use any image as the ASCII tiles', src: 'model', p: { cols: 24, mode: 3, charset: CHARSETS.blocks, glow: 0.9 } },
  { caption: 'Free download. Link in bio', src: 'model', p: { cols: 36, mode: 4, invert: true, charset: CHARSETS.symbols, glow: 0.2 } },
];

function Slider(props: { label: string; v: number; min: number; max: number; step: number; on: (n: number) => void; fmt?: (n: number) => string }) {
  const { label, v, min, max, step, on, fmt } = props;
  return (
    <label className="row">
      <span>{label}</span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={v} onChange={(e) => on(parseFloat(e.target.value))} />
      <b>{fmt ? fmt(v) : v}</b>
    </label>
  );
}

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const eng = useRef<Engine | null>(null);
  const [p, setP] = useState<Params>(DEFAULTS);
  const [src, setSrc] = useState<Src>('model');
  const [open, setOpen] = useState(() => window.innerWidth > 760);
  const [caption, setCaption] = useState('');
  const [tour, setTour] = useState(true);
  const [msg, setMsg] = useState('');
  const [pack, setPack] = useState<string | null>(null);
  const [previews] = useState(() => Object.fromEntries(PACK_IDS.map((id) => [id, makePackCanvas(id).canvas.toDataURL()])));
  const [charText, setCharText] = useState(DEFAULTS.charset);
  
  useEffect(() => {
    const e = new Engine(host.current!);
    e.onChange = (d) => setP((o) => ({ ...o, ...d }));
    e.onShow = (pl, cap) => { setTour(pl); if (!pl) setCaption(''); else if (cap !== undefined) setCaption(cap); };
    e.playShow(true);
    eng.current = e;
    (window as any).__ascii = e;
    return () => { e.dispose(); eng.current = null; };
  }, []);

  const set = useCallback((d: Partial<Params>) => {
    setP((o) => ({ ...o, ...d }));
    eng.current?.setParams(d);
  }, []);

  const pickSrc = useCallback(async (s: Src) => {
    try {
      if (s === 'camera') await eng.current!.useCamera(); else eng.current!.setSource(s);
      setSrc(s); setMsg('');
    } catch { setMsg('Camera unavailable'); }
  }, []);

  const _unused = useCallback((pr: Preset) => {
    setCaption(pr.caption);
    eng.current?.setSource(pr.src); setSrc(pr.src);
    setCharText(pr.p.charset ?? DEFAULTS.charset);
    set({ invert: false, ...pr.p });
  }, [set]);


  const onFile = async (f?: File | null) => {
    if (!f) return;
    try { eng.current?.playShow(false); await eng.current!.importFile(f); setSrc('model'); setMsg(f.name); } catch { setMsg('Could not load that file'); }
  };
  const onTile = async (f?: File | null) => {
    try { await eng.current!.importTile(f ?? null); setMsg(f ? 'Tiles: ' + f.name : ''); } catch { setMsg('Could not load tiles'); }
  };
  const shot = async () => {
    const b = await eng.current!.snapshot();
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'ascii-passthrough.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="app">
      <div className="stage" ref={host} />
      {caption && <div className="caption" role="status">{caption}</div>}
      <div className="hud" aria-hidden="true">RES {p.cols} · {['COLOR', 'GREEN', 'HEAT', 'NEON', 'WHITE'][p.mode]}{p.invert ? ' · INV' : ''}</div>
      <button className="toggle" aria-expanded={open} aria-controls="panel" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Controls'}</button>
      <aside id="panel" className={open ? 'panel open' : 'panel'}>
        <section>
          <h2>Source</h2>
          <div className="seg" role="group" aria-label="Source">
            {(['model', 'lotus', 'cells', 'camera'] as Src[]).map((s) => (
              <button key={s} aria-pressed={src === s} onClick={() => { eng.current?.playShow(false); pickSrc(s); }}>{s === 'model' ? '3D' : s}</button>
            ))}
          </div>
          <label className="file">Import image / video / glb
            <input type="file" accept="image/*,video/*,.glb,.gltf" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </section>
        <section>
          <h2>ASCII</h2>
          <Slider label="Resolution" v={p.cols} min={6} max={110} step={1} on={(cols) => set({ cols })} />
          <Slider label="Density" v={p.density} min={0} max={1} step={0.01} on={(density) => set({ density })} fmt={(n) => n.toFixed(2)} />
          <Slider label="Brightness" v={p.brightness} min={-0.5} max={0.5} step={0.01} on={(brightness) => set({ brightness })} fmt={(n) => n.toFixed(2)} />
          <Slider label="Contrast" v={p.contrast} min={0.3} max={3} step={0.01} on={(contrast) => set({ contrast })} fmt={(n) => n.toFixed(2)} />
          <Slider label="Glow" v={p.glow} min={0} max={2.5} step={0.01} on={(glow) => set({ glow })} fmt={(n) => n.toFixed(2)} />
          <label className="row"><span>Color</span>
            <select aria-label="Color" value={p.mode} onChange={(e) => set({ mode: parseInt(e.target.value) as Params['mode'] })}>
              <option value={0}>Source</option><option value={1}>Green</option><option value={2}>Heat</option><option value={3}>Neon</option><option value={4}>White</option>
            </select></label>
          <label className="row"><span>Charset</span>
            <select aria-label="Charset preset" value="" onChange={(e) => { if (e.target.value) { setCharText(CHARSETS[e.target.value]); set({ charset: CHARSETS[e.target.value] }); } }}>
              <option value="">Preset…</option>
              {Object.keys(CHARSETS).map((k) => <option key={k} value={k}>{k}</option>)}
            </select></label>
          <label className="row"><span>Glyphs</span>
            <input className="text" aria-label="Glyphs, dark to bright" value={charText} maxLength={32} onChange={(e) => { setCharText(e.target.value); if (e.target.value) set({ charset: e.target.value }); }} /></label>
          <div className="chips" role="group" aria-label="Add glyph">
            {Array.from('.·•●+×|-=≡/\\□■◎○◇◆△▲▼‹›').map((g) => (
              <button key={g} className="chip" aria-label={'Add ' + g} onClick={() => { const t = (charText + g).slice(0, 32); setCharText(t); set({ charset: t }); }}>{g}</button>
            ))}
            <button className="chip" aria-label="Clear glyphs" onClick={() => { setCharText('.'); set({ charset: '.' }); }}>⌫</button>
          </div>
          <label className="check"><input type="checkbox" checked={p.invert} onChange={(e) => set({ invert: e.target.checked })} /> Invert (light plate)</label>
        </section>
        <section>
          <h2>Fixed patterns</h2>
          <div className="packs" role="group" aria-label="Fixed pattern packs">
            {PACK_IDS.map((id) => (
              <button key={id} className="pack" aria-pressed={pack === id} onClick={() => { eng.current?.playShow(false); eng.current?.usePack(id); setPack(id); }}>
                <img alt="" src={previews[id]} /><span>{packLabel(id)}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>Tiles</h2>
          <label className="file">Use image as tiles
            <input type="file" accept="image/*" onChange={(e) => { onTile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <Slider label="Tile count" v={p.tileCount} min={1} max={16} step={1} on={(tileCount) => set({ tileCount })} />
          <button className="plain" onClick={() => { eng.current?.usePack(null); setPack(null); onTile(null); }}>Back to glyphs</button>
        </section>
        <section>
          <h2>Card</h2>
          <Slider label="Tilt" v={p.tilt} min={0} max={2} step={0.05} on={(tilt) => set({ tilt })} fmt={(n) => n.toFixed(2)} />
          <label className="check"><input type="checkbox" checked={p.animate} onChange={(e) => set({ animate: e.target.checked })} /> Animate source</label>
          <div className="btns">
            <button className="plain" aria-pressed={tour} onClick={() => eng.current?.playShow(!tour)}>{tour ? 'Stop tour' : 'Play tour'}</button>
            <button className="plain" onClick={shot}>Save PNG</button>
            <button className="plain" onClick={() => { eng.current?.playShow(false); setCharText(DEFAULTS.charset); set(DEFAULTS); eng.current?.importTile(null); pickSrc('model'); }}>Reset</button>
          </div>
          <p className="hint">Drag the card to tilt · wheel / pinch to zoom · double-click to inspect · red knob = resolution · triangle button = color · orange tab = invert</p>
          {msg && <p className="hint" role="status">{msg}</p>}
        </section>
      </aside>
    </div>
  );
}
