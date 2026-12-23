// Objetos y bestiario (23/12, segunda propuesta de Pau): dos franjas a todo el ancho con diagonales invertidas. El mosaico se
// desvanece hacia el texto con una máscara de opacidad (nunca desenfoque) y no lleva marco. Sin nombres ni jefes. Los objetos más raros van en la zona más visible; las dos franjas se mueven muy despacio, en sentidos opuestos.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { iconUrl, monsterUrl } from '../shared/art';

/** Cifras redondas a la baja («+350», «+50»): siguen siendo ciertas al añadir contenido. Hoy hay 390 y 60; `tests/landing-cifras.test.ts` avisa si se quedaran cortas. */
export const MIN_ITEMS = 350, MIN_ENEMIES = 50;

type R = 'c' | 'u' | 'r' | 'e' | 'l';
/** Iconos reales con su rareza (common, uncommon, rare, epic, legendary). Los planos cuentan en el total, pero aquí no salen: repetirían dibujo. */
export const POOL: Record<R, string> = {
  c: 'rusty_sword apprentice_staff blessed_mace wooden_shield leather_hood short_sword ash_staff keen_dagger iron_mace recruit_sword plank_shield recruit_doublet recruit_staff worn_grimoire recruit_robe padded_tunic linen_robe leather_gloves worn_boots copper_ring potion_red potion_blue potion_orange sickle_rusty skinning_knife raw_meat wolf_fang crow_feather rat_hide worm_mucus ossuary_moss pick bandage tourniquet splint ration water stale_bread wrinkled_apple jerky aged_cheese watered_wine bitter_tea repair_kit salted_meat cave_mushroom scrap_metal leather_scrap ore_copper dust wing coins pouch bag1 ancient_bone sulfur guard_spear birch_wand pitch_torch sentinel_cap leather_bracers old_wood ragged_cloth bitter_herb flour_sack goat_milk wild_honey sour_wine ingot_scrap grip strap_tan haft leather_tan cloth crystal parchment ink pitch nail_bomb pitch_flask',
  u: 'iron_sword battle_axe ember_staff bone_dagger iron_shield arcane_tome iron_helm wizard_hat chainmail gauntlets bone_amulet greater_health_potion greater_mana_potion greater_focus_tonic potion_green steel_knife iron_sickle slimy_hide grave_lily sulfur_root steel_pick hemostatic painkiller stew broth honey_bread roast_strips herb_infusion arcane_shard ore_iron ore_silver coin key bag2 sack iron_key sepulchral_sword headsman_axe ossuary_staff mourner_hood silver_gauntlets blessed_silver ectoplasm obsidian_sword sulfur_staff ash_cowl obsidian_shard war_mace parry_dagger murky_orb guard_helm courtyard_boots jailer_hood femur_spear vertebra_wand bone_mask soaked_robe silt_boots blind_fish ingot_copper ingot_iron ingot_silver leather_fire cloth_shroud cloth_ash murky_quartz cut_quartz crystal_ecto crystal_sulfur powder silver_shrapnel rune_stone rune_hermit rune_swift rune_might',
  r: 'knight_sword executioner_axe frost_staff bastion_shield knight_helm shadow_robe swift_boots ring_of_embers lily_elixir lily_mana_elixir sulfur_tonic obsidian_knife silver_sickle obsidian_pick hellhound_hide ember_scales ash_flower surgery_kit trail_stew smoked_fish bone_broth spiced_wine bag3 bone_key gravewarden_blade requiem_staff headstone_shield funeral_grimoire silver_helm shroud_robe grave_boots reliquary_amulet gilded_skull chain_axe demonscale_shield burning_tome hellsteel_helm ash_robe demon_gauntlets cinder_boots ember_ring demon_blood tempered_sword tempered_axe cavern_staff jailer_greatsword jailer_greatstaff broken_shackles ossuary_orb phalanx_rosary drowned_trident ferryman_lantern black_coral_ring dukes_crown funeral_silk_gloves blood_mace umbral_ritual_dagger dried_blood_cuirass cult_hood magma_orb chain_shield obsidian_helm forge_gauntlets ash_wand ash_boots beast_heart ingot_obsidian ingot_hell amethyst cut_amethyst sulfur_flask rune_vampire rune_keen rune_ward rune_frost',
  e: 'dread_blade bonereaver runic_staff eclipse_grimoire bastion_plate archmage_robe ash_potion ash_mana_elixir ash_tonic sulfur_pelt hunter_pie ember_liquor wolf_skewers moss_infusion fresh_meat_stew lily_tea hound_roast chalice blood_gem sulfur_key relic_key requiem_axe shroud_staff silver_plate hellforged_blade abyss_scepter hellsteel_plate infernal_crown_shard silver_forged_sword ecto_staff bone_bulwark blackglass_helm sulfurhide_gauntlets dukes_rapier sulfur_greataxe infernal_torch sulfur_amulet throne_greatsword abyss_greatstaff chain_cuirass condemned_ring cut_blood_gem rune_executioner rune_sage',
  l: 'heart_of_umbravel garth_feast bastion_mead sulfur_root_broth ash_flower_bread roast_heart veiled_ring heart_of_belzar obsidian_greatblade brimstone_scepter demonblood_plate bastion_aegis queens_veil ignaroth_hammer chain abyss_eye belzar_broken_crown',
};
const ALL: [string, R][] = (Object.keys(POOL) as R[]).flatMap((r) => POOL[r].split(' ').map((k): [string, R] => [k, r]));
/** Ruido fijo (0 a 1): siempre el mismo reparto. */
const noise = (i: number) => (((i + 1) * 0.6180339887) % 1);
/** Del más vistoso al más corriente, con algo de mezcla para que no salgan por bloques de rareza. */
const RANK: Record<R, number> = { l: 1, e: 0.86, r: 0.62, u: 0.34, c: 0 };
const MIX = ALL.map((x, i) => ({ x, k: RANK[x[1]] + noise(i) * 0.6 })).sort((a, b) => b.k - a.k).map((o) => o.x);

