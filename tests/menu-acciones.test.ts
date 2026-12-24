import { describe, expect, it } from 'vitest';
import { nearOptions, nextInChain, type NearOption } from '../src/core/interactions';

/** BUG-05: menú de acciones con varias cosas cerca. */
const o = (label: string, dist: number, more: Partial<NearOption> = {}): NearOption => ({ label, dist, verb: label.split(':')[0], name: label.split(': ')[1] ?? '', icon: 'door', run: () => usado.push(dist), ...more });
let usado: number[] = [];
const textos = (l: NearOption[]) => nearOptions(l).map((x) => x.label);

describe('menú de acciones', () => {
  it('dos cuervos juntos: una línea con la cuenta, y se empieza por el más cercano', () => {
    const r = nearOptions([o('Desollar: Cuervo', 1.1, { once: true }), o('Desollar: Cuervo', 0.4, { once: true })]);
    expect(r.map((x) => x.label)).toEqual(['Desollar: Cuervo (2)']);
    usado = []; r[0].run(); expect(usado).toEqual([0.4]);
  });
  it('lo que no se puede hacer no estorba para abrir un cofre', () => {
    expect(textos([o('Cuervo · Necesitas Desuello 3', 0.2, { blocked: true, once: true }), o('Abrir: Cofre', 1)])).toEqual(['Abrir: Cofre']);
  });
  it('si no hay nada más, dice qué falta (una vez), aunque te acompañe un aliado', () => {
    const falta = o('Cuervo · Necesitas un cuchillo de desollar', 0.5, { blocked: true, once: true });
    expect(textos([falta, { ...falta, dist: 0.9 }])).toEqual([falta.label]);
    expect(textos([falta, o('Hablar con tu aliado Bram', 1, { always: true })])).toEqual([falta.label, 'Hablar con tu aliado Bram']);
  });
  it('dos sacos iguales siguen siendo dos líneas, y distintas', () => {
    const r = textos([o('Registrar: Saco', 1), o('Registrar: Saco', 0.3), o('Registrar: Saco', 1.05)]);
    expect(r).toEqual(['Registrar: Saco · el más cercano', 'Registrar: Saco · otro', 'Registrar: Saco · otro (3)']);
  });
  it('la tanda sigue con el más cercano que queda y se para si algo no salió', () => {
    const a = o('Cortar: Seta', 0.9, { once: true }), b = o('Cortar: Seta', 0.3, { once: true });
    expect(nearOptions([a, b])[0]).toMatchObject({ n: 2, key: 'Cortar: Seta', verb: 'Cortar' });
    expect(nextInChain([a], 'Cortar: Seta', 2)).toBe(a);       // queda una menos: sigue
    expect(nextInChain([a, b], 'Cortar: Seta', 2)).toBeNull(); // siguen las dos (mochila llena, hoz rota…): se para
    expect(nextInChain([{ ...a, blocked: true }], 'Cortar: Seta', 2)).toBeNull();
    expect(nextInChain([], 'Cortar: Seta', 2)).toBeNull();
  });
  it('una puerta sin su llave se ve siempre, y no esconde lo demás', () => {
    expect(textos([o('Cerrada: necesitas una llave', 1, { blocked: true, always: true }), o('Liberar: Tobías', 0.5)])).toEqual(['Liberar: Tobías', 'Cerrada: necesitas una llave']);
  });
});
