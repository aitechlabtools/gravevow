// 20/12 (misiones, fase 5): historias de los mercaderes (10 capítulos cada una) e historia principal (El juramento).
// Textos: docs/historias-mercaderes.md y docs/historia-principal.md. Los capítulos ocupan uno de los cinco huecos (22/12).
import type { VendorId } from './vendors';
import type { QuestDef } from './quests';
import { TIER_REWARD } from './questTemplates';
import { targetLevel } from '../questReach';

type Step = [level: number, name: string, type: QuestDef['type'], target: string, count: number, description: string, line: string];

/** Recompensa de un capítulo: la de su zona +50 %, y algo más cuanto más alto dentro de la zona. */
function reward(level: number, main = false) {
  const tier = level >= 60 ? 2 : level >= 30 ? 1 : 0;
  const base = TIER_REWARD[tier];
  const k = 1.5 * (1 + Math.min(level - [1, 30, 60][tier], 40) / 30) * (main ? 1.5 : 1);
  return { gold: Math.round(base.gold * k), xp: Math.round(base.xp * k / 10) * 10, rep: main ? 0 : Math.round(base.rep * k / 5) * 5 };
}

// 20/12: el nivel de cada capítulo sube hasta el de la subzona donde se puede cumplir y la cadena se ordena por nivel
// (el id no cambia: es el de su posición en la lista de abajo).
// 21/12 (progresión): el primer capítulo de cada mercader es reconstruir su estación (id s_<v>_0; el resto no cambia de id)
// 21/12: [estación, nombre, descripción, frase, nivel]; el nivel decide dónde cae en la cadena (Nira: tras su capítulo 1,
// porque su Curtiduría pide chatarra y la chatarra sale del desguace de Orik, a quien ella te presenta)
const BUILD: Partial<Record<VendorId, [station: string, name: string, description: string, line: string, level?: number]>> = {
  vesper: ['infirmary', 'Una cama limpia', 'Reconstruye la Enfermería.', 'Sin vendas ni agua limpia no hay milagros. Levantemos la enfermería.'],
  garth: ['kitchen', 'Fuego en el hogar', 'Reconstruye la Cocina.', 'Un fogón apagado no alimenta a nadie. Tráeme lo que falta.'],
  nira: ['tannery', 'Mostrador nuevo', 'Reconstruye la Curtiduría.', 'Sin mostrador no hay trato. Y sin trato no como.', 2],
  orik: ['bench', 'Banco de trabajo', 'Reconstruye el Banco de trabajo.', 'Dame chatarra y te doy un banco. Dame un banco y te arreglo el mundo.'],
  brand: ['forge', 'Encender la forja', 'Reconstruye la Forja.', 'Una forja fría es una piedra cara. Vamos a calentarla.'],
  valerius: ['armory', 'La armería en pie', 'Reconstruye la Armería.', 'La guardia necesita un sitio donde colgar el acero.'],
  eldrin: ['alchemy', 'Alambiques rotos', 'Reconstruye el Laboratorio.', 'Vidrio, fuego y paciencia. Lo primero lo pones tú.'],
};
const chain = (vendor: VendorId, steps: Step[]): QuestDef[] => {
  const b = BUILD[vendor];
  const build: QuestDef[] = b ? [{ id: `s_${vendor}_0`, vendor, name: b[1], type: 'build', target: b[0], count: 1, description: b[2], line: b[3], minLevel: b[4] ?? 1, reward: reward(1) } as QuestDef] : [];
  return [...build.map((q) => ({ q, i: -1 })), ...steps
  .map(([lv, name, type, target, count, description, line], i) => {
    const minLevel = Math.max(lv, targetLevel({ type, target: target || undefined }));
    return { id: `s_${vendor}_${i + 1}`, vendor, name, type, target: target || undefined, count, description, line, minLevel, reward: reward(minLevel) } as QuestDef;
  })
  .map((q, i) => ({ q, i }))].sort((a, b) => (a.q.minLevel! - b.q.minLevel!) || a.i - b.i).map(({ q }, i) => ({ ...q, chapter: i + 1 }));
};

