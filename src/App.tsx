import { useEffect } from 'react';
import './index.css';
import { useAllocationStore } from './store/allocationStore';
import { Header } from './components/Header';
import { StockPanel } from './components/StockPanel';
import { FilterBar } from './components/FilterBar';
import { AllocationTable } from './components/AllocationTable';
import { CreditWarningBanner } from './components/CreditWarningBanner';
import { SpeedInsights } from '@vercel/speed-insights/react';

function App() {
  const initialize = useAllocationStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />

      <main className="max-w-screen-2xl mx-auto px-4 py-5 space-y-4">
        {/* Top row: stock panel */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-1">
            <StockPanel />
          </div>
          <div className="lg:col-span-3 flex flex-col gap-3 justify-center">
            <CreditWarningBanner />
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <FilterBar />
            </div>
          </div>
        </div>

        {/* Main table */}
        <AllocationTable />
      </main>
      <SpeedInsights />
    </div>
  );
}

export default App;
