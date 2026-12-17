import React, { useState } from 'react';
import {
  Package,
  CheckCircle2,
  Clock,
  Truck,
  Scan,
  MapPin,
  ArrowUpRight,
  User,
  Radio,
  ExternalLink,
  Layers,
  Check,
  RefreshCw,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { StatusPill } from '../common/StatusPill';

export function LiveWarehouseOperationsConsole() {
  const {
    workerTasks = [],
    recentOrders = [],
    updateTaskStatus,
    advanceNextTask,
    setCurrentRole,
    shipmentDetails,
    activityStream = [],
    showToast,
    fetchAllData,
    isFetching,
    adminWorkersList = [],
    workerDashboardData,
    adminAssignTask,
    adminReassignTask,
    adminResolveIssue,
  } = useSystemState();

  const [filterType, setFilterType] = useState('all'); // 'all' | 'Picking' | 'Packing' | 'Loading'
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks' | 'roster' | 'issues'

  // Dynamic live metric calculations fetched directly from worker tasks
  const pickCount = workerTasks.filter((t) => t.type === 'Picking' && t.status !== 'Completed').length;
  const packCount = workerTasks.filter((t) => t.type === 'Packing' && t.status !== 'Completed').length;
  const loadCount = workerTasks.filter((t) => t.type === 'Loading' && t.status !== 'Completed').length;
  const completedCount = workerTasks.filter((t) => t.status === 'Completed').length;

  const filteredTasks = workerTasks.filter((t) => {
    if (filterType === 'all') return true;
    return t.type === filterType;
  });

  // Latest worker activity fetched from activityStream
  const latestWorkerActivity = activityStream.find(
    (a) => a.type === 'worker' || (a.source || '').toLowerCase().includes('worker')
  ) || {
    action: 'Task Verification Synchronized',
    details: 'Worker Rohit Kumar staged Aisle B3-12 inventory bins for outgoing manifest.',
    timestamp: 'Just now',
  };

  const handleQuickAdvance = async (task) => {
    const nextStatus = task.status === 'Pending' ? 'In Progress' : 'Completed';
    await updateTaskStatus(task.id, nextStatus);
    showToast(`Task ${task.id} updated to ${nextStatus}. Synced with Worker Dashboard.`, 'success');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gradient-to-r from-purple-50/60 via-white to-slate-50">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-purple-600 text-white shadow-xs">
              <Package className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm text-slate-800 tracking-tight">
              Live Warehouse Operations & Worker Telemetry
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold border border-purple-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse"></span>
              Pune Hub Dock 1
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time fulfillment pipeline fetched live from the Worker Dashboard (Rohit Kumar • WRK-102).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchAllData}
            disabled={isFetching}
            className="p-2 rounded-xl text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer border border-slate-200"
            title="Refresh Warehouse Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-purple-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Real-time KPI Ribbon fetched from worker data */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-100 divide-x divide-slate-100 bg-slate-50/40 text-center">
        <div className="p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Picking Queue
          </span>
          <span className="text-xl font-extrabold text-purple-700 font-mono block mt-0.5">
            {pickCount}
          </span>
          <span className="text-[10px] text-slate-500">Aisle bins assigned</span>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Packing / Staging
          </span>
          <span className="text-xl font-extrabold text-blue-700 font-mono block mt-0.5">
            {packCount}
          </span>
          <span className="text-[10px] text-slate-500">Station 01 & 02</span>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Dock Loading Queue
          </span>
          <span className="text-xl font-extrabold text-amber-600 font-mono block mt-0.5">
            {loadCount}
          </span>
          <span className="text-[10px] text-slate-500">Pallets staged</span>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Completed Today
          </span>
          <span className="text-xl font-extrabold text-emerald-600 font-mono block mt-0.5">
            {completedCount}
          </span>
          <span className="text-[10px] text-emerald-600 font-medium">100% Barcode Verified</span>
        </div>
      </div>

      {/* Live Worker Telemetry & Active Shift Status */}
      <div className="p-4 bg-purple-50/30 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
            alt="Rohit Kumar"
            className="w-9 h-9 rounded-full object-cover border-2 border-purple-300 shadow-2xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">Rohit Kumar</span>
              <span className="text-[10px] font-mono text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded font-semibold">
                WRK-102
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
            </div>
            <div className="text-[11px] text-slate-500">
              Assigned: <span className="font-semibold text-slate-700">Dock 1 & Aisle B3</span> • Shift: Morning (06:00 - 14:00)
            </div>
          </div>
        </div>

        {/* Latest Activity Pulse */}
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-purple-100 text-slate-700 max-w-md">
          <Radio className="w-4 h-4 text-purple-600 shrink-0 animate-pulse" />
          <div className="min-w-0">
            <span className="font-bold text-slate-900 block truncate">
              {latestWorkerActivity.action}
            </span>
            <span className="text-[10px] text-slate-500 block truncate">
              {latestWorkerActivity.details}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400 shrink-0">
            {latestWorkerActivity.timestamp}
          </span>
        </div>
      </div>

      {/* Active Reported Worker Issues / Exceptions */}
      {workerDashboardData?.issues && workerDashboardData.issues.length > 0 && (
        <div className="p-4 bg-amber-50/80 border-b border-amber-200 text-xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 animate-pulse" />
              Active Worker Reported Exceptions ({workerDashboardData.issues.length})
            </span>
            <span className="text-[10px] text-amber-700 font-medium">Supervisor Attention Required</span>
          </div>
          <div className="space-y-2">
            {workerDashboardData.issues.map((issue) => (
              <div
                key={issue.id}
                className="p-3 bg-white rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
              >
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="font-mono text-purple-700">{issue.taskId}</span>
                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                      {issue.category}
                    </span>
                    <span className="text-slate-400 font-mono text-[10px]">
                      Reported by {issue.workerId || 'Rohit Kumar'} • {issue.reportedAt}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">{issue.comment}</p>
                </div>
                <button
                  onClick={() => adminResolveIssue(issue.id)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-2xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  Resolve Exception & Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View Switcher Tabs: Fulfillment Pipeline vs Worker Operations Roster */}
      <div className="px-5 pt-3 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/40">
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`py-2.5 px-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'tasks'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Fulfillment Tasks Pipeline ({workerTasks.length})
          </button>
          <button
            onClick={() => setActiveTab('roster')}
            className={`py-2.5 px-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'roster'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Floor Workers Operations Roster ({adminWorkersList.length || 3})
          </button>
        </div>

        {activeTab === 'tasks' && (
          <span
            className="text-xs text-purple-600 font-semibold cursor-pointer hover:underline"
            onClick={() => advanceNextTask()}
          >
            + Auto-Advance Next Task
          </span>
        )}
      </div>

      {/* TAB 1: WORKER ROSTER & MONITORING */}
      {activeTab === 'roster' && (
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(adminWorkersList.length > 0 ? adminWorkersList : [
              {
                id: 'WRK-102',
                name: 'Rohit Kumar',
                role: 'Warehouse Operations Specialist',
                warehouseId: 'WH-PUNE-01',
                zone: 'Dock 1 & Aisle B3',
                shift: 'Morning (06:00 - 14:00)',
                activeTasksCount: workerTasks.filter((t) => t.status !== 'Completed' && t.status !== 'COMPLETED').length,
                completedTodayCount: workerTasks.filter((t) => t.status === 'Completed' || t.status === 'COMPLETED').length + 8,
                blockedTasksCount: workerTasks.filter((t) => t.status === 'BLOCKED' || t.status === 'Blocked').length,
                status: 'ACTIVE',
                picksPerHour: 42,
                accuracyRate: '99.4%',
              },
              {
                id: 'WRK-103',
                name: 'Vikas Patil',
                role: 'Staging & Pallet Operator',
                warehouseId: 'WH-PUNE-01',
                zone: 'Zone C - Staging & Packing',
                shift: 'General (09:00 - 18:00)',
                activeTasksCount: 1,
                completedTodayCount: 7,
                blockedTasksCount: 0,
                status: 'ACTIVE',
                picksPerHour: 38,
                accuracyRate: '98.9%',
              },
              {
                id: 'WRK-101',
                name: 'Ajay Sharma',
                role: 'Cold Room Specialist',
                warehouseId: 'WH-PUNE-01',
                zone: 'Zone A - Electronics & Cryo',
                shift: 'Cryo Line (14:00 - 22:00)',
                activeTasksCount: 1,
                completedTodayCount: 11,
                blockedTasksCount: 0,
                status: 'IDLE',
                picksPerHour: 35,
                accuracyRate: '99.8%',
              },
            ]).map((w) => (
              <div
                key={w.id}
                className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-purple-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center font-bold text-purple-700 text-xs">
                        {w.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          <span>{w.name}</span>
                          <span className="font-mono text-[10px] text-purple-700 bg-purple-50 px-1 rounded">
                            {w.id}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block">{w.role}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        w.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {w.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 pb-3 border-b border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Warehouse:</span>
                      <span className="font-medium text-slate-800">{w.warehouseId || 'WH-PUNE-01'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Assigned Zone:</span>
                      <span className="font-medium text-slate-800">{w.zone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Shift:</span>
                      <span className="font-medium text-slate-800">{w.shift}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-3 text-center">
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 uppercase font-bold block">Active</span>
                      <span className="text-sm font-extrabold text-purple-700 font-mono">
                        {w.activeTasksCount ?? 1}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 uppercase font-bold block">Done Today</span>
                      <span className="text-sm font-extrabold text-emerald-600 font-mono">
                        {w.completedTodayCount ?? 8}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[9px] text-slate-400 uppercase font-bold block">Accuracy</span>
                      <span className="text-sm font-extrabold text-blue-600 font-mono">
                        {w.accuracyRate || '99.4%'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TASKS PIPELINE */}
      {activeTab === 'tasks' && (
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <div className="flex items-center gap-1.5 p-0.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Tasks ({workerTasks.length})
            </button>
            <button
              onClick={() => setFilterType('Picking')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterType === 'Picking'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Picking ({pickCount})
            </button>
            <button
              onClick={() => setFilterType('Packing')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterType === 'Packing'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Packing ({packCount})
            </button>
            <button
              onClick={() => setFilterType('Loading')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterType === 'Loading'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Loading ({loadCount})
            </button>
          </div>
        </div>

        {/* Tasks Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-medium pb-2">
                <th className="py-2.5 font-medium">Task ID</th>
                <th className="py-2.5 font-medium">Type</th>
                <th className="py-2.5 font-medium">Item & Order Reference</th>
                <th className="py-2.5 font-medium">Warehouse Bin</th>
                <th className="py-2.5 font-medium">Priority</th>
                <th className="py-2.5 font-medium">Assigned Worker (Reassign)</th>
                <th className="py-2.5 font-medium">Worker Status</th>
                <th className="py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const isDone = task.status === 'Completed' || task.status === 'COMPLETED';
                const isInProgress = task.status === 'In Progress' || task.status === 'IN_PROGRESS';
                const isBlocked = task.status === 'BLOCKED' || task.status === 'Blocked';

                return (
                  <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 font-mono font-bold text-slate-900">{task.id}</td>
                    <td className="py-2.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {task.type}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <div className="font-semibold text-slate-800">{task.product}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {task.orderId} • {task.sku} • Qty {task.qty || 1}
                      </div>
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-600">
                      {task.location}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          task.priority === 'P0' || task.priority === 'Critical'
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : task.priority === 'P1' || task.priority === 'High'
                            ? 'bg-amber-50 text-amber-600 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        }`}
                      >
                        {task.priority || 'P2'}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {/* Supervisor Worker Reassignment Dropdown */}
                      <select
                        value={task.assignedWorkerId || 'WRK-102'}
                        onChange={(e) =>
                          adminReassignTask(task.id, e.target.value, 'Supervisor reallocation')
                        }
                        className="py-1 px-2 rounded-lg bg-slate-50 hover:bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
                      >
                        <option value="WRK-102">Rohit Kumar (WRK-102)</option>
                        <option value="WRK-103">Vikas Patil (WRK-103)</option>
                        <option value="WRK-101">Ajay Sharma (WRK-101)</option>
                      </select>
                    </td>
                    <td className="py-2.5">
                      <StatusPill status={task.status} />
                    </td>
                    <td className="py-2.5 text-right">
                      {isDone ? (
                        <span className="text-[11px] text-emerald-600 font-bold inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Done
                        </span>
                      ) : isBlocked ? (
                        <span className="text-[11px] text-red-600 font-bold inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Blocked
                        </span>
                      ) : (
                        <button
                          onClick={() => handleQuickAdvance(task)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors cursor-pointer"
                        >
                          {isInProgress ? 'Complete' : 'Start'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}