/** Casilla visible de una franja: columna, fila y cuánto asoma (0 en la esquina del texto, 1 en la contraria). */
interface Slot { x: number; y: number; t: number }
interface Grid { w: number; h: number; rows: number; from: number; extra: number }
/** Reparte casillas según el ancho y deja fuera las que tapa la diagonal: ni se dibujan ni gastan. `extra`: columnas de reserva para el vaivén. */
function useSlots(box: RefObject<HTMLDivElement | null>, size: (w: number) => Grid) {
  const [w, setW] = useState(0);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); ro.observe(box.current!); return () => ro.disconnect(); }, [box]);
  return useMemo(() => {
    const g = size(w || 1), out: Slot[] = [];
    // x cuenta desde el lado lleno (derecha en objetos, izquierda en enemigos)
    if (w) for (let y = 0; y < g.rows; y++) for (let x = -g.extra; x * g.w < w; x++) { const t = (1 - (x * g.w) / w + (y + 1) / g.rows) / 2; if (t > g.from) out.push({ x, y, t: x < 0 ? t - 0.3 : t }); }
    // La primera casilla es la más visible
    return { ...g, slots: out.map((o, i) => ({ o, k: o.t + noise(i * 7) * 0.12 })).sort((a, b) => b.k - a.k).map((v) => v.o) };
  }, [w, size]);
}
// Las dos composiciones miden lo mismo de alto en cada pantalla. Van dentro del contenedor: en ordenador ganan filas para enseñar las mismas piezas que a todo el ancho
const itemSize = (w: number): Grid => (w >= 900 ? { w: 64, h: 64, rows: 8, from: 0.33, extra: 2 } : w >= 700 ? { w: 54, h: 54, rows: 6, from: 0.33, extra: 2 } : { w: 46, h: 46, rows: 6, from: 0.1, extra: 2 });
const foeSize = (w: number): Grid => (w >= 900 ? { w: 148, h: 128, rows: 4, from: 0.33, extra: 1 } : w >= 700 ? { w: 124, h: 108, rows: 3, from: 0.33, extra: 1 } : { w: 86, h: 92, rows: 3, from: 0.1, extra: 1 });

