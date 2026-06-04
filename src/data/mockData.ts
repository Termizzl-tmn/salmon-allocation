import type { Order, OrderType, PriceEntry, StockEntry, CustomerCredit } from '../types';

// ── Price table ────────────────────────────────────────────────────────────────
export const PRICE_TABLE: PriceEntry[] = [
  { itemId: 'Item-1', supplierId: 'SP-001', basePrice: 99.75 },
  { itemId: 'Item-1', supplierId: 'SP-002', basePrice: 105.00 },
  { itemId: 'Item-1', supplierId: 'SP-003', basePrice: 95.50 },
  { itemId: 'Item-2', supplierId: 'SP-001', basePrice: 88.00 },
  { itemId: 'Item-2', supplierId: 'SP-002', basePrice: 91.25 },
  { itemId: 'Item-2', supplierId: 'SP-003', basePrice: 86.50 },
  { itemId: 'Item-3', supplierId: 'SP-001', basePrice: 120.00 },
  { itemId: 'Item-3', supplierId: 'SP-002', basePrice: 115.75 },
  { itemId: 'Item-3', supplierId: 'SP-003', basePrice: 118.00 },
];

// Type multipliers: EMERGENCY=135%, OVERDUE=100%, DAILY=80%
export const TYPE_MULTIPLIERS: Record<OrderType, number> = {
  EMERGENCY: 1.35,
  OVERDUE: 1.00,
  DAILY: 0.80,
};

// ── Stock table ────────────────────────────────────────────────────────────────
// Each entry = (warehouse, supplier, item) → initial stock
export const INITIAL_STOCK: StockEntry[] = [
  { warehouseId: 'WH-001', supplierId: 'SP-001', itemId: 'Item-1', stock: 5000 },
  { warehouseId: 'WH-001', supplierId: 'SP-002', itemId: 'Item-1', stock: 3000 },
  { warehouseId: 'WH-001', supplierId: 'SP-001', itemId: 'Item-2', stock: 4000 },
  { warehouseId: 'WH-001', supplierId: 'SP-003', itemId: 'Item-2', stock: 2500 },
  { warehouseId: 'WH-002', supplierId: 'SP-002', itemId: 'Item-1', stock: 6000 },
  { warehouseId: 'WH-002', supplierId: 'SP-003', itemId: 'Item-2', stock: 3500 },
  { warehouseId: 'WH-002', supplierId: 'SP-001', itemId: 'Item-3', stock: 2000 },
  { warehouseId: 'WH-003', supplierId: 'SP-001', itemId: 'Item-1', stock: 4500 },
  { warehouseId: 'WH-003', supplierId: 'SP-002', itemId: 'Item-3', stock: 1800 },
  { warehouseId: 'WH-003', supplierId: 'SP-003', itemId: 'Item-3', stock: 2200 },
];

// ── Customer credit limits ─────────────────────────────────────────────────────
const CREDIT_LIMITS: Record<string, number> = {};
for (let i = 1; i <= 200; i++) {
  const id = `CT-${String(i).padStart(4, '0')}`;
  CREDIT_LIMITS[id] = 50000 + Math.floor((i * 7919) % 200000);
}

export function getInitialCustomerCredits(): CustomerCredit[] {
  return Object.entries(CREDIT_LIMITS).map(([customerId, creditLimit]) => ({
    customerId,
    creditLimit,
    usedCredit: 0,
  }));
}

// ── Seeded pseudo-random ───────────────────────────────────────────────────────
function seededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

// ── Mock order generation ──────────────────────────────────────────────────────
export function generateOrders(count: number = 5200): Order[] {
  const rand = seededRand(42);
  const items = ['Item-1', 'Item-2', 'Item-3'];
  const warehouses = ['WH-001', 'WH-002', 'WH-003', 'WH-000'];
  const suppliers = ['SP-001', 'SP-002', 'SP-003', 'SP-000'];
  const types: OrderType[] = ['DAILY', 'DAILY', 'DAILY', 'OVERDUE', 'EMERGENCY'];
  const customerIds = Object.keys(CREDIT_LIMITS);

  const startDate = new Date('2025-01-01').getTime();
  const endDate = new Date('2025-06-30').getTime();

  // Seed data from spec
  const orders: Order[] = [
    {
      orderId: 'ORDER-0001', subOrderId: 'ORDER-0001-001', itemId: 'Item-1',
      warehouseId: 'WH-001', supplierId: 'SP-001', requestedQty: 11,
      allocatedQty: 0, type: 'DAILY', createDate: new Date('2025-01-01'),
      customerId: 'CT-0001', remark: '',
    },
    {
      orderId: 'ORDER-0001', subOrderId: 'ORDER-0001-002', itemId: 'Item-2',
      warehouseId: 'WH-002', supplierId: 'SP-000', requestedQty: 20,
      allocatedQty: 0, type: 'DAILY', createDate: new Date('2025-01-01'),
      customerId: 'CT-0001', remark: '',
    },
    {
      orderId: 'ORDER-0002', subOrderId: 'ORDER-0002-001', itemId: 'Item-1',
      warehouseId: 'WH-001', supplierId: 'SP-002', requestedQty: 300,
      allocatedQty: 0, type: 'EMERGENCY', createDate: new Date('2025-01-03'),
      customerId: 'CT-0002', remark: 'Special for VIP',
    },
    {
      orderId: 'ORDER-0002', subOrderId: 'ORDER-0002-002', itemId: 'Item-2',
      warehouseId: 'WH-000', supplierId: 'SP-000', requestedQty: 100,
      allocatedQty: 0, type: 'EMERGENCY', createDate: new Date('2025-01-03'),
      customerId: 'CT-0002', remark: 'Special for VIP',
    },
  ];

  // Generate remaining orders
  for (let i = 3; i <= Math.ceil(count / 2); i++) {
    const orderId = `ORDER-${String(i).padStart(4, '0')}`;
    const numSubOrders = 1 + Math.floor(rand() * 3);
    const customerId = customerIds[Math.floor(rand() * customerIds.length)];
    const orderType = types[Math.floor(rand() * types.length)];
    const createDate = new Date(startDate + rand() * (endDate - startDate));

    for (let j = 1; j <= numSubOrders; j++) {
      const subOrderId = `${orderId}-${String(j).padStart(3, '0')}`;
      const itemId = items[Math.floor(rand() * items.length)];
      const whIdx = Math.floor(rand() * warehouses.length);
      const spIdx = Math.floor(rand() * suppliers.length);
      const requestedQty = Math.ceil(rand() * 500) + 1;

      orders.push({
        orderId,
        subOrderId,
        itemId,
        warehouseId: warehouses[whIdx],
        supplierId: suppliers[spIdx],
        requestedQty,
        allocatedQty: 0,
        type: orderType,
        createDate,
        customerId,
        remark: rand() > 0.9 ? 'Priority customer' : '',
      });

      if (orders.length >= count) break;
    }
    if (orders.length >= count) break;
  }

  return orders;
}
