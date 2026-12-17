import React, { useState, useEffect, useCallback } from 'react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  LayoutGrid,
  ClipboardList,
  Boxes,
  QrCode,
  Truck,
  Thermometer,
  Warehouse,
  AlertTriangle,
  Bot,
  ShieldCheck,
  RefreshCw,
  Search,
  Bell,
  Clock,
  ChevronDown,
  LogOut,
  Building,
  User,
  Volume2,
  VolumeX,
  BellOff,
  MapPin,
  Box,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { WorkerOverviewTab } from './WorkerOverviewTab';
import { WorkerTasksInventoryTab } from './WorkerTasksInventoryTab';
import { WorkerScannerLogisticsTab } from './WorkerScannerLogisticsTab';
import { WorkerColdChainDigitalTwinTab } from './WorkerColdChainDigitalTwinTab';
import { WorkerSafetyIncidentCopilotTab } from './WorkerSafetyIncidentCopilotTab';
import { WorkerBackhaulTab } from './WorkerBackhaulTab';
import { LanguageSelector } from '../common/LanguageSelector';

const SIDEBAR_ITEMS = [
  { id: 'Overview', label: 'Overview', icon: LayoutGrid },
  { id: 'Smart Task Management', label: 'Smart Task Management', icon: ClipboardList },
  { id: 'Smart Inventory Operations', label: 'Smart Inventory Operations', icon: Boxes },
  { id: 'Barcode & QR Scanning', label: 'Barcode & QR Scanning', icon: QrCode },
  { id: 'Inbound & Outbound Logistics', label: 'Inbound & Outbound Logistics', icon: Truck },
  { id: 'Cold Chain & Cargo Health', label: 'Cold Chain & Cargo Health', icon: Thermometer },
  { id: 'Warehouse Digital Twin', label: 'Warehouse Digital Twin', icon: Warehouse },
  { id: 'Incident & Safety Reporting', label: 'Incident & Safety Reporting', icon: AlertTriangle },
  { id: 'Worker AI Copilot', label: 'Worker AI Copilot', icon: Bot },
  { id: 'Worker Safety & Performance', label: 'Worker Safety & Performance', icon: ShieldCheck },
  { id: 'Backhaul & Return Load Operations', label: 'Backhaul & Return Load Ops', icon: RefreshCw },
];

