// Separador ornamental (23/12): el mismo trazo que las esquinas del tráiler. Doble rombo en el centro, dos escuadras que recogen las líneas
// y, a cada lado, una línea larga y dos cortas que se apagan hacia el fondo. Solo entre apartados con el mismo fondo: donde ya separa un
// vídeo, una ilustración o un cambio de color, no se pone.
export const Divider = () => (
  <div className="orn" aria-hidden data-testid="divider">
    <i />
    <svg viewBox="0 0 108 33" width={108} height={33} fill="none" stroke="currentColor">
      <path d="M54 4.500l12 12-12 12-12-12z" strokeWidth="1.25" /><path d="M54 10.500l6 6-6 6-6-6z" fill="currentColor" stroke="none" />
      <path d="M0 16.500h25M108 16.500h-25" /><path d="M38 6.500 28 16.500l10 10M70 6.500l10 10-10 10" strokeWidth="1.25" />
      <path d="M0 10.500h12l5-4h21M0 22.500h12l5 4h21M108 10.500h-12l-5-4h-21M108 22.500h-12l-5 4h-21" opacity=".55" />
      <path d="M22.500 14l2.500 2.500-2.500 2.500-2.500-2.500zM85.500 14l2.500 2.500-2.500 2.500-2.500-2.500z" fill="currentColor" stroke="none" />
    </svg>
    <i />
  </div>
);
