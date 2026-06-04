import type { OrderType, StockEntry } from '../types';
import { PRICE_TABLE, TYPE_MULTIPLIERS } from '../data/mockData';
import { bankersRound } from './utils';

/**
 * Look up the base price for (itemId, supplierId).
 * Returns null if no entry exists.
 */
export function getBasePrice(itemId: string, supplierId: string): number | null {
  const entry = PRICE_TABLE.find(
    (p) => p.itemId === itemId && p.supplierId === supplierId
  );
  return entry ? entry.basePrice : null;
}

/**
 * Compute the effective price per unit for a sub-order.
 * - Looks up (itemId, supplierId) in the price table.
 * - Applies the type multiplier (EMERGENCY=135%, OVERDUE=100%, DAILY=80%).
 * - If supplierId is SP-000, use the resolved supplier id.
 */
export function calcPricePerUnit(
  itemId: string,
  supplierId: string,
  orderType: OrderType
): number {
  const base = getBasePrice(itemId, supplierId);
  if (base === null) return 0;
  const multiplier = TYPE_MULTIPLIERS[orderType];
  return bankersRound(base * multiplier, 2);
}

/**
 * Given a list of available stock entries filtered by itemId,
 * return the best (warehouseId, supplierId) pair — i.e. highest stock.
 * Used for WH-000 / SP-000 resolution.
 */
export function resolveBestSource(
  itemId: string,
  preferredWarehouseId: string | null,
  preferredSupplierId: string | null,
  stockMap: Map<string, number>
): { warehouseId: string; supplierId: string } | null {
  let best: { warehouseId: string; supplierId: string } | null = null;
  let bestStock = -1;

  for (const [key, stock] of stockMap.entries()) {
    const [wh, sp, item] = key.split('|');
    if (item !== itemId) continue;
    if (stock <= 0) continue;

    // If we have a preference (not wildcard), filter to it
    if (preferredWarehouseId && preferredWarehouseId !== 'WH-000' && wh !== preferredWarehouseId) continue;
    if (preferredSupplierId && preferredSupplierId !== 'SP-000' && sp !== preferredSupplierId) continue;

    if (stock > bestStock) {
      bestStock = stock;
      best = { warehouseId: wh, supplierId: sp };
    }
  }

  return best;
}

export function makeStockKey(warehouseId: string, supplierId: string, itemId: string): string {
  return `${warehouseId}|${supplierId}|${itemId}`;
}

export function buildStockMap(entries: StockEntry[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of entries) {
    map.set(makeStockKey(e.warehouseId, e.supplierId, e.itemId), e.stock);
  }
  return map;
}
