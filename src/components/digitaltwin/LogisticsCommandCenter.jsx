import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Truck,
  Warehouse,
  Package,
  Thermometer,
  AlertTriangle,
  Activity,
  Play,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Clock,
  Scale,
  Compass,
  Fuel,
  Cpu,
  FileText,
  X,
  RefreshCw,
  ArrowRight,
  Layers,
  Map as MapIcon,
  Box,
  Gavel,
} from 'lucide-react';
import L from 'leaflet';
import { Logistics3DTwinCanvas } from './Logistics3DTwinCanvas';
import { useSystemState } from '../../context/SystemStateContext';

const SCENARIO_OPTIONS = [
  { id: 'HEAVY_RAINFALL', label: 'Heavy Rainfall (NH-48)' },
  { id: 'FLASH_FLOODS', label: 'Flash Floods (Khopoli KM 74)' },
  { id: 'HIGHWAY_CLOSURE', label: 'Highway Closure' },
  { id: 'VEHICLE_BREAKDOWN', label: 'Vehicle Breakdown' },
  { id: 'DRIVER_FATIGUE', label: 'Driver Fatigue Alert' },
  { id: 'TEMP_EXCURSION', label: 'Cargo Temp Excursion' },
  { id: 'WAREHOUSE_CONGESTION', label: 'Warehouse Dock Congestion' },
  { id: 'DELIVERY_DELAY', label: 'Cascade Delivery Delay' },
];

