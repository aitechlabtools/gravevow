import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './game.css';

// 11/12: las tipografías se descargan solo cuando algo las usa por primera vez. Al entrar en la
// mazmorra, el número del rombo de nivel salía con la letra de reserva (más grande) y luego se
// encogía al llegar Grenze. Las pedimos todas al arrancar para que no haya ese salto.
try {
  const faces = ['500 1em Grenze', '600 1em Grenze', '700 1em Grenze', '600 1em Cinzel', '800 1em Cinzel', '400 1em "Crimson Pro"', 'italic 400 1em "Crimson Pro"', '600 1em "Crimson Pro"'];
  for (const f of faces) document.fonts?.load(f, '0123456789AaÁáÑñ').catch(() => {});
} catch { /* sin API de fuentes: no pasa nada */ }
import { watchPointerType } from '../shared/device';
import { initConsent } from '../shared/consent';

watchPointerType();
initConsent();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
