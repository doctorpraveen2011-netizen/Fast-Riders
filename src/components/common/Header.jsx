import React, { useState } from 'react';
import {
  Search,
  Bell,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  User,
  ChevronDown,
  Sparkles,
  RefreshCw,
  Layers,
  LogOut,
  Building,
  Package,
  Volume2,
  VolumeX,
  BellOff,
  Cloud,
  Upload,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { LanguageSelector } from './LanguageSelector';

export function Header({ onOpenCloudOps }) {
  const {
    currentUser,
    customerProfile,
    logout,
    currentRole,
    setCurrentRole,
    isSystemOnline,
    notifications,
    setIsSearchOpen,
    simulationMode,
    setSimulationMode,
    triggerSimulatedDisruption,
    simulateGpsTick,
    alarmMuted,
    isAlarmRinging,
    toggleAlarmMute,
    silenceEmergencyAlarm,
    triggerTestAlarm,
    markAllNotificationsRead,
    setIsImportModalOpen,
  } = useSystemState();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const roleMeta = {
    admin: { name: 'Admin', title: 'System Administrator', avatarBg: 'bg-blue-600', roleBadge: 'Super Admin' },
    customer: { name: customerProfile?.name || 'Praveen', title: 'Customer', avatarBg: 'bg-emerald-600', roleBadge: 'Customer' },
    all: { name: 'Executive Overview', title: 'Platform Synchronized View', avatarBg: 'bg-slate-800', roleBadge: 'All Views' },
  };

  const displayName = currentUser?.name || roleMeta[currentRole]?.name || 'Admin';
  const displayBadge = currentUser?.badge || roleMeta[currentRole]?.roleBadge || 'Super Admin';
  const displayEmail = currentUser?.email || customerProfile?.email || 'praveen@email.com';
  const displayAvatar = currentUser?.avatar;

  return (
    <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-30 px-6 flex items-center justify-between gap-4">
      {/* Search Bar with Ctrl+K trigger */}
      <div className="w-48 sm:w-64 md:w-80 shrink-0">
        <button
          onClick={() => setIsSearchOpen(true)}
          className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-all text-left shadow-2xs group cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" />
            <span className="text-slate-500 font-normal truncate text-xs">Search orders, shipments...</span>
          </div>
          <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded shrink-0 ml-2">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Action Controls & Role Switcher */}
      <div className="flex items-center gap-3">
        {/* Simulation Mode Toggle Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-slate-200 bg-slate-50">
          <span className={`w-2 h-2 rounded-full ${simulationMode ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
          <span className="text-slate-600 hidden md:inline">{simulationMode ? 'Simulation Active' : 'Live Mode'}</span>
          <button
            onClick={() => setSimulationMode(!simulationMode)}
            className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold ml-1 cursor-pointer underline"
          >
            {simulationMode ? 'Switch Live' : 'Simulate'}
          </button>
        </div>

        {/* Quick Simulation Trigger Buttons */}
        {simulationMode && (
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              onClick={triggerSimulatedDisruption}
              className="px-2.5 py-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 flex items-center gap-1"
              title="Inject Late Shipment Disruption"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              +Inject Delay
            </button>
            <button
              onClick={simulateGpsTick}
              className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 flex items-center gap-1"
              title="Advance Vehicle Telemetry"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
              GPS Tick
            </button>
          </div>
        )}

        {/* System Online Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>System Online</span>
          <span className="text-emerald-500 hidden xl:inline">• All services running</span>
        </div>

        {/* AWS Cloud & DevOps Quick Jump Pill */}
        {onOpenCloudOps && (
          <button
            onClick={onOpenCloudOps}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
            title="Open AWS Cloud Computing, ECS Auto-Scaler, CloudWatch Alarms & DevOps CI/CD"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-600" />
            <span>AWS ap-south-1</span>
          </button>
        )}

        {/* Real-Time Language Switcher */}
        <LanguageSelector compact />

        {/* Real-Time CSV/JSON Data Import Trigger */}
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
          title="Import live CSV/JSON Orders, GPS Telemetry, Backhaul Loads or Alerts"
        >
          <Upload className="w-3.5 h-3.5 text-blue-600" />
          <span>Import Data</span>
        </button>

        {/* Alarm Sound Toggle / Silence Active Siren */}
        <button
          onClick={() => (isAlarmRinging ? silenceEmergencyAlarm() : toggleAlarmMute())}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
            isAlarmRinging
              ? 'bg-rose-600 text-white border-rose-700 animate-pulse shadow-xs'
              : alarmMuted
              ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title={
            isAlarmRinging
              ? 'Emergency alarm sounding — Click to silence'
              : alarmMuted
              ? 'Alert alarms muted — Click to unmute'
              : 'Alert alarms enabled — Click to mute'
          }
        >
          {isAlarmRinging ? (
            <BellOff className="w-3.5 h-3.5 text-white" />
          ) : alarmMuted ? (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
          )}
          <span className="hidden xl:inline">
            {isAlarmRinging ? 'Silence Alarm' : alarmMuted ? 'Muted' : 'Sound ON'}
          </span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-3">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="font-semibold text-sm text-slate-800">Operational Alerts ({notifications.length})</span>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={triggerTestAlarm}
                    className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded cursor-pointer"
                  >
                    Test Alarm
                  </button>
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs text-blue-600 cursor-pointer hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors flex gap-2.5 items-start">
                    <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${(n.type === 'danger' || n.type === 'critical') ? 'bg-red-500' : n.type === 'warning' ? 'bg-amber-500' : n.type === 'success' ? 'bg-emerald-500' : 'bg-blue-500'}`}></span>
                    <div className="flex-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.time || n.timestamp || 'Just now'}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Role Switcher Pill & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left shadow-xs cursor-pointer"
          >
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-2xs"
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-full ${
                  currentUser?.role === 'customer'
                    ? 'bg-emerald-600'
                    : 'bg-blue-600'
                } text-white flex items-center justify-center font-bold text-xs shadow-xs`}
              >
                {displayName[0]}
              </div>
            )}
            <div className="hidden md:block">
              <div className="text-xs font-bold text-slate-800 leading-tight flex items-center gap-1.5">
                {displayName}
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  {displayBadge}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-normal">{displayEmail}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isRoleDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 p-2.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 mb-2">
                <div className="flex items-center gap-2.5">
                  {displayAvatar ? (
                    <img src={displayAvatar} alt={displayName} className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-sm">
                      {displayName[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-slate-900 truncate">{displayName}</div>
                    <div className="text-[11px] text-slate-500 truncate">{displayEmail}</div>
                    <div className="text-[10px] font-semibold text-blue-600 mt-0.5">{displayBadge}</div>
                  </div>
                </div>
              </div>

              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Switch Platform Perspective
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setCurrentRole('admin');
                    setIsRoleDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                    currentRole === 'admin' ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Building className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">1. Main Admin Platform</div>
                    <div className="text-[10px] text-slate-500 font-normal">Full supply chain, GIS telemetry & recovery</div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setCurrentRole('customer');
                    setIsRoleDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                    currentRole === 'customer' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">2. Customer Portal ({customerProfile?.name || 'Praveen'})</div>
                    <div className="text-[10px] text-slate-500 font-normal">Photo evidence, receipts, approvals & SLA</div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setCurrentRole('worker');
                    setIsRoleDropdownOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                    currentRole === 'worker' ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">3. Distributive Covering (Worker)</div>
                    <div className="text-[10px] text-slate-500 font-normal">Warehouse ops, QR scan, Cold-Chain & Backhaul</div>
                  </div>
                </button>
              </div>

              {/* Logout / Switch User Button */}
              <div className="border-t border-slate-100 mt-2 pt-2">
                <button
                  onClick={() => {
                    setIsRoleDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer border border-rose-200"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>Sign Out / Switch User ID</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

