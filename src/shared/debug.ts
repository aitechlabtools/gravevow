/// <reference types="vite/client" />
// 23/12: el modo de pruebas (?debug) solo existe en desarrollo (npm run dev). En la web publicada no hace nada: nadie
// puede darse oro ni nivel desde el navegador. Para probar una versión compilada: VITE_DEBUG=1 npm run build.
const ALLOWED = import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1';
export const DEBUG = ALLOWED && typeof window !== 'undefined' && !!window.location && /[?&]debug\b/.test(window.location.search);
/** Opción que acompaña a ?debug (p. ej. ?debug&minis). */
export const debugFlag = (name: string): boolean => DEBUG && new URLSearchParams(window.location.search).has(name);
