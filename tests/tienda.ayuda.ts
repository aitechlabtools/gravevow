import { shopStock, SHOP_REFRESH_RUNS } from '../src/core/shopRotation';
import type { VendorId } from '../src/core/data/vendors';
import type { Profile } from '../src/core/types';

/** El mismo perfil, en la primera tanda en la que ese mercader vende el objeto (si nunca lo vende, tal cual). */
export function onSale(p: Profile, itemId: string, v: VendorId): Profile {
  for (let e = 0; e < 40; e++) { const q = { ...p, questRuns: e * SHOP_REFRESH_RUNS, shop: undefined }; if (shopStock(q, v).includes(itemId)) return q; }
  return p;
}
