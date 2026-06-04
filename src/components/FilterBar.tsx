import { Search, X } from 'lucide-react';
import { useAllocationStore } from '../store/allocationStore';
import { cn } from '../lib/utils';

const TYPE_OPTIONS = ['ALL', 'EMERGENCY', 'OVERDUE', 'DAILY'];
const STATUS_OPTIONS = ['ALL', 'FULL', 'PARTIAL', 'PENDING'];

export function FilterBar() {
  const filters = useAllocationStore((s) => s.filters);
  const setFilter = useAllocationStore((s) => s.setFilter);
  const filteredCount = useAllocationStore((s) => s.getFilteredRows().length);
  const totalCount = useAllocationStore((s) => s.rows.length);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <div className="relative flex-1 min-w-48">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Search order, customer, item, warehouse…"
          value={filters.search}
          onChange={(e) => setFilter({ search: e.target.value })}
          className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
        />
        {filters.search && (
          <button
            onClick={() => setFilter({ search: '' })}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Type filter */}
      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
        {TYPE_OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => setFilter({ typeFilter: opt })}
            className={cn(
              'px-3 py-1 text-xs font-medium rounded-md transition-colors',
              filters.typeFilter === opt
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {opt === 'ALL' ? 'All Types' : opt}
          </button>
        ))}
      </div>

      {/* Status filter */}
      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => setFilter({ statusFilter: opt })}
            className={cn(
              'px-3 py-1 text-xs font-medium rounded-md transition-colors',
              filters.statusFilter === opt
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {opt === 'ALL' ? 'All Status' : opt}
          </button>
        ))}
      </div>

      {/* Result count */}
      <span className="text-xs text-slate-400 whitespace-nowrap">
        {filteredCount.toLocaleString()} / {totalCount.toLocaleString()} orders
      </span>
    </div>
  );
}
