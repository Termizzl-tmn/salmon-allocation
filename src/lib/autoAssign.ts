import type { Order, OrderType, CustomerCredit, AllocationRow, StockEntry } from '../types';
import { INITIAL_STOCK } from '../data/mockData';
import { bankersRound } from './utils';
import {
  calcPricePerUnit,
  resolveBestSource,
  buildStockMap,
  makeStockKey,
} from './priceEngine';

// Priority: EMERGENCY=0, OVERDUE=1, DAILY=2 (lower = higher priority)
const TYPE_PRIORITY: Record<OrderType, number> = {
  EMERGENCY: 0,
  OVERDUE: 1,
  DAILY: 2,
};

/**
 * Sort orders by: type priority asc, then createDate asc (FIFO).
 * O(n log n).
 */
export function sortOrdersByPriority(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    const tp = TYPE_PRIORITY[a.type] - TYPE_PRIORITY[b.type];
    if (tp !== 0) return tp;
    return a.createDate.getTime() - b.createDate.getTime();
  });
}

/**
 * Run the auto-assignment algorithm.
 *
 * Steps:
 * 1. Sort sub-orders by priority (EMERGENCY > OVERDUE > DAILY), then FIFO.
 * 2. For each sub-order:
 *    a. Resolve actual warehouse/supplier (handle WH-000 / SP-000).
 *    b. Check stock availability at that source.
 *    c. Check customer credit limit.
 *    d. Allocate min(requested, available_stock, credit_room).
 *    e. Deduct stock and update customer credit usage.
 * 3. Apply Banker's Rounding to all quantity/value figures.
 *
 * Returns AllocationRow[] in original order (not sorted).
 */
export function autoAssign(
  orders: Order[],
  customerCredits: CustomerCredit[],
  stockEntries: StockEntry[] = INITIAL_STOCK
): AllocationRow[] {
  // Build mutable working copies
  const stockMap = buildStockMap(stockEntries);
  const creditMap = new Map<string, CustomerCredit>(
    customerCredits.map((c) => [c.customerId, { ...c }])
  );

  // Sort for priority processing
  const sorted = sortOrdersByPriority(orders);

  // Process in priority order — build a map of subOrderId → allocatedQty + resolved source
  const resultMap = new Map<
    string,
    { allocatedQty: number; resolvedWarehouseId: string; resolvedSupplierId: string }
  >();

  for (const order of sorted) {
    const isAnyWH = order.warehouseId === 'WH-000';
    const isAnySP = order.supplierId === 'SP-000';

    // Resolve best source
    const source = resolveBestSource(
      order.itemId,
      isAnyWH ? null : order.warehouseId,
      isAnySP ? null : order.supplierId,
      stockMap
    );

    if (!source) {
      // No stock available anywhere for this item
      resultMap.set(order.subOrderId, {
        allocatedQty: 0,
        resolvedWarehouseId: order.warehouseId,
        resolvedSupplierId: order.supplierId,
      });
      continue;
    }

    const { warehouseId: resolvedWH, supplierId: resolvedSP } = source;
    const stockKey = makeStockKey(resolvedWH, resolvedSP, order.itemId);
    const availableStock = stockMap.get(stockKey) ?? 0;

    // Credit check
    const credit = creditMap.get(order.customerId);
    const pricePerUnit = calcPricePerUnit(order.itemId, resolvedSP, order.type);
    let creditRoom = Infinity;
    if (credit) {
      const remaining = credit.creditLimit - credit.usedCredit;
      creditRoom = pricePerUnit > 0 ? remaining / pricePerUnit : Infinity;
    }

    // Allocate
    const canAllocate = Math.min(order.requestedQty, availableStock, Math.max(0, creditRoom));
    const allocatedQty = bankersRound(canAllocate, 2);

    // Deduct stock
    const newStock = bankersRound((stockMap.get(stockKey) ?? 0) - allocatedQty, 2);
    stockMap.set(stockKey, Math.max(0, newStock));

    // Update credit usage
    if (credit) {
      credit.usedCredit = bankersRound(credit.usedCredit + allocatedQty * pricePerUnit, 2);
    }

    resultMap.set(order.subOrderId, {
      allocatedQty,
      resolvedWarehouseId: resolvedWH,
      resolvedSupplierId: resolvedSP,
    });
  }

  // Build AllocationRow[] preserving original order
  return orders.map((order): AllocationRow => {
    const result = resultMap.get(order.subOrderId);
    const resolvedWH = result?.resolvedWarehouseId ?? order.warehouseId;
    const resolvedSP = result?.resolvedSupplierId ?? order.supplierId;
    const allocatedQty = result?.allocatedQty ?? 0;
    const pricePerUnit = calcPricePerUnit(order.itemId, resolvedSP, order.type);
    const totalValue = bankersRound(allocatedQty * pricePerUnit, 2);

    let status: AllocationRow['status'] = 'PENDING';
    if (allocatedQty >= order.requestedQty) status = 'FULL';
    else if (allocatedQty > 0) status = 'PARTIAL';

    return {
      ...order,
      allocatedQty,
      resolvedWarehouseId: resolvedWH,
      resolvedSupplierId: resolvedSP,
      pricePerUnit,
      totalValue,
      status,
      validationError: null,
    };
  });
}

/**
 * Recompute a single row's derived fields after manual edit.
 * Does NOT mutate global stock — caller is responsible for that.
 */
export function recomputeRow(
  row: AllocationRow,
  newAllocatedQty: number
): AllocationRow {
  const pricePerUnit = calcPricePerUnit(row.itemId, row.resolvedSupplierId, row.type);
  const allocatedQty = bankersRound(newAllocatedQty, 2);
  const totalValue = bankersRound(allocatedQty * pricePerUnit, 2);

  let status: AllocationRow['status'] = 'PENDING';
  if (allocatedQty >= row.requestedQty) status = 'FULL';
  else if (allocatedQty > 0) status = 'PARTIAL';

  return { ...row, allocatedQty, pricePerUnit, totalValue, status };
}
