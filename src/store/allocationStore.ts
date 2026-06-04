import { enableMapSet } from 'immer';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

enableMapSet();
import type { AllocationRow, CustomerCredit, StockSummary } from '../types';
import { generateOrders, getInitialCustomerCredits, INITIAL_STOCK } from '../data/mockData';
import { autoAssign, recomputeRow } from '../lib/autoAssign';
import { buildStockMap, makeStockKey } from '../lib/priceEngine';
import { bankersRound } from '../lib/utils';

export type FilterState = {
  search: string;
  typeFilter: string;
  statusFilter: string;
};

interface AllocationState {
  rows: AllocationRow[];
  customerCredits: Map<string, CustomerCredit>;
  stockMap: Map<string, number>;
  filters: FilterState;
  isAutoAssigning: boolean;

  // Actions
  initialize: () => void;
  runAutoAssign: () => void;
  updateAllocation: (subOrderId: string, newQty: number) => void;
  setFilter: (patch: Partial<FilterState>) => void;

  // Derived (computed on access)
  getStockSummary: () => StockSummary;
  getFilteredRows: () => AllocationRow[];
  getCreditStatus: (customerId: string) => { used: number; limit: number; pct: number };
}

export const useAllocationStore = create<AllocationState>()(
  immer((set, get) => ({
    rows: [],
    customerCredits: new Map(),
    stockMap: new Map(),
    filters: { search: '', typeFilter: 'ALL', statusFilter: 'ALL' },
    isAutoAssigning: false,

    initialize: () => {
      const orders = generateOrders(5200);
      const credits = getInitialCustomerCredits();
      const creditMap = new Map(credits.map((c) => [c.customerId, { ...c }]));
      const stockMap = buildStockMap(INITIAL_STOCK);

      // Run auto-assign on init
      const rows = autoAssign(orders, credits, INITIAL_STOCK);

      // Recompute credit usage from allocated rows
      for (const row of rows) {
        const c = creditMap.get(row.customerId);
        if (c) {
          c.usedCredit = bankersRound(c.usedCredit + row.allocatedQty * row.pricePerUnit, 2);
        }
      }

      // Recompute stock map from allocated rows
      for (const row of rows) {
        const key = makeStockKey(row.resolvedWarehouseId, row.resolvedSupplierId, row.itemId);
        const current = stockMap.get(key) ?? 0;
        stockMap.set(key, Math.max(0, bankersRound(current - row.allocatedQty, 2)));
      }

      set((state) => {
        state.rows = rows;
        state.customerCredits = creditMap;
        state.stockMap = stockMap;
      });
    },

    runAutoAssign: () => {
      set((state) => { state.isAutoAssigning = true; });

      // Use setTimeout to yield to UI before heavy computation
      setTimeout(() => {
        const orders = get().rows.map((r) => ({
          orderId: r.orderId,
          subOrderId: r.subOrderId,
          itemId: r.itemId,
          warehouseId: r.warehouseId,
          supplierId: r.supplierId,
          requestedQty: r.requestedQty,
          allocatedQty: 0,
          type: r.type,
          createDate: r.createDate,
          customerId: r.customerId,
          remark: r.remark,
        }));
        const credits = getInitialCustomerCredits();
        const newRows = autoAssign(orders, credits, INITIAL_STOCK);

        const creditMap = new Map(credits.map((c) => [c.customerId, { ...c }]));
        for (const row of newRows) {
          const c = creditMap.get(row.customerId);
          if (c) {
            c.usedCredit = bankersRound(c.usedCredit + row.allocatedQty * row.pricePerUnit, 2);
          }
        }

        const stockMap = buildStockMap(INITIAL_STOCK);
        for (const row of newRows) {
          const key = makeStockKey(row.resolvedWarehouseId, row.resolvedSupplierId, row.itemId);
          const current = stockMap.get(key) ?? 0;
          stockMap.set(key, Math.max(0, bankersRound(current - row.allocatedQty, 2)));
        }

        set((state) => {
          state.rows = newRows;
          state.customerCredits = creditMap;
          state.stockMap = stockMap;
          state.isAutoAssigning = false;
        });
      }, 0);
    },

    updateAllocation: (subOrderId: string, newQty: number) => {
      set((state) => {
        const idx = state.rows.findIndex((r) => r.subOrderId === subOrderId);
        if (idx === -1) return;

        const row = state.rows[idx];
        const oldQty = row.allocatedQty;
        const delta = newQty - oldQty;

        // Validate stock
        const stockKey = makeStockKey(row.resolvedWarehouseId, row.resolvedSupplierId, row.itemId);
        const availableStock = state.stockMap.get(stockKey) ?? 0;
        const totalStockForRow = bankersRound(availableStock + oldQty, 2); // restore old first

        // Validate credit
        const credit = state.customerCredits.get(row.customerId);
        const creditRoom = credit
          ? bankersRound(credit.creditLimit - credit.usedCredit + oldQty * row.pricePerUnit, 2)
          : Infinity;
        const maxByCredit = row.pricePerUnit > 0 ? bankersRound(creditRoom / row.pricePerUnit, 2) : Infinity;

        let validationError: string | null = null;
        if (newQty < 0) {
          validationError = 'Quantity cannot be negative';
        } else if (newQty > row.requestedQty) {
          validationError = `Cannot exceed requested qty (${row.requestedQty})`;
        } else if (newQty > totalStockForRow) {
          validationError = `Insufficient stock (max ${bankersRound(totalStockForRow, 2)})`;
        } else if (newQty > maxByCredit) {
          validationError = `Exceeds credit limit (max ${bankersRound(maxByCredit, 2)} units)`;
        }

        const updated = recomputeRow(row, newQty);
        updated.validationError = validationError;
        state.rows[idx] = updated;

        if (!validationError) {
          // Update stock map
          const newStock = bankersRound((state.stockMap.get(stockKey) ?? 0) - delta, 2);
          state.stockMap.set(stockKey, Math.max(0, newStock));

          // Update credit
          if (credit) {
            credit.usedCredit = bankersRound(credit.usedCredit + delta * row.pricePerUnit, 2);
          }
        }
      });
    },

    setFilter: (patch) => {
      set((state) => {
        state.filters = { ...state.filters, ...patch };
      });
    },

    getStockSummary: () => {
      const totalStock = INITIAL_STOCK.reduce((sum, e) => sum + e.stock, 0);
      const totalAllocated = get().rows.reduce((sum, r) => sum + r.allocatedQty, 0);
      return {
        totalStock,
        totalAllocated: bankersRound(totalAllocated, 2),
        remaining: bankersRound(totalStock - totalAllocated, 2),
      };
    },

    getFilteredRows: () => {
      const { rows, filters } = get();
      const search = filters.search.toLowerCase().trim();
      return rows.filter((r) => {
        if (filters.typeFilter !== 'ALL' && r.type !== filters.typeFilter) return false;
        if (filters.statusFilter !== 'ALL' && r.status !== filters.statusFilter) return false;
        if (search) {
          return (
            r.orderId.toLowerCase().includes(search) ||
            r.subOrderId.toLowerCase().includes(search) ||
            r.customerId.toLowerCase().includes(search) ||
            r.itemId.toLowerCase().includes(search) ||
            r.warehouseId.toLowerCase().includes(search) ||
            r.supplierId.toLowerCase().includes(search)
          );
        }
        return true;
      });
    },

    getCreditStatus: (customerId: string) => {
      const credit = get().customerCredits.get(customerId);
      if (!credit) return { used: 0, limit: 0, pct: 0 };
      const pct = credit.creditLimit > 0 ? (credit.usedCredit / credit.creditLimit) * 100 : 0;
      return { used: credit.usedCredit, limit: credit.creditLimit, pct };
    },
  }))
);
