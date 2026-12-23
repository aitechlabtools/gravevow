// Tráiler (v13, 23/12): sección de borde a borde entre la portada y el carrusel. El vídeo va centrado, en 16:9 y sin marco: sus cuatro lados se
// apagan hacia el negro de la página con un degradado corto de opacidad, sin desenfoques ni halos. Los subtítulos y los controles van en capas aparte, por
// encima del fundido. No se descarga ni suena nada hasta pulsar. El vídeo se rehace con trailer/v8 (ver su README).
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { enterFullscreen, exitFullscreen, isFullscreen } from '../shared/fullscreen';

const DIR = './trailer/';
type IosVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const Ico = ({ d, w = 14 }: { d: string; w?: number }) => <svg viewBox={`0 0 ${w} 14`} width={w * 1.5} height={21} shapeRendering="crispEdges" aria-hidden><path d={d} fill="currentColor" /></svg>;
const PLAY = 'M1 0h2v1h2v1h2v1h2v1h1v1h1v1h1v2h-1v1h-1v1H9v1H7v1H5v1H3v1H1z', PAUSE = 'M2 1h3v12H2zM8 1h3v12H8z';
const SPK = 'M0 5h3V4h1V3h1V2h2v10H5v-1H4v-1H3V9H0z', LOUD = `${SPK}M9 5h1v4H9zM11 3h1v1h1v6h-1v1h-1V9h1V5h-1z`, MUTE = `${SPK}M9 5h1v1h1v1h1V6h1V5h1v1h-1v1h-1v1h1v1h1v1h-1V9h-1V8h-1v1h-1v1H9V9h1V8h1V7h-1V6H9z`;
const FULL = 'M1 1h5v2H3v3H1zM8 1h5v5h-2V3H8zM1 8h2v3h3v2H1zM11 8h2v5H8v-2h3z';

/** Esquina ornamental: escuadra fina con remates en rombo, un segundo trazo tenue y un nudo con su rombo en la diagonal. Las otras tres son esta misma, girada. */
const Corner = ({ at }: { at: string }) => (
  <svg className={`tr8-corner is-${at}`} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
    <path d="M4 70V4h66M4 24 24 4M10 10l13 13" /><path d="M10 48V10h38M10 30 30 10" strokeWidth="1" opacity=".45" />
    <path d="M4 68l2.6 5L4 78l-2.6-5zM68 4l5-2.6L78 4l-5 2.6zM27 21.500l5.500 5.500-5.500 5.500-5.500-5.500z" fill="currentColor" stroke="none" />
  </svg>
);