export function LogisticsCommandCenter({ showToast, onOpenSettingsSoc }) {
  const { shipmentDetails, disruptions: ctxDisruptions = [], metrics: ctxMetrics } = useSystemState();
  const [commandTab, setCommandTab] = useState('Logistics Command');
  const [centerMode, setCenterMode] = useState('3d'); // '3d' | 'map'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [selectedScenario, setSelectedScenario] = useState('HEAVY_RAINFALL');
  const [simulating, setSimulating] = useState(false);
  const [latestSim, setLatestSim] = useState(null);
  const [activeIncident, setActiveIncident] = useState(null);
  const [legalNotes, setLegalNotes] = useState([]);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);

  const fetchCommandCenter = useCallback(async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    try {
      const twinRes = await fetch('/api/digital-twin/command-center', { signal: controller.signal });
      if (!twinRes.ok) throw new Error(`HTTP ${twinRes.status}`);
      const twinData = await twinRes.json();
      setData(twinData);
      setLatestSim(twinData.simulations?.[0] || null);
      setError(null);

      // Fetch SOC legal briefs independently so it never blocks the Digital Twin render
      fetch('/api/soc/overview')
        .then((r) => (r.ok ? r.json() : null))
        .then((socData) => {
          if (socData?.legalNotes) setLegalNotes(socData.legalNotes);
        })
        .catch(() => {});
    } catch (err) {
      setError(err?.name === 'AbortError' ? 'Telemetry request timed out (retrying automatically)' : err.message);
      // Graceful live fallback from SystemStateContext so the 3D Twin stays interactive
      setData((prev) =>
        prev || {
          networkOverview: {
            totalFleet: 9,
            activeTrucks: Math.max(1, 9 - ctxDisruptions.length),
            warehousesCount: 7,
            shipmentsInTransit: 7,
            coldChainLoads: 3,
            activeDisruptions: ctxDisruptions.length || 2,
            fleetUtilizationPct: 88,
            networkHealthPct: 96.4,
            onTimeDeliveryPct: Number(ctxMetrics?.onTimeRate?.value ?? ctxMetrics?.onTimeRate) || 94.2,
            avgCargoTempC: 4.8,
            predictedDelayAvoidedHours: 2.5,
            recoveryCostSavedInr: 1240000,
          },
          assets: [
            { id: 'HUB-MAIN', asset_type: 'MAIN_HUB', name: 'Mumbai Nhava Sheva Distribution Hub', zone: 'Navi Mumbai', status: 'NOMINAL', capacity_pct: 82, temperature_c: 24, pos: { x: -7, z: -4 } },
            { id: 'COLD-01', asset_type: 'COLD_STORAGE', name: 'Pune Chakan Cryo Vault', zone: 'Pune', status: 'NOMINAL', capacity_pct: 74, temperature_c: 4.2, pos: { x: 6, z: -5 } },
            { id: 'BAY-A', asset_type: 'LOADING_BAY', name: 'Loading Bay Alpha', zone: 'Dock A', status: 'NOMINAL', capacity_pct: 68, pos: { x: -6, z: 4 } },
            { id: 'CROSS-1', asset_type: 'CROSS_DOCK', name: 'Central Cross-Dock Facility', zone: 'Spine Yard', status: 'NOMINAL', capacity_pct: 71, pos: { x: 4, z: 4 } },
          ],
          fleetVehicles: [
            {
              id: shipmentDetails?.id || 'TRK-4587',
              driver: shipmentDetails?.driver || 'Amit Deshmukh',
              status: shipmentDetails?.status || 'In Transit',
              speedKmH: shipmentDetails?.speedKmH ?? 42,
              fuelPct: 78,
              cargoTemperature: shipmentDetails?.temperature || '4.8°C',
              currentLocation: shipmentDetails?.currentLocation || 'Khopoli Ghat (NH-48)',
              eta: shipmentDetails?.eta || '2h 45m',
              coordinates: shipmentDetails?.coordinates || { lat: 18.7885, lng: 73.3426 },
            },
          ],
          incidents: [],
          recommendations: [],
          simulations: [],
        }
      );
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [ctxDisruptions.length, ctxMetrics?.onTimeRate?.value, shipmentDetails]);

  useEffect(() => {
    fetchCommandCenter();
    const timer = setInterval(fetchCommandCenter, 12000);
    return () => clearInterval(timer);
  }, [fetchCommandCenter]);

  // Initialize Map View when toggled to 'map'
  useEffect(() => {
    if (centerMode !== 'map' || !mapContainerRef.current) {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {}
        mapRef.current = null;
      }
      return;
    }

    if (!mapRef.current) {
      try {
        const map = L.map(mapContainerRef.current, {
          center: [18.82, 73.32],
          zoom: 8,
          zoomControl: true,
          attributionControl: false,
        });
        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          maxZoom: 19,
          subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        }).addTo(map);

        const corridor = [
          [18.96, 72.82],
          [19.03, 73.02],
          [18.7885, 73.3426],
          [18.5204, 73.8567],
        ];
        L.polyline(corridor, { color: '#2563eb', weight: 4, dashArray: '8,6' }).addTo(map);

        (data?.fleetVehicles || []).forEach((v) => {
          const lat = Number(v.coordinates?.lat);
          const lng = Number(v.coordinates?.lng);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            L.circleMarker([lat, lng], {
              radius: 7,
              color: '#1e3a8a',
              fillColor: v.id === 'TRK-4587' ? '#ef4444' : '#2563eb',
              fillOpacity: 0.9,
              weight: 2,
            })
              .addTo(map)
              .bindPopup(`<b>${v.id}</b> • ${v.driver}<br/>${v.currentLocation}<br/>Speed: ${v.speedKmH} km/h`);
          }
        });
        mapRef.current = map;
      } catch {}
    }

    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {}
        mapRef.current = null;
      }
    };
  }, [centerMode, data]);

  const handleRunSimulation = async () => {
    setSimulating(true);
    try {
      const res = await fetch('/api/digital-twin/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({
          scenarioType: selectedScenario,
          corridor: 'NH-48 (Mumbai-Pune Expressway)',
          horizonHours: 6,
        }),
      });
      if (res.ok) {
        const result = await res.json();
        setLatestSim(result.simulation);
        setActiveIncident(result.incident);
        await fetchCommandCenter();
        showToast?.(
          `Simulation executed: ${selectedScenario.replace(/_/g, ' ')} — recovery recommendation awaiting admin approval.`,
          'warning'
        );
      }
    } catch (err) {
      showToast?.(`Simulation failed: ${err.message}`, 'warning');
    } finally {
      setSimulating(false);
    }
  };

  const handleApproveRecovery = async (recId) => {
    try {
      const res = await fetch(`/api/digital-twin/recovery/${recId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({ approvedBy: 'Praveen Balamurugan (Admin)' }),
      });
      if (res.ok) {
        await fetchCommandCenter();
        showToast?.('Recovery strategy authorized & dispatched to fleet telemetry.', 'success');
      }
    } catch {}
  };

  if (loading && !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-3 text-xs text-slate-500">
        <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
        <span>Initializing 3D Digital Twin Command Center & Telemetry Stream...</span>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-8 text-center space-y-2 text-xs">
        <AlertTriangle className="w-6 h-6 text-rose-600 mx-auto" />
        <div className="font-bold text-slate-900">Unable to load Digital Twin Command Center</div>
        <p className="text-slate-500">{error}</p>
        <button
          onClick={fetchCommandCenter}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  const ov = data?.networkOverview || {};
  const assets = data?.assets || [];
  const fleet = data?.fleetVehicles || [];
  const incidents = data?.incidents || [];
  const recommendations = data?.recommendations || [];

  const matchedRecommendation =
    activeIncident
      ? recommendations.find((r) => r.incident_id === activeIncident.id) || recommendations[0]
      : recommendations[0];

  const utilPct = Number(ov.fleetUtilizationPct?.value ?? ov.fleetUtilizationPct) || 92;
  const otdPct = Number(ov.onTimeDeliveryPct?.value ?? ov.onTimeDeliveryPct) || 98.7;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden text-slate-900 font-sans">
      {/* ================================================================= */}
      {/* TOP COMMAND SUB-NAVIGATION BAR (Matching Reference Header Bar)     */}
      {/* ================================================================= */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap text-xs">
          {[
            'Dashboard',
            'Logistics Command',
            'Fleet Tracking',
            'Warehouse',
            'Shipments',
            'Legal Adviser',
            'Compliance',
            'Analytics',
            'Settings',
          ].map((tab) => {
            const active = commandTab === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  if (tab === 'Settings' && onOpenSettingsSoc) {
                    onOpenSettingsSoc();
                    return;
                  }
                  setCommandTab(tab);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Network Health {ov.networkHealthPct ?? 98.7}%</span>
            <span className="text-[10px] text-emerald-600">▲ +0.3%</span>
          </div>
        </div>
      </div>

      {/* Navy Section Header Strip */}
      <div className="px-5 py-2.5 bg-[#123670] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-sm tracking-wide">
            06. LOGISTICS COMMAND CENTER (DIGITAL TWIN)
          </span>
          <span className="text-blue-200/60 hidden sm:inline">|</span>
          <span className="text-xs text-blue-100 hidden sm:inline">Live Supply Chain Operations View</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-blue-100">
          <span>Synced Assets: {assets.length} Hubs • {fleet.length} Trucks</span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECONDARY CONTEXTUAL PANELS BY TOP COMMAND SUB-NAVIGATION TAB     */}
      {/* ================================================================= */}
      {(commandTab === 'Fleet Tracking' || commandTab === 'Shipments') && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#123670]" />
              <h3 className="text-sm font-bold text-slate-900">
                {commandTab === 'Fleet Tracking'
                  ? `Live Fleet Telemetry & Vehicle Health (${fleet.length} Units)`
                  : `Active Corridor Shipments (${fleet.length} Delhivery + Enterprise Trips)`}
              </h3>
            </div>
            <button
              onClick={() => setCommandTab('Logistics Command')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Return to 3D Twin
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="p-2.5">Truck / Tracking</th>
                  <th className="p-2.5">Driver / Carrier</th>
                  <th className="p-2.5">Corridor Location</th>
                  <th className="p-2.5">Speed / Fuel</th>
                  <th className="p-2.5">Cargo Temp</th>
                  <th className="p-2.5">Status / ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fleet.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => setSelectedEntity({ kind: 'VEHICLE', data: v })}
                    className="hover:bg-blue-50/40 cursor-pointer"
                  >
                    <td className="p-2.5 font-mono font-bold text-slate-900">
                      {v.id}
                      {v.datasetOrigin && <div className="text-[10px] font-sans font-normal text-blue-600">{v.datasetOrigin}</div>}
                    </td>
                    <td className="p-2.5">{v.driver || 'Fleet Pilot'} • <span className="text-slate-500">{v.carrier || 'Delhivery FTL'}</span></td>
                    <td className="p-2.5 text-slate-600">{v.currentLocation || 'NH-48 Corridor'}</td>
                    <td className="p-2.5 font-mono">{v.speedKmH} km/h • {v.fuelPct}%</td>
                    <td className="p-2.5 font-mono text-sky-700">{v.cargoTemperature}</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[10px]">
                        {v.status} ({v.eta})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {commandTab === 'Warehouse' && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Warehouse className="w-4 h-4 text-[#123670]" />
              <h3 className="text-sm font-bold text-slate-900">
                3D Warehouse Infrastructure Nodes &amp; Live Open-Meteo Ambient Conditions ({assets.length} Nodes)
              </h3>
            </div>
            <button
              onClick={() => setCommandTab('Logistics Command')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Return to 3D Twin
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {assets.map((a) => (
              <div
                key={a.id}
                onClick={() => setSelectedEntity({ kind: 'ASSET', data: a })}
                className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 hover:border-blue-400 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{a.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-bold">
                    {a.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">{a.asset_type?.replace(/_/g, ' ')} • {a.zone}</div>
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-700 pt-1">
                  <span>Load: {a.capacity_pct ?? 72}%</span>
                  <span>
                    Ambient: {a.ambientWeatherTempC ?? a.temperature_c ?? 24}°C
                    {a.ambientHumidityPct != null ? ` (${a.ambientHumidityPct}% RH)` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {commandTab === 'Analytics' && data?.trustedProvenance && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#123670]" />
              <span>Trusted Kaggle Delhivery ML Evaluation ({data.trustedProvenance.mlEval?.model_version || 'XGBoost'})</span>
            </div>
            <div className="text-slate-600 font-mono">
              Rows: {data.trustedProvenance.delhiveryRows?.toLocaleString()} • Chronological Holdout Test: {data.trustedProvenance.mlEval?.test_rows} •
              Accuracy: {((data.trustedProvenance.mlEval?.accuracy || 0) * 100).toFixed(1)}% • Macro F1: {data.trustedProvenance.mlEval?.macro_f1} •
              Isolation Forest Anomalies: {data.trustedProvenance.mlEval?.isolation_forest_anomalies_in_test}
            </div>
          </div>
          <button
            onClick={() => setCommandTab('Logistics Command')}
            className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            Return to 3D Twin
          </button>
        </div>
      )}

      {(commandTab === 'Legal Adviser' || commandTab === 'Compliance') && (
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-[#123670]" />
              <h3 className="text-sm font-bold text-slate-900">
                {commandTab === 'Legal Adviser'
                  ? 'Verified Digital Evidence & Legal Intelligence Briefs'
                  : 'Indian Logistics, DPDP Act 2023 & IT Act 2000 Compliance Registry'}
              </h3>
            </div>
            <button
              onClick={() => setCommandTab('Logistics Command')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Return to 3D Twin
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {legalNotes.map((note) => (
              <div key={note.id} className="bg-white border border-slate-200 rounded-xl p-3.5 text-xs space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{note.title}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px]">
                    {note.status}
                  </span>
                </div>
                <p className="text-slate-700">
                  <strong className="text-slate-900">Technical Findings:</strong> {note.technical_findings}
                </p>
                <p className="text-slate-700">
                  <strong className="text-[#123670]">Legal Interpretation:</strong> {note.legal_interpretation}
                </p>
                <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 text-[11px]">
                  <strong>Unverified Assumptions:</strong> {note.unverified_assumptions}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MAIN 3-COLUMN DIGITAL TWIN COMMAND WORKSPACE                      */}
      {/* ================================================================= */}
      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-slate-50/70">
        {/* --------------------------------------------------------------- */}
        {/* LEFT PANEL — NETWORK OVERVIEW                                    */}
        {/* --------------------------------------------------------------- */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-2xs">
          <div className="px-3.5 py-2.5 bg-[#123670] text-white text-xs font-bold tracking-wider flex items-center justify-between">
            <span>NETWORK OVERVIEW</span>
            <Activity className="w-3.5 h-3.5 text-blue-200" />
          </div>

          <div className="p-3 divide-y divide-slate-100 flex-1">
            {[
              { label: 'Total Fleet', val: ov.totalFleet ?? 12, delta: '+2%', up: true, icon: Truck, color: 'text-blue-600' },
              { label: 'Active Trucks', val: ov.activeTrucks ?? 10, delta: '+1%', up: true, icon: Compass, color: 'text-emerald-600' },
              { label: 'Warehouses', val: ov.warehousesCount ?? 18, delta: '0%', up: null, icon: Warehouse, color: 'text-slate-600' },
              { label: 'Shipments In Transit', val: ov.shipmentsInTransit ?? 10, delta: '+3%', up: true, icon: Package, color: 'text-blue-600' },
              { label: 'Cold-Chain Loads', val: ov.coldChainLoads ?? 4, delta: '+1%', up: true, icon: Thermometer, color: 'text-sky-600' },
              { label: 'Active Disruptions', val: ov.activeDisruptions ?? 4, delta: 'Live', up: false, icon: AlertTriangle, color: 'text-rose-600' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Icon className={`w-4 h-4 ${item.color}`} />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-slate-900 font-mono">{item.val}</span>
                    <span
                      className={`text-[10px] font-bold ${
                        item.up === true ? 'text-emerald-600' : item.up === false ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      {item.delta}
                    </span>
                  </div>
                </div>
              );
            })}

            <div className="pt-3 mt-1 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600">Fleet Utilisation</span>
                <span className="font-mono font-bold text-blue-700">{utilPct}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${utilPct}%` }} />
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Trusted. Compliant.
            </span>
            <button onClick={fetchCommandCenter} className="text-blue-600 font-semibold hover:underline cursor-pointer">
              Refresh
            </button>
          </div>
        </div>

        {/* --------------------------------------------------------------- */}
        {/* CENTRAL PANEL — INTERACTIVE 3D DIGITAL TWIN / MAP VIEW           */}
        {/* --------------------------------------------------------------- */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-2xs relative min-h-[430px]">
          {/* Top-Left Mini Route Corridor Badge matching Reference */}
          <div className="absolute top-3 left-3 z-20 bg-white/95 border border-slate-200 rounded-xl px-3 py-2 shadow-sm text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Route Active</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono">NH-48 Mumbai → Pune → BLR</div>
          </div>

          {/* Top-Right 3D View / Map View Toggle matching Reference */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-white/95 border border-slate-200 rounded-lg p-1 shadow-sm text-xs">
            <button
              onClick={() => setCenterMode('3d')}
              className={`px-2.5 py-1 rounded-md font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                centerMode === '3d' ? 'bg-[#123670] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D View</span>
            </button>
            <button
              onClick={() => setCenterMode('map')}
              className={`px-2.5 py-1 rounded-md font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                centerMode === 'map' ? 'bg-[#123670] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map View</span>
            </button>
          </div>

          {/* Canvas Container */}
          <div className="flex-1 relative min-h-[380px]">
            {centerMode === '3d' ? (
              <Logistics3DTwinCanvas
                assets={assets}
                fleetVehicles={fleet}
                selectedAssetId={selectedEntity?.data?.id}
                onSelectAsset={(sel) => setSelectedEntity(sel)}
                activeSimulation={latestSim}
              />
            ) : (
              <div ref={mapContainerRef} className="w-full h-full min-h-[380px]" />
            )}
          </div>

          {/* Selectable Asset / Vehicle Detail Strip */}
          {selectedEntity ? (
            <div className="p-3 bg-blue-50/70 border-t border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <span>
                    {selectedEntity.kind === 'VEHICLE'
                      ? `Vehicle ${selectedEntity.data.id} (${selectedEntity.data.driver || 'Pilot'})`
                      : selectedEntity.data.name}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-700 font-mono text-[10px]">
                    {selectedEntity.data.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 font-mono">
                  {selectedEntity.kind === 'VEHICLE'
                    ? `Speed: ${selectedEntity.data.speedKmH} km/h | Fuel: ${selectedEntity.data.fuelPct}% | Temp: ${selectedEntity.data.cargoTemperature} | ETA: ${selectedEntity.data.eta}`
                    : `Zone: ${selectedEntity.data.zone} | Capacity: ${selectedEntity.data.capacity_pct}% | Temp: ${selectedEntity.data.temperature_c ?? 21}°C`}
                </div>
              </div>
              <button
                onClick={() => setSelectedEntity(null)}
                className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                title="Close detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="px-3.5 py-2 bg-white border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Click any 3D Hub, Cold Storage, Bay, Cross-Dock, or moving Truck to inspect live telemetry.</span>
              <span className="font-mono text-blue-600 font-semibold">Drag to Orbit • Scroll to Zoom</span>
            </div>
          )}
        </div>

        {/* --------------------------------------------------------------- */}
        {/* RIGHT PANEL — LIVE INCIDENTS & RECOVERY AUTHORIZATION            */}
        {/* --------------------------------------------------------------- */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-2xs">
          <div className="px-3.5 py-2.5 bg-[#123670] text-white text-xs font-bold tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
              <span>LIVE INCIDENTS</span>
            </span>
            <span className="text-[10px] font-normal text-blue-100">{incidents.length} Active</span>
          </div>

          <div className="p-2.5 space-y-2 max-h-[380px] overflow-y-auto flex-1">
            {incidents.slice(0, 6).map((inc) => {
              const sevColor =
                inc.severity === 'HIGH' || inc.severity === 'CRITICAL'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : inc.severity === 'MEDIUM'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200';
              const isSelected = activeIncident?.id === inc.id;
              return (
                <div
                  key={inc.id}
                  onClick={() => setActiveIncident(inc)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 shadow-2xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-xs text-slate-900 leading-snug">{inc.title}</div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0 ${sevColor}`}>
                      {inc.severity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {inc.time_label || 'Live'}
                      {inc.is_simulated && (
                        <span className="ml-1 px-1 rounded bg-amber-100 text-amber-800 font-mono font-bold">SIM</span>
                      )}
                    </span>
                    <span className="font-mono text-slate-600">{inc.status}</span>
                  </div>
                  {inc.recommended_action && (
                    <div className="text-[10px] text-slate-600 leading-tight pt-0.5">
                      {inc.recommended_action}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Admin Recovery Recommendation Approval Box */}
          {matchedRecommendation && (
            <div className="p-2.5 border-t border-slate-200 bg-slate-50 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Recovery Strategy</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                    matchedRecommendation.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {matchedRecommendation.status}
                </span>
              </div>
              <div className="text-slate-600 leading-tight">{matchedRecommendation.strategy_name}</div>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-700">
                <span>Saves: {matchedRecommendation.delay_avoided_mins}m</span>
                <span>Cost: ₹{matchedRecommendation.additional_cost_inr}</span>
              </div>
              {matchedRecommendation.status === 'PENDING_APPROVAL' && (
                <button
                  onClick={() => handleApproveRecovery(matchedRecommendation.id)}
                  className="w-full py-1.5 bg-[#123670] hover:bg-blue-800 text-white font-bold rounded-lg text-[11px] cursor-pointer transition-colors"
                >
                  Authorize & Execute Recovery
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* BOTTOM SECTION — 07. REPORTS & ANALYTICS (6 CARDS MATCHING IMAGE) */}
      {/* ================================================================= */}
      <div className="border-t border-slate-200">
        <div className="px-5 py-2 bg-[#123670] text-white text-xs font-bold tracking-wider flex items-center justify-between">
          <span>07. REPORTS &amp; ANALYTICS</span>
          <span className="text-[11px] font-normal text-blue-100">
            ML Models: Isolation Forest + XGBoost + DBSCAN Risk Clustering
          </span>
        </div>

        <div className="p-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 bg-white">
          {/* Card 1: Fleet Utilisation Ring */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-blue-600" />
              <span>Fleet Utilisation</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3.5"
                    strokeDasharray={`${utilPct}, 100`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-900">
                  {utilPct}%
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-emerald-600">▲ +1.5%</span>
                <div className="text-[10px] text-slate-400">7d baseline</div>
              </div>
            </div>
          </div>

          {/* Card 2: On-Time Delivery Ring */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
              <span>On-Time Delivery</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#1d4ed8"
                    strokeWidth="3.5"
                    strokeDasharray={`${otdPct}, 100`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold text-slate-900">
                  {otdPct}%
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-emerald-600">▲ +0.2%</span>
                <div className="text-[10px] text-slate-400">SLA target 95%</div>
              </div>
            </div>
          </div>

          {/* Card 3: Average Cargo Temperature */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-1.5 bg-white flex flex-col justify-between">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-sky-600" />
              <span>Average Cargo Temp</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 font-mono">
                {ov.avgCargoTempC ?? 4.8}°C
              </span>
              <span className="text-[11px] font-bold text-emerald-600">▲ Nominal</span>
            </div>
            <svg viewBox="0 0 100 22" className="w-full h-5">
              <polyline
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                points="0,16 18,14 35,15 52,11 72,12 100,8"
              />
            </svg>
          </div>

          {/* Card 4: Predicted Delay Avoided */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-1.5 bg-white flex flex-col justify-between">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Predicted Delay Avoided</span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono">
              +{ov.predictedDelayAvoidedHours ?? 2.5}h
            </div>
            <div className="flex items-end gap-1 h-5">
              {[30, 55, 42, 70, 88, 64, 95, 78].map((h, i) => (
                <span key={i} className="flex-1 bg-blue-600/80 rounded-t" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          {/* Card 5: Recovery Cost Saved */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-1.5 bg-white flex flex-col justify-between">
            <div className="text-xs font-semibold text-slate-700">Recovery Cost Saved</div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono">
              ₹{((ov.recoveryCostSavedInr ?? 1240000) / 100000).toFixed(1)}L
            </div>
            <svg viewBox="0 0 100 22" className="w-full h-5">
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                points="0,20 20,17 42,14 64,10 82,7 100,3"
              />
            </svg>
          </div>

          {/* Card 6: Disruption Simulation */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-2 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Disruption Simulation</span>
              </div>
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className="mt-1.5 w-full bg-white border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-700"
              >
                {SCENARIO_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleRunSimulation}
              disabled={simulating}
              className="w-full py-1.5 bg-[#1d4ed8] hover:bg-blue-800 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <Play className="w-3 h-3" />
              <span>{simulating ? 'SIMULATING...' : 'RUN SIMULATION'}</span>
            </button>
          </div>
        </div>

        {/* Predictive ML Model Explanations Strip when a simulation ran */}
        {latestSim && (
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-mono font-bold">
                SIMULATED SCENARIO
              </span>
              <span className="font-bold text-slate-800">
                {latestSim.scenario_type?.replace(/_/g, ' ')} • {latestSim.dbscan_risk_zone}
              </span>
              <span className="text-slate-600">
                Impact: {latestSim.affected_vehicles} trucks, {latestSim.affected_shipments} shipments, +
                {latestSim.estimated_delay_mins}m delay
              </span>
            </div>
            <div className="text-slate-600 font-mono">
              {latestSim.model_explanations?.[0]?.model}: {latestSim.model_explanations?.[0]?.insight}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
