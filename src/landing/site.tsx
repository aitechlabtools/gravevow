import { useEffect, useState } from 'react';
import { DISCORD_HINT, DISCORD_URL, DiscordIcon, EXTERNAL, HeartIcon, SUPPORT_HINT, SUPPORT_URL } from '../shared/community';
import { openConsentSettings } from '../shared/consent';
// Cabecera y pie comunes a la landing y a las páginas legales.
// `home` es la ruta a la landing: '' en la propia landing (anclas #) y './' en las páginas legales.

export const PLAY_URL = './play/';

/** Enlace de apoyo (Ko-fi). Si se pone a null, el botón «Apoyar» y sus menciones en los textos legales desaparecen. */
export const DONATE_URL: string | null = SUPPORT_URL;

export function DonateButton({ className = '', iconOnly = false, label = 'Apoyar' }: { className?: string; iconOnly?: boolean; label?: string }) {
  if (!DONATE_URL) return null;
  return (
    <a href={DONATE_URL} {...EXTERNAL} className={`btn-donate ${iconOnly ? 'btn-icon' : ''} ${className}`} data-testid={iconOnly ? 'cta-donate-icon' : 'cta-donate'}
      title={SUPPORT_HINT} aria-label="Apoyar el proyecto Gravevow en Ko-fi (se abre en una pestaña nueva)">
      <HeartIcon size={iconOnly ? 20 : 16} />{!iconOnly && <b>{label}</b>}
    </a>
  );
}

export function DiscordButton({ className = '', iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  return (
    <a href={DISCORD_URL} {...EXTERNAL} className={`btn-discord ${iconOnly ? 'btn-icon' : ''} ${className}`} data-testid={iconOnly ? 'cta-discord-icon' : 'cta-discord'}
      title={DISCORD_HINT} aria-label="Únete a la comunidad de Gravevow en Discord (se abre en una pestaña nueva)">
      <DiscordIcon size={iconOnly ? 22 : 18} />{!iconOnly && <b>Discord</b>}
    </a>
  );
}

export const LEGAL_LINKS = [
  { href: './aviso-legal.html', label: 'Aviso legal' },
  { href: './privacidad.html', label: 'Política de privacidad' },
  { href: './cookies.html', label: 'Política de cookies' },
];

const NAV = [['mecanicas', 'El juego'], ['varkhollow', 'El mundo'], ['hoja-de-ruta', 'Hoja de ruta'], ['discord', 'Comunidad']] as const;
/** Cada apartado del menú abarca varias secciones seguidas: sigue marcado mientras se recorren. Lo que no está aquí no marca nada. */
const PART: Record<string, string> = { mecanicas: 'mecanicas', sistemas: 'mecanicas', varkhollow: 'varkhollow', zonas: 'varkhollow', 'hoja-de-ruta': 'hoja-de-ruta', discord: 'discord' };

/** Menú fijo: 4 enlaces discretos (en móvil, plegados en ☰), Apoyar (texto con icono), Discord (solo contorno) y Jugar (sólido), lo único en dorado.
 *  En pantallas estrechas, Apoyar y Discord se quedan en su icono. Las preguntas están en el pie. */
export function SiteHeader({ home = '' }: { home?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  useEffect(() => {
    if (home) return;
    // También se observa la portada: al volver arriba, ninguna opción del menú queda marcada
    const ids: string[] = ['top', 'trailer', ...Object.keys(PART), 'preguntas', 'apoyar'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setActive(PART[e.target.id] ?? ''); }, { rootMargin: '-30% 0px -65% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [home]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <header className="fixed top-0 inset-x-0 z-30 site-nav">
      <nav className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4 sm:gap-6" aria-label="Principal">
        <a href={home ? home : '#top'} className="font-display font-extrabold whitespace-nowrap text-sm sm:text-base tracking-[0.08em] sm:tracking-[0.14em] text-parchment inline-flex items-center min-h-11" aria-label="Gravevow, ir al inicio">GRAVEVOW</a>
        <div className="nav-links font-body text-lg">
          {NAV.map(([id, label]) => <a key={id} href={`${home}#${id}`} className={`nav-link ${active === id ? 'is-on' : ''}`} aria-current={active === id ? 'location' : undefined}>{label}</a>)}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <DonateButton className="nav-cta" /><DiscordButton className="nav-cta" />
          <a href={PLAY_URL} className="btn-play px-5 min-h-11 inline-flex items-center text-sm whitespace-nowrap" data-testid="nav-play">Jugar</a>
          <button className="nav-burger" aria-expanded={open} aria-controls="menu-movil" aria-label={open ? 'Cerrar el menú' : 'Abrir el menú'} onClick={() => setOpen(!open)} data-testid="nav-burger">{open ? '✕' : '☰'}</button>
        </div>
      </nav>
      {open && (
        <div id="menu-movil" className="nav-menu" data-testid="nav-menu">
          {NAV.map(([id, label]) => <a key={id} href={`${home}#${id}`} onClick={() => setOpen(false)} className={active === id ? 'is-on' : ''}>{label}</a>)}
          {DONATE_URL && <div className="pt-4"><DonateButton label="Apoyar el proyecto" className="px-4 py-2" /></div>}
        </div>
      )}
    </header>
  );
}

export function SiteFooter({ home = '' }: { home?: string }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer border-t border-stone-800" data-testid="site-footer">
      <div className="max-w-6xl mx-auto px-4 py-12 grid gap-8 grid-cols-2 md:grid-cols-[1.3fr_1fr_1fr] font-body text-base text-stone-400">
        <div className="col-span-2 md:col-span-1">
          <a href={home ? home : '#top'} className="font-display tracking-[0.14em] text-stone-300 hover:text-parchment inline-flex items-center min-h-11">GRAVEVOW</a>
          <p className="mt-2 max-w-sm">Juego independiente en desarrollo, en fase alpha.</p>
          <p className="mt-3 text-stone-500">© {year} Gravevow. Todos los derechos reservados.</p>
        </div>
        <nav aria-label="El juego">
          <h2 className="font-display text-sm tracking-[0.2em] uppercase text-stone-300 mb-3">El juego</h2>
          <ul className="space-y-1">
            <li><a href={PLAY_URL} className="footer-link">Jugar la alpha</a></li>
            {DONATE_URL && <li><a href={DONATE_URL} {...EXTERNAL} title={SUPPORT_HINT} className="footer-link" data-testid="footer-kofi">Apoyar en Ko-fi</a></li>}
            <li><a href={DISCORD_URL} {...EXTERNAL} title={DISCORD_HINT} className="footer-link" data-testid="footer-discord">Discord</a></li>
            <li><a href={`${home}#preguntas`} className="footer-link" data-testid="footer-faq">Preguntas frecuentes</a></li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <h2 className="font-display text-sm tracking-[0.2em] uppercase text-stone-300 mb-3">Legal</h2>
          <ul className="space-y-1">
            {LEGAL_LINKS.map((l) => <li key={l.href}><a href={l.href} className="footer-link">{l.label}</a></li>)}
            <li><button type="button" className="footer-link" data-testid="footer-cookie-settings" onClick={openConsentSettings}>Configurar cookies</button></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
