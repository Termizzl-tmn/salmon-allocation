import { useMemo, useRef, useCallback, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type SortingState,
  type ColumnDef,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { useAllocationStore } from '../../store/allocationStore';
import type { AllocationRow } from '../../types';
import { buildColumns } from './columns';
import { cn } from '../../lib/utils';

const ROW_HEIGHT = 44;
const TABLE_HEIGHT = 600;

export function AllocationTable() {
  const getFilteredRows = useAllocationStore((s) => s.getFilteredRows);
  const getCreditStatus = useAllocationStore((s) => s.getCreditStatus);
  const [sorting, setSorting] = useState<SortingState>([]);

  const rows = useAllocationStore((s) => s.rows);
  const filters = useAllocationStore((s) => s.filters);
  const filteredData = useMemo(() => getFilteredRows(), [rows, filters, getFilteredRows]);

  const columns = useMemo<ColumnDef<AllocationRow>[]>(
    () => buildColumns(getCreditStatus),
    [getCreditStatus]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const { rows: tableRows } = table.getRowModel();

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback(() => ROW_HEIGHT, []),
    overscan: 20,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom =
    virtualRows.length > 0 ? totalSize - virtualRows[virtualRows.length - 1].end : 0;

  const headers = table.getHeaderGroups();

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Sticky header */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse" style={{ tableLayout: 'fixed', minWidth: 1400 }}>
          <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
            {headers.map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      style={{ width: header.getSize() }}
                      className={cn(
                        'px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider select-none',
                        canSort && 'cursor-pointer hover:text-slate-700 hover:bg-slate-100'
                      )}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                    >
                      <span className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && (
                          <span className="text-slate-300">
                            {sorted === 'asc' ? (
                              <ChevronUp className="w-3 h-3 text-blue-500" />
                            ) : sorted === 'desc' ? (
                              <ChevronDown className="w-3 h-3 text-blue-500" />
                            ) : (
                              <ChevronsUpDown className="w-3 h-3" />
                            )}
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
        </table>
      </div>

      {/* Virtualized body */}
      <div
        ref={parentRef}
        className="overflow-auto"
        style={{ height: TABLE_HEIGHT }}
      >
        <div className="overflow-x-auto">
          <table
            className="w-full border-collapse"
            style={{ tableLayout: 'fixed', minWidth: 1400 }}
          >
            <tbody>
              {paddingTop > 0 && (
                <tr style={{ height: paddingTop }}>
                  <td colSpan={columns.length} />
                </tr>
              )}
              {virtualRows.map((virtualRow) => {
                const row = tableRows[virtualRow.index];
                const isEven = virtualRow.index % 2 === 0;
                const hasError = row.original.validationError !== null;
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      'border-b border-slate-100 transition-colors hover:bg-blue-50/40',
                      isEven ? 'bg-white' : 'bg-slate-50/30',
                      hasError && 'bg-red-50/50'
                    )}
                    style={{ height: ROW_HEIGHT }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        style={{ width: cell.column.getSize() }}
                        className="px-3 py-2 overflow-visible"
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {paddingBottom > 0 && (
                <tr style={{ height: paddingBottom }}>
                  <td colSpan={columns.length} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
        <span>{filteredData.length.toLocaleString()} rows shown</span>
        <span className="text-slate-400">Scroll to explore · Click column headers to sort</span>
      </div>
    </div>
  );
}
