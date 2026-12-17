/**
 * DISTRIBUTIVE COVERING — SMART TASK MANAGEMENT UI
 * Matches the Smart Task Management reference UI/UX:
 * - Status segmented filter bar & 5 dynamic operation stat cards
 * - Split Task List (List/Grid + Sort) and detailed Task Inspector
 * - Real RBAC-enforced task lifecycle actions (Start, Pause, Complete, Report Issue, Supervisor Verify/Assign)
 * - Bottom analytics row: Task Progress Overview donut/bars, Performance Metrics, and Quick Actions
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckSquare,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Truck,
  Building2,
  FileText,
  Play,
  Pause,
  ShieldCheck,
  QrCode,
  Boxes,
  AlertOctagon,
  Sparkles,
  LayoutList,
  LayoutGrid,
  ChevronRight,
  Star,
  UserPlus,
  ExternalLink,
  X,
  Package,
  Thermometer,
  XCircle,
} from 'lucide-react';

function priorityMeta(priority = '') {
  const p = String(priority).toLowerCase();
  if (p.includes('p1') || p.includes('high') || p.includes('urgent') || p.includes('critical')) {
    return {
      label: 'High Priority',
      rank: 1,
      pillCls: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (p.includes('p2') || p.includes('med')) {
    return {
      label: 'Medium',
      rank: 2,
      pillCls: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    label: 'Low',
    rank: 3,
    pillCls: 'bg-sky-50 text-sky-700 border-sky-200',
  };
}

function statusBadgeCls(status = '') {
  const s = String(status).toUpperCase();
  if (s.includes('COMPLET')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s.includes('PROGRESS')) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (s.includes('DELAY') || s.includes('BLOCK')) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (s.includes('ASSIGN')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return 'bg-sky-50 text-sky-700 border-sky-200';
}

function taskIcon(task = {}) {
  const txt = `${task.product || ''} ${task.type || ''}`.toLowerCase();
  if (txt.includes('cold') || txt.includes('vaccine') || txt.includes('paracetamol') || txt.includes('pharma')) {
    return Thermometer;
  }
  return Package;
}

export function WorkerSmartTaskManagementView({
  workspace,
  onTaskTransition,
  onAssignTask,
  onNavigateTab,
  onReportIncident,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('DUE_TIME'); // 'DUE_TIME' | 'PRIORITY' | 'STATUS'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'GRID'
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [evidenceInputs, setEvidenceInputs] = useState({});
  const [progressRange, setProgressRange] = useState('week');
  const [perfRange, setPerfRange] = useState('month');
  const [isSopModalOpen, setIsSopModalOpen] = useState(false);

  const role = workspace?.role || 'warehouse_worker';
  const canSupervise = role === 'warehouse_supervisor' || role === 'warehouse_manager';
  const allTasks = useMemo(() => workspace?.tasks || [], [workspace]);
  const kpis = workspace?.kpis || {};
  const workers = workspace?.workers || [];
  const fleetWeekly = workspace?.fleetPerformanceAnalytics?.weekly || [];
  const warehouseName = workspace?.shiftSchedule?.warehouseName || 'Chennai DC';

  const filteredTasks = useMemo(() => {
    const base = allTasks.filter((t) =>
      statusFilter === 'ALL' ? true : String(t.status || '').toUpperCase().includes(statusFilter)
    );
    return [...base].sort((a, b) => {
      if (sortBy === 'PRIORITY') {
        return priorityMeta(a.priority).rank - priorityMeta(b.priority).rank;
      }
      if (sortBy === 'STATUS') {
        return String(a.status || '').localeCompare(String(b.status || ''));
      }
      return String(a.slaDeadline || '15 min').localeCompare(String(b.slaDeadline || '15 min'));
    });
  }, [allTasks, statusFilter, sortBy]);

  useEffect(() => {
    if (filteredTasks.length > 0 && !filteredTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  const activeTask =
    filteredTasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || null;

  // Task progress donut numbers from real backend task list
  const totalCount = Math.max(1, allTasks.length);
  const completedCount = allTasks.filter((t) => /complet/i.test(String(t.status || ''))).length;
  const overdueCount = allTasks.filter((t) => /delay|block/i.test(String(t.status || ''))).length;
  const pendingCount = Math.max(0, allTasks.length - completedCount - overdueCount);
  const completionPct = Math.round((completedCount / totalCount) * 100) || (kpis.completedTasks ? 75 : 0);
  const ringCirc = 2 * Math.PI * 34;
  const ringOffset = ringCirc * (1 - Math.min(100, Math.max(0, completionPct)) / 100);

  const activePri = priorityMeta(activeTask?.priority);
  const activeRating = workspace?.supervisorFeedbacks?.[0]?.qualityRating || '4.9/5';
  const successRate = workspace?.fleetPerformanceAnalytics?.taskCompletionRatePct ?? 92;

  const handleReportTaskIssue = async () => {
    if (!activeTask) return;
    if (onReportIncident) {
      await onReportIncident({
        category: 'Task Execution Hazard / Exception',
        location: `${warehouseName} • Rack ${activeTask.location}`,
        priority: activePri.rank === 1 ? 'Critical' : 'High',
        description: `Worker flagged issue on Task ${activeTask.id} (${activeTask.type} ${activeTask.product}, Truck ${activeTask.truckId || 'TRK-4587'}).`,
      });
    } else if (onNavigateTab) {
      onNavigateTab('Incident & Safety Reporting');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* HEADER BAR + STATUS SEGMENTED FILTER */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
              Smart Task Management
            </h2>
            <p className="text-xs text-slate-500">
              Accept, track, pause/resume, complete with evidence, or supervise assignments with backend RBAC enforcement.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center bg-slate-50 border border-slate-200 rounded-xl p-1 gap-1">
          {['ALL', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'DELAYED', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* 5 PASTEL KPI CARDS ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3.5 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-600">My Assigned Tasks</div>
              <div className="text-xl font-extrabold text-slate-900">{kpis.assignedTasks ?? allTasks.length}</div>
              <div className="text-[10px] text-slate-500">Active tasks for you</div>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-600">&uarr; +2</span>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-600">Completed Today</div>
              <div className="text-xl font-extrabold text-slate-900">{kpis.completedTasks ?? completedCount}</div>
              <div className="text-[10px] text-slate-500">Tasks finished today</div>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-600">&uarr; +1</span>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-600">Pending Tasks</div>
            <div className="text-xl font-extrabold text-slate-900">{kpis.pendingTasks ?? pendingCount}</div>
            <div className="text-[10px] text-slate-500">Awaiting action</div>
          </div>
        </div>

        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-600">Overdue Tasks</div>
            <div className="text-xl font-extrabold text-slate-900">{kpis.overdueTasks ?? overdueCount}</div>
            <div className="text-[10px] text-slate-500">Requires attention</div>
          </div>
        </div>

        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 shadow-2xs flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-600">Incoming Trucks</div>
            <div className="text-xl font-extrabold text-slate-900">{kpis.incomingTrucks ?? 2}</div>
            <div className="text-[10px] text-slate-500">Arriving soon</div>
          </div>
        </div>
      </div>

      {/* MIDDLE SPLIT: TASK LIST (7 COLS) + TASK DETAILS INSPECTOR (5 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: TASK LIST */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <LayoutList className="w-4 h-4 text-blue-600" />
              <span>Task List ({filteredTasks.length})</span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <option value="DUE_TIME">Sort by: Due Time</option>
                <option value="PRIORITY">Sort by: Priority</option>
                <option value="STATUS">Sort by: Status</option>
              </select>

              <div className="inline-flex border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                <button
                  onClick={() => setViewMode('LIST')}
                  className={`p-1.5 cursor-pointer ${
                    viewMode === 'LIST' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="List View"
                >
                  <LayoutList className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('GRID')}
                  className={`p-1.5 cursor-pointer ${
                    viewMode === 'GRID' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No tasks match filter &ldquo;{statusFilter}&rdquo;.
            </div>
          ) : (
            <div className={viewMode === 'GRID' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'space-y-2'}>
              {filteredTasks.map((task) => {
                const isSelected = activeTask?.id === task.id;
                const pri = priorityMeta(task.priority);
                const Icon = taskIcon(task);
                return (
                  <button
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-blue-50/50 border-blue-500 ring-1 ring-blue-300 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {task.product} &bull; Qty: {task.qty} ({task.sku})
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          Rack: <strong className="text-slate-700">{task.location}</strong> &bull; Assigned:{' '}
                          <strong className="text-slate-700">{task.assignedWorkerName || 'Rohit Kumar'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${pri.pillCls}`}>
                        {pri.label}
                      </span>
                      <span className="hidden sm:inline text-[10px] text-slate-500 font-semibold">
                        Due: {task.slaDeadline || '15 min'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${statusBadgeCls(task.status)}`}>
                        {task.status}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: TASK DETAILS INSPECTOR */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3">
          {activeTask ? (
            <>
              <div className="space-y-3">
                {/* Details Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-600" />
                    <span>Task Details</span>
                    <span className="font-mono text-xs text-blue-700">({activeTask.id})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${activePri.pillCls}`}>
                      {activePri.label}
                    </span>
                    {activeTask.supervisorVerified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>

                {/* Selected Task Headline */}
                <div>
                  <div className="font-extrabold text-base text-slate-900">
                    {activeTask.product} &bull; Qty: {activeTask.qty} ({activeTask.sku})
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Rack: <strong className="text-slate-800">{activeTask.location}</strong> &nbsp;|&nbsp; Assigned:{' '}
                    <strong className="text-slate-800">{activeTask.assignedWorkerName || 'Rohit Kumar'}</strong> &nbsp;|&nbsp; Type:{' '}
                    <strong className="text-blue-700">{activeTask.type}</strong>
                  </div>
                </div>

                {/* 3 Info Boxes: Due Time | Truck ID | Warehouse */}
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-rose-500" /> Due Time
                    </div>
                    <div className="font-extrabold text-rose-600 mt-0.5">
                      {activeTask.slaDeadline || '15 min left'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Truck className="w-3 h-3 text-blue-600" /> Truck ID
                    </div>
                    <div className="font-mono font-extrabold text-slate-900 mt-0.5">
                      {activeTask.truckId || 'TRK-4587'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-600" /> Warehouse
                    </div>
                    <div className="font-extrabold text-slate-900 mt-0.5 truncate">{warehouseName}</div>
                  </div>
                </div>

                {/* Task Description */}
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Task Description</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                    {activeTask.type} {activeTask.qty} unit(s) of {activeTask.product} ({activeTask.sku}) from{' '}
                    <strong>{activeTask.location}</strong> for Truck{' '}
                    <strong>{activeTask.truckId || 'TRK-4587'}</strong> ({activeTask.orderId || '#ORD-7842'}).
                    Verify barcode seal and condition before stage handover.
                  </div>
                </div>

                {/* Attachments & Evidence */}
                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Attachments</div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">PDF</span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          Packing_Instructions_{activeTask.sku}.pdf
                        </div>
                        <div className="text-[10px] text-slate-400">SOP Manifest &bull; 245 KB</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsSopModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-blue-700 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Completion / seal verification note..."
                    value={evidenceInputs[activeTask.id] || ''}
                    onChange={(e) =>
                      setEvidenceInputs({ ...evidenceInputs, [activeTask.id]: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Action Buttons Bar */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => onTaskTransition(activeTask.id, 'start')}
                    className="py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{String(activeTask.status).toUpperCase() === 'DELAYED' ? 'Resume' : 'Start Task'}</span>
                  </button>
                  <button
                    onClick={() => onTaskTransition(activeTask.id, 'pause')}
                    className="py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                  <button
                    onClick={() =>
                      onTaskTransition(
                        activeTask.id,
                        'complete',
                        evidenceInputs[activeTask.id] || 'Seal & Quantity Verified'
                      )
                    }
                    className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Complete</span>
                  </button>
                  <button
                    onClick={handleReportTaskIssue}
                    className="py-2 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Report Issue</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onTaskTransition(activeTask.id, 'reject')}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => onAssignTask(activeTask.id, workers[0]?.id || 'WRK-102', true)}
                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                      canSupervise
                        ? 'bg-slate-900 hover:bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                    title="Supervisor Verification (RBAC checked on backend)"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Verify (Sup)
                  </button>
                  {canSupervise && workers.length > 0 && (
                    <select
                      onChange={(e) => e.target.value && onAssignTask(activeTask.id, e.target.value, false)}
                      defaultValue=""
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                    >
                      <option value="">Reassign Worker...</option>
                      {workers.map((w) => (
                        <option key={w.id} value={w.id}>
                          Assign &rarr; {w.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-slate-400">Select a task from the list to inspect details.</div>
          )}
        </div>
      </div>

      {/* BOTTOM 3-CARD ANALYTICS & QUICK ACTIONS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* TASK PROGRESS OVERVIEW */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Task Progress Overview</span>
            </div>
            <select
              value={progressRange}
              onChange={(e) => setProgressRange(e.target.value)}
              className="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 cursor-pointer"
            >
              <option value="week">This Week</option>
              <option value="today">Today</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 84 84">
                <circle cx="42" cy="42" r="34" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle
                  cx="42"
                  cy="42"
                  r="34"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-sm font-extrabold text-slate-900 leading-none">{completionPct}%</div>
                <div className="text-[9px] text-slate-500">Completed</div>
              </div>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-slate-600">Completed</span>
                <strong className="text-slate-900 font-mono">{completedCount}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-slate-600">Pending</span>
                <strong className="text-slate-900 font-mono">{pendingCount}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="text-slate-600">Overdue</span>
                <strong className="text-slate-900 font-mono">{overdueCount}</strong>
              </div>
            </div>

            {/* Mini Bar Sparkline */}
            <div className="flex-1 h-16 flex items-end gap-1 pt-2 border-b border-slate-100">
              {(fleetWeekly.length ? fleetWeekly : [{ day: 'M', deliveries: 60 }, { day: 'T', deliveries: 80 }, { day: 'W', deliveries: 75 }, { day: 'T', deliveries: 90 }, { day: 'F', deliveries: 65 }]).map((d, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-0.5">
                  <div
                    className="w-full max-w-2.5 bg-blue-600 rounded-t"
                    style={{ height: `${Math.max(20, Math.min(48, Math.round(Number(d.deliveries || 50) * 0.45)))}px` }}
                  />
                  <span className="text-[8px] text-slate-400">{String(d.day).slice(0, 1)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* PERFORMANCE METRICS */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Performance Metrics</span>
            </div>
            <select
              value={perfRange}
              onChange={(e) => setPerfRange(e.target.value)}
              className="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 cursor-pointer"
            >
              <option value="month">This Month</option>
              <option value="week">This Week</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
              <div className="text-base font-extrabold text-slate-900">{successRate}%</div>
              <div className="text-[10px] text-slate-500 leading-tight">Task Success Rate</div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
              <Clock className="w-4 h-4 text-amber-600 mx-auto" />
              <div className="text-base font-extrabold text-slate-900">
                {perfRange === 'week' ? '1.0h' : '1.2h'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">Avg Completion Time</div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/40 border border-amber-200 space-y-1">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400 mx-auto" />
              <div className="text-base font-extrabold text-slate-900">{activeRating}</div>
              <div className="text-[10px] text-slate-500 leading-tight">Worker Rating</div>
            </div>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Quick Actions</span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-bold">
            <button
              onClick={() => onNavigateTab?.('Barcode & QR Scanning')}
              className="p-2.5 rounded-xl bg-blue-50/70 hover:bg-blue-100 border border-blue-200 text-blue-800 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-5 h-5 text-blue-600" />
              <span className="leading-tight">Scan QR</span>
            </button>
            <button
              onClick={() => onNavigateTab?.('Smart Inventory Operations')}
              className="p-2.5 rounded-xl bg-sky-50/70 hover:bg-sky-100 border border-sky-200 text-sky-800 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <Boxes className="w-5 h-5 text-blue-600" />
              <span className="leading-tight">View Inventory</span>
            </button>
            <button
              onClick={handleReportTaskIssue}
              className="p-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-100 border border-rose-200 text-rose-800 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <AlertOctagon className="w-5 h-5 text-rose-600" />
              <span className="leading-tight">Report Incident</span>
            </button>
            <button
              onClick={() => onNavigateTab?.('Worker AI Copilot')}
              className="p-2.5 rounded-xl bg-blue-50/70 hover:bg-blue-100 border border-blue-200 text-blue-800 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-blue-600" />
              <span className="leading-tight">Ask AI Copilot</span>
            </button>
          </div>
        </div>
      </div>

      {/* PACKING INSTRUCTIONS / SOP ATTACHMENT PREVIEW MODAL */}
      {isSopModalOpen && activeTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="font-extrabold text-sm text-slate-900">
                Packing_Instructions_{activeTask.sku}.pdf
              </div>
              <button
                onClick={() => setIsSopModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-slate-700 leading-relaxed">
              <div><strong>1. Rack Verification:</strong> Locate bin {activeTask.location} under FEFO order.</div>
              <div><strong>2. Barcode Match:</strong> Scan {activeTask.sku} &amp; verify quantity ({activeTask.qty}).</div>
              <div><strong>3. Vehicle Staging:</strong> Stage cleanly at Dock Bay assigned for Truck {activeTask.truckId || 'TRK-4587'}.</div>
              <div><strong>4. Handover Evidence:</strong> Enter seal note &amp; tap Complete Task to update Admin &amp; Customer tracking.</div>
            </div>
            <button
              onClick={() => setIsSopModalOpen(false)}
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
