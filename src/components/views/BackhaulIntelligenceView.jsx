import React, { useState } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  Truck,
  Leaf,
  Upload,
  Wrench,
  Thermometer,
  ArrowRight,
  Users,
  Sparkles,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

export function BackhaulIntelligenceView({ onNavigateTab }) {
  const {
    backhaulData,
    assignBackhaulLoad,
    setIsImportModalOpen,
    customerOrders,
    setCurrentRole,
  } = useSystemState();

  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'ASSIGNED'
  const [busyId, setBusyId] = useState(null);

  const opportunities = (backhaulData?.opportunities || []).filter((o) =>
    filter === 'ALL' ? true : o.status === filter
  );
  const breakdowns = backhaulData?.predictiveBreakdowns || [];
  const savings = backhaulData?.savingsSummary || {};
  const importHistory = backhaulData?.importHistory || [];

  const handleAssign = async (id) => {
    setBusyId(id);
    try {
      await assignBackhaulLoad(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            <span>Backhaul Optimization &amp; Predictive Fleet Intelligence</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Reduce empty return miles, predict mechanical breakdowns early, and sync backhaul consignments directly with Customer Portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Loads / Telemetry</span>
          </button>
          <button
            onClick={() => setCurrentRole('customer')}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Verify on Customer Portal</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-slate-500 font-semibold">Fuel Cost Saved</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            ₹{Number(savings.fuelCostSavedInr || 124000).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-600 font-bold mt-0.5">+{savings.savingsPct || 18}% optimization rate</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-slate-500 font-semibold">CO&#8322; Emissions Reduced</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1 flex items-center gap-1.5">
            <Leaf className="w-4 h-4" />
            <span>{savings.co2ReducedKg || 742} kg</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Verified return-load carbon offset</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-slate-500 font-semibold">Empty Miles Eliminated</div>
          <div className="text-xl font-extrabold text-blue-700 mt-1">{savings.emptyMilesEliminatedKm || 1840} km</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{savings.loadsAssignedCount || 14} return loads matched</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-slate-500 font-semibold">Customer Synced Orders</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{(customerOrders || []).length}</div>
          <div className="text-[11px] text-blue-600 font-semibold mt-0.5">Live Admin &harr; Customer Sync Active</div>
        </div>
      </div>

      {/* Return-Load Marketplace */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-sm text-slate-900">Return-Load Backhaul Opportunities</h2>
          <div className="flex items-center gap-1.5 text-xs">
            {['ALL', 'AVAILABLE', 'ASSIGNED'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                  filter === f
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{opp.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        opp.profitability === 'High Profitability'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {opp.profitability}
                    </span>
                    {opp.coldChainRequired && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1">
                        <Thermometer className="w-3 h-3" /> Cold-Chain
                      </span>
                    )}
                  </div>
                  <div className="text-base font-extrabold text-slate-900 mt-1">{opp.routeLabel}</div>
                  <div className="text-[11px] text-slate-600">
                    {opp.cargoType} &bull; <strong>{opp.tonnes} Tonnes</strong> &bull; Vehicle: <strong>{opp.truckId}</strong>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold text-emerald-700">
                    +₹{Number(opp.expectedBenefitInr || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-slate-500">{opp.co2SavedKg} kg CO&#8322; saved</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                <span className="text-[11px] text-slate-500">
                  Customer Sync: <strong className="text-slate-700">{opp.assignedToCustomer}</strong>
                </span>
                <button
                  onClick={() => handleAssign(opp.id)}
                  disabled={busyId === opp.id || opp.status === 'ASSIGNED'}
                  className={`px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    opp.status === 'ASSIGNED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-900 hover:bg-blue-700 text-white'
                  }`}
                >
                  {opp.status === 'ASSIGNED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{busyId === opp.id ? 'Assigning...' : opp.status === 'ASSIGNED' ? 'Assigned & Synced' : 'Assign Load'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Predictive Vehicle Breakdown & Cold-Chain Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-blue-600" />
              <span>Predictive Vehicle Breakdown &amp; Cold-Chain Health</span>
            </h2>
            <button
              onClick={() => onNavigateTab?.('Digital Twin')}
              className="text-blue-600 font-bold flex items-center gap-1 cursor-pointer hover:underline"
            >
              <span>Inspect in 3D Digital Twin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {breakdowns.map((b) => (
              <div key={b.truckId} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-blue-600" />
                    <span>{b.truckId}</span>
                    <span className="text-[11px] font-normal text-slate-500">({b.route})</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{b.recommendation}</div>
                </div>

                <div className="flex items-center gap-3 font-mono">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">Engine / Cold-Chain</div>
                    <div className="font-bold text-slate-800">{b.engineHealthPct}% &bull; {b.coldChainStatus}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      b.predictedFailureProbPct > 50
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : b.predictedFailureProbPct > 15
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {b.predictedFailureProbPct}% Risk
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-Time Data Import Audit Log */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Real-Time Data Import Ledger</span>
            </h2>
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="text-blue-600 font-bold hover:underline cursor-pointer"
            >
              + New Import
            </button>
          </div>

          {importHistory.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-slate-500 space-y-2">
              <p>No manual CSV/JSON batches imported yet.</p>
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold cursor-pointer"
              >
                Import Sample Real-Time Data
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {importHistory.map((imp) => (
                <div key={imp.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{imp.sourceLabel}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {imp.id} &bull; {imp.datasetType} ({imp.format.toUpperCase()})
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                    +{imp.rowsImported} rows
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
