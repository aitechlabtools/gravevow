# Estado: conexión entre heridas y cuerpo — plan (11/12, pendiente de aprobación)

## Diagnóstico
1. **Causa:** el color de cada parte (`partColor` en `src/game/ui/BodyGlass.tsx`, y `regionColor` en `BodyFigure.tsx`) depende solo de su vida: >75 % verde, >40 % naranja, resto rojo. Sangrado y fractura no cuentan. Un sangrado leve que aún no ha quitado vida deja la pierna verde.
   - Identificadores: coinciden (`legR`/`legL`… en heridas y dibujo). Repintado: correcto.
2. **Lado:** el muñeco está de frente. `legR`/`armR` (derecha del personaje) se dibujan a la izquierda de la pantalla; la herida ya cae en la parte correcta. Falta que se entienda → «D» e «I» bajo los pies.
3. **Heridas y estados** (`lesionsOf` en `EstadoParts.tsx`, iconos `ICO`):
   | Estado | Gravedad propuesta | Icono |
   |---|---|---|
   | Sangrado leve (`bleed 1`) | leve | gota |
   | Sangrado grave (`bleed 2`) | grave | gota |
   | Fractura | grave | hueso |
   | Inutilizada | grave | círculo tachado |
   | Dolor (con fractura o inutilizada, sin analgésico) | — (acompaña) | rayo |
   | Operada | — (informativo) | cruz |

## Propuesta
- **Relleno = vida** (como ahora). **Contorno + icono = herida**: naranja si leve, rojo y más grueso si grave. Así vida y herida no se confunden en un mismo color.
- **Icono** de la herida más grave en el centro de la parte; si hay más de una, un número pequeño.
- **Unión en los dos sentidos:**
  - tocar una herida de la lista → su parte con borde dorado;
  - tocar una parte → resalta sus heridas en la lista, o «Parte · Sana».
  - Con una cura elegida (inventario o arrastre), tocar la parte la **aplica** (como ahora) y manda el resaltado dorado/«+» de cura sobre el de selección.
- **D / I** discretas bajo los pies.
- **44 px:** zonas pulsables invisibles más grandes que el dibujo en las partes pequeñas (móvil).
- **Ámbito:** Estado del Bastión, Estado de la mazmorra y ventana de heridas del combate (mismo componente). El color por herida también en el muñeco pequeño del HUD y de la ficha de combate (sin iconos, solo contorno).

## Archivos
- `src/game/ui/BodyGlass.tsx` (color del contorno por herida, grosor).
- `src/game/ui/EstadoParts.tsx` (`BodyMap`: icono, número, D/I, selección, zonas de 44 px).
- `src/game/ui/StatusAlerts.tsx` (selección y resaltado de la lista, «Sana»).
- `src/game/ui/DungeonScreen.tsx`, `src/game/ui/screens/Alijo.tsx` (estado de selección compartido).
- `src/game/game.css`.
- Docs: `docs/estado-trabajo.md`, `docs/guia-interfaz.md`. Tutoriales: revisar los que hablan de heridas/Estado.

## Sin cambios
Mecánica de heridas, sangrado y curación.
