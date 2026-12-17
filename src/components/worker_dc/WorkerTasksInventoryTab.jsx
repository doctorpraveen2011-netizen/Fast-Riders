import React, { useState } from 'react';
import { Boxes, AlertTriangle } from 'lucide-react';
import { WorkerRegionalStoragePanel } from './WorkerRegionalStoragePanel';
import { WorkerSmartTaskManagementView } from './WorkerSmartTaskManagementView';

export function WorkerTasksInventoryTab({
  mode = 'tasks', // 'tasks' | 'inventory'
  workspace,
  onTaskTransition,
  onAssignTask,
  onInventoryAction,
  onOpenFullStorage,
  onNavigateTab,
  onReportIncident,
}) {
  const [moveLocations, setMoveLocations] = useState({});

  const role = workspace?.role || 'warehouse_worker';
  const canSupervise = role === 'warehouse_supervisor' || role === 'warehouse_manager';
  const inventory = workspace?.inventory || [];
  const adjustments = workspace?.inventoryAdjustments || [];

  if (mode === 'inventory') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Boxes className="w-5 h-5 text-blue-600" />
              <span>Smart Inventory Operations (FEFO Ordered)</span>
            </h2>
            <p className="text-xs text-slate-500">
              First-Expired First-Out prioritization, rack/bin visibility, stock movements, and Supervisor adjustment approvals.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
            FEFO Strict Mode: {workspace?.warehousePolicies?.fefoStrictMode ? 'ON' : 'OFF'}
          </span>
        </div>

        <WorkerRegionalStoragePanel
          workspace={workspace}
          compact={true}
          onOpenFullStorage={onOpenFullStorage}
        />

        {/* Supervisor Approval Queue */}
        {adjustments.some((a) => a.status === 'PENDING_SUPERVISOR_APPROVAL') && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Pending Supervisor Stock Adjustment Approvals</span>
            </div>
            {adjustments
              .filter((a) => a.status === 'PENDING_SUPERVISOR_APPROVAL')
              .map((adj) => (
                <div key={adj.id} className="bg-white p-3 rounded-lg border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      {adj.sku} &bull; {adj.productName} ({adj.actionType}: {adj.qtyDelta} units)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Requested by {adj.requestedBy} &bull; Reason: {adj.reason}
                    </div>
                  </div>
                  <button
                    onClick={() => onInventoryAction({ sku: adj.sku, actionType: 'APPROVE_ADJUSTMENT' })}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      canSupervise
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                    title={canSupervise ? 'Approve adjustment' : 'Supervisor approval required (RBAC checked on backend)'}
                  >
                    {canSupervise ? 'Approve Adjustment' : 'Supervisor Required'}
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* FEFO Inventory Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-x-auto text-xs">
          <table className="min-w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="p-3">SKU &amp; Batch</th>
                <th className="p-3">Product</th>
                <th className="p-3">Rack / Bin</th>
                <th className="p-3">Available Stock</th>
                <th className="p-3">Expiry (FEFO)</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((item) => {
                const stock = item.stock ?? item.eligibleAvailable ?? item.availableQty ?? 0;
                const low = Number(stock) < 35;
                return (
                  <tr key={item.sku} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono font-bold text-blue-700">
                      {item.sku}
                      <div className="text-[10px] text-slate-400">{item.batch || 'BAT-2026'}</div>
                    </td>
                    <td className="p-3 font-semibold text-slate-900">
                      {item.name}
                      {low && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                          LOW STOCK
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-slate-700">{item.location || 'Aisle A1'}</td>
                    <td className="p-3 font-mono font-bold text-slate-900">{stock}</td>
                    <td className="p-3 font-mono text-slate-600">{item.expiryDate || '2027-06-30'}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="New rack"
                          value={moveLocations[item.sku] || ''}
                          onChange={(e) => setMoveLocations({ ...moveLocations, [item.sku]: e.target.value })}
                          className="w-20 px-2 py-1 border border-slate-200 rounded text-[11px]"
                        />
                        <button
                          onClick={() =>
                            onInventoryAction({
                              sku: item.sku,
                              actionType: 'MOVE_STOCK',
                              newLocation: moveLocations[item.sku] || 'B2-01',
                            })
                          }
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded font-bold cursor-pointer"
                        >
                          Move
                        </button>
                        <button
                          onClick={() =>
                            onInventoryAction({
                              sku: item.sku,
                              actionType: 'REPORT_DAMAGE',
                              qtyDelta: -2,
                              reason: 'Damaged cartons flagged on rack check',
                            })
                          }
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded font-bold cursor-pointer"
                        >
                          Report Damage
                        </button>
                        <button
                          onClick={() =>
                            onInventoryAction({
                              sku: item.sku,
                              actionType: 'REPORT_MISSING',
                              qtyDelta: -1,
                              reason: 'Bin count discrepancy on cycle check',
                            })
                          }
                          className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-bold cursor-pointer"
                        >
                          Missing
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <WorkerSmartTaskManagementView
      workspace={workspace}
      onTaskTransition={onTaskTransition}
      onAssignTask={onAssignTask}
      onNavigateTab={onNavigateTab}
      onReportIncident={onReportIncident}
    />
  );
}
