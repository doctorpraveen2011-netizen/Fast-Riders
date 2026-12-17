import React, { useState } from 'react';
import { Thermometer, Droplets, AlertTriangle, Warehouse, ShieldAlert, Info } from 'lucide-react';
import { WorkerRegionalStoragePanel } from './WorkerRegionalStoragePanel';

export function WorkerColdChainDigitalTwinTab({
  mode = 'coldchain',
  workspace,
  onReportIncident,
  onReserveStorageSpace,
}) {
  const zones = workspace?.coldChainZones || [];
  const twinZones = workspace?.warehouseZonesTwin || [];
  const [selectedZone, setSelectedZone] = useState(twinZones[0] || null);

  if (mode === 'digitaltwin') {
    const active = selectedZone || twinZones[0];
    const colorMap = {
      GREEN: { bg: 'bg-emerald-50 border-emerald-400 text-emerald-900', dot: 'bg-emerald-500', label: 'Available' },
      YELLOW: { bg: 'bg-amber-50 border-amber-400 text-amber-900', dot: 'bg-amber-500', label: 'Attention Required' },
      RED: { bg: 'bg-rose-50 border-rose-400 text-rose-900', dot: 'bg-rose-600', label: 'Critical / Blocked' },
      BLUE: { bg: 'bg-blue-50 border-blue-400 text-blue-900', dot: 'bg-blue-600', label: 'Cold-Chain Storage' },
    };

    return (
      <div className="space-y-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-blue-600" />
              <span>Warehouse Digital Twin (Racks, Bins, Docks, Cold Storage &amp; Safety Routes)</span>
            </h2>
            <p className="text-xs text-slate-500">
              Select any storage rack, aisle, or loading bay to inspect authorized inventory occupancy &amp; hazards.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            {Object.values(colorMap).map((c) => (
              <span key={c.label} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200">
                <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                {c.label}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive Floor Grid */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Main Warehouse Floor Topology</span>
              <span>Evacuation Corridor: North &amp; East Exits Clear (Except Aisle C1)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {twinZones.map((z) => {
                const st = colorMap[z.status] || colorMap.GREEN;
                const isSel = active?.id === z.id;
                return (
                  <button
                    key={z.id}
                    onClick={() => setSelectedZone(z)}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${st.bg} ${
                      isSel ? 'ring-2 ring-blue-600 shadow-md' : 'hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs">{z.id}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                    </div>
                    <div className="font-bold text-sm mt-1">{z.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{z.zone}</div>
                    <div className="mt-2 pt-2 border-t border-black/10 flex items-center justify-between text-[11px] font-mono">
                      <span>Occ: {z.occupancyPct}%</span>
                      <span>{z.tempC}°C</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Zone Inspector */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Zone / Rack Inspector</h3>
            {active && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-mono text-xs font-bold text-blue-700">{active.id}</div>
                  <div className="font-extrabold text-base text-slate-900">{active.label}</div>
                  <div className="text-slate-500">Zone Type: {active.zone}</div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-200">
                    <div className="text-slate-500">SKU / Item</div>
                    <div className="font-mono font-bold text-slate-900">{active.sku}</div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200">
                    <div className="text-slate-500">Stock / Cap</div>
                    <div className="font-mono font-bold text-slate-900">
                      {active.stock} / {active.capacity}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200">
                    <div className="text-slate-500">Occupancy</div>
                    <div className="font-mono font-bold text-slate-900">{active.occupancyPct}%</div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200">
                    <div className="text-slate-500">Zone Temp</div>
                    <div className="font-mono font-bold text-slate-900">{active.tempC}°C</div>
                  </div>
                </div>

                {active.status === 'RED' && (
                  <button
                    onClick={() =>
                      onReportIncident?.({
                        category: 'Blocked Warehouse Aisle',
                        location: active.id,
                        priority: 'Critical',
                        description: `${active.label} obstruction flagged via Warehouse Digital Twin`,
                      })
                    }
                    className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Escalate Blocked Aisle Incident
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Regional Storage Space Details Around Region */}
        <WorkerRegionalStoragePanel
          workspace={workspace}
          onReserveStorageSpace={onReserveStorageSpace}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-blue-600" />
            <span>Cold Chain &amp; Cargo Health Telemetry</span>
          </h2>
          <p className="text-xs text-slate-500">
            Continuous chamber monitoring, threshold alerts, temperature trend curves &amp; quarantine recommendations.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          <span>Sensor Feed Label: SIMULATED_IOT_SENSOR (Connect physical BLE/MQTT probe to switch live)</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {zones.map((z) => {
          const dev = z.status !== 'OPTIMAL';
          return (
            <div
              key={z.id}
              className={`bg-white rounded-xl border p-4 shadow-2xs space-y-3 ${
                dev ? 'border-rose-300 ring-1 ring-rose-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold text-slate-400">{z.id} &bull; {z.sensorSource}</span>
                  <h3 className="font-bold text-sm text-slate-900">{z.name}</h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    dev ? 'bg-rose-600 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {z.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] text-slate-500">Temperature</div>
                  <div className={`text-xl font-extrabold font-mono ${dev ? 'text-rose-600' : 'text-slate-900'}`}>
                    {z.tempC}°C
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Band: {z.thresholdMinC}°C &ndash; {z.thresholdMaxC}°C
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-blue-500" /> Humidity
                  </div>
                  <div className="text-xl font-extrabold font-mono text-slate-900">{z.humidityPct}%</div>
                  <div className="text-[10px] text-slate-400">Chamber RH</div>
                </div>
              </div>

              {/* Trend Bar Sparkline */}
              <div>
                <div className="text-[10px] text-slate-400 mb-1">Recent 6-interval temperature trend</div>
                <div className="h-12 flex items-end gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  {(z.trend || []).map((val, idx) => (
                    <div
                      key={idx}
                      className={`flex-1 rounded-t ${val > z.thresholdMaxC ? 'bg-rose-500' : 'bg-blue-500'}`}
                      style={{ height: `${Math.min(100, Math.max(20, (val / 25) * 100))}%` }}
                      title={`${val}°C`}
                    />
                  ))}
                </div>
              </div>

              {z.quarantineRecommended && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Quarantine Hold Recommended</span>
                  </div>
                  <button
                    onClick={() =>
                      onReportIncident?.({
                        category: 'Temperature Violation',
                        location: z.name,
                        priority: 'Critical',
                        description: `Chamber ${z.id} reached ${z.tempC}°C above ${z.thresholdMaxC}°C limit. Quarantine inspection initiated.`,
                      })
                    }
                    className="w-full py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Flag Quarantine &amp; Notify Supervisor
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
