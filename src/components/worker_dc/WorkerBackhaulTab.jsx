import React from 'react';
import { RefreshCw, CheckCircle2, QrCode, ShieldCheck, Truck, FileText } from 'lucide-react';
import { WorkerGoogleMapBackhaulTracker } from './WorkerGoogleMapBackhaulTracker';

export function WorkerBackhaulTab({
  workspace,
  onBackhaulStep,
  onDetectEmptyReturns,
  onInstructDriver,
}) {
  const opps = workspace?.backhaulOpportunities || [];
  const canApprove =
    workspace?.role === 'warehouse_supervisor' || workspace?.role === 'warehouse_manager';

  return (
    <div className="space-y-5 text-xs">
      <WorkerGoogleMapBackhaulTracker
        workspace={workspace}
        onDetectEmptyReturns={onDetectEmptyReturns}
        onInstructDriver={onInstructDriver}
      />

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            <span>Backhaul &amp; Return Load Warehouse Verification</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Coordinate empty-return trucks with verified return cargo: Cargo Verify &rarr; QR Scan &rarr; Supervisor Approval &rarr; Driver Handover &amp; Dispatch.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold">
          Never auto-loaded on receipt &bull; Multi-step verification required
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {opps.map((opp) => {
          const wf = opp.warehouseWorkflow || {};
          const stepIdx = wf.driverHandoverConfirmed
            ? 4
            : wf.supervisorApproved
            ? 3
            : wf.scannedQr
            ? 2
            : wf.cargoVerified
            ? 1
            : 0;

          return (
            <div key={opp.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{opp.id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                      {opp.profitability}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                      {wf.dispatchStatus || 'PREPARATION_REQUIRED'}
                    </span>
                  </div>
                  <div className="text-base font-extrabold text-slate-900 mt-1">{opp.routeLabel}</div>
                  <div className="text-[11px] text-slate-600">
                    Vehicle: <strong>{opp.truckId}</strong> &bull; Cargo: <strong>{opp.cargoType}</strong> ({opp.tonnes} Tonnes)
                    <br />
                    Customer Sync: <strong>{opp.assignedToCustomer}</strong>
                  </div>
                </div>
              </div>

              {/* 4-Step Verification Progress */}
              <div className="grid grid-cols-4 gap-1.5 text-[10px] font-bold text-center">
                {[
                  { label: '1. Verify Batch/Qty', done: stepIdx >= 1 },
                  { label: '2. Scan Cargo QR', done: stepIdx >= 2 },
                  { label: '3. Sup Approve', done: stepIdx >= 3 },
                  { label: '4. Driver Dispatch', done: stepIdx >= 4 },
                ].map((s, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border ${
                      s.done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    {s.label}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                <button
                  onClick={() => onBackhaulStep(opp.id, 'VERIFY_CARGO')}
                  disabled={wf.cargoVerified}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 border border-blue-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Verify Batch &amp; Capacity
                </button>
                <button
                  onClick={() => onBackhaulStep(opp.id, 'SCAN_QR')}
                  disabled={wf.scannedQr}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" /> Scan Cargo QR
                </button>
                <button
                  onClick={() => onBackhaulStep(opp.id, 'SUPERVISOR_APPROVE')}
                  disabled={wf.supervisorApproved}
                  className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                    canApprove
                      ? 'bg-slate-900 hover:bg-blue-700 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Approve Loading (Sup)
                </button>
                <button
                  onClick={() => onBackhaulStep(opp.id, 'CONFIRM_DISPATCH')}
                  disabled={wf.driverHandoverConfirmed}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" /> Confirm Handover &amp; Dispatch
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
