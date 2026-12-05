// 04/12: ficha grande del escritorio (clic derecho en cualquier casilla): se despliega por la derecha.
// Montada una vez en el Lobby y otra en la mazmorra. La abre openDeskSheet() desde inventory.tsx. En la mazmorra no se abre (05/12).
import { heldRot } from './pointerDrag';
import { useEffect, useRef, useState } from 'react';
import { ItemCard } from './screens/ItemCard';
import { SheetDrawer } from './screens/Alijo';
import type { DeskSheetReq } from './inventory';

export function DeskSheet() {
  const [req, setReq] = useState<DeskSheetReq>(null);
  const reqRef = useRef(req); reqRef.current = req;
  useEffect(() => {
    const h = (e: Event) => setReq((e as CustomEvent<DeskSheetReq>).detail);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !heldRot() && reqRef.current) { e.stopImmediatePropagation(); e.preventDefault(); setReq(null); } };
    window.addEventListener('gv:desk-sheet', h); window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('gv:desk-sheet', h); window.removeEventListener('keydown', k, true); };
  }, []);
  return <SheetDrawer open={!!req} onClose={() => setReq(null)}>{req && <ItemCard loc={req.loc} mode={req.mode} onClear={() => setReq(null)} stacked />}</SheetDrawer>;
}
