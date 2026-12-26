// Interruptores del decorado de las zonas. Solo existen en desarrollo (npm run dev) o en una compilación de prueba (VITE_DEBUG=1):
// en la web publicada el decorado está siempre puesto y no hay nada que tocar desde la dirección.
const q = (import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1') && typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search) : null;
/** ?decor=viejo: el aspecto anterior al 26/12, para comparar. */
export const DECOR_VIEJO = q?.get('decor') === 'viejo';
/** ?zonas: botón para saltar a cualquiera de las diez subzonas. */
export const VER_ZONAS = !!q?.has('zonas');