export function DistributiveCoveringWorkerApp() {
  const {
    currentUser,
    logout,
    setCurrentRole,
    notifications,
    markAllNotificationsRead,
    showToast,
    alarmMuted,
    isAlarmRinging,
    toggleAlarmMute,
    silenceEmergencyAlarm,
    fetchAllData,
  } = useSystemState();

  const [activeTab, setActiveTab] = useState('Overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [warehouseRole, setWarehouseRole] = useState(
    () => currentUser?.warehouseRole || 'warehouse_worker'
  );
  const [workspace, setWorkspace] = useState(null);
  const [nowTime, setNowTime] = useState(() => new Date());
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNowTime(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch('/api/worker-dc/workspace', {
        headers: { 'x-warehouse-role': warehouseRole },
      });
      if (res.ok) {
        setWorkspace(await res.json());
      }
    } catch (e) {
      console.warn('Worker workspace fetch error:', e);
    }
  }, [warehouseRole]);

  useEffect(() => {
    loadWorkspace();
    const poll = setInterval(loadWorkspace, 4000);
    const unsubscribe = subscribeRealtimeEvent(
      [
        'WORKER_TASK_UPDATED',
        'TASK_ASSIGNED',
        'INVENTORY_UPDATED',
        'PRODUCT_SCANNED',
        'INBOUND_VERIFIED',
        'OUTBOUND_DISPATCHED',
        'WORKER_ISSUE_REPORTED',
        'ISSUE_RESOLVED',
        'BACKHAUL_ASSIGNED',
        'BACKHAUL_DISPATCHED',
        'EMPTY_RETURN_AI_DETECTED',
        'DRIVER_BACKHAUL_INSTRUCTED',
        'STORAGE_SPACE_UPDATED',
        'ALERT_ACKNOWLEDGED',
        'REALTIME_DATA_IMPORTED',
      ],
      () => loadWorkspace()
    );
    return () => {
      clearInterval(poll);
      unsubscribe();
    };
  }, [loadWorkspace]);

  const callWorkerApi = async (url, body = {}) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-warehouse-role': warehouseRole,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || `Action blocked (${res.status})`, 'warning');
      return data;
    }
    await loadWorkspace();
    fetchAllData?.();
    return data;
  };

  const handleTaskTransition = async (taskId, action, evidenceNote = '') => {
    const r = await callWorkerApi(`/api/worker-dc/tasks/${taskId}/transition`, { action, evidenceNote });
    if (r?.success) showToast(`Task ${taskId} updated (${r.task.status})`, 'success');
  };

  const handleAssignTask = async (taskId, workerId, verifyOnly = false) => {
    const r = await callWorkerApi('/api/worker-dc/tasks/assign', { taskId, workerId, verifyOnly });
    if (r?.success) showToast(verifyOnly ? `Task ${taskId} verified by Supervisor` : `Task ${taskId} assigned`, 'success');
  };

  const handleInventoryAction = async (payload) => {
    const r = await callWorkerApi('/api/worker-dc/inventory/action', payload);
    if (r?.success) showToast(r.message || 'Inventory updated', 'success');
  };

  const handleScanCode = async (payload) => {
    const r = await callWorkerApi('/api/worker-dc/scan', payload);
    if (r?.status === 'VERIFIED') showToast(r.message, 'success');
    else if (r?.status === 'DUPLICATE_SCAN') showToast(r.message, 'warning');
    return r;
  };

  const handleVerifyInbound = async (payload) => {
    const r = await callWorkerApi('/api/worker-dc/logistics/inbound-verify', payload);
    if (r?.success) showToast(`Inbound ${payload.manifestId} verified & registered to stock.`, 'success');
  };

  const handleOutboundDispatch = async (payload) => {
    const r = await callWorkerApi('/api/worker-dc/logistics/outbound-dispatch', payload);
    if (r?.success) showToast(`Outbound dispatch confirmed for ${payload.shipmentId} & synced!`, 'success');
  };

  const handleReportIncident = async (payload) => {
    const r = await callWorkerApi('/api/worker-dc/incidents', payload);
    if (r?.success) showToast(`Incident ${r.issue.id} reported & Supervisor alerted.`, 'warning');
  };

  const handleResolveIncident = async (id) => {
    const r = await callWorkerApi(`/api/worker-dc/incidents/${id}/resolve`, {});
    if (r?.success) showToast(`Incident ${id} resolved.`, 'success');
  };

  const handleToggleChecklist = async (checklistId, completed) => {
    await callWorkerApi('/api/worker-dc/safety/checklist', { checklistId, completed });
  };

  const handleUpdatePolicy = async (policyUpdate) => {
    const r = await callWorkerApi('/api/worker-dc/safety/checklist', { policyUpdate });
    if (r?.success) showToast('Warehouse policy updated.', 'success');
  };

  const handleBackhaulStep = async (opportunityId, step) => {
    const r = await callWorkerApi('/api/worker-dc/backhaul/action', { opportunityId, step });
    if (r?.success) showToast(`Backhaul ${opportunityId}: ${r.workflow.dispatchStatus}`, 'success');
  };

  const handleDetectEmptyReturns = async ({ truckId = '', simulated = false } = {}) => {
    const r = await callWorkerApi('/api/worker-dc/backhaul/detect-empty-returns', { truckId, simulated });
    if (r?.success) {
      showToast(
        `${simulated ? '[SIMULATED] ' : ''}AI scanned ${r.detectedCount} empty-return route(s).`,
        'info'
      );
    }
    return r;
  };

  const handleInstructDriver = async ({ opportunityId, truckId = '', mode = 'AUTHORIZE_INSTRUCTION', customNote = '' }) => {
    const r = await callWorkerApi('/api/worker-dc/backhaul/instruct-driver', {
      opportunityId,
      truckId,
      mode,
      customNote,
    });
    if (r?.success) showToast(r.message || 'Driver return-route instruction updated.', 'success');
    return r;
  };

  const handleReserveStorageSpace = async ({ hubId, zoneType = 'AMBIENT', pallets = 20, action = 'RESERVE', note = '' }) => {
    const r = await callWorkerApi('/api/worker-dc/storage-spaces/reserve', {
      hubId,
      zoneType,
      pallets,
      action,
      note,
    });
    if (r?.success) showToast(r.message || 'Regional storage capacity updated.', 'success');
    return r;
  };

  const handleAcknowledgeAlert = async (alertId) => {
    const r = await callWorkerApi('/api/worker-dc/alerts/acknowledge', { alertId });
    if (r?.success) showToast(`Alert ${alertId} acknowledged.`, 'info');
  };

  const handleAskCopilot = async (query) => {
    return callWorkerApi('/api/worker-dc/copilot', { query });
  };

  const toggleShift = async () => {
    const nextStatus = workspace?.shiftState?.status === 'ON_SHIFT' ? 'ON_BREAK' : 'ON_SHIFT';
    const r = await callWorkerApi('/api/worker-dc/shift', { status: nextStatus });
    if (r?.success) showToast(`Shift status set to ${nextStatus}`, 'info');
  };

  const unreadCount = (notifications || []).filter((n) => n && n.unread).length;
  const shiftStatus = workspace?.shiftState?.status || 'ON_SHIFT';

  // Filter tasks, inventory, trucks, and locations when using global top search
  const filteredWorkspace = !searchQuery.trim()
    ? workspace
    : {
        ...workspace,
        tasks: (workspace?.tasks || []).filter((t) =>
          `${t.id} ${t.product} ${t.sku} ${t.location}`.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        inventory: (workspace?.inventory || []).filter((i) =>
          `${i.sku} ${i.name} ${i.location}`.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        outboundShipments: (workspace?.outboundShipments || []).filter((s) =>
          `${s.id} ${s.trackingNumber || ''} ${s.driver || ''} ${s.currentWaypoint || ''}`
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
        ),
        regionalStorageSpaces: (workspace?.regionalStorageSpaces || []).filter((h) =>
          `${h.id} ${h.name} ${h.city} ${h.region}`.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      };

  const renderActiveModule = () => {
    if (activeTab === 'Smart Task Management') {
      return (
        <WorkerTasksInventoryTab
          mode="tasks"
          workspace={filteredWorkspace}
          onTaskTransition={handleTaskTransition}
          onAssignTask={handleAssignTask}
          onInventoryAction={handleInventoryAction}
          onNavigateTab={setActiveTab}
          onReportIncident={handleReportIncident}
        />
      );
    }
    if (activeTab === 'Smart Inventory Operations') {
      return (
        <WorkerTasksInventoryTab
          mode="inventory"
          workspace={filteredWorkspace}
          onTaskTransition={handleTaskTransition}
          onAssignTask={handleAssignTask}
          onInventoryAction={handleInventoryAction}
          onOpenFullStorage={() => setActiveTab('Warehouse Digital Twin')}
        />
      );
    }
    if (activeTab === 'Barcode & QR Scanning') {
      return (
        <WorkerScannerLogisticsTab
          mode="scanner"
          workspace={filteredWorkspace}
          onScanCode={handleScanCode}
        />
      );
    }
    if (activeTab === 'Inbound & Outbound Logistics') {
      return (
        <WorkerScannerLogisticsTab
          mode="logistics"
          workspace={filteredWorkspace}
          onVerifyInbound={handleVerifyInbound}
          onOutboundDispatch={handleOutboundDispatch}
        />
      );
    }
    if (activeTab === 'Cold Chain & Cargo Health') {
      return (
        <WorkerColdChainDigitalTwinTab
          mode="coldchain"
          workspace={filteredWorkspace}
          onReportIncident={handleReportIncident}
        />
      );
    }
    if (activeTab === 'Warehouse Digital Twin') {
      return (
        <WorkerColdChainDigitalTwinTab
          mode="digitaltwin"
          workspace={filteredWorkspace}
          onReportIncident={handleReportIncident}
          onReserveStorageSpace={handleReserveStorageSpace}
        />
      );
    }
    if (activeTab === 'Incident & Safety Reporting') {
      return (
        <WorkerSafetyIncidentCopilotTab
          mode="incidents"
          workspace={filteredWorkspace}
          onReportIncident={handleReportIncident}
          onResolveIncident={handleResolveIncident}
        />
      );
    }
    if (activeTab === 'Worker AI Copilot') {
      return (
        <WorkerSafetyIncidentCopilotTab
          mode="copilot"
          workspace={filteredWorkspace}
          onAskCopilot={handleAskCopilot}
        />
      );
    }
    if (activeTab === 'Worker Safety & Performance') {
      return (
        <WorkerSafetyIncidentCopilotTab
          mode="safety"
          workspace={filteredWorkspace}
          onToggleChecklist={handleToggleChecklist}
          onUpdatePolicy={handleUpdatePolicy}
        />
      );
    }
    if (activeTab === 'Backhaul & Return Load Operations') {
      return (
        <WorkerBackhaulTab
          workspace={filteredWorkspace}
          onBackhaulStep={handleBackhaulStep}
          onDetectEmptyReturns={handleDetectEmptyReturns}
          onInstructDriver={handleInstructDriver}
        />
      );
    }

    return (
      <WorkerOverviewTab
        workspace={filteredWorkspace}
        currentUser={currentUser}
        onNavigateTab={setActiveTab}
        onTaskAction={handleTaskTransition}
        onToggleShift={toggleShift}
        onAcknowledgeAlert={handleAcknowledgeAlert}
      />
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50/40 text-slate-900 font-sans">
      {/* Left Sidebar Navigation — Exact 11 Modules + Distributive Covering Branding */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between h-full shrink-0 select-none">
        <div className="flex-1 overflow-y-auto">
          {/* Brand Header matching reference screenshot */}
          <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-sm tracking-tight leading-tight">
                Distributive Covering
              </div>
              <div className="text-[11px] font-semibold text-blue-600 leading-tight">
                Worker Operations
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Safe Workplace + Shift + Logout Sidebar Footer matching screenshot */}
        <div className="p-3 border-t border-slate-100 space-y-2.5">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-bold text-emerald-900">Safe Workplace</div>
              <div className="text-[10px] font-semibold text-emerald-700">Our Priority &bull;</div>
            </div>
          </div>

          <div className="px-2 flex items-center gap-2 text-[11px] text-slate-600">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="leading-tight">
              <div className="font-semibold text-slate-800">
                Shift: {workspace?.shiftSchedule?.shiftLabel || 'Morning Shift'}
              </div>
              <div className="text-[10px] text-slate-500">
                {workspace?.shiftSchedule?.shiftHours || '08:00 – 16:00'}
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Right Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-3 shrink-0 z-20">
          {/* Global Search */}
          <div className="relative w-64 md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, trucks, or locations..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-full focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <LanguageSelector compact />

            {/* Live Indicator Pill */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-emerald-700">Live</span>
            </div>

            {/* Date & Time Badge matching screenshot */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-semibold">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {nowTime.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} &bull;{' '}
                {nowTime.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Warehouse RBAC Role Selector */}
            <select
              value={warehouseRole}
              onChange={(e) => {
                setWarehouseRole(e.target.value);
                showToast(`Active warehouse RBAC role: ${e.target.value}`, 'info');
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 cursor-pointer"
              title="Test Backend RBAC Role Permissions"
            >
              <option value="warehouse_worker">Warehouse Worker</option>
              <option value="warehouse_supervisor">Warehouse Supervisor</option>
              <option value="warehouse_manager">Warehouse Manager</option>
            </select>

            {/* Alarm Sound Control */}
            <button
              onClick={() => (isAlarmRinging ? silenceEmergencyAlarm() : toggleAlarmMute())}
              className={`p-2 rounded-xl border cursor-pointer ${
                isAlarmRinging
                  ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
                  : alarmMuted
                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                  : 'bg-white text-emerald-600 border-slate-200 hover:bg-slate-50'
              }`}
              title={isAlarmRinging ? 'Silence emergency alarm' : alarmMuted ? 'Unmute alert alarms' : 'Alert alarms active'}
            >
              {isAlarmRinging ? <BellOff className="w-4 h-4" /> : alarmMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Notification Centre */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                title="Notification Centre"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-3">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-900">Notifications ({notifications.length})</span>
                    <button onClick={markAllNotificationsRead} className="text-blue-600 hover:underline cursor-pointer">
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="font-bold text-slate-900">{n.title}</div>
                        <div className="text-[11px] text-slate-600">{n.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Worker Profile & Dashboard Switcher */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 border border-blue-200 font-extrabold flex items-center justify-center text-xs">
                  {String(currentUser?.name || 'Rohit Kumar')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="font-bold text-slate-900 leading-tight">{currentUser?.name || 'Rohit Kumar'}</div>
                  <div className="text-[10px] text-blue-600 font-semibold leading-tight">
                    {workspace?.roleLabel || 'Warehouse Worker'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Switch Dashboard
                  </div>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      setCurrentRole('admin');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                  >
                    <Building className="w-4 h-4 text-blue-600" />
                    <div>
                      <div className="font-bold text-slate-800">1. Existing Admin Dashboard</div>
                      <div className="text-[10px] text-slate-500">Control Tower &amp; Fleet Ops</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      setCurrentRole('customer');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                  >
                    <User className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="font-bold text-slate-800">2. Existing User Dashboard</div>
                      <div className="text-[10px] text-slate-500">Customer Tracking Portal</div>
                    </div>
                  </button>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 overflow-y-auto p-6">{renderActiveModule()}</main>
      </div>
    </div>
  );
}
