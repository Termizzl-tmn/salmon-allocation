import { AlertTriangle, X } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAllocationStore } from '../store/allocationStore';
import { formatCurrency } from '../lib/utils';

export function CreditWarningBanner() {
  const [dismissed, setDismissed] = useState(false);
  const customerCredits = useAllocationStore((s) => s.customerCredits);

  const warnings = useMemo(() => {
    const result: Array<{ id: string; pct: number; used: number; limit: number }> = [];
    for (const [id, c] of customerCredits.entries()) {
      const pct = c.creditLimit > 0 ? (c.usedCredit / c.creditLimit) * 100 : 0;
      if (pct >= 80) {
        result.push({ id, pct, used: c.usedCredit, limit: c.creditLimit });
      }
    }
    return result.sort((a, b) => b.pct - a.pct).slice(0, 5);
  }, [customerCredits]);

  if (dismissed || warnings.length === 0) return null;

  const overLimit = warnings.filter((w) => w.pct >= 100);
  const nearLimit = warnings.filter((w) => w.pct >= 80 && w.pct < 100);

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-3">
      <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-amber-800">
          Credit Limit Alerts
          {overLimit.length > 0 && (
            <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">
              {overLimit.length} over limit
            </span>
          )}
          {nearLimit.length > 0 && (
            <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
              {nearLimit.length} near limit
            </span>
          )}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {warnings.map((w) => (
            <span
              key={w.id}
              className={`text-xs px-2 py-0.5 rounded-full border font-mono
                ${w.pct >= 100
                  ? 'bg-red-100 border-red-200 text-red-700'
                  : 'bg-amber-100 border-amber-200 text-amber-700'
                }`}
            >
              {w.id} — {w.pct.toFixed(0)}% ({formatCurrency(w.used)} / {formatCurrency(w.limit)})
            </span>
          ))}
          {warnings.length >= 5 && (
            <span className="text-xs text-amber-600">…and more</span>
          )}
        </div>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="text-amber-400 hover:text-amber-600 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