export function Treasures() {
  const box = useRef<HTMLDivElement>(null);
  const { w: cell, rows, extra, slots } = useSlots(box, itemSize);
  const [swap, setSwap] = useState<Record<number, number>>({});
  useEffect(() => {
    setSwap({});
    const n = slots.length;
    if (!n || n >= MIX.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let seen = false, at = 7;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(box.current!);
    // De una en una: entra una pieza de la misma rareza que no se está viendo, así lo mejor sigue en la zona más visible
    const t = window.setInterval(() => {
      if (!seen || document.hidden) return;
      at = (at + 23) % n; const slot = at;
      setSwap((s) => { const used = new Set(slots.map((_, i) => s[i] ?? i)), now = s[slot] ?? slot, r = MIX[now][1];
        for (let d = 1; d < MIX.length; d++) { const k = (now + d) % MIX.length; if (!used.has(k) && MIX[k][1] === r) return { ...s, [slot]: k }; } return s; });
    }, 1300);
    return () => { io.disconnect(); window.clearInterval(t); };
  }, [slots]);
  return (
    <div ref={box} className="dia8 dia8-items" style={{ height: cell * rows }} role="img" aria-label="Armas, armaduras, pociones, comida, materiales, runas y joyas del juego, de todas las rarezas">
      <div className="dia8-move" style={{ ['--go']: `${-extra * cell}px`, ['--n']: extra * cell } as CSSProperties}>
      {slots.map((s, i) => { const [k, r] = MIX[(swap[i] ?? i) % MIX.length]; return (
        <i key={`${s.x}-${s.y}`} className={`r-${r}`} style={{ width: cell - 4, height: cell - 4, right: s.x * cell, top: s.y * cell + 2 }}><img key={k} src={iconUrl(k, 1)} alt="" className="pixelated" width={cell >= 64 ? 48 : 36} height={cell >= 64 ? 48 : 36} /></i>
      ); })}
      </div>
    </div>
  );
}

/** Del rincón más visible al más tapado: `^` vuela. Los jefes no salen: se descubren jugando. */
export const FOES = 'magma_elemental starving_wolf skeleton marble_gargoyle imp hollow_armor abyss_spawn ghoul ^bat necro_priest hell_knight ^wraith bone_colossus rat hound flame_cultist obsidian_gargoyle drowned pit_worm tomb_guardian burning_soul torturer ^carrion_crow bandit soul_devourer pit_lord bone_archer spectral_duelist crypt_leech mad_prisoner temptress ossuary_monk flayer archer sulfur_caller embalmed_noble mourner chained_herald captain hanged_servant water_lady bleeding_ghoul fallen_guard_knight umbral_priest hound_master executioner tomb_knight chain_warden flayed_penitent belzar_herald'.split(' ');

function Creature({ id, i, s, cw, ch, k }: { id: string; i: number; s: Slot; cw: number; ch: number; k: number }) {
  const [w, setW] = useState(0);
  const fly = id[0] === '^', name = id.replace('^', '');
  return (
    <b className={fly ? 'is-fly' : ''} style={{ left: s.x * cw, top: s.y * ch, width: cw, height: ch - 10, ['--t']: `${-0.37 * i}s` } as CSSProperties}>
      <span><img src={monsterUrl(name, 1)} alt="" className="pixelated" onLoad={(e) => setW(e.currentTarget.naturalWidth)} style={{ width: w * k }} /></span>
    </b>
  );
}

export function Bestiary() {
  const box = useRef<HTMLDivElement>(null);
  const { w: cw, h: ch, rows, extra, slots } = useSlots(box, foeSize);
  return (
    <div ref={box} className="dia8 dia8-foes" style={{ height: ch * rows }} role="img" aria-label="Criaturas de VarkHollow: lobos, esqueletos, gárgolas, espectros y demonios">
      <div className="dia8-move" style={{ ['--go']: `${extra * cw}px`, ['--n']: extra * cw } as CSSProperties}>
        {slots.slice(0, FOES.length).map((s, i) => <Creature key={`${s.x}-${s.y}`} id={FOES[i]} i={i} s={s} cw={cw} ch={ch} k={cw >= 124 ? 3 : 2} />)}
      </div>
    </div>
  );
}
