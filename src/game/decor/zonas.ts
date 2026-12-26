// Identidad de cada subzona (26/12): qué suelo, qué muros, qué escena va en cada sala y con qué luz.
// Solo datos. Las salas se eligen por el NOMBRE que ya les pone el generador (core/data/subzones.ts → roomNames y bossRoom).
import type { SubzoneId } from '../../core/data/subzones';
import type { Props } from './lienzo';
import { AFUERAS, CALABOZOS, CASTILLO, COMUNES } from './props-mazmorra';
import { CATACUMBAS, OSARIO, PANTEON } from './props-cripta';
import { COLUMNAS } from './props-columnas';
import { CARMESI, PUERTAS, RIOS, SALIDA, TRONO } from './props-infierno';

export const PROPS: Props = { ...COMUNES, ...AFUERAS, ...CASTILLO, ...CALABOZOS, ...OSARIO, ...CATACUMBAS, ...PANTEON, ...CARMESI, ...PUERTAS, ...RIOS, ...TRONO, ...SALIDA, ...COLUMNAS };

/** Grupo de objetos con sentido. Medidas y posiciones en casillas; se escribe pegado al muro norte y se refleja para el muro oeste. */
export interface Grupo {
  /** pared: contra un muro del fondo · rincon: entre dos muros · centro: en medio · suelto: en cualquier hueco. */
  en: 'pared' | 'rincon' | 'centro' | 'suelto';
  w: number; h: number;
  partes: [prop: string, x: number, y: number][];
}
const g = (en: Grupo['en'], w: number, h: number, ...partes: Grupo['partes']): Grupo => ({ en, w, h, partes });
export const GRUPOS: Record<string, Grupo> = {
  // ── Comunes ──
  cajas_barril: g('rincon', 2, 2, ['cajas', 0.5, 0.5], ['barril', 1.5, 0.5], ['caja_rota', 0.6, 1.6]),
  barriles_velas: g('rincon', 2, 2, ['barriles', 0.5, 0.5], ['caja', 0.5, 1.5], ['velas', 1.5, 0.7]),
  derrumbe: g('pared', 2, 2, ['escombros_g', 0.5, 0.5], ['escombros', 1.5, 0.6], ['polvo', 1, 1.5]),
  derrumbe_g: g('rincon', 2, 2, ['escombros_g', 0.5, 0.5], ['escombros_g', 1.5, 0.5], ['escombros', 0.6, 1.5], ['tablones', 1.5, 1.6]),
  ultimo_viaje: g('suelto', 2, 1, ['mancha_sangre', 1, 0.6], ['muerto', 0.9, 0.5]),
  descanso: g('rincon', 2, 2, ['mochila', 0.5, 0.6], ['hoguera_fria', 1.2, 1.3], ['petate', 0.6, 1.5]),
  esqueleto_solo: g('pared', 1, 1, ['esqueleto', 0.5, 0.35]),
  velas_solas: g('pared', 1, 1, ['velas', 0.5, 0.4]),
  lucha: g('suelto', 2, 2, ['armas', 0.8, 0.8], ['flechas', 1.5, 1.2], ['mancha_sangre', 0.8, 1]),
  arma_clavada: g('suelto', 1, 1, ['espada', 0.5, 0.5]),
  sacos: g('pared', 1, 1, ['saco', 0.5, 0.5]),
  // ── Afueras ──
  carro_roto: g('pared', 3, 2, ['carro', 1, 0.5], ['cuervo', 0.6, 0.05], ['rueda', 2.4, 1.2], ['saco', 2.4, 0.4], ['rodadas', 1.4, 1.6]),
  pozo: g('centro', 1, 1, ['musgo', 0.5, 0.9], ['pozo', 0.5, 0.5], ['cubo', 1.3, 0.7], ['hierbajos', -0.2, 0.9]),
  campamento: g('centro', 1, 1, ['hoguera', 0.5, 0.5], ['petate', -0.7, 0.9], ['petate', 0.6, 1.8], ['mochila', 1.6, 0.1]),
  tienda_bandida: g('pared', 3, 2, ['tienda', 1, 1], ['caja', 2.5, 0.5], ['armas', 2.4, 1.5]),
  tienda_hundida: g('rincon', 2, 2, ['tienda_rota', 0.5, 0.5], ['hoguera_fria', 1.4, 1.3], ['mochila', 1.5, 0.5]),
  estandarte_bandido: g('pared', 2, 1, ['estandarte_garra', 0.5, 0.5], ['barril', 1.5, 0.5]),
  guardia: g('pared', 3, 1, ['puesto', 1.5, 0.5], ['farol', 0.5, 0.3], ['barril', 2.5, 0.5]),
  horcas: g('centro', 2, 1, ['horca', 1, 0.5], ['mancha_sangre', 1.6, 1.3], ['cuervo', 0, 1.2]),
  tumbas: g('pared', 3, 1, ['tumba', 0.5, 0.5], ['lapida', 1.5, 0.5], ['tumba', 2.5, 0.5]),
  heno_esquina: g('rincon', 2, 2, ['heno', 0.5, 0.5], ['heno', 0.5, 1.5], ['saco', 1.5, 0.5]),
  establo: g('pared', 3, 1, ['abrevadero', 0.5, 0.5], ['valla', 1.5, 0.5], ['valla', 2.5, 0.5]),
  torre_rota: g('rincon', 3, 3, ['torre', 1, 1], ['escombros', 2.5, 0.7], ['musgo', 1.2, 2.4], ['escombros', 0.8, 2.5]),
  arboleda: g('rincon', 2, 2, ['arbol', 0.5, 0.5], ['arbusto', 1.4, 0.6], ['hojas', 1, 1.2]),
  arbol_solo: g('pared', 2, 1, ['arbol_b', 0.5, 0.5], ['hojas', 1, 0.8], ['hierbajos', 1.5, 0.4]),
  tocon_hacha: g('suelto', 1, 1, ['tocon', 0.5, 0.5]),
  cruce: g('pared', 2, 1, ['poste', 0.5, 0.5], ['arbusto', 1.4, 0.4]),
  hoguera_muro: g('pared', 3, 1, ['tienda_rota', 0.5, 0.5], ['petate', 1.6, 0.9], ['hoguera', 2.5, 0.5]),
  farol_camino: g('pared', 1, 1, ['farol', 0.5, 0.4]),
  espantajo: g('suelto', 1, 1, ['espantajo', 0.5, 0.5], ['hierbajos', 0.1, 0.8]),
  vallas: g('pared', 3, 1, ['valla', 0.5, 0.5], ['valla_rota', 1.4, 0.4], ['valla', 2.5, 0.5]),
  matojos: g('pared', 1, 1, ['hierbajos', 0.5, 0.5]),
  // ── Bastión en ruinas ──
  banquete: g('centro', 2, 1, ['mesa_larga', 1, 0.5], ['silla', 0.3, 1.5], ['silla', 2.4, 0.9]),
  hogar: g('pared', 3, 2, ['chimenea', 1, 0.5], ['armadura', 2.5, 0.5], ['hollin', 1, 1.4]),
  cocina: g('pared', 3, 1, ['mesa_cocina', 1, 0.5], ['caldero', 2.5, 0.5]),
  despensa: g('rincon', 2, 2, ['barriles', 0.5, 0.5], ['saco', 1.5, 0.5], ['caja', 0.5, 1.5]),
  capilla: g('pared', 2, 2, ['altar_cap', 1, 0.5], ['velas', 0.2, 1.3], ['velas', 1.9, 1.3]),
  bancos: g('centro', 2, 3, ['banco', 1, 0.5], ['banco', 1, 2.5]),
  armeria: g('pared', 3, 1, ['armero', 1, 0.5], ['armadura', 2.5, 0.5]),
  maniquies: g('pared', 2, 1, ['armadura', 0.5, 0.5], ['armadura', 1.5, 0.5]),
  estatuas: g('pared', 3, 1, ['estatua_caballero', 0.5, 0.5], ['estatua_caballero', 2.5, 0.5]),
  estatua: g('pared', 1, 1, ['estatua_caballero', 0.5, 0.5]),
  biblioteca: g('pared', 3, 1, ['libros_quemados', 1, 0.5], ['pila_libros', 2.4, 0.6], ['hollin', 1.4, 1.4]),
  biblioteca_b: g('pared', 2, 2, ['libros', 1, 0.5], ['pila_libros', 1.5, 1.4]),
  trono_vacio: g('pared', 2, 2, ['trono', 1, 1]),
  literas: g('pared', 2, 2, ['cama', 0.5, 1], ['baul', 1.5, 0.5]),
  patio_armas: g('suelto', 2, 1, ['diana', 0.5, 0.5], ['flechas', 1.4, 0.8]),
  escalera: g('pared', 2, 1, ['escalera', 1, 0.5]),
  lampara: g('centro', 1, 1, ['lampara_caida', 0.5, 0.5], ['polvo', 0.6, 1]),
  estandartes: g('pared', 3, 1, ['estandarte', 0.5, 0.5], ['estandarte', 2.5, 0.5]),
  estandarte_uno: g('pared', 1, 1, ['estandarte', 0.5, 0.5]),
  // ── Mazmorras ──
  celda: g('rincon', 2, 2, ['jergon', 0.7, 0.6], ['cubo', 1.6, 0.5], ['esqueleto', 0.5, 1.5]),
  rejas: g('pared', 2, 1, ['reja', 0.5, 0.5], ['reja_rota', 1.5, 0.5]),
  potro: g('centro', 2, 1, ['potro', 1, 0.5], ['mancha_sangre', 1, 1.2]),
  tortura: g('pared', 2, 1, ['doncella', 0.5, 0.5], ['mesa_tortura', 1.5, 0.5]),
  hierros: g('pared', 1, 1, ['brasero', 0.5, 0.5]),
  cepos: g('pared', 2, 1, ['cepo', 0.5, 0.5], ['cadenas_suelo', 1.5, 0.6]),
  jaula: g('suelto', 1, 1, ['jaula', 0.5, 0.5]),
  desague: g('centro', 2, 2, ['desague', 1, 1], ['limo', 2.2, 1.8]),
  olvidados: g('centro', 2, 2, ['pozo_olvido', 1, 1], ['huesos', 2.4, 1.5]),
  ratas: g('rincon', 2, 1, ['rata', 0.6, 0.5], ['saco', 1.5, 0.5]),
  apuntalado: g('pared', 1, 1, ['viga', 0.5, 0.5]),
  archivo: g('pared', 2, 1, ['archivo', 1, 0.5]),
  verdugo: g('suelto', 1, 1, ['mancha_sangre', 0.6, 0.9], ['tajo', 0.5, 0.5]),
  calaveras: g('pared', 1, 1, ['calaveras', 0.5, 0.5]),
  // ── Osario ──
  altar_abad: g('pared', 2, 2, ['altar_hueso', 1, 0.5], ['velas', 0.2, 1.3], ['calaveras', 1.9, 1.3]),
  fosa: g('centro', 2, 2, ['fosa', 1, 1], ['pala', 2.4, 1.2]),
  fosa_ch: g('suelto', 1, 1, ['fosa_ch', 0.5, 0.5], ['huesos', 1.2, 0.7]),
  olvidados_ch: g('suelto', 1, 1, ['pozo_ch', 0.5, 0.5], ['huesos', 1.2, 0.7]),
  trono_pelado: g('suelto', 2, 2, ['trono', 1, 1]),
  mar_velas: g('centro', 1, 1, ['sello_hueso', 0.5, 0.5], ['velas_muchas', 0.5, 0.5]),
  velas_rincon: g('rincon', 1, 1, ['velas_muchas', 0.5, 0.5]),
  pilares_hueso: g('pared', 3, 1, ['columna_hueso', 0.5, 0.5], ['columna_hueso', 2.5, 0.5]),
  pilar_hueso: g('rincon', 1, 1, ['columna_hueso', 0.5, 0.5]),
  ataudes: g('pared', 3, 1, ['ataud', 1, 0.5], ['ataud_pie', 2.5, 0.5]),
  ataud_pie: g('pared', 1, 1, ['ataud_pie', 0.5, 0.5]),
  urnas: g('pared', 2, 1, ['urnas', 0.5, 0.5], ['urna_rota', 1.4, 0.6]),
  sepulturero: g('pared', 2, 1, ['carretilla', 0.5, 0.5], ['pala', 1.4, 0.5]),
  monjes: g('pared', 3, 1, ['monje_piedra', 0.5, 0.5], ['monje_piedra', 2.5, 0.5]),
  monje: g('pared', 1, 1, ['monje_piedra', 0.5, 0.5]),
  candelabros: g('pared', 1, 1, ['candelabro', 0.5, 0.5]),
  costillar: g('suelto', 2, 1, ['costillar', 1, 0.5]),
  // ── Catacumbas ──
  embarcadero: g('pared', 3, 2, ['barca', 1, 0.5], ['noray', 2.5, 0.5], ['onda', 1, 1.6]),
  hongos: g('rincon', 1, 1, ['hongos', 0.5, 0.5]),
  hongos_pared: g('pared', 2, 1, ['hongos', 0.5, 0.5], ['musgo', 1.2, 0.8]),
  raices: g('pared', 2, 2, ['raices', 1, 0.5], ['hongos', 1.6, 1.4]),
  llorona: g('centro', 1, 1, ['onda', 0.5, 0.6], ['llorona', 0.5, 0.5]),
  llorona_muro: g('pared', 1, 1, ['llorona', 0.5, 0.5]),
  columna_hundida: g('suelto', 1, 1, ['columna_rota', 0.5, 0.5], ['escombros', 1, 0.9]),
  deriva: g('suelto', 2, 1, ['ataud_flota', 1, 0.5]),
  pescador: g('rincon', 2, 1, ['redes', 0.5, 0.5], ['tablas_flota', 1.4, 0.8]),
  campana: g('suelto', 1, 1, ['campana', 0.5, 0.5], ['onda', 0.6, 0.8]),
  noray: g('pared', 1, 1, ['noray', 0.5, 0.5]),
  // ── Panteón ──
  sarcofago: g('centro', 2, 1, ['sarcofago', 1, 0.5]),
  sarcofagos: g('pared', 3, 2, ['sarcofago', 1, 0.5], ['candelabro_oro', 2.5, 0.5], ['petalos', 1.2, 1.4]),
  saqueo: g('pared', 2, 2, ['sarcofago_roto', 1, 0.5], ['polvo', 1.2, 1.5]),
  angeles: g('pared', 3, 1, ['angel', 0.5, 0.5], ['angel', 2.5, 0.5]),
  angel: g('pared', 1, 1, ['angel', 0.5, 0.5]),
  bustos: g('pared', 3, 1, ['busto', 0.5, 0.5], ['busto_roto', 1.5, 0.5], ['busto', 2.5, 0.5]),
  busto: g('pared', 1, 1, ['busto', 0.5, 0.5]),
  tesoro: g('pared', 3, 1, ['pedestal', 0.5, 0.5], ['urna_rota', 1.5, 0.6], ['pedestal', 2.5, 0.5]),
  pedestal: g('pared', 1, 1, ['pedestal', 0.5, 0.5]),
  flores: g('pared', 1, 1, ['flores', 0.5, 0.5], ['petalos', 0.5, 1]),
  trono_velado: g('pared', 2, 2, ['trono_velado', 1, 1]),
  velo: g('pared', 3, 1, ['telon', 1, 0.5], ['dama_velada', 2.5, 0.5]),
  dama: g('pared', 1, 1, ['dama_velada', 0.5, 0.5]),
  verjas: g('pared', 2, 1, ['verja', 0.5, 0.5], ['verja', 1.5, 0.5]),
  espejo: g('pared', 1, 1, ['espejo', 0.5, 0.5]),
  linaje: g('centro', 3, 3, ['mosaico', 1.5, 1.5]),
  luces_oro: g('rincon', 1, 1, ['candelabro_oro', 0.5, 0.5]),
  // ── Cripta Carmesí ──
  altar_sangre: g('pared', 2, 2, ['altar_sangre', 1, 0.5], ['canal', 1.2, 1.5]),
  ritual: g('centro', 3, 3, ['circulo', 1.5, 1.5], ['velas_negras', 0.3, 1.5], ['velas_negras', 2.7, 1.5], ['velas_negras', 1.5, 0.3]),
  ganchos: g('pared', 2, 1, ['ganchos', 1, 0.5]),
  pila: g('suelto', 1, 1, ['pila_sangre', 0.5, 0.5]),
  agujas: g('pared', 3, 1, ['aguja', 0.5, 0.5], ['aguja', 2.5, 0.5]),
  aguja: g('rincon', 1, 1, ['aguja', 0.5, 0.5]),
  culto: g('pared', 2, 1, ['atril', 0.5, 0.5], ['velas_negras', 1.4, 0.5]),
  carne: g('rincon', 1, 1, ['carne', 0.5, 0.5]),
  penitentes: g('pared', 1, 1, ['penitente', 0.5, 0.5]),
  velas_negras: g('pared', 1, 1, ['velas_negras', 0.5, 0.4]),
  // ── Puertas del Abismo ──
  pilonos: g('pared', 3, 1, ['portico', 0.5, 0.5], ['portico', 2.5, 0.5]),
  pilono: g('rincon', 1, 1, ['portico', 0.5, 0.5]),
  fragua: g('pared', 3, 2, ['fragua', 1, 0.5], ['yunque', 2.5, 0.5], ['veta', 1.2, 1.5]),
  cristales: g('rincon', 2, 2, ['cristal', 0.5, 0.5], ['azufre', 1.2, 1.1]),
  cristal: g('pared', 1, 1, ['cristal', 0.5, 0.5]),
  obsidianas: g('pared', 2, 1, ['obsidiana', 0.5, 0.5], ['obsidiana', 1.5, 0.5]),
  perrera: g('pared', 2, 1, ['perrera', 0.5, 0.5], ['huesos', 1.4, 0.6]),
  mojones: g('pared', 3, 1, ['poste_cadena', 0.5, 0.5], ['poste_cadena', 2.5, 0.5]),
  gargolas: g('pared', 3, 1, ['gargola', 0.5, 0.5], ['gargola', 2.5, 0.5]),
  gargola: g('rincon', 1, 1, ['gargola', 0.5, 0.5]),
  mirador: g('pared', 3, 1, ['balaustre', 0.5, 0.5], ['balaustre', 1.5, 0.5], ['balaustre', 2.5, 0.5]),
  pozo_brasa: g('centro', 2, 2, ['veta', 1, 0.6], ['veta', 1.4, 1.6]),
  // ── Ríos de Fuego ──
  duna: g('pared', 2, 1, ['ceniza', 0.6, 0.5], ['ceniza', 1.4, 0.8]),
  bosque_quemado: g('pared', 3, 1, ['arbol_quemado', 0.5, 0.5], ['ceniza', 1.5, 0.6], ['arbol_quemado', 2.5, 0.5]),
  arbol_quemado: g('rincon', 1, 1, ['arbol_quemado', 0.5, 0.5]),
  ruina: g('pared', 2, 2, ['columna_ruina', 0.5, 0.5], ['escombros', 1.4, 0.6], ['charco_lava', 1.1, 1.4]),
  fumarolas: g('rincon', 2, 2, ['fumarola', 0.5, 0.5], ['fumarola', 1.5, 0.5], ['azufre', 0.8, 1.5]),
  fumarola: g('suelto', 1, 1, ['fumarola', 0.5, 0.5]),
  tormento: g('pared', 3, 1, ['rueda_tormento', 0.5, 0.5], ['cadenas_suelo', 1.5, 0.6], ['rueda_tormento', 2.5, 0.5]),
  rueda: g('pared', 1, 1, ['rueda_tormento', 0.5, 0.5]),
  bestia: g('centro', 2, 1, ['costillas', 1, 0.5]),
  bestia_muro: g('pared', 2, 1, ['costillas', 1, 0.5]),
  picos: g('pared', 1, 1, ['estalagmita', 0.5, 0.5]),
  varada: g('pared', 2, 2, ['barca_hueso', 1, 0.5], ['charco_lava', 1.2, 1.5]),
  lengua: g('suelto', 2, 1, ['charco_lava', 1, 0.5]),
  // ── Trono de las Cadenas ──
  colosales: g('pared', 3, 1, ['cadena_gigante', 0.5, 0.5], ['cadena_gigante', 2.5, 0.5]),
  colosal: g('rincon', 1, 1, ['cadena_gigante', 0.5, 0.5]),
  anillas: g('suelto', 1, 1, ['anilla', 0.5, 0.5]),
  puas: g('pared', 2, 1, ['puas', 0.5, 0.5], ['puas', 1.5, 0.5]),
  picas: g('pared', 3, 1, ['empalado', 0.5, 0.5], ['empalado', 1.5, 0.5], ['empalado', 2.5, 0.5]),
  pica: g('pared', 1, 1, ['empalado', 0.5, 0.5]),
  trono_negro: g('pared', 2, 3, ['trono_negro', 1, 1], ['sello', 1, 2.7]),
  coronas: g('rincon', 2, 1, ['coronas', 0.5, 0.5], ['armas', 1.5, 0.6]),
  almas: g('suelto', 1, 1, ['jaula_almas', 0.5, 0.5]),
  coloso: g('pared', 2, 1, ['demonio', 1, 0.5]),
  ojos: g('pared', 3, 1, ['brasero_ojo', 0.5, 0.5], ['brasero_ojo', 2.5, 0.5]),
  ojo: g('rincon', 1, 1, ['brasero_ojo', 0.5, 0.5]),
  pendones: g('pared', 3, 1, ['pendon', 0.5, 0.5], ['pendon', 2.5, 0.5]),
  sello: g('centro', 3, 3, ['sello', 1.5, 1.5]),
};

