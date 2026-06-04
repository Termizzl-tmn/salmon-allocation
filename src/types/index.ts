export type OrderType = 'EMERGENCY' | 'OVERDUE' | 'DAILY';

export type AllocationStatus = 'FULL' | 'PARTIAL' | 'PENDING';

export interface Order {
  orderId: string;
  subOrderId: string;
  itemId: string;
  warehouseId: string;
  supplierId: string;
  requestedQty: number;
  allocatedQty: number;
  type: OrderType;
  createDate: Date;
  customerId: string;
  remark: string;
}

export interface PriceEntry {
  itemId: string;
  supplierId: string;
  basePrice: number;
}

export interface PriceTier {
  type: OrderType;
  multiplier: number;
}

export interface Warehouse {
  id: string;
  stock: number;
}

export interface Supplier {
  id: string;
  itemId: string;
  remainingStock: number;
}

export interface CustomerCredit {
  customerId: string;
  creditLimit: number;
  usedCredit: number;
}

export interface StockEntry {
  warehouseId: string;
  supplierId: string;
  itemId: string;
  stock: number;
}

export interface AllocationRow extends Order {
  pricePerUnit: number;
  totalValue: number;
  status: AllocationStatus;
  validationError: string | null;
  resolvedWarehouseId: string;
  resolvedSupplierId: string;
}

export interface StockSummary {
  totalStock: number;
  totalAllocated: number;
  remaining: number;
}
