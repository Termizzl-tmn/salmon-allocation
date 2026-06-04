# Salmon Allocation Interface

An interactive supply-chain allocation tool that fairly distributes salmon stock across customer orders, enforces credit limits, and handles 5 000+ rows without frame drops.

---

## Quick Start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle → dist/
```

---

## Tech Stack

|Layer|Choice|
|---|---|
|Framework|React 19 + TypeScript|
|Build|Vite 8|
|Styling|Tailwind CSS v4 (via `@tailwindcss/vite`)|
|State|Zustand + Immer|
|Table|TanStack Table v8 (sort, filter)|
|Virtualisation|TanStack Virtual v3 (windowed rows)|
|Icons|Lucide React|

---

## Features

### Auto-Assignment Algorithm

Triggered on page load and via the **Auto Assign** button.

1. **Sort** all sub-orders by priority then FIFO:
   `EMERGENCY → OVERDUE → DAILY`, ties broken by `createDate` ascending.
   Complexity: **O(n log n)**.

2. **Resolve source** for each sub-order:
   - If `warehouseId = WH-000` or `supplierId = SP-000`, scan all
     `(warehouse, supplier, item)` stock entries and pick the one with
     the **highest remaining stock**.

3. **Allocate** `min(requestedQty, availableStock, creditRoom)`.
   - `creditRoom = (creditLimit − usedCredit) / pricePerUnit`

4. **Deduct** stock and increment customer `usedCredit` atomically.

5. **Apply Banker's Rounding** (round-half-to-even) to every quantity
   and monetary figure to prevent systemic bias in large datasets.

### Manual Allocation

Click any **Allocated** cell to edit inline.
Real-time validation prevents:

- Negative quantities
- Exceeding the original requested quantity
- Exceeding remaining warehouse stock
- Exceeding the customer's remaining credit limit

### Price Calculation

```text
pricePerUnit = basePrice(itemId, supplierId) × typeMultiplier(orderType)
```

|Order Type|Multiplier|
|---|---|
|EMERGENCY|135%|
|OVERDUE|100%|
|DAILY|80%|

### Banker's Rounding

Standard `Math.round` always rounds 0.5 upward, introducing a positive
bias when summed across thousands of rows. Banker's rounding rounds to
the nearest **even** digit at the halfway point, making the expected
rounding error zero over a large dataset.

```ts
function bankersRound(num: number, decimals = 2): number {
  const factor = 10 ** decimals;
  const shifted = num * factor;
  const floor = Math.floor(shifted);
  if (Math.abs(shifted - floor - 0.5) < Number.EPSILON) {
    return (floor % 2 === 0 ? floor : floor + 1) / factor;
  }
  return Math.round(shifted) / factor;
}
```

### Performance — 5 000+ Rows

- **TanStack Virtualizer** renders only the ~15 rows visible in the
  600 px scroll window. DOM node count stays constant regardless of
  dataset size.
- **Auto-assign** runs in a `setTimeout(0)` so the browser can paint
  a loading state before the O(n log n) sort executes.
- Filtering and sorting both operate on already-computed derived data
  (no re-running the allocation algorithm).

---

## Project Structure

```text
src/
├── types/         # Shared TypeScript interfaces
├── data/
│   └── mockData.ts        # 5 200 seeded orders + price/stock tables
├── lib/
│   ├── utils.ts           # bankersRound, formatCurrency, …
│   ├── priceEngine.ts     # price lookup, WH-000/SP-000 resolution
│   └── autoAssign.ts      # core allocation algorithm
├── store/
│   └── allocationStore.ts # Zustand store (state + actions)
└── components/
    ├── Header.tsx
    ├── StockPanel.tsx
    ├── FilterBar.tsx
    ├── CreditWarningBanner.tsx
    └── AllocationTable/
        ├── AllocationTable.tsx   # virtualised table shell
        ├── columns.tsx           # column definitions
        └── AllocationInput.tsx   # inline editable qty cell
```

---

## Deployment (Vercel)

```bash
npm i -g vercel
vercel --prod
```

Set **Framework Preset** to `Vite`. No environment variables required.
