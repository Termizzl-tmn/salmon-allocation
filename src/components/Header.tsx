import { Fish, RefreshCw, Zap } from 'lucide-react';
import { useAllocationStore } from '../store/allocationStore';
import { cn } from '../lib/utils';

export function Header() {
  const runAutoAssign = useAllocationStore((s) => s.runAutoAssign);
  const isAutoAssigning = useAllocationStore((s) => s.isAutoAssigning);

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-linear-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-sm">
          <Fish className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 leading-tight">
            Salmon Allocation
          </h1>
          <p className="text-xs text-slate-400">
            Supply chain order fulfillment
          </p>
        </div>
      </div>

      <button
        onClick={runAutoAssign}
        disabled={isAutoAssigning}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
          'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-sm',
          'disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100'
        )}
      >
        {isAutoAssigning ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Zap className="w-4 h-4" />
        )}
        {isAutoAssigning ? 'Assigning…' : 'Auto Assign'}
      </button>
    </header>
  );
}
