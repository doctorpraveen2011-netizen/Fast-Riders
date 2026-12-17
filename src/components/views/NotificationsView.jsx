import React, { useState, useEffect, useMemo } from 'react';
import { Bell, AlertTriangle, CheckCircle2, ShieldAlert, Check, Volume2, VolumeX, BellOff, RefreshCw, Inbox } from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

function normalizeItem(n) {
  const isUnread = n.unread !== undefined ? Boolean(n.unread) : n.read === false;
  return {
    ...n,
    unread: isUnread,
    time: n.time || n.timestamp || 'Just now',
    channel: n.channel || 'In-App & Real-Time SSE',
    recipient: n.recipient || 'Logistics Operations',
    type: n.type || 'info',
  };
}

export function NotificationsView() {
  const {
    notifications: contextNotifications = [],
    markAllNotificationsRead,
    markNotificationRead,
    fetchAllData,
    showToast,
    alarmMuted,
    isAlarmRinging,
    toggleAlarmMute,
    silenceEmergencyAlarm,
    triggerTestAlarm,
  } = useSystemState();

  const [filter, setFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (typeof fetchAllData === 'function') {
      fetchAllData();
    }
  }, [fetchAllData]);

  const notifications = useMemo(
    () => (Array.isArray(contextNotifications) ? contextNotifications.map(normalizeItem) : []),
    [contextNotifications]
  );

  const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);
  const criticalCount = useMemo(
    () => notifications.filter((n) => ['danger', 'critical', 'warning'].includes(n.type)).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (filter === 'UNREAD') return notifications.filter((n) => n.unread);
    if (filter === 'ALERTS') return notifications.filter((n) => ['danger', 'critical', 'warning'].includes(n.type));
    if (filter === 'UPDATES') return notifications.filter((n) => ['success', 'info'].includes(n.type));
    return notifications;
  }, [notifications, filter]);

  const handleRefresh = async () => {
    if (typeof fetchAllData !== 'function') return;
    setRefreshing(true);
    try {
      await fetchAllData();
      showToast('Notification feed synchronized', 'info', { silentAudio: true });
    } finally {
      setRefreshing(false);
    }
  };

  const handleMarkAllRead = () => {
    markAllNotificationsRead();
    showToast('All notifications marked as read', 'info', { silentAudio: true });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Multi-Channel Alerts, Notifications & Escalation</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational escalation engine with SMS, email, webhook, and in-app audit tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={() => (isAlarmRinging ? silenceEmergencyAlarm() : toggleAlarmMute())}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
              isAlarmRinging
                ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
                : alarmMuted
                ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {isAlarmRinging ? <BellOff className="w-4 h-4" /> : alarmMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
            {isAlarmRinging ? 'Silence Alarm' : alarmMuted ? 'Alarm Muted' : 'Alarm Sound ON'}
          </button>

          <button
            onClick={triggerTestAlarm}
            className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4 text-amber-600" />
            Test Alarm Sound
          </button>

          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {/* Summary KPI Bar & Filter Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { key: 'ALL', label: `All (${notifications.length})` },
            { key: 'UNREAD', label: `Unread (${unreadCount})` },
            { key: 'ALERTS', label: `Critical & Warnings (${criticalCount})` },
            { key: 'UPDATES', label: `Dispatch & Info (${Math.max(0, notifications.length - criticalCount)})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                filter === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Real-time SSE + Multi-Channel Sync Active
        </div>
      </div>

      {/* Notifications Feed */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Inbox className="w-8 h-8 text-slate-300" />
            <p className="font-semibold text-slate-700 text-sm">No notifications match this filter</p>
            <p>Switch back to All notifications or click Refresh to fetch the latest operational alerts.</p>
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const isDanger = n.type === 'danger' || n.type === 'critical';
            const isWarning = n.type === 'warning';
            const isSuccess = n.type === 'success';
            return (
              <div
                key={n.id}
                className={`bg-white p-4 rounded-xl border transition-all flex items-start gap-3.5 shadow-xs ${
                  n.unread ? 'border-blue-300 bg-blue-50/20' : 'border-slate-200'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    isDanger
                      ? 'bg-red-50 text-red-600'
                      : isWarning
                      ? 'bg-amber-50 text-amber-600'
                      : isSuccess
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-blue-50 text-blue-600'
                  }`}
                >
                  {isDanger && <ShieldAlert className="w-5 h-5" />}
                  {isWarning && <AlertTriangle className="w-5 h-5" />}
                  {isSuccess && <CheckCircle2 className="w-5 h-5" />}
                  {!isDanger && !isWarning && !isSuccess && <Bell className="w-5 h-5" />}
                </div>

                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm">{n.title}</span>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">{n.time}</span>
                  </div>

                  <p className="text-slate-600 mt-1 text-xs leading-relaxed">{n.message}</p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>Channel: <b className="text-slate-700">{n.channel}</b></span>
                    <span>•</span>
                    <span>Target: <b className="text-slate-700">{n.recipient}</b></span>
                    {n.unread && (
                      <div className="ml-auto flex items-center gap-2">
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          UNREAD
                        </span>
                        <button
                          onClick={() => markNotificationRead(n.id)}
                          className="text-[11px] font-semibold text-slate-600 hover:text-blue-600 underline cursor-pointer"
                        >
                          Mark read
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

