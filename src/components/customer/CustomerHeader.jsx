import React, { useState } from 'react';
import {
  Search,
  Bell,
  Calendar,
  ChevronDown,
  LogOut,
  Building,
  Package,
  Settings,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Volume2,
  VolumeX,
  BellOff,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { LanguageSelector } from '../common/LanguageSelector';

export function CustomerHeader({ onOpenSettings }) {
  const {
    currentUser,
    logout,
    setCurrentRole,
    notifications,
    simulationMode,
    setSimulationMode,
    setIsSearchOpen,
    customerProfile,
    setIsUserSettingsOpen,
    alarmMuted,
    isAlarmRinging,
    toggleAlarmMute,
    silenceEmergencyAlarm,
    markAllNotificationsRead,
  } = useSystemState();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const unreadCount = (notifications || []).filter((n) => n && n.unread).length;
  const avatarUrl =
    currentUser?.avatar ||
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80';

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-2xs select-none">
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path
              d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <div className="font-bold text-slate-900 text-sm tracking-tight leading-tight">Distributive</div>
          <div className="font-bold text-blue-600 text-sm tracking-tight leading-tight">Covering</div>
        </div>
      </div>

      {/* Center: Search & Status Badges */}
      <div className="hidden md:flex items-center gap-4 flex-1 max-w-xl mx-4">
        {/* Search Bar */}
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search active orders, packages, or tracking ID..."
            onClick={() => setIsSearchOpen && setIsSearchOpen(true)}
            readOnly
            className="w-full py-1.5 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:bg-white focus:outline-hidden cursor-pointer"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Client Portal Pill */}
        <div className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5 whitespace-nowrap shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
          <span>Client Portal • {customerProfile?.name || 'Customer'} ({customerProfile?.tier || 'Premium customer'})</span>
        </div>

        {/* Live Mode / Simulation Toggle */}
        <button
          onClick={() => setSimulationMode(!simulationMode)}
          className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            simulationMode
              ? 'bg-amber-50 text-amber-700 border-amber-300'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
          title="Toggle Simulation vs Physical Delivery Mode"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${simulationMode ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
          <span>{simulationMode ? 'Simulation Active' : 'Live Mode simulation'}</span>
        </button>
      </div>

      {/* Right: Notifications & Profile Pill */}
      <div className="flex items-center gap-3">
        <LanguageSelector compact />
        {/* Calendar Shortcut */}
        <button
          onClick={() => alert('Today: Sunday, Apr 26, 2026 • Real-time GPS Dispatch Schedule active.')}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          title="Fulfillment Calendar"
        >
          <Calendar className="w-4 h-4" />
        </button>

        {/* Alarm Audio Toggle / Silence */}
        <button
          onClick={() => (isAlarmRinging ? silenceEmergencyAlarm() : toggleAlarmMute())}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            isAlarmRinging
              ? 'bg-rose-600 text-white animate-pulse'
              : alarmMuted
              ? 'text-slate-400 hover:bg-slate-100'
              : 'text-emerald-600 hover:bg-slate-100'
          }`}
          title={
            isAlarmRinging
              ? 'Alarm ringing — Click to silence'
              : alarmMuted
              ? 'Alert sounds muted — Click to unmute'
              : 'Alert sounds active — Click to mute'
          }
        >
          {isAlarmRinging ? <BellOff className="w-4 h-4" /> : alarmMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors relative cursor-pointer"
            title="Operational Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-3 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-xs font-bold text-slate-800">
                <span>Shipment Notifications ({notifications.length})</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[11px] text-blue-600 font-normal cursor-pointer hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
                {notifications.map((n) => (
                  <div key={n.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="font-semibold text-slate-800">{n.title}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{n.message}</div>
                    <div className="text-[10px] text-slate-400 mt-1">{n.time}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Praveen Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all cursor-pointer text-left shadow-2xs"
          >
            <img
              src={avatarUrl}
              alt={customerProfile?.name || 'Customer'}
              className="w-7 h-7 rounded-full object-cover border border-slate-200"
            />
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {customerProfile?.name || 'Praveen'}
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold leading-tight">
                {customerProfile?.tier || '(Customer)'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 text-xs animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 mb-2">
                <div className="font-bold text-slate-900">{customerProfile?.name || 'Praveen'}</div>
                <div className="text-[11px] text-slate-500">{customerProfile?.email || 'praveen@email.com'}</div>
                <div className="text-[10px] text-emerald-600 font-bold mt-0.5">
                  SLA: {customerProfile?.preferredSLA || 'P1 Urgent'} • {customerProfile?.city || 'Pune'}
                </div>
              </div>

              {/* Direct Link to Open User Settings */}
              <button
                onClick={() => {
                  setIsProfileOpen(false);
                  setIsUserSettingsOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200 transition-colors text-left cursor-pointer font-bold mb-2 shadow-2xs"
              >
                <Settings className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <div>
                  <div className="font-bold text-xs text-blue-900">User Settings & Preferences</div>
                  <div className="text-[10px] text-blue-700 font-normal">Edit address, map coordinates & SLA</div>
                </div>
              </button>

              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Switch Perspective
              </div>

              <div className="space-y-1">
                <button
                  onClick={() => {
                    setCurrentRole('admin');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <Building className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-semibold text-xs">Switch to Main Admin Platform</div>
                    <div className="text-[10px] text-slate-500">View central telemetry & disruptions</div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setCurrentRole('worker');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <Package className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-semibold text-xs">3. Distributive Covering (Worker)</div>
                    <div className="text-[10px] text-slate-500">Independent warehouse & backhaul ops</div>
                  </div>
                </button>
              </div>

              <div className="border-t border-slate-100 mt-2 pt-2">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl transition-colors cursor-pointer border border-rose-200"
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

