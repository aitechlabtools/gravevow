// Banner de Discord (landing v7).
import { DISCORD_URL, DiscordIcon, EXTERNAL } from '../shared/community';
import { cachedUrl, drawDecor, heroUrl, monsterUrl } from '../shared/art';
import { SHOWCASE_GEAR } from '../shared/gearLook';
import { ART } from './artwork';
import { Illustration } from './illustration';

export const DISCORD_COPY = {
  title: 'El Bastión necesita aventureros',
  text: 'Únete a la comunidad y deja tu huella en el mundo de VarkHollow.',
  cta: 'Entrar en Discord',
};

/** Con ilustración (artwork.ts): escena a la derecha y texto a la izquierda. Sin ella, saqueadores del juego alrededor del fuego. */
export function DiscordBanner() {
  return (
    <section id="discord" className={`disc7 scroll-mt-14 ${ART.discord ? 'has-art' : ''}`} data-testid="discord-banner" aria-labelledby="discord-title">
      {ART.discord && <Illustration src={ART.discord} alt="Tres aventureros, un guerrero, una arquera y un viejo mago, hablan junto a una hoguera entre ruinas. Al fondo, la silueta de un castillo." />}
      <div className="relative max-w-6xl mx-auto px-4 disc7-in">
        <div className="disc7-txt">
          <h2 id="discord-title" className="h2-6">{DISCORD_COPY.title}</h2>
          <p>{DISCORD_COPY.text}</p>
          <a href={DISCORD_URL} {...EXTERNAL} className="btn-discord discord-cta" data-testid="discord-banner-cta" aria-label={`${DISCORD_COPY.cta} (se abre en una pestaña nueva)`}><DiscordIcon size={22} /> {DISCORD_COPY.cta}</a>
        </div>
        {!ART.discord && <div className="disc7-camp" aria-hidden>
          <img src={monsterUrl('rival', 5)} alt="" className="pixelated" />
          <img src={heroUrl('mage', { cloak: 3, skin: 1 }, 5, 0, 'idle', SHOWCASE_GEAR.mage)} alt="" className="pixelated" />
          <img src={cachedUrl('l7:brazier', () => drawDecor('brazier'), 5)} alt="" className="pixelated is-fire" />
          <img src={heroUrl('warrior', { cloak: 0, skin: 0 }, 5, 0, 'idle', SHOWCASE_GEAR.warrior)} alt="" className="pixelated is-flip" />
        </div>}
      </div>
    </section>
  );
}