export function TrailerSection() {
  const [on, setOn] = useState(false), [paused, setPaused] = useState(true), [idle, setIdle] = useState(false), [subs, setSubs] = useState(true);
  const [muted, setMuted] = useState(false), [vol, setVol] = useState(0.8), [t, setT] = useState(0), [dur, setDur] = useState(78), [full, setFull] = useState(false);
  // El subtítulo se queda escrito mientras se desvanece
  const [cue, setCue] = useState<{ text: string; line: number; show: boolean }>({ text: '', line: 94, show: false });
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), timer = useRef(0);

  const wake = useCallback(() => { setIdle(false); clearTimeout(timer.current); timer.current = window.setTimeout(() => setIdle(true), 2600); }, []);
  const toggle = useCallback(() => { const v = video.current; if (!v) return; if (v.paused) void v.play().catch(() => { /* el navegador pide otro toque */ }); else v.pause(); wake(); }, [wake]);
  const start = () => { setOn(true); const v = video.current; if (!v) return; v.volume = vol; void v.play().catch(() => { /* quedan los controles */ }); wake(); box.current?.focus({ preventScroll: true }); };
  const seek = (s: number) => { const v = video.current; if (v) { v.currentTime = Math.max(0, Math.min(dur, s)); setT(v.currentTime); } wake(); };
  const mute = () => { const v = video.current; if (v) v.muted = !v.muted; wake(); };
  const goFull = () => {
    const v = video.current as IosVideo | null; if (!v || !box.current) return; wake();
    if (isFullscreen()) void exitFullscreen(); else if (v.webkitEnterFullscreen && !box.current.requestFullscreen) v.webkitEnterFullscreen(); /* iPhone: solo deja el reproductor del sistema */ else void enterFullscreen(box.current);
  };

  // Subtítulos: el archivo .vtt manda (texto, tiempos y altura); aquí solo se pintan
  useEffect(() => {
    const v = video.current; if (!v || !on) return; const tr = v.textTracks[0]; if (!tr) return; tr.mode = 'hidden';
    const read = () => { const c = tr.activeCues?.[0] as VTTCue | undefined; if (c) setCue({ text: c.text, line: typeof c.line === 'number' ? c.line : 94, show: true }); else setCue((o) => ({ ...o, show: false })); };
    const ios = () => { tr.mode = subs ? 'showing' : 'hidden'; }, back = () => { tr.mode = 'hidden'; };
    tr.addEventListener('cuechange', read); v.addEventListener('webkitbeginfullscreen', ios); v.addEventListener('webkitendfullscreen', back);
    return () => { tr.removeEventListener('cuechange', read); v.removeEventListener('webkitbeginfullscreen', ios); v.removeEventListener('webkitendfullscreen', back); };
  }, [on, subs]);

  useEffect(() => { const f = () => setFull(isFullscreen()); document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f); return () => { document.removeEventListener('fullscreenchange', f); document.removeEventListener('webkitfullscreenchange', f); clearTimeout(timer.current); }; }, []);

  const keys = (e: React.KeyboardEvent) => {
    if (!on || e.altKey || e.ctrlKey || e.metaKey) return; const inRange = (e.target as HTMLElement).tagName === 'INPUT', inBtn = (e.target as HTMLElement).tagName === 'BUTTON';
    if ((e.key === ' ' && !inBtn) || e.key === 'k') toggle(); else if (e.key === 'ArrowRight' && !inRange) seek(t + 5); else if (e.key === 'ArrowLeft' && !inRange) seek(t - 5);
    else if (e.key === 'm') mute(); else if (e.key === 'f') goFull(); else if (e.key === 'c') setSubs(!subs); else { wake(); return; } e.preventDefault();
  };
  const ui = on && (paused || !idle);
  const btn = (id: string, label: string, act: () => void, icon: ReactNode, pressed?: boolean) => <button type="button" onClick={act} aria-label={label} title={label} aria-pressed={pressed} data-testid={`trailer-${id}`}>{icon}</button>;
  return (
    <section id="trailer" className="tr8 scroll-mt-14" aria-label="Tráiler de Gravevow" data-testid="trailer">
      <div ref={box} className={`tr8-box ${on ? 'is-on' : ''} ${ui ? 'is-ui' : ''} ${full ? 'is-full' : ''}`} tabIndex={-1} onKeyDown={keys} onPointerMove={on ? wake : undefined} onFocus={on ? wake : undefined}>
        <video ref={video} poster={`${DIR}poster.webp`} preload="none" playsInline width={1920} height={1080} tabIndex={-1} aria-label="Tráiler de Gravevow, 1 minuto y 18 segundos"
          onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onVolumeChange={(e) => { setMuted(e.currentTarget.muted); setVol(e.currentTarget.volume); }}>
          <source src={`${DIR}gravevow-trailer.mp4`} type="video/mp4" />
          <track kind="captions" src={`${DIR}gravevow-trailer.es.vtt`} srcLang="es" label="Español" />
        </video>
        {on && <div className="tr8-hit" onPointerUp={(e) => { if (e.pointerType === 'mouse') toggle(); else if (ui && !paused) setIdle(true); else wake(); }} onDoubleClick={goFull} />}
        {['tl', 'tr', 'bl', 'br'].map((c) => <Corner key={c} at={c} />)}
        <p className={`tr8-sub ${cue.show && subs && on ? 'is-show' : ''}`} style={{ top: `${cue.line}%` }} data-testid="trailer-sub"><span>{cue.text}</span></p>
        {on && <div className="tr8-ui" data-testid="trailer-ui">
          <input type="range" className="tr8-seek" min={0} max={dur} step={0.1} value={t} style={{ ['--p' as string]: `${(t / dur) * 100}%` }} onChange={(e) => seek(+e.target.value)} aria-label="Avance del tráiler" aria-valuetext={`${clock(t)} de ${clock(dur)}`} />
          <div>
            {btn('toggle', paused ? 'Reproducir' : 'Pausar', toggle, <Ico d={paused ? PLAY : PAUSE} />)}
            {btn('mute', muted ? 'Activar el sonido' : 'Silenciar', mute, <Ico d={muted || vol === 0 ? MUTE : LOUD} />)}
            <input type="range" className="tr8-vol" min={0} max={1} step={0.05} value={muted ? 0 : vol} style={{ ['--p' as string]: `${(muted ? 0 : vol) * 100}%` }} onChange={(e) => { const v = video.current; if (v) { v.volume = +e.target.value; v.muted = false; } wake(); }} aria-label="Volumen" />
            <span className="tr8-time">{clock(t)} / {clock(dur)}</span>
            {btn('subs', subs ? 'Quitar los subtítulos' : 'Poner los subtítulos', () => { setSubs(!subs); wake(); }, <b>SUB</b>, subs)}
            {btn('full', full ? 'Salir de pantalla completa' : 'Pantalla completa', goFull, <Ico d={FULL} />)}
          </div>
        </div>}
        {/* Toda la imagen es el botón: se puede pulsar en cualquier punto */}
        {!on && <button type="button" className="tr8-play" onClick={start} data-testid="trailer-play" aria-label="Ver el tráiler, 1 minuto y 18 segundos">
          <span className="tr8-ico" aria-hidden><svg viewBox="0 0 24 24"><path d="M8.500 5.500v13L19 12z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" /></svg></span>
        </button>}
      </div>
    </section>
  );
}