/** Versión pequeña de una idea que no cabe en una sala estrecha. */
export const CHICA: Record<string, string> = { fosa: 'fosa_ch', olvidados: 'olvidados_ch', trono_vacio: 'trono_pelado' };

export interface Escena {
  /** Suelo principal y, en manchas, el segundo (con la proporción de este, 0–1). */
  suelo: [string, string?, number?];
  /** Alfombra o camino central. */
  tira?: { alfombra?: string; suelo?: string; ancho: number; largo?: number };
  muro?: string;
  /** Grupos por orden de importancia: el primero es la idea de la sala. */
  grupos: string[];
  /** Objetos colgados de los muros del fondo. */
  pared?: string[];
  /** Calcos del suelo. */
  calcos?: string[];
}
export interface Zona {
  idea: string; historia: string;
  muro: string;
  /** Luz: ambiente frío o cálido, y color de la antorcha. Rojo, verde, azul de 0 a 1. */
  ambiente: [number, number, number]; antorcha: [number, number, number];
  motas: { color: string; n: number; sube: boolean };
  /** Alrededor de las salas: suelo de fuera, a qué altura (px) y qué asoma. */
  fuera: { suelo: string; z: number; /** Luz propia (lava, agua que brilla), de 0 a 1. */ brillo?: number; /** Color de la pared que baja hasta ahí. */ falda?: string; props: string[]; cada: number };
  /** Lo que ocupa el sitio de los pilares del mapa (misma casilla, mismo choque). */
  pilar: string[];
  /** Pilares de las salas con otro muro: un árbol no crece dentro de un cobertizo. */
  pilarSegun?: Record<string, string[]>;
  pasillo: Escena;
  salas: Record<string, Escena>;
  /** Para completar cualquier sala, sin repetir hasta agotar la lista. */
  relleno: string[];
}