export const STORY: Record<VendorId, QuestDef[]> = {
  nira: chain('nira', [
    [1, 'Primer género', 'extract', '', 1, 'Sal con vida de una expedición.', 'Si vuelves, compro. Si no vuelves, compro lo que traigan los otros.'],
    [3, 'Ojos de urraca', 'extract_value', '', 25, 'Extrae botín por valor de 25 monedas en una expedición.', 'Lo que brilla, a la mochila. Lo que pesa, ya veremos.'],
    [5, 'Piel con piel', 'skin', '*', 3, 'Desuella 3 criaturas.', 'Una piel bien sacada vale el doble. Una mal sacada, nada.'],
    [8, 'Plumas negras', 'skin', 'carrion_crow', 3, 'Desuella 3 cuervos carroñeros.', 'Los nobles las quieren para sus sombreros. Que no sepan de dónde salen.'],
    [12, 'Cerraduras oxidadas', 'open_chest', 'rich', 2, 'Abre 2 cofres de hierro.', 'Lo de dentro es tuyo. La cerradura, mía.'],
    [15, 'Cuentas perdidas', 'recover', 'q_ledger', 1, 'Recupera el libro de cuentas de Nira (sale en un cofre).', 'Alguien sabe cuánto le debo a quién. Prefiero que no.'],
    [22, 'Pellejo de rata', 'skin', 'ossuary_rat', 4, 'Desuella 4 ratas de osario.', 'No pongas esa cara. La piel de rata abriga.'],
    [30, 'Comercio sepulcral', 'extract_value', '', 150, 'Extrae botín por valor de 150 monedas en una expedición.', 'Los muertos no regatean. Aprovecha.'],
    [45, 'Escamas de brasa', 'skin', 'ember_imp', 3, 'Desuella 3 diablillos de brasa.', 'Arden al tocarlas. Por eso cuestan lo que cuestan.'],
    [60, 'Ruta del abismo', 'explore', 'puertas', 1, 'Sal con vida desde Las Puertas del Abismo.', 'Allí abajo nadie regatea. Quiero ser la primera.'],
  ]),
  brand: chain('brand', [
    [1, 'Manos a la roca', 'mine', '', 3, 'Pica 3 vetas de mineral.', 'Sin mena no hay forja, y sin forja no hay Bastión.'],
    [3, 'Fuelles nuevos', 'deliver', 'bat_wing', 6, 'Entrega 6 alas de murciélago.', 'El fuelle está más agujereado que tu armadura.'],
    [5, 'Tu primer filo', 'craft', 'forge', 1, 'Forja una pieza en la Forja.', 'Que no sea bonita. Que corte.'],
    [8, 'Polvo para el temple', 'deliver', 'bone_dust', 10, 'Entrega 10 de polvo de hueso.', 'El hueso endurece el acero. No preguntes de quién es.'],
    [12, 'Hierro de verdad', 'mine', 'iron', 3, 'Pica 3 vetas de hierro.', 'El cobre es para cacerolas.'],
    [20, 'El primer martillo', 'recover', 'q_brand_hammer', 1, 'Recupera el martillo del maestro (sale en un cofre).', 'Lo perdí el día que perdí a mis aprendices. Tráelo y te enseño a usarlo.'],
    [25, 'Obra de maestro', 'craft', 'forge+fine', 1, 'Forja una pieza con acabado fino.', 'Ahora que sabes, hazlo bien.'],
    [30, 'Filo de la casa', 'challenge', 'crafted_weapon', 1, 'Sal con vida con un arma forjada por ti en la mano.', 'Lleva mi marca y vuelve con ella.'],
    [35, 'Plata para la orden', 'mine', 'silver', 3, 'Pica 3 vetas de plata.', 'Los muertos temen la plata. Yo temo quedarme sin ella.'],
    [60, 'Filo de obsidiana', 'mine', 'obsidian', 3, 'Pica 3 vetas de obsidiana.', 'Corta al mirarla. Mírala poco.'],
  ]),
  valerius: chain('valerius', [
    [1, 'Probar el acero', 'kill', 'skeleton', 3, 'Derrota a 3 esqueletos guerreros.', 'Golpea donde la armadura no llega. Ellos ya no tienen dónde.'],
    [4, 'Guardia de muralla', 'kill', 'renegade_archer', 3, 'Derrota a 3 arqueros renegados.', 'Desertaron con nuestros arcos. Recupera el honor; los arcos, si puedes.'],
    [8, 'Armaduras huecas', 'kill', 'hollow_armor', 3, 'Derrota a 3 armaduras huecas.', 'Dentro no hay nadie. Eso no las hace menos peligrosas.'],
    [10, 'Para la guardia', 'craft', 'armory', 2, 'Fabrica 2 piezas en la Armería.', 'El Bastión necesita hombros cubiertos, no héroes.'],
    [15, 'Prueba de acero', 'challenge', 'heavy', 1, 'Sal con vida con armadura pesada puesta.', 'El peso te frena. También frena las flechas.'],
    [20, 'El trono vacío', 'kill_boss', 'ossuary_lord', 1, 'Derrota al Señor del Osario.', 'Alguien tiene que sentarse en ese trono. Que no sea él.'],
    [25, 'Pieza de gala', 'craft', 'armory+fine', 1, 'Fabrica una pieza con acabado fino en la Armería.', 'La guardia también desfila.'],
    [30, 'Duelo con un muerto', 'kill', 'tomb_knight', 1, 'Derrota al Caballero del sepulcro.', 'Juró la misma orden que yo. Dale el descanso que yo no puedo.'],
    [45, 'Colosos de hueso', 'kill', 'bone_colossus', 2, 'Derrota a 2 colosos de hueso.', 'Grandes y lentos. Como yo, pero sin excusas.'],
    [60, 'El carcelero', 'kill', 'chain_warden', 1, 'Derrota al Carcelero de cadenas.', 'Tiene las llaves de los que bajamos y no volvimos.'],
  ]),
  grizk: chain('grizk', [
    [1, 'Para la vitrina', 'deliver', 'golden_chalice', 1, 'Entrega 1 cáliz dorado.', 'No bebo de él. Lo miro. Es distinto.'],
    [5, 'Comisión del corredor', 'extract_value', '', 60, 'Extrae botín por valor de 60 monedas en una expedición.', 'Tú traes, yo vendo, los dos sonreímos.'],
    [8, 'Cajas cerradas', 'open_chest', 'rich', 3, 'Abre 3 cofres de hierro.', 'Lo cerrado vale más. Por eso lo abro.'],
    [12, 'Brillo rojo', 'deliver', 'blood_gem', 2, 'Entrega 2 gemas de sangre.', 'Las gemas de sangre no se limpian. Se venden.'],
    [18, 'Mapas para vender', 'explore', 'castillo', 1, 'Sal con vida desde El Bastión en ruinas.', 'Un camino que nadie conoce vale oro. Uno que conocen todos, cobre.'],
    [25, 'Asunto de familia', 'recover', 'q_grizk_idol', 1, 'Recupera el ídolo de Grizk (sale en un cofre).', 'Era de mi abuela. Bueno, ella lo robó. Pero era suyo.'],
    [30, 'Nobleza dorada', 'deliver', 'gilded_skull', 2, 'Entrega 2 cráneos dorados.', 'Los nobles se cubrían de oro hasta el hueso. Literalmente.'],
    [40, 'Contrato del Panteón', 'explore', 'panteon', 1, 'Sal con vida desde El Panteón de los Nobles.', 'Allí duermen los ricos. Despiértalos poco.'],
    [50, 'Gran corredor', 'extract_value', '', 400, 'Extrae botín por valor de 400 monedas en una expedición.', 'Ahora hablamos de negocios de verdad.'],
    [60, 'La corona rota', 'deliver', 'infernal_crown_shard', 1, 'Entrega 1 fragmento de corona infernal.', 'Un rey sin corona es un hombre. Una corona sin rey es mía.'],
  ]),
  vesper: chain('vesper', [
    [1, 'Polvo eres', 'kill', 'skeleton', 3, 'Derrota a 3 esqueletos guerreros.', 'No les guardes rencor. Solo devuélvelos al suelo.'],
    [3, 'Hierbas para la enfermería', 'gather', 'bitter', 3, 'Recoge 3 matas de hierba amarga.', 'Amarga como la penitencia, y igual de útil.'],
    [6, 'Siervos colgados', 'kill', 'hanged_servant', 3, 'Derrota a 3 siervos ahorcados.', 'Murieron sirviendo. Que descansen sin servir.'],
    [10, 'Penitencia', 'challenge', 'no_potion', 1, 'Sal con vida sin beber pociones.', 'El dolor enseña. Las pociones, a veces, impiden aprender.'],
    [15, 'Musgo del osario', 'gather', 'moss', 3, 'Recoge 3 matas de musgo de osario.', 'Crece sobre los huesos. Cura a los vivos.'],
    [20, 'El relicario', 'recover', 'q_reliquary', 1, 'Recupera el relicario de la orden (sale en un cofre).', 'Dentro hay un nombre. Es lo único que queda de ella.'],
    [30, 'Relicario vacío', 'deliver', 'ectoplasm', 5, 'Entrega 5 de ectoplasma.', 'Las almas que no se van dejan esto. Lo guardo por si vuelven.'],
    [35, 'Lirios de tumba', 'gather', 'lily', 3, 'Recoge 3 lirios de tumba.', 'Florecen donde alguien lloró mucho.'],
    [40, 'Levantar el velo', 'kill_boss', 'veiled_queen', 1, 'Derrota a la Reina Velada.', 'Fue una de las nuestras. Reza antes de entrar.'],
    [60, 'Romper las cadenas', 'kill_boss', 'belzar', 1, 'Derrota a Belzar, Señor de las Cadenas.', 'Todas las almas que tiene atadas eran de alguien.'],
  ]),
  garth: chain('garth', [
    [1, 'Plaga', 'kill', 'ossuary_rat', 6, 'Derrota a 6 ratas de osario.', 'Si se comen la despensa, nos comemos las ratas. Mejor que no.'],
    [3, 'Carne para el caldero', 'skin', 'starving_wolf', 2, 'Desuella 2 lobos famélicos.', 'Flacos, pero honrados. Como todos aquí.'],
    [5, 'Setas para el guiso', 'gather', 'mushroom', 3, 'Recoge 3 corros de setas de galería.', 'Si brillan, no. Si huelen a tierra, sí.'],
    [8, 'Competencia desleal', 'kill', 'bandit', 5, 'Derrota a 5 bandidos saqueadores.', 'Me roban las ollas. Las ollas, ¿te lo puedes creer?'],
    [10, 'Ayudante de cocina', 'craft', 'kitchen', 3, 'Cocina 3 platos.', 'No toques la sal. La sal es mía.'],
    [15, 'Descabezar la banda', 'kill', 'bandit_captain', 1, 'Derrota al Capitán de bandidos.', 'Tráeme su cabeza. Bueno, no. Solo dime que ya no está.'],
    [20, 'Panal en la grieta', 'gather', 'honey', 2, 'Recoge 2 panales silvestres.', 'Las abejas no se ven, pero se oyen. Corre.'],
    [30, 'Limpieza de nichos', 'kill', 'ghoul', 6, 'Derrota a 6 necrófagos.', 'Comen lo que no deben. Como mis pinches.'],
    [40, 'Perrera del abismo', 'skin', 'abyss_hound', 3, 'Desuella 3 canes del abismo.', 'Asado lento, mucho ajo, y no preguntes.'],
    [55, 'Corazón de bestia', 'skin', 'sulfur_beast', 2, 'Desuella 2 bestias de azufre.', 'Un corazón así alimenta a medio Bastión.'],
  ]),
  orik: chain('orik', [
    [1, 'Bisagras viejas', 'open_chest', 'rich', 2, 'Abre 2 cofres de hierro.', 'La cerradura me da igual. Quiero las bisagras.'],
    [3, 'Madera vieja', 'extract', '', 1, 'Sal con vida de una expedición.', 'Todo lo que traes roto, yo lo arreglo. Tú trae.'],
    [5, 'Piezas para el taller', 'craft', 'bench', 2, 'Fabrica 2 piezas en el Banco de trabajo.', 'Si funciona a la primera, algo has hecho mal.'],
    [8, 'Cobre para remaches', 'mine', 'copper', 3, 'Pica 3 vetas de cobre.', 'Todo se arregla con remaches. Casi todo.'],
    [12, 'Engranajes', 'open_chest', 'rich', 3, 'Abre 3 cofres de hierro.', 'Dentro de un cofre hay otro cofre: el mecanismo.'],
    [18, 'Taller lleno', 'craft', 'bench', 4, 'Fabrica 4 piezas en el Banco de trabajo.', 'El banco no descansa. Tú tampoco.'],
    [25, 'Azufre y pólvora', 'mine', 'sulfur', 3, 'Pica 3 vetas de azufre.', 'Huele a infierno. Funciona como el cielo.'],
    [30, 'Bajar a buscar metal', 'extract_zone', 'cripta', 1, 'Sal con vida desde la Cripta.', 'Allí abajo hay chatarra de reyes.'],
    [45, 'Gárgolas de mármol', 'kill', 'marble_gargoyle', 3, 'Derrota a 3 gárgolas de mármol.', 'Piedra que se mueve. Quiero saber cómo.'],
    [60, 'Engranaje infernal', 'explore', 'rios', 1, 'Sal con vida desde Los Ríos de Fuego.', 'Lo que funde allí abajo, aquí arriba no lo funde nadie.'],
  ]),
  eldrin: chain('eldrin', [
    [1, 'Muestras', 'gather', '*', 3, 'Recoge 3 plantas.', 'Cualquier cosa que crezca sin luz me interesa.'],
    [4, 'Alas de murciélago', 'skin', 'bat', 3, 'Desuella 3 murciélagos.', 'Para un ungüento. O para la cena. Aún no lo he decidido.'],
    [8, 'Matraces llenos', 'craft', 'alchemy', 2, 'Prepara 2 mezclas en el Laboratorio.', 'Si humea, bien. Si explota, apunta qué echaste.'],
    [12, 'Cristales para runas', 'mine', 'quartz', 2, 'Pica 2 geodas de cuarzo.', 'Las runas necesitan algo que las sostenga. El cuarzo no se queja.'],
    [18, 'Moco de gusano', 'skin', 'pit_worm', 3, 'Desuella 3 gusanos de pozo.', 'Es asqueroso. También es el mejor aglutinante que conozco.'],
    [25, 'Joya pulida', 'craft', 'alchemy+fine', 1, 'Fabrica un anillo con acabado fino en el Laboratorio.', 'Una runa en un anillo tosco es un desperdicio.'],
    [30, 'Amatista', 'mine', 'amethyst', 2, 'Pica 2 geodas de amatista.', 'Violeta como el miedo. Bonita como él también.'],
    [40, 'Silenciar el lamento', 'kill', 'wraith', 5, 'Derrota a 5 espectros lamentadores.', 'Quiero estudiar el silencio que dejan.'],
    [50, 'Raíz de azufre', 'gather', 'root', 3, 'Recoge 3 raíces de azufre.', 'Arde en la boca y aclara la mente.'],
    [60, 'Flor de ceniza', 'gather', 'ash', 3, 'Recoge 3 flores de ceniza.', 'Solo florece donde todo lo demás ardió.'],
  ]),
};

