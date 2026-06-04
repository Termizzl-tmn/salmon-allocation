import { useAllocationStore } from '../store/allocationStore';
import { formatNumber } from '../lib/utils';

export function StockPanel() {
  const getStockSummary = useAllocationStore((s) => s.getStockSummary);
  const rows = useAllocationStore((s) => s.rows);
  const summary = getStockSummary();

  const usedPct = summary.totalStock > 0
    ? (summary.totalAllocated / summary.totalStock) * 100
    : 0;

  const fullyAllocated = rows.filter((r) => r.status === 'FULL').length;
  const partial = rows.filter((r) => r.status === 'PARTIAL').length;
  const pending = rows.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
        Stock Summary
      </h2>

      <div className="space-y-3">
        {/* Stock bar */}
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Allocated</span>
            <span>
              {formatNumber(summary.totalAllocated, 0)} / {formatNumber(summary.totalStock, 0)} units
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(usedPct, 100)}%`,
                background: usedPct > 90 ? '#ef4444' : usedPct > 70 ? '#f59e0b' : '#10b981',
              }}
            />
          </div>
          <div className="flex justify-between text-xs mt-1">
            <span className="text-emerald-600 font-medium">{usedPct.toFixed(1)}% used</span>
            <span className="text-slate-400">{formatNumber(summary.remaining, 0)} remaining</span>
          </div>
        </div>

        {/* Order status breakdown */}
        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100">
          <div className="text-center">
            <div className="text-lg font-bold text-emerald-600">{fullyAllocated.toLocaleString()}</div>
            <div className="text-xs text-slate-500">Full</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-amber-500">{partial.toLocaleString()}</div>
            <div className="text-xs text-slate-500">Partial</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-slate-400">{pending.toLocaleString()}</div>
            <div className="text-xs text-slate-500">Pending</div>
          </div>
        </div>
      </div>
    </div>
  );
}