export const ZONAS: Record<SubzoneId, Zona> = {
  afueras: {
    idea: 'Un camino embarrado de noche, entre empalizadas de bandidos y la muralla rota del Bastión.',
    historia: 'La gente huyó del Bastión con lo puesto: los carros se quedaron en el barro, la guardia murió en la brecha y los bandidos acampan con lo que dejaron.',
    muro: 'talud', ambiente: [0.23, 0.29, 0.44], antorcha: [1, 0.7, 0.36], motas: { color: 'rgba(255,214,120,0.9)', n: 7, sube: true },
    fuera: { suelo: 'fuera.bosque', z: 0, props: ['pino', 'arbol', 'arbol_b', 'pino', 'arbusto', 'pino', 'tumba', 'arbusto'], cada: 0.3 }, pilar: ['arbol', 'arbol_b', 'arbol'], pilarSegun: { muralla: ['columna_muralla', 'columna_muralla_rota'], empalizada: ['poste_madera', 'poste_farol'], hollin: ['viga_quemada'] },
    pasillo: { suelo: ['afueras.camino', 'afueras.barro', 0.3], grupos: [], calcos: ['huellas', 'charco_barro', 'hojas', 'musgo'], pared: [] },
    salas: {
      'Sala del Umbral': { suelo: ['afueras.hierba', 'afueras.barro', 0.4], tira: { suelo: 'afueras.camino', ancho: 2 }, grupos: ['cruce', 'arboleda', 'farol_camino', 'vallas'], calcos: ['huellas', 'huellas', 'hojas'] },
      'Camino Embarrado': { suelo: ['afueras.barro', 'afueras.hierba', 0.3], grupos: ['carro_roto', 'ultimo_viaje', 'arboleda', 'farol_camino'], calcos: ['rodadas', 'charco_barro', 'charco_barro', 'huellas'] },
      Empalizada: { muro: 'empalizada', suelo: ['afueras.barro', 'afueras.hierba', 0.45], grupos: ['estandarte_bandido', 'guardia', 'lucha', 'cajas_barril'], calcos: ['huellas', 'mancha_sangre'] },
      'Cobertizo Quemado': { muro: 'hollin', suelo: ['afueras.quemado', 'afueras.barro', 0.25], grupos: ['derrumbe_g', 'apuntalado', 'barriles_velas', 'descanso'], calcos: ['hollin', 'hollin', 'polvo'] },
      'Puesto de Guardia': { muro: 'muralla', suelo: ['afueras.losa', 'afueras.hierba', 0.25], grupos: ['guardia', 'armeria', 'estandarte_uno', 'cajas_barril'], pared: ['escudo'], calcos: ['musgo', 'polvo'] },
      'Brecha de la Muralla': { muro: 'muralla', suelo: ['afueras.hierba', 'afueras.losa', 0.4], grupos: ['derrumbe_g', 'lucha', 'ultimo_viaje', 'derrumbe', 'arma_clavada'], calcos: ['polvo', 'mancha_sangre', 'arrastre'] },
      'Patio de las Horcas': { muro: 'muralla', suelo: ['afueras.barro', 'afueras.losa', 0.3], grupos: ['horcas', 'tumbas', 'jaula', 'farol_camino'], calcos: ['huellas', 'mancha_sangre'], pared: ['cadenas_muro'] },
      'Pozo Seco': { suelo: ['afueras.hierba', 'afueras.camino', 0.35], grupos: ['pozo', 'arboleda', 'espantajo', 'farol_camino'], calcos: ['hojas', 'hojas', 'huellas'] },
      'Establos Vacíos': { muro: 'empalizada', suelo: ['afueras.paja', 'afueras.barro', 0.45], grupos: ['heno_esquina', 'establo', 'carro_roto', 'sacos'], calcos: ['huellas', 'charco_barro'] },
      'Torre Caída': { muro: 'muralla', suelo: ['afueras.losa', 'afueras.hierba', 0.5], grupos: ['torre_rota', 'derrumbe', 'arma_clavada', 'esqueleto_solo'], calcos: ['musgo', 'polvo', 'polvo'] },
      'Campamento Bandido': { muro: 'empalizada', suelo: ['afueras.barro', 'afueras.hierba', 0.35], grupos: ['campamento', 'tienda_bandida', 'tienda_hundida', 'estandarte_bandido', 'tocon_hacha'], calcos: ['huellas', 'huellas'] },
      'Puerta del Castillo': { muro: 'muralla', suelo: ['afueras.losa', 'afueras.camino', 0.3], tira: { suelo: 'afueras.camino', ancho: 2 }, grupos: ['estandartes', 'hierros', 'lucha', 'derrumbe'], pared: ['escudo', 'tapiz'], calcos: ['mancha_sangre', 'musgo'] },
    },
    relleno: ['arbol_solo', 'tocon_hacha', 'matojos', 'sacos', 'vallas', 'farol_camino', 'derrumbe', 'matojos', 'arboleda', 'tumbas'],
  },
  castillo: {
    idea: 'Salones de gala quemados, con la mesa puesta y la luna entrando por los ventanales.',
    historia: 'El fuego empezó durante un banquete: la cena sigue servida, los tapices ardieron y la guardia murió en su puesto.',
    muro: 'salon', ambiente: [0.25, 0.25, 0.34], antorcha: [1, 0.66, 0.34], motas: { color: 'rgba(255,170,90,0.8)', n: 6, sube: true },
    fuera: { suelo: 'fuera.tejado', z: 0, props: ['escombros_g', 'escombros', 'tablones'], cada: 0.07 }, pilar: ['estatua_caballero', 'columna', 'columna'], pilarSegun: { muralla: ['columna_muralla', 'columna_muralla_rota'], hollin: ['columna_hollin'] },
    pasillo: { suelo: ['castillo.losa', 'castillo.hollin', 0.25], tira: { alfombra: 'roja', ancho: 1 }, grupos: [], calcos: ['hollin', 'polvo', 'luz_luna'], pared: ['retrato', 'tapiz', 'ventanal', 'escudo', 'retrato_b', 'tapiz_quemado'] },
    salas: {
      'Sala del Umbral': { muro: 'muralla', suelo: ['castillo.patio', 'castillo.losa', 0.3], tira: { alfombra: 'quemada', ancho: 2 }, grupos: ['estandartes', 'derrumbe', 'cajas_barril'], pared: ['escudo'], calcos: ['polvo', 'hollin'] },
      'Gran Salón': { suelo: ['castillo.damero'], tira: { alfombra: 'roja', ancho: 2 }, grupos: ['banquete', 'hogar', 'lampara', 'estandartes'], pared: ['ventanal', 'tapiz'], calcos: ['luz_luna', 'hollin'] },
      'Capilla del Castillo': { suelo: ['castillo.losa'], tira: { alfombra: 'azul', ancho: 2 }, grupos: ['capilla', 'bancos', 'velas_solas', 'estatua'], pared: ['vidriera', 'vidriera'], calcos: ['polvo'] },
      'Galería de Retratos': { suelo: ['castillo.tablas'], tira: { alfombra: 'roja', ancho: 2 }, grupos: ['estatuas', 'lampara', 'biblioteca_b'], pared: ['retrato', 'retrato_b', 'retrato', 'ventanal'], calcos: ['luz_luna', 'luz_luna'] },
      Cocinas: { suelo: ['castillo.damero'], grupos: ['cocina', 'hogar', 'despensa', 'sacos'], pared: ['alacena', 'alacena'], calcos: ['mancha_sangre', 'charco'] },
      Armería: { suelo: ['castillo.losa', 'castillo.tablas', 0.3], grupos: ['armeria', 'maniquies', 'cajas_barril', 'patio_armas'], pared: ['escudo', 'escudo'], calcos: ['polvo'] },
      'Patio de Armas': { muro: 'muralla', suelo: ['castillo.patio', 'afueras.hierba', 0.18], grupos: ['patio_armas', 'estandartes', 'armeria', 'pozo'], pared: ['escudo'], calcos: ['musgo', 'huellas', 'hojas'] },
      'Biblioteca Quemada': { muro: 'hollin', suelo: ['castillo.hollin', 'castillo.tablas', 0.35], grupos: ['biblioteca', 'biblioteca_b', 'derrumbe', 'velas_solas'], pared: ['tapiz_quemado', 'ventanal'], calcos: ['hollin', 'hollin'] },
      'Salón del Trono Vacío': { suelo: ['castillo.damero'], tira: { alfombra: 'roja', ancho: 2 }, grupos: ['trono_vacio', 'estandartes', 'estatuas'], pared: ['ventanal', 'tapiz'], calcos: ['luz_luna'] },
      'Dormitorio de la Guardia': { suelo: ['castillo.tablas'], grupos: ['literas', 'literas', 'maniquies', 'sacos'], pared: ['escudo', 'ventanal'], calcos: ['luz_luna', 'mancha_sangre'] },
      'Escalera de Caracol': { suelo: ['castillo.losa', 'castillo.hollin', 0.3], grupos: ['escalera', 'estatua', 'derrumbe'], pared: ['ventanal', 'tapiz'], calcos: ['luz_luna', 'polvo'] },
      'Estrado del Senescal': { muro: 'hollin', suelo: ['castillo.hollin', 'castillo.damero', 0.4], tira: { alfombra: 'quemada', ancho: 2 }, grupos: ['trono_vacio', 'hierros', 'estandartes', 'lampara'], pared: ['tapiz_quemado', 'ventanal'], calcos: ['hollin', 'hollin'] },
    },
    relleno: ['estatua', 'cajas_barril', 'velas_solas', 'derrumbe', 'maniquies', 'estandarte_uno', 'despensa', 'esqueleto_solo', 'biblioteca_b', 'patio_armas'],
  },
  calabozos: {
    idea: 'Celdas goteando verdín, con un brasero de hierros al rojo como única luz cálida.',
    historia: 'Los presos contaban los días en la pared. Uno forzó la reja; los demás siguen encadenados donde los dejaron.',
    muro: 'celda', ambiente: [0.2, 0.29, 0.25], antorcha: [1, 0.68, 0.32], motas: { color: 'rgba(140,220,160,0.6)', n: 4, sube: false },
    fuera: { suelo: 'fuera.roca', z: 0, props: ['escombros', 'huesos'], cada: 0.05 }, pilar: ['columna_celda', 'jaula', 'columna_celda'], pilarSegun: { tunel: ['poste_madera'], calaveras: ['columna_hueso'] },
    pasillo: { suelo: ['calabozos.losa', 'calabozos.mojado', 0.35], grupos: [], calcos: ['charco', 'arrastre', 'limo', 'polvo'], pared: ['puerta_celda', 'cadenas_muro', 'marcas_dias', 'zarpazos', 'cano', 'preso_muro'] },
    salas: {
      'Sala del Umbral': { suelo: ['calabozos.losa', 'calabozos.tierra', 0.3], grupos: ['rejas', 'cajas_barril', 'hierros'], pared: ['cadenas_muro', 'puerta_celda'], calcos: ['charco', 'arrastre'] },
      'Celdas de Castigo': { suelo: ['calabozos.losa', 'calabozos.paja', 0.35], grupos: ['celda', 'rejas', 'cepos'], pared: ['puerta_celda', 'marcas_dias', 'preso_muro'], calcos: ['arrastre', 'mancha_sangre'] },
      'Sala del Potro': { suelo: ['calabozos.losa'], grupos: ['potro', 'tortura', 'hierros', 'verdugo'], pared: ['cadenas_muro', 'preso_muro'], calcos: ['mancha_sangre', 'arrastre'] },
      Desagüe: { suelo: ['calabozos.mojado', 'calabozos.losa', 0.3], grupos: ['desague', 'ratas', 'derrumbe'], pared: ['cano', 'cano'], calcos: ['limo', 'limo', 'charco'] },
      'Pozo de los Olvidados': { suelo: ['calabozos.losa', 'calabozos.tierra', 0.4], grupos: ['olvidados', 'calaveras', 'esqueleto_solo'], pared: ['zarpazos', 'marcas_dias'], calcos: ['arrastre', 'arrastre'] },
      'Galería de Cadenas': { suelo: ['calabozos.losa', 'calabozos.mojado', 0.25], grupos: ['jaula', 'cepos', 'hierros', 'jaula'], pared: ['preso_muro', 'cadenas_muro', 'preso_muro'], calcos: ['mancha_sangre'] },
      'Celda del Penitente': { suelo: ['calabozos.paja', 'calabozos.losa', 0.5], grupos: ['celda', 'velas_solas', 'cepos'], pared: ['marcas_dias', 'marcas_dias', 'zarpazos'], calcos: ['mancha_sangre'] },
      'Cisterna Negra': { suelo: ['calabozos.mojado'], grupos: ['desague', 'barriles_velas', 'ratas'], pared: ['cano', 'cano'], calcos: ['charco', 'limo'] },
      'Túnel de las Ratas': { muro: 'tunel', suelo: ['calabozos.tierra'], grupos: ['ratas', 'apuntalado', 'derrumbe_g', 'sacos'], calcos: ['polvo', 'limo'] },
      Osario: { muro: 'calaveras', suelo: ['osario.polvo', 'calabozos.losa', 0.4], grupos: ['calaveras', 'archivo', 'velas_solas', 'calaveras'], pared: ['arco_huesos'], calcos: ['polvo'] },
      'Archivo de Huesos': { suelo: ['calabozos.losa'], grupos: ['archivo', 'archivo', 'calaveras', 'velas_solas'], pared: ['marcas_dias'], calcos: ['polvo'] },
      'Trono del Osario': { muro: 'calaveras', suelo: ['osario.polvo', 'calabozos.losa', 0.35], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['trono_vacio', 'calaveras', 'hierros', 'archivo'], pared: ['arco_huesos'], calcos: ['mancha_sangre'] },
    },
    relleno: ['esqueleto_solo', 'cepos', 'ratas', 'celda', 'jaula', 'calaveras', 'derrumbe', 'verdugo', 'rejas', 'barriles_velas'],
  },
  osario: {
    idea: 'Muros enteros de calaveras y un mar de velas encendidas por alguien que sigue aquí.',
    historia: 'Los monjes ordenaron a los muertos durante siglos. Un día dejaron de esperar a que murieran: la carretilla aún está cargada.',
    muro: 'cripta', ambiente: [0.27, 0.26, 0.31], antorcha: [1, 0.8, 0.5], motas: { color: 'rgba(230,220,195,0.6)', n: 8, sube: false },
    fuera: { suelo: 'fuera.hueso', z: 0, props: ['calaveras', 'huesos', 'huesos', 'costillar'], cada: 0.12 }, pilar: ['columna_hueso', 'columna_hueso', 'monje_piedra'],
    pasillo: { muro: 'calaveras', suelo: ['osario.losa', 'osario.polvo', 0.35], grupos: [], calcos: ['polvo', 'grietas'], pared: ['nichos', 'estante_urnas', 'arco_huesos'] },
    salas: {
      'Sala del Umbral': { suelo: ['osario.losa', 'osario.polvo', 0.3], grupos: ['monjes', 'velas_rincon', 'sepulturero'], pared: ['nichos'], calcos: ['grietas', 'polvo'] },
      'Galería de Nichos': { suelo: ['osario.losa', 'osario.polvo', 0.3], grupos: ['ataudes', 'urnas', 'candelabros'], pared: ['nichos', 'nichos', 'nichos', 'estante_urnas'], calcos: ['polvo'] },
      'Osario Mayor': { muro: 'calaveras', suelo: ['osario.losa', 'osario.calavera', 0.6], grupos: ['fosa', 'pilares_hueso', 'calaveras', 'candelabros'], calcos: ['polvo'] },
      'Pasillo de Calaveras': { muro: 'calaveras', suelo: ['osario.hueso', 'osario.losa', 0.4], grupos: ['pilares_hueso', 'calaveras', 'sepulturero'], pared: ['arco_huesos'], calcos: ['polvo'] },
      'Cámara de las Velas': { suelo: ['osario.losa'], grupos: ['mar_velas', 'velas_rincon', 'candelabros', 'monje', 'velas_rincon'], pared: ['estante_urnas'], calcos: ['polvo'] },
      'Capilla de Hueso': { muro: 'calaveras', suelo: ['osario.losa'], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['altar_abad', 'monjes', 'candelabros'], pared: ['arco_huesos'], calcos: ['polvo'] },
      'Fosa Común': { suelo: ['osario.polvo', 'osario.hueso', 0.35], grupos: ['fosa', 'sepulturero', 'costillar', 'ultimo_viaje'], pared: ['nichos'], calcos: ['polvo', 'arrastre'] },
      'Claustro Hundido': { suelo: ['osario.losa', 'osario.polvo', 0.4], grupos: ['monjes', 'costillar', 'derrumbe', 'urnas'], pared: ['estante_urnas', 'nichos'], calcos: ['grietas', 'musgo'] },
      'Altar de Hueso': { muro: 'calaveras', suelo: ['osario.calavera', 'osario.losa', 0.55], grupos: ['altar_abad', 'mar_velas', 'pilares_hueso', 'velas_rincon'], pared: ['arco_huesos'], calcos: ['mancha_sangre'] },
    },
    relleno: ['urnas', 'ataud_pie', 'calaveras', 'monje', 'velas_rincon', 'pilar_hueso', 'ataudes', 'esqueleto_solo', 'candelabros', 'derrumbe'],
  },
  catacumbas: {
    idea: 'Galerías inundadas de agua negra, con hongos que brillan y una barca esperando pasajero.',
    historia: 'El río entró y nadie salió. El Barquero sigue llevando ataúdes de una orilla a otra; las estatuas no dejan de llorar.',
    muro: 'arcos', ambiente: [0.15, 0.31, 0.38], antorcha: [1, 0.74, 0.42], motas: { color: 'rgba(110,240,215,0.7)', n: 8, sube: true },
    fuera: { suelo: 'fuera.aguanegra', z: 6, brillo: 0.3, falda: '#1d333c', props: ['columna_rota', 'ataud_flota', 'hongos', 'columna_rota'], cada: 0.06 }, pilar: ['columna_rota', 'columna_agua', 'columna_agua'],
    pasillo: { suelo: ['catacumbas.hundida', 'catacumbas.tablas', 0.3], grupos: [], calcos: ['onda', 'tablas_flota'], pared: ['chorro', 'raices_muro', 'nicho_ahogado'] },
    salas: {
      'Sala del Umbral': { suelo: ['catacumbas.losa', 'catacumbas.hundida', 0.4], grupos: ['hongos_pared', 'columna_hundida', 'pescador'], pared: ['nicho_ahogado', 'raices_muro'], calcos: ['onda', 'musgo'] },
      'Galería Inundada': { suelo: ['catacumbas.agua', 'catacumbas.hundida', 0.4], grupos: ['deriva', 'columna_hundida', 'hongos', 'llorona_muro'], pared: ['chorro', 'nicho_ahogado'], calcos: ['onda', 'onda', 'tablas_flota'] },
      'Cisterna de los Votos': { suelo: ['catacumbas.agua', 'catacumbas.losa', 0.3], grupos: ['llorona', 'velas_solas', 'urnas', 'hongos'], pared: ['chorro', 'chorro'], calcos: ['onda', 'polvo'] },
      'Embarcadero Podrido': { suelo: ['catacumbas.tablas', 'catacumbas.agua', 0.4], grupos: ['embarcadero', 'pescador', 'noray', 'cajas_barril'], pared: ['raices_muro'], calcos: ['onda', 'tablas_flota'] },
      'Sala de las Raíces': { suelo: ['catacumbas.hundida', 'catacumbas.losa', 0.3], grupos: ['raices', 'hongos', 'hongos_pared', 'raices'], pared: ['raices_muro', 'raices_muro'], calcos: ['musgo', 'musgo'] },
      'Pozo del Lamento': { suelo: ['catacumbas.losa', 'catacumbas.agua', 0.4], grupos: ['llorona', 'llorona_muro', 'llorona_muro', 'velas_solas'], pared: ['chorro', 'nicho_ahogado'], calcos: ['onda'] },
      'Nichos Anegados': { suelo: ['catacumbas.hundida'], grupos: ['ataudes', 'deriva', 'urnas'], pared: ['nicho_ahogado', 'nicho_ahogado', 'nicho_ahogado'], calcos: ['onda', 'tablas_flota'] },
      'Puente de Huesos': { suelo: ['catacumbas.agua'], tira: { suelo: 'osario.hueso', ancho: 2 }, grupos: ['costillar', 'calaveras', 'hongos'], pared: ['nicho_ahogado'], calcos: ['onda', 'onda'] },
      'Embarcadero del Barquero': { suelo: ['catacumbas.tablas', 'catacumbas.agua', 0.35], grupos: ['embarcadero', 'campana', 'noray', 'hongos', 'deriva'], pared: ['chorro', 'raices_muro'], calcos: ['onda', 'onda'] },
    },
    relleno: ['hongos_pared', 'columna_hundida', 'deriva', 'urnas', 'llorona_muro', 'raices', 'pescador', 'hongos', 'campana', 'esqueleto_solo'],
  },
  panteon: {
    idea: 'Mármol blanco y oro bajo vidrieras azules: el único sitio limpio, y por eso da miedo.',
    historia: 'Los nobles pagaron por no ser olvidados. Alguien abrió un sarcófago para robar y se lo llevó todo: quedan los pedestales vacíos.',
    muro: 'marmol', ambiente: [0.24, 0.25, 0.37], antorcha: [1, 0.77, 0.46], motas: { color: 'rgba(240,225,190,0.6)', n: 6, sube: false },
    fuera: { suelo: 'fuera.jardin', z: 0, props: ['busto', 'flores', 'columna_rota'], cada: 0.05 }, pilar: ['columna_marmol', 'columna_marmol', 'angel'],
    pasillo: { suelo: ['panteon.marmol', 'panteon.oro', 0.18], tira: { alfombra: 'morada', ancho: 1 }, grupos: [], calcos: ['petalos', 'polvo', 'grietas'], pared: ['placa', 'vidriera_oro', 'mausoleo', 'placa'] },
    salas: {
      'Sala del Umbral': { suelo: ['panteon.marmol', 'panteon.negro', 0.2], tira: { alfombra: 'morada', ancho: 2 }, grupos: ['angeles', 'verjas', 'flores'], pared: ['mausoleo', 'placa'], calcos: ['petalos'] },
      'Panteón Olvidado': { suelo: ['panteon.marmol', 'afueras.hierba', 0.16], grupos: ['sarcofagos', 'derrumbe', 'flores', 'busto'], pared: ['placa', 'raices_muro', 'mausoleo'], calcos: ['grietas', 'musgo', 'petalos'] },
      'Sala de los Sarcófagos': { suelo: ['panteon.negro', 'panteon.marmol', 0.25], grupos: ['sarcofago', 'sarcofagos', 'saqueo', 'luces_oro'], pared: ['placa', 'placa'], calcos: ['petalos'] },
      'Capilla del Silencio': { suelo: ['panteon.marmol'], tira: { alfombra: 'azul', ancho: 2 }, grupos: ['capilla', 'bancos', 'dama', 'luces_oro'], pared: ['vidriera_oro', 'vidriera_oro'], calcos: ['petalos'] },
      'Galería de Estatuas': { suelo: ['panteon.oro', 'panteon.marmol', 0.6], grupos: ['angeles', 'bustos', 'dama', 'angel'], pared: ['vidriera_oro'], calcos: ['polvo'] },
      'Cámara del Tesoro': { suelo: ['panteon.negro', 'panteon.oro', 0.35], grupos: ['tesoro', 'saqueo', 'verjas', 'espejo', 'ultimo_viaje'], pared: ['escudo', 'placa'], calcos: ['polvo', 'petalos', 'arrastre'] },
      'Mausoleo Dorado': { suelo: ['panteon.oro'], grupos: ['linaje', 'sarcofagos', 'luces_oro', 'angel'], pared: ['mausoleo', 'mausoleo', 'vidriera_oro'], calcos: ['polvo'] },
      'Cripta de los Duques': { suelo: ['panteon.negro'], tira: { alfombra: 'morada', ancho: 2 }, grupos: ['bustos', 'sarcofagos', 'espejo'], pared: ['placa', 'mausoleo'], calcos: ['petalos'] },
      'Trono Velado': { suelo: ['panteon.negro', 'panteon.oro', 0.25], tira: { alfombra: 'morada', ancho: 2 }, grupos: ['trono_velado', 'velo', 'dama', 'luces_oro', 'dama'], pared: ['vidriera_oro', 'vidriera_oro'], calcos: ['petalos', 'petalos'] },
    },
    relleno: ['busto', 'luces_oro', 'flores', 'angel', 'espejo', 'saqueo', 'dama', 'verjas', 'pedestal', 'bustos'],
  },
  carmesi: {
    idea: 'Una capilla tomada por un culto: la piedra sangra y corre por canales hacia el altar.',
    historia: 'El culto vació la cripta y la llenó de sangre. El círculo está dibujado y las velas negras, encendidas: el rito no ha terminado.',
    muro: 'capilla', ambiente: [0.36, 0.17, 0.2], antorcha: [1, 0.56, 0.32], motas: { color: 'rgba(255,90,80,0.7)', n: 8, sube: true },
    fuera: { suelo: 'fuera.sangre', z: 6, brillo: 0.3, falda: '#2a1214', props: ['aguja', 'carne', 'huesos'], cada: 0.05 }, pilar: ['aguja', 'columna_roja', 'columna_roja'], pilarSegun: { hollin: ['columna_hollin'] },
    pasillo: { suelo: ['carmesi.negro', 'carmesi.losa', 0.4], grupos: [], calcos: ['mancha_sangre', 'arrastre', 'canal'], pared: ['cascada_sangre', 'simbolo', 'nicho_brasa'] },
    salas: {
      'Sala del Umbral': { suelo: ['carmesi.losa', 'carmesi.negro', 0.4], grupos: ['agujas', 'velas_negras', 'ultimo_viaje'], pared: ['simbolo', 'cascada_sangre'], calcos: ['mancha_sangre', 'arrastre'] },
      'Altar Profanado': { suelo: ['carmesi.negro', 'carmesi.losa', 0.3], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['altar_sangre', 'velas_negras', 'culto', 'penitentes'], pared: ['cascada_sangre', 'simbolo'], calcos: ['mancha_sangre'] },
      'Grieta de Brasas': { suelo: ['carmesi.negro', 'carmesi.sangre', 0.35], grupos: ['pozo_brasa', 'carne', 'ganchos', 'derrumbe'], pared: ['nicho_brasa', 'cascada_sangre'], calcos: ['veta', 'mancha_sangre'] },
      'Capilla Roja': { suelo: ['carmesi.losa'], tira: { alfombra: 'roja', ancho: 2 }, grupos: ['altar_sangre', 'bancos', 'agujas', 'velas_negras'], pared: ['simbolo', 'cascada_sangre'], calcos: ['mancha_sangre'] },
      'Sala de la Sangre Seca': { suelo: ['carmesi.sangre', 'carmesi.losa', 0.55], grupos: ['ganchos', 'pila', 'carne', 'penitentes'], pared: ['cascada_sangre', 'cascada_sangre'], calcos: ['arrastre', 'mancha_sangre'] },
      'Nichos Calcinados': { muro: 'hollin', suelo: ['carmesi.negro', 'castillo.hollin', 0.4], grupos: ['ataudes', 'urnas', 'velas_negras', 'hierros'], pared: ['nicho_brasa', 'nicho_brasa', 'nicho_brasa'], calcos: ['hollin'] },
      'Pozo del Umbral': { suelo: ['carmesi.negro', 'carmesi.losa', 0.3], grupos: ['ritual', 'culto', 'penitentes', 'aguja'], pared: ['simbolo', 'simbolo'], calcos: ['mancha_sangre'] },
      'La Puerta que Sangra': { suelo: ['carmesi.sangre', 'carmesi.negro', 0.6], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['ritual', 'altar_sangre', 'agujas', 'ganchos', 'velas_negras'], pared: ['cascada_sangre', 'cascada_sangre', 'cascada_sangre'], calcos: ['mancha_sangre'] },
    },
    relleno: ['velas_negras', 'aguja', 'carne', 'penitentes', 'pila', 'culto', 'ganchos', 'esqueleto_solo', 'velas_negras', 'calaveras'],
  },
  puertas: {
    idea: 'La entrada del Infierno: basalto negro, pilonos con cara y una fragua que nunca se apaga.',
    historia: 'Aquí se forjan las cadenas del Trono. Los sabuesos guardan el paso y las gárgolas cuentan quién entra; nadie apunta a los que salen.',
    muro: 'basalto', ambiente: [0.25, 0.2, 0.27], antorcha: [1, 0.6, 0.26], motas: { color: 'rgba(255,150,50,0.9)', n: 10, sube: true },
    fuera: { suelo: 'fuera.sima', z: 16, brillo: 0.6, falda: '#1a151a', props: ['obsidiana', 'estalagmita', 'obsidiana'], cada: 0.06 }, pilar: ['portico', 'obsidiana', 'poste_cadena'],
    pasillo: { suelo: ['puertas.basalto', 'puertas.ascua', 0.25], grupos: [], calcos: ['veta', 'polvo'], pared: ['cadenas_abismo', 'rostro', 'cadenas_abismo'] },
    salas: {
      'Sala del Umbral': { suelo: ['puertas.obsidiana', 'puertas.basalto', 0.4], grupos: ['pilonos', 'mojones', 'gargola'], pared: ['cadenas_abismo'], calcos: ['veta'] },
      'Puente de Obsidiana': { suelo: ['puertas.basalto', 'puertas.ascua', 0.35], tira: { suelo: 'puertas.obsidiana', ancho: 3 }, grupos: ['mojones', 'obsidianas', 'mirador'], pared: ['rostro'], calcos: ['veta', 'veta'] },
      'Pozo de Brasas': { suelo: ['puertas.ascua', 'puertas.basalto', 0.4], grupos: ['pozo_brasa', 'hierros', 'obsidianas', 'fumarola'], pared: ['rostro', 'cadenas_abismo'], calcos: ['veta'] },
      'Fragua del Abismo': { suelo: ['puertas.basalto', 'puertas.ascua', 0.25], grupos: ['fragua', 'armeria', 'hierros', 'cajas_barril'], pared: ['cadenas_abismo', 'rostro'], calcos: ['hollin', 'veta'] },
      'Galería de Azufre': { suelo: ['puertas.azufre', 'puertas.basalto', 0.4], grupos: ['cristales', 'cristal', 'fumarolas', 'cristal'], calcos: ['azufre', 'azufre'] },
      'Paso de las Cadenas': { suelo: ['puertas.basalto', 'trono.hierro', 0.25], grupos: ['mojones', 'perrera', 'jaula', 'gargola'], pared: ['cadenas_abismo', 'cadenas_abismo', 'cadenas_abismo'], calcos: ['cadenas_suelo'] },
      'Mirador de Lava': { suelo: ['puertas.obsidiana', 'puertas.ascua', 0.25], grupos: ['mirador', 'gargolas', 'cristal'], pared: ['rostro', 'rostro'], calcos: ['veta'] },
      'La Gran Fragua': { suelo: ['puertas.ascua', 'puertas.obsidiana', 0.5], grupos: ['fragua', 'pilonos', 'hierros', 'obsidianas', 'mojones'], pared: ['rostro', 'cadenas_abismo', 'rostro'], calcos: ['veta', 'hollin'] },
    },
    relleno: ['obsidianas', 'cristal', 'gargola', 'perrera', 'hierros', 'pilono', 'mojones', 'calaveras', 'mirador', 'cristales'],
  },
  rios: {
    idea: 'Islas de ceniza en medio de un mar de lava que lo ilumina todo desde abajo.',
    historia: 'Hubo un pueblo a la orilla. Quedan cuatro muros ardiendo, un bosque de carbón y la barca del último que intentó cruzar.',
    muro: 'orilla', ambiente: [0.42, 0.26, 0.19], antorcha: [1, 0.62, 0.26], motas: { color: 'rgba(210,200,190,0.7)', n: 12, sube: false },
    fuera: { suelo: 'fuera.lava', z: 11, brillo: 0.85, props: ['estalagmita', 'costillas', 'columna_ruina', 'estalagmita'], cada: 0.05 }, pilar: ['arbol_quemado', 'estalagmita', 'estalagmita'],
    pasillo: { suelo: ['rios.roca', 'rios.costra', 0.35], grupos: [], calcos: ['charco_lava', 'azufre'], pared: ['lavafall'] },
    salas: {
      'Sala del Umbral': { suelo: ['rios.ceniza', 'rios.roca', 0.35], grupos: ['bosque_quemado', 'duna', 'picos'], pared: ['lavafall'], calcos: ['charco_lava'] },
      'Lago de Lava': { suelo: ['rios.costra', 'rios.roca', 0.45], grupos: ['varada', 'lengua', 'lengua', 'picos'], pared: ['lavafall', 'lavafall'], calcos: ['charco_lava', 'charco_lava'] },
      'Isla de Ceniza': { suelo: ['rios.ceniza'], grupos: ['duna', 'bosque_quemado', 'bestia', 'duna'], calcos: ['huellas', 'azufre'] },
      'Cámara del Tormento': { suelo: ['rios.roca', 'rios.costra', 0.2], grupos: ['tormento', 'hierros', 'rueda', 'jaula'], pared: ['cadenas_abismo', 'lavafall'], calcos: ['mancha_sangre'] },
      'Pozo de Azufre': { suelo: ['puertas.azufre', 'rios.ceniza', 0.45], grupos: ['fumarolas', 'fumarola', 'cristal', 'picos'], calcos: ['azufre', 'azufre'] },
      'Ruinas Ardientes': { suelo: ['rios.ceniza', 'castillo.hollin', 0.4], grupos: ['ruina', 'derrumbe', 'ruina', 'ultimo_viaje', 'pozo'], calcos: ['hollin', 'polvo'] },
      'Orilla Negra': { suelo: ['rios.roca', 'rios.ceniza', 0.4], grupos: ['varada', 'bestia_muro', 'arbol_quemado', 'picos'], pared: ['lavafall'], calcos: ['charco_lava'] },
      'Cubil de Azufre': { suelo: ['puertas.azufre', 'rios.costra', 0.4], grupos: ['bestia', 'fumarolas', 'cristales', 'calaveras', 'bestia_muro'], pared: ['lavafall'], calcos: ['azufre', 'charco_lava'] },
    },
    relleno: ['duna', 'arbol_quemado', 'picos', 'fumarola', 'ruina', 'lengua', 'bestia_muro', 'rueda', 'picos', 'calaveras'],
  },
  trono: {
    idea: 'Un palacio de piedra negra sujeto por cadenas colosales sobre la nada, con todo mirando al trono.',
    historia: 'Cada rey que bajó a por el Trono dejó su corona en el suelo. Sus almas siguen en las jaulas y su yelmo, en la pica.',
    muro: 'cadenas', ambiente: [0.27, 0.19, 0.34], antorcha: [1, 0.46, 0.38], motas: { color: 'rgba(230,60,80,0.7)', n: 8, sube: true },
    fuera: { suelo: 'fuera.abismo', z: 20, brillo: 0.3, falda: '#191322', props: ['cadena_gigante'], cada: 0.07 }, pilar: ['cadena_gigante', 'columna_negra', 'columna_negra'],
    pasillo: { suelo: ['trono.losa', 'trono.hierro', 0.2], tira: { alfombra: 'negra', ancho: 1 }, grupos: [], calcos: ['fisura', 'cadenas_suelo'], pared: ['cadenas_cruz', 'almas_muro', 'ojo_muro'] },
    salas: {
      'Sala del Umbral': { suelo: ['trono.losa'], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['colosales', 'pendones', 'ojo'], pared: ['cadenas_cruz'], calcos: ['fisura'] },
      'Sala de las Cadenas': { suelo: ['trono.hierro', 'trono.losa', 0.35], grupos: ['colosales', 'coloso', 'anillas', 'colosal'], pared: ['cadenas_cruz', 'cadenas_cruz'], calcos: ['cadenas_suelo', 'fisura'] },
      'Puente sobre el Vacío': { suelo: ['trono.losa', 'trono.hierro', 0.15], tira: { suelo: 'trono.hierro', ancho: 3 }, grupos: ['colosales', 'pendones', 'puas'], pared: ['ojo_muro'], calcos: ['fisura', 'fisura'] },
      'Cámara del Tormento': { suelo: ['trono.ascua', 'trono.losa', 0.4], grupos: ['ganchos', 'rueda', 'ojos', 'tortura', 'puas'], pared: ['almas_muro', 'cadenas_cruz'], calcos: ['mancha_sangre', 'arrastre'] },
      'Forja de Grilletes': { suelo: ['trono.hierro', 'puertas.ascua', 0.3], grupos: ['fragua', 'anillas', 'armeria', 'hierros'], pared: ['cadenas_cruz', 'cadenas_abismo'], calcos: ['cadenas_suelo', 'cadenas_suelo'] },
      'Antesala del Trono': { suelo: ['trono.losa', 'trono.ascua', 0.2], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['picas', 'coronas', 'pendones', 'ojos', 'ultimo_viaje'], pared: ['ojo_muro'], calcos: ['mancha_sangre'] },
      'Galería de los Condenados': { suelo: ['trono.losa', 'trono.hierro', 0.2], grupos: ['almas', 'almas', 'picas', 'coloso'], pared: ['almas_muro', 'almas_muro', 'almas_muro'], calcos: ['fisura'] },
      'Trono de las Cadenas': { suelo: ['trono.ascua', 'trono.losa', 0.5], tira: { alfombra: 'negra', ancho: 2 }, grupos: ['trono_negro', 'ojos', 'colosales', 'coronas', 'sello'], pared: ['ojo_muro', 'cadenas_cruz'], calcos: ['fisura', 'mancha_sangre'] },
    },
    relleno: ['pica', 'ojo', 'puas', 'anillas', 'coronas', 'colosal', 'almas', 'pica', 'pendones', 'coloso'],
  },
};
/** Los ocho claros del tutorial (core/data/tutorial.ts). Los objetos solo van pegados a los muros: el camino y los sitios del guion quedan libres. */
export const TUTORIAL: Record<string, Escena> = {
  'Camino Embarrado': { suelo: ['afueras.barro', 'afueras.hierba', 0.3], tira: { suelo: 'afueras.camino', ancho: 1 }, grupos: ['carro_roto', 'arbol_solo'], calcos: ['huellas'] },
  Empalizada: { muro: 'empalizada', suelo: ['afueras.barro', 'afueras.hierba', 0.45], grupos: ['estandarte_bandido', 'cajas_barril'], calcos: ['huellas'] },
  Cobertizo: { muro: 'hollin', suelo: ['afueras.quemado', 'afueras.barro', 0.25], grupos: ['apuntalado', 'derrumbe'], calcos: ['hollin'] },
  Hoguera: { muro: 'empalizada', suelo: ['afueras.barro', 'afueras.hierba', 0.35], grupos: ['hoguera_muro', 'tocon_hacha'], calcos: ['huellas'] },
  'Puerta Rota': { muro: 'muralla', suelo: ['afueras.losa', 'afueras.hierba', 0.25], grupos: ['derrumbe_g', 'estandarte_uno'], pared: ['escudo'], calcos: ['musgo'] },
  Patio: { muro: 'muralla', suelo: ['afueras.losa', 'afueras.camino', 0.3], grupos: ['armeria', 'sacos'], pared: ['escudo'], calcos: ['mancha_sangre'] },
  'Brecha de la Muralla': { muro: 'muralla', suelo: ['afueras.hierba', 'afueras.losa', 0.4], grupos: ['derrumbe_g', 'derrumbe'], calcos: ['polvo', 'arrastre'] },
};
/** Salas secretas y cerradas con llave (config/exploration.ts → SPECIAL_ROOMS). */
export const ESPECIALES: Record<string, Omit<Escena, 'suelo'> & { suelo?: Escena['suelo'] }> = {
  'Alijo del contrabandista': { grupos: ['cajas_barril', 'sacos', 'descanso'], pared: ['alacena'] }, 'Armería del portero': { grupos: ['armeria', 'maniquies'], pared: ['escudo'] },
  'Osario del cartógrafo': { grupos: ['archivo', 'velas_solas', 'esqueleto_solo'], pared: ['nichos'] }, 'Cámara del juramento roto': { grupos: ['altar_abad', 'espejo', 'pedestal'], pared: ['placa'] },
  'Archivo de las cenizas': { grupos: ['biblioteca', 'velas_negras'], pared: ['nicho_brasa'] }, 'Depósito de vidrio negro': { grupos: ['obsidianas', 'cristales'], pared: ['cadenas_abismo'] },
};
/** La salida es igual en las diez subzonas: círculo, piedras rúnicas y velas violetas (diorama de la portada). */
/** Qué se dibuja en un pilar: depende del muro de su sala. */
export const pilarDe = (z: Zona, sala: string | undefined, azar: number) => { const L = z.pilarSegun?.[(sala && z.salas[sala]?.muro) || ''] ?? z.pilar; return L[Math.floor(azar * L.length)]; };
export const SALA_SALIDA = 'Puerta de Ceniza';