/** Historia principal: El juramento. Cada capítulo lo da un mercader; los tres últimos, Lord Ulric (`ulric`). */
type MainStep = [giver: VendorId | 'ulric', level: number, name: string, type: QuestDef['type'], target: string, count: number, description: string, line: string, where?: string];
const MAIN_STEPS: MainStep[] = [
  ['vesper', 1, 'Ceniza en las Afueras', 'explore', 'afueras', 1, 'Sal con vida desde las Afueras del Bastión.', 'Rezo por el señor que no descansa. No me preguntes más. Todavía.'],
  ['garth', 10, 'El último banquete', 'recover', 'q_dinnerware', 1, 'Encuentra la vajilla del señor en un cofre del Bastión en ruinas.', 'Serví la cena aquella noche. Hubo un invitado que no probó bocado.', 'castillo'],
  ['orik', 15, 'Puertas cerradas por fuera', 'open_chest', 'rich', 3, 'Abre 3 cofres de hierro.', 'Las puertas del salón estaban atrancadas desde fuera. Nadie debía salir.'],
  ['valerius', 22, 'La guardia que no huyó', 'kill', 'hollow_armor', 5, 'Derrota a 5 armaduras huecas.', 'Eran la guardia de Ulric. Siguen cumpliendo una orden que nadie retiró.'],
  ['grizk', 28, 'Lo que se vendió esa noche', 'recover', 'q_umbravel_seal', 1, 'Recupera el sello de Umbravel en un cofre de Las mazmorras del Bastión.', 'Compré ese sello la mañana del incendio. Pagué con oro que quemaba.', 'calabozos'],
  ['vesper', 32, 'La cripta de la familia', 'explore', 'osario', 1, 'Sal con vida desde El Osario de Umbravel.', 'Todas las tumbas de la familia tienen nombre. La de Ulric está vacía.'],
  ['eldrin', 42, 'Tinta de azufre', 'recover', 'q_burnt_pact', 1, 'Recupera el pacto quemado en un cofre de Las Catacumbas Ahogadas.', 'Su juramento, firmado con dos manos. Una no es humana.', 'catacumbas'],
  ['brand', 80, 'Cadenas forjadas', 'kill', 'chain_warden', 1, 'Derrota al Carcelero de cadenas.', 'Esas cadenas las forjé yo. El cliente pagaba en oro caliente.'],
  ['nira', 82, 'El camino de bajada', 'explore', 'rios', 1, 'Sal con vida desde Los Ríos de Fuego.', 'Los que vuelven del fondo dicen que alguien llama al Bastión por su nombre.'],
  ['nira', 90, 'El señor que no muere', 'explore', 'trono', 1, 'Sal con vida desde El Trono de las Cadenas.', 'Ve al fondo. Si es quien creo, te estará esperando.'],
  ['ulric', 91, 'Las llaves del Trono', 'kill', 'chained_herald', 3, 'Derrota a 3 heraldos encadenados.', 'Belzar no duerme. Pero sus heraldos sí mueren.'],
  ['ulric', 94, 'El nombre verdadero', 'recover', 'q_full_pact', 1, 'Recupera el pacto entero en un cofre del Trono de las Cadenas.', 'Si lees su nombre en voz alta, sangra. Es lo único que lo hace sangrar.', 'trono'],
  ['ulric', 97, 'Apagar la casa', 'kill_boss', 'belzar', 1, 'Derrota a Belzar, Señor de las Cadenas.', 'Cuando caiga, el fuego se apaga. Y yo también. Cumplí. Déjame descansar.'],
];
export const MAIN_CHAPTERS = 10;
export const MAIN: QuestDef[] = MAIN_STEPS.map(([giver, minLevel, name, type, target, count, description, line, where], i) => ({
  id: `m_${i + 1}`, vendor: giver === 'ulric' ? 'vesper' : giver, giver: giver === 'ulric' ? 'ulric' : undefined, name, type, target: target || undefined, count, description, line, minLevel,
  reward: reward(minLevel, true), chapter: i + 1, main: true, where,
}));

export const STORY_QUESTS: QuestDef[] = [...Object.values(STORY).flat(), ...MAIN];

/** Misiones de antes que pasan a ser un capítulo: si ya la cobraste, el capítulo cuenta como hecho. */
export const STORY_FROM_OLD: Record<string, string> = {
  q_first_escape: 's_nira_1', q_treasure: 's_nira_2', q_orvel_iron: 's_nira_5', q_orvel_crypt: 's_nira_8',
  q_brand_wings: 's_brand_2', q_brand_crypt: 's_orik_8',
  q_grizk_chalice: 's_grizk_1', q_grizk_broker: 's_grizk_2',
  q_bones: 's_vesper_1', q_lord: 's_valerius_6', q_vesper_queen: 's_vesper_9', q_vesper_belzar: 's_vesper_10', q_vesper_wraiths: 's_eldrin_8',
  q_garra_rats: 's_garth_1', q_garra_bandits: 's_garth_4', q_garra_captain: 's_garth_6', q_garra_ghouls: 's_garth_8', q_garra_knight: 's_valerius_8', q_garra_warden: 's_valerius_10',
};
