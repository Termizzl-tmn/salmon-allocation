import type { AllocationRow } from '../../types';
import { Badge } from '../ui/Badge';

export function StatusBadge({ status }: { status: AllocationRow['status'] }) {
  if (status === 'FULL') return <Badge variant="success">Full</Badge>;
  if (status === 'PARTIAL') return <Badge variant="warning">Partial</Badge>;
  return <Badge variant="neutral">Pending</Badge>;
}

export function TypeBadge({ type }: { type: AllocationRow['type'] }) {
  if (type === 'EMERGENCY') return <Badge variant="danger">EMERGENCY</Badge>;
  if (type === 'OVERDUE') return <Badge variant="warning">OVERDUE</Badge>;
  return <Badge variant="info">DAILY</Badge>;
}
