import { useState, useCallback, useRef, useEffect } from 'react';
import { useAllocationStore } from '../../store/allocationStore';
import type { AllocationRow } from '../../types';
import { cn } from '../../lib/utils';

interface AllocationInputProps {
  row: AllocationRow;
}

export function AllocationInput({ row }: AllocationInputProps) {
  const updateAllocation = useAllocationStore((s) => s.updateAllocation);
  const [localValue, setLocalValue] = useState(String(row.allocatedQty));
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep in sync when external updates happen (e.g. auto-assign)
  useEffect(() => {
    if (!editing) {
      setLocalValue(String(row.allocatedQty));
    }
  }, [row.allocatedQty, editing]);

  const commit = useCallback(() => {
    setEditing(false);
    const parsed = parseFloat(localValue);
    if (isNaN(parsed)) {
      setLocalValue(String(row.allocatedQty));
      return;
    }
    updateAllocation(row.subOrderId, parsed);
  }, [localValue, row.allocatedQty, row.subOrderId, updateAllocation]);

  const hasError = !!row.validationError;

  return (
    <div className="relative group">
      <input
        ref={inputRef}
        type="number"
        min={0}
        max={row.requestedQty}
        step={1}
        value={localValue}
        onChange={(e) => {
          setEditing(true);
          setLocalValue(e.target.value);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { commit(); inputRef.current?.blur(); }
          if (e.key === 'Escape') {
            setLocalValue(String(row.allocatedQty));
            setEditing(false);
            inputRef.current?.blur();
          }
        }}
        className={cn(
          'w-24 px-2 py-1 text-sm text-right border rounded-md bg-white',
          'focus:outline-none focus:ring-2 transition-colors',
          hasError
            ? 'border-red-400 bg-red-50 focus:ring-red-300 text-red-700'
            : 'border-slate-200 focus:ring-blue-400 focus:border-blue-400 hover:border-slate-300'
        )}
      />
      {hasError && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-red-600 text-white text-xs rounded px-2 py-1 shadow-lg whitespace-nowrap pointer-events-none">
          {row.validationError}
        </div>
      )}
    </div>
  );
}
