import React, { useState, useEffect } from 'react';
import { Settings, ShieldCheck, Save, Sliders, Database, Key, Radio, Cloud, GitBranch } from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { SecurityOperationsCenter } from '../security/SecurityOperationsCenter';
import { CloudDevSecOpsPanel } from '../security/CloudDevSecOpsPanel';

export function SettingsView({ initialTab = 'policy' }) {
  const { showToast } = useSystemState();
  const [settingsTab, setSettingsTab] = useState(initialTab); // 'policy' | 'cloud' | 'devsecops' | 'soc'

  useEffect(() => {
    if (initialTab) setSettingsTab(initialTab);
  }, [initialTab]);
  const [settings, setSettings] = useState({
    systemMode: 'Live Hybrid',
    autoRecoveryEnabled: true,
    maxAutoApprovalCostDelta: 500,
    trafficApiProvider: 'Google Maps Distance Matrix & Traffic Live',
    weatherProvider: 'IMD Monsoon Real-Time Doppler',
    calibrationToleranceMins: 15,
    telemetryHeartbeatSeconds: 5,
  });

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch((err) => console.warn('Failed to fetch settings:', err));
  }, []);

  const handleSave = async () => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        showToast('System configuration & policy parameters saved!', 'success');
      }
    } catch (err) {
      console.warn('Save settings error:', err);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Configuration, Cloud AWS/ML, DevSecOps &amp; AI SOC</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational priority rules, Cloud Infrastructure &amp; ML services, DevSecOps CI/CD pipeline, and Security Operations Center
          </p>
        </div>

        {settingsTab === 'policy' && (
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Configurations
          </button>
        )}
      </div>

      {/* Settings Navigation Tabs: Settings -> Policy | Cloud AWS/ML | DevSecOps | Advanced Security -> SOC */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-2xs text-xs">
        {[
          { id: 'policy', label: 'Policy & GIS Settings', icon: Sliders },
          { id: 'cloud', label: 'Cloud Computing (AWS & ML)', icon: Cloud },
          { id: 'devsecops', label: 'DevSecOps CI/CD Pipeline', icon: GitBranch },
          { id: 'soc', label: 'Advanced Security → Security Operations Center (SOC)', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = settingsTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSettingsTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#123670] text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {settingsTab === 'cloud' && <CloudDevSecOpsPanel mode="cloud" showToast={showToast} />}
      {settingsTab === 'devsecops' && <CloudDevSecOpsPanel mode="devsecops" showToast={showToast} />}
      {settingsTab === 'soc' && <SecurityOperationsCenter showToast={showToast} />}

      {settingsTab === 'policy' && (
        <div className="space-y-6 max-w-4xl">

      {/* Policy Rules Settings Card */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 font-bold text-slate-900 text-sm">
          <Sliders className="w-4 h-4 text-blue-600" />
          <span>Operational Priority Engine & Recovery Thresholds</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Max Auto-Approval Cost Delta (₹)</label>
            <input
              type="number"
              value={settings.maxAutoApprovalCostDelta}
              onChange={(e) => setSettings({ ...settings, maxAutoApprovalCostDelta: Number(e.target.value) })}
              className="w-full border border-slate-200 rounded-lg p-2 text-slate-900 font-mono focus:outline-none focus:border-blue-500"
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Auto-execute recovery proposals if cost is below this threshold without manual admin sign-off.
            </span>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Telemetry Heartbeat Interval</label>
            <select
              value={settings.telemetryHeartbeatSeconds}
              onChange={(e) => setSettings({ ...settings, telemetryHeartbeatSeconds: Number(e.target.value) })}
              className="w-full border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-blue-500 bg-white"
            >
              <option value={3}>3 Seconds (High Frequency / Urban Corridors)</option>
              <option value={5}>5 Seconds (Standard Commercial Telemetry)</option>
              <option value={15}>15 Seconds (Long-Haul Highway Battery Saver)</option>
            </select>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Frequency of cellular GPS beacon transmissions from vehicle MH-12-AB-4587.
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <div>
            <div className="font-semibold text-slate-800">Autonomous Disruption Recovery Optimizer</div>
            <div className="text-[11px] text-slate-500">Allow system to dynamically propose bypass routes and dispatch standby vans</div>
          </div>
          <button
            onClick={() => setSettings({ ...settings, autoRecoveryEnabled: !settings.autoRecoveryEnabled })}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
              settings.autoRecoveryEnabled ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                settings.autoRecoveryEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            ></div>
          </button>
        </div>
      </div>

      {/* External Integration Endpoints */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 font-bold text-slate-900 text-sm">
          <Key className="w-4 h-4 text-emerald-600" />
          <span>External Telemetry & GIS Integrations</span>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
            <div>
              <div className="font-semibold text-slate-800">Google Maps Tile & Distance Matrix Service</div>
              <div className="text-[11px] text-slate-500">Live Roadmap, Satellite, Hybrid & Route Polylines</div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
              CONNECTED
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
            <div>
              <div className="font-semibold text-slate-800">IMD Doppler Weather Radar Feed</div>
              <div className="text-[11px] text-slate-500">Monsoon Flooding & Ghat Precipitation Alerts (NH-48)</div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
              CONNECTED
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
            <div>
              <div className="font-semibold text-slate-800">Relational Database Engine (PostgreSQL / In-Memory Store)</div>
              <div className="text-[11px] text-slate-500">ACID Atomic Stock Reservations & Immutable Audit Ledger</div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200">
              AUTHORITATIVE
            </span>
          </div>
        </div>
      </div>
        </div>
      )}
    </div>
  );
}

