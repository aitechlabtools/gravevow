import { describe, expect, it } from 'vitest';
import { INTRO, INTRO_LINE } from '../src/core/intro';
import type { VendorId } from '../src/core/data/vendors';

describe('presentaciones de mercaderes', () => {
  it('todos los que te presentan tienen su frase, corta para que quepa en el móvil', () => {
    for (const v of Object.keys(INTRO) as VendorId[]) {
      expect(INTRO_LINE[v], v).toBeTruthy();
      expect(INTRO_LINE[v]!.length, v).toBeLessThanOrEqual(135);
    }
  });
});
