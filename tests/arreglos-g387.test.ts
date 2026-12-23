import { describe, expect, it } from 'vitest';
import { abandonInterruptedExpedition, startExpedition, tutorialPending } from '../src/core/expedition';
import { createProfile } from '../src/core/profile';

describe('tutorial a medias', () => {
  const nuevo = () => createProfile('Sim', 'warrior', { cloak: 0, skin: 0 });
  it('cerrarlo sin acabar no cuenta como bajada y se vuelve a ofrecer', () => {
    const p = startExpedition(nuevo(), 0).profile;
    expect(tutorialPending(p)).toBe(false);
    expect(tutorialPending(abandonInterruptedExpedition(p))).toBe(true);
  });
  it('con el tutorial hecho, una bajada interrumpida sí cuenta', () => {
    const p = startExpedition({ ...nuevo(), tutorialDone: true }, 0).profile;
    const q = abandonInterruptedExpedition(p);
    expect(q.stats.expeditions).toBe(1);
    expect(tutorialPending(q)).toBe(false);
  });
});
