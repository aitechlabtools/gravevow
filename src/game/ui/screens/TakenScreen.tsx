// La partida se ha abierto en otra pestaña (BUG-09, 24/12): aquí queda parada y sin guardar. «Jugar aquí» la recupera.
export function TakenScreen() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-6" role="alert" data-testid="screen-taken">
      <h1 className="font-display text-gold" style={{ fontSize: 'clamp(22px,3vw,36px)' }}>Partida abierta en otra pestaña</h1>
      <p className="font-body text-parchment mt-3 max-w-[34em]" style={{ fontSize: 'clamp(17px,1.5vw,21px)', lineHeight: 1.35 }}>Tu partida está guardada y sigue allí. Para no perder nada, esta pestaña se ha parado.</p>
      <button type="button" className="btn btn-gold font-display uppercase tracking-[0.08em] mt-6 px-8" style={{ minHeight: 48 }} onClick={() => location.reload()} data-testid="btn-taken-here">Jugar aquí</button>
    </div>
  );
}
