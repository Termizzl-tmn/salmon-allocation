import type { ColumnDef } from '@tanstack/react-table';
import type { AllocationRow } from '../../types';
import { Tooltip } from '../ui/Tooltip';
import { AllocationInput } from './AllocationInput';
import { StatusBadge, TypeBadge } from './CellRenderers';
import { formatCurrency, formatDate, formatNumber } from '../../lib/utils';
import { AlertTriangle } from 'lucide-react';

export function buildColumns(getCreditStatus: (id: string) => { used: number; limit: number; pct: number }): ColumnDef<AllocationRow>[] {
  return [
    {
      accessorKey: 'orderId',
      header: 'Order',
      size: 120,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-700">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'subOrderId',
      header: 'Sub Order',
      size: 140,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-500">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'itemId',
      header: 'Item',
      size: 80,
      cell: ({ getValue }) => (
        <span className="text-xs font-medium text-slate-700">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'warehouseId',
      header: 'WH',
      size: 80,
      cell: ({ row }) => {
        const wh = row.original.warehouseId;
        const resolved = row.original.resolvedWarehouseId;
        const isWild = wh === 'WH-000';
        return (
          <Tooltip content={isWild ? `Resolved: ${resolved}` : ''}>
            <span className={`text-xs font-mono ${isWild ? 'text-blue-600 cursor-help' : 'text-slate-600'}`}>
              {isWild ? `${wh}→${resolved}` : wh}
            </span>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: 'supplierId',
      header: 'Supplier',
      size: 90,
      cell: ({ row }) => {
        const sp = row.original.supplierId;
        const resolved = row.original.resolvedSupplierId;
        const isWild = sp === 'SP-000';
        return (
          <Tooltip content={isWild ? `Resolved: ${resolved}` : ''}>
            <span className={`text-xs font-mono ${isWild ? 'text-purple-600 cursor-help' : 'text-slate-600'}`}>
              {isWild ? `${sp}→${resolved}` : sp}
            </span>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: 'requestedQty',
      header: 'Requested',
      size: 90,
      cell: ({ getValue }) => (
        <span className="text-xs text-right block text-slate-700">
          {formatNumber(getValue<number>(), 0)}
        </span>
      ),
    },
    {
      id: 'allocatedQty',
      header: 'Allocated',
      size: 110,
      cell: ({ row }) => <AllocationInput row={row.original} />,
    },
    {
      accessorKey: 'type',
      header: 'Type',
      size: 100,
      cell: ({ getValue }) => <TypeBadge type={getValue<AllocationRow['type']>()} />,
    },
    {
      accessorKey: 'createDate',
      header: 'Date',
      size: 85,
      cell: ({ getValue }) => (
        <span className="text-xs text-slate-500">{formatDate(getValue<Date>())}</span>
      ),
    },
    {
      accessorKey: 'customerId',
      header: 'Customer',
      size: 100,
      cell: ({ getValue }) => {
        const id = getValue<string>();
        const credit = getCreditStatus(id);
        const isNear = credit.pct >= 80 && credit.pct < 100;
        const isOver = credit.pct >= 100;
        return (
          <Tooltip
            content={
              `Used: ${formatCurrency(credit.used)} / ${formatCurrency(credit.limit)} (${credit.pct.toFixed(1)}%)`
            }
          >
            <span className={`text-xs font-mono flex items-center gap-1 cursor-help
              ${isOver ? 'text-red-600' : isNear ? 'text-amber-600' : 'text-slate-700'}`}
            >
              {(isNear || isOver) && (
                <AlertTriangle className="w-3 h-3 shrink-0" />
              )}
              {id}
            </span>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: 'pricePerUnit',
      header: 'Price/Unit',
      size: 95,
      cell: ({ getValue }) => (
        <span className="text-xs text-right block text-slate-700">
          {formatCurrency(getValue<number>())}
        </span>
      ),
    },
    {
      accessorKey: 'totalValue',
      header: 'Total Value',
      size: 105,
      cell: ({ getValue }) => (
        <span className="text-xs text-right block font-medium text-slate-800">
          {formatCurrency(getValue<number>())}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      size: 90,
      cell: ({ getValue }) => <StatusBadge status={getValue<AllocationRow['status']>()} />,
    },
    {
      accessorKey: 'remark',
      header: 'Remark',
      size: 140,
      cell: ({ getValue }) => (
        <span className="text-xs text-slate-400 truncate block max-w-32" title={getValue<string>()}>
          {getValue<string>() || '—'}
        </span>
      ),
    },
  ];
}
