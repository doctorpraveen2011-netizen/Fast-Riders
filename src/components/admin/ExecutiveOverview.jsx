import React, { useEffect, useRef, useState } from 'react';
import {
  Truck,
  Package,
  AlertTriangle,
  Fuel,
  MapPin,
  ArrowRight,
  RefreshCw,
  Bell,
  BarChart3,
  Leaf,
  Plus,
  Minus,
  Crosshair,
  Upload,
  CheckCircle2,
  User,
} from 'lucide-react';
import L from 'leaflet';
import { useSystemState } from '../../context/SystemStateContext';

const CORRIDOR_COORDS = [
  [12.9716, 77.5946], // Bengaluru
  [12.92, 78.25],
  [12.925, 79.1325], // Vellore
  [13.0827, 80.2707], // Chennai
];

export function ExecutiveOverview({ onNavigateTab }) {
  const {
    metrics,
    shipmentDetails,
    backhaulData,
    assignBackhaulLoad,
    setIsImportModalOpen,
    setCurrentRole,
    disruptions,
  } = useSystemState();

  const [timeframe, setTimeframe] = useState('Last 24 Hours');
  const [chartPeriod, setChartPeriod] = useState('This Week');
  const [savingsPeriod, setSavingsPeriod] = useState('This Month');
  const [assigningId, setAssigningId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);

  const savings = backhaulData?.savingsSummary || {
    savingsPct: 18,
    fuelCostSavedInr: 124000,
    co2ReducedKg: 742,
    fuelEfficiencyPct: 93.5,
    totalFleetCount: 128,
    onTimeDeliveriesPct: 96.4,
    activeAlertsCount: disruptions?.length || 3,
  };

  const weeklyPerf = backhaulData?.weeklyFleetPerformance || [
    { day: 'Mon', deliveries: 82, delays: 38 },
    { day: 'Tue', deliveries: 91, delays: 34 },
    { day: 'Wed', deliveries: 92, delays: 31 },
    { day: 'Thu', deliveries: 88, delays: 19 },
    { day: 'Fri', deliveries: 62, delays: 54 },
    { day: 'Sat', deliveries: 52, delays: 12 },
    { day: 'Sun', deliveries: 76, delays: 44 },
  ];

  const recentAlerts = (backhaulData?.recentAlerts || []).slice(0, 3);
  const topOpp =
    (backhaulData?.opportunities || []).find((o) => o.status === 'AVAILABLE') ||
    (backhaulData?.opportunities || [])[0] || {
      id: 'BHL-401',
      routeLabel: 'Bengaluru → Chennai',
      tonnes: 6,
      expectedBenefitInr: 15000,
      profitability: 'High Profitability',
      status: 'AVAILABLE',
      truckId: 'TRK-4587',
    };

  const liveLat = Number.isFinite(Number(shipmentDetails?.coordinates?.lat))
    ? Number(shipmentDetails.coordinates.lat)
    : 12.94;
  const liveLng = Number.isFinite(Number(shipmentDetails?.coordinates?.lng))
    ? Number(shipmentDetails.coordinates.lng)
    : 78.75;
  const liveSpeed = shipmentDetails?.speedKmH ?? 68;
  const liveTemp = String(shipmentDetails?.temperature || '32°C').split(' ')[0];

  // Initialize crisp Google Map tile canvas for Live Fleet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch {}
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [15.4, 76.2],
      zoom: 6,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 18,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 100);

    return () => {
      try {
        map.remove();
      } catch {}
      mapInstanceRef.current = null;
    };
  }, []);

  // Update routes & truck markers dynamically whenever telemetry changes
  useEffect(() => {
    const group = markerLayerRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();

    // Primary southern + western logistics corridors
    const westernPath = [
      [19.076, 72.8777],
      [18.7885, 73.3426],
      [18.5204, 73.8567],
      [15.3647, 75.124],
      ...CORRIDOR_COORDS,
    ];
    L.polyline(westernPath, { color: '#2563EB', weight: 3.5, opacity: 0.85 }).addTo(group);

    // Secondary fleet trucks along corridor
    [
      { lat: 18.7885, lng: 73.3426, label: 'TRK-2940' },
      { lat: 13.02, lng: 79.45, label: 'TRK-2099' },
      { lat: 12.9716, lng: 77.65, label: 'TRK-3721' },
    ].forEach((t) => {
      const icon = L.divIcon({
        className: 'fleet-mini-pin',
        html: `<div style="background:#2563EB;color:white;width:24px;height:16px;border-radius:5px;border:1.5px solid white;box-shadow:0 2px 6px rgba(37,99,235,0.4);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;">🚚</div>`,
        iconSize: [24, 16],
        iconAnchor: [12, 8],
      });
      L.marker([t.lat, t.lng], { icon }).addTo(group).bindTooltip(t.label);
    });

    // Primary tracked truck TRK-4587
    const focusIcon = L.divIcon({
      className: 'fleet-focus-pin',
      html: `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;">
          <div style="width:28px;height:28px;border-radius:50%;background:rgba(37,99,235,0.22);display:flex;align-items:center;justify-content:center;">
            <div style="width:14px;height:14px;border-radius:50%;background:#2563EB;border:2.5px solid white;box-shadow:0 2px 8px rgba(37,99,235,0.5);"></div>
          </div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    L.marker([liveLat, liveLng], { icon: focusIcon }).addTo(group);
  }, [liveLat, liveLng, liveSpeed, liveTemp]);

  const handleAssign = async () => {
    setAssigningId(topOpp.id);
    try {
      await assignBackhaulLoad(topOpp.id);
    } finally {
      setAssigningId(null);
    }
  };

  // Savings Ring SVG constants
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, Number(savings.savingsPct || 18)));
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="space-y-4 bg-white">
      {/* Operational Cycle Ribbon + Welcome Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Welcome Back, Admin!</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Here&apos;s what&apos;s happening across your logistics network today.{' '}
            <span className="hidden xl:inline text-[11px] font-semibold text-blue-700 ml-1">
              MONITOR → PREDICT → DETECT → ANALYZE → DECIDE → RECOVER → VERIFY
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 flex items-center gap-2 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-emerald-700">Live</span>
            <span className="text-slate-500">
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>

          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold focus:outline-none cursor-pointer shadow-2xs"
          >
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>

          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Realtime Data</span>
          </button>

          <button
            onClick={() => setCurrentRole('customer')}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Switch to synchronized Customer Portal"
          >
            <User className="w-3.5 h-3.5" />
            <span>Customer Portal &rarr;</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Total Fleet</div>
              <div className="text-2xl font-extrabold text-slate-900 leading-tight">
                {savings.totalFleetCount ?? 128}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-600">&uarr; +2%</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">On Time Deliveries</div>
              <div className="text-2xl font-extrabold text-slate-900 leading-tight">
                {metrics?.onTimeRate?.value ?? savings.onTimeDeliveriesPct}%
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-600">&uarr; +1.2%</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Active Alerts</div>
              <div className="text-2xl font-extrabold text-slate-900 leading-tight">
                {metrics?.activeDisruptions?.value ?? savings.activeAlertsCount}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-rose-600">&uarr; +{metrics?.activeDisruptions?.value ?? 1}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-blue-600">
              <Fuel className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Fuel Efficiency</div>
              <div className="text-2xl font-extrabold text-slate-900 leading-tight">
                {savings.fuelEfficiencyPct}%
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-600">&uarr; +0.8%</span>
        </div>
      </div>

      {/* Main Split Section: Live Fleet Map (7 cols) + Backhaul Opportunity & Recent Alerts (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Live Fleet Map */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Live Fleet Map</span>
            </div>
            <button
              onClick={() => onNavigateTab?.('Tracking Map')}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
            >
              <span>View Full Map</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative flex-1 min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <div ref={mapContainerRef} className="w-full h-full min-h-[260px] z-0" />

            {/* Floating Truck Live Telemetry Card matching reference */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2 shadow-md flex items-center gap-2.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div>
                <div className="font-bold text-slate-900 leading-tight">{shipmentDetails?.id || 'TRK-4587'}</div>
                <div className="text-[11px] text-slate-500 font-medium">
                  {liveSpeed} km/h &bull; {liveTemp}
                </div>
              </div>
            </div>

            {/* Right Map Zoom / Center Controls */}
            <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-md">
              <button
                onClick={() => mapInstanceRef.current?.zoomIn()}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 cursor-pointer"
                title="Zoom in"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => mapInstanceRef.current?.zoomOut()}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 cursor-pointer"
                title="Zoom out"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => mapInstanceRef.current?.setView([liveLat, liveLng], 7, { animate: true })}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-blue-600 cursor-pointer"
                title="Center on active truck"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Backhaul Opportunity + Recent Alerts */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Backhaul Opportunity Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <RefreshCw className="w-4 h-4 text-blue-600" />
                <span>Backhaul Opportunity</span>
              </div>
              <button
                onClick={() => onNavigateTab?.('Backhaul Intelligence')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="space-y-2 min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {topOpp.profitability}
                </span>
                <div>
                  <div className="font-bold text-base text-slate-900">{topOpp.routeLabel}</div>
                  <div className="text-xs text-slate-500 font-medium">
                    {topOpp.tonnes} Tonnes &bull; ₹{Number(topOpp.expectedBenefitInr || 15000).toLocaleString('en-IN')} Expected Benefit
                  </div>
                </div>
                <button
                  onClick={handleAssign}
                  disabled={assigningId === topOpp.id || topOpp.status === 'ASSIGNED'}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-blue-700 disabled:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {topOpp.status === 'ASSIGNED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>
                    {assigningId === topOpp.id
                      ? 'Assigning...'
                      : topOpp.status === 'ASSIGNED'
                      ? 'Load Assigned'
                      : 'Assign Load'}
                  </span>
                </button>
              </div>

              {/* Clean Freight Truck Graphic */}
              <div className="w-28 h-20 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 p-2">
                <svg viewBox="0 0 120 70" className="w-full h-full">
                  <rect x="6" y="14" width="66" height="36" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
                  <path d="M74 26 L98 26 L108 38 L108 50 L74 50 Z" fill="#2563eb" />
                  <polygon points="78,29 94,29 102,38 78,38" fill="#dbeafe" />
                  <circle cx="24" cy="54" r="7" fill="#1e293b" />
                  <circle cx="24" cy="54" r="3" fill="#cbd5e1" />
                  <circle cx="58" cy="54" r="7" fill="#1e293b" />
                  <circle cx="58" cy="54" r="3" fill="#cbd5e1" />
                  <circle cx="94" cy="54" r="7" fill="#1e293b" />
                  <circle cx="94" cy="54" r="3" fill="#cbd5e1" />
                </svg>
              </div>
            </div>
          </div>

          {/* Recent Alerts Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex-1">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <Bell className="w-4 h-4 text-slate-700" />
                <span>Recent Alerts</span>
              </div>
              <button
                onClick={() => onNavigateTab?.('Disruptions & Recovery')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {recentAlerts.map((al) => (
                <div
                  key={al.id}
                  onClick={() => onNavigateTab?.('Disruptions & Recovery')}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        al.severity === 'danger'
                          ? 'bg-rose-100 text-rose-600'
                          : al.severity === 'warning'
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-blue-100 text-blue-600'
                      }`}
                    >
                      !
                    </span>
                    <span className="font-semibold text-slate-800 truncate">
                      {al.truckId} &ndash; <span className="font-normal text-slate-600">{al.title}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
                    <span>{al.timeAgo}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Fleet Performance Chart (7 cols) + Fuel & Cost Savings Ring (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Fleet Performance Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>Fleet Performance</span>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Deliveries
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Delays
                </span>
              </div>
              <select
                value={chartPeriod}
                onChange={(e) => setChartPeriod(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none cursor-pointer"
              >
                <option>This Week</option>
                <option>Last Week</option>
              </select>
            </div>
          </div>

          <div className="h-36 flex items-end justify-between gap-3 px-2 pt-2 border-b border-slate-100">
            {weeklyPerf.map((row) => (
              <div key={row.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="flex items-end gap-1.5 h-full w-full justify-center">
                  <div
                    className="w-3.5 sm:w-4 bg-blue-600 rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.min(100, row.deliveries)}%` }}
                    title={`${row.day}: ${row.deliveries} deliveries`}
                  />
                  <div
                    className="w-3.5 sm:w-4 bg-slate-200 rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.min(100, row.delays)}%` }}
                    title={`${row.day}: ${row.delays} delays`}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500">{row.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Fuel & Cost Savings Ring */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Fuel className="w-4 h-4 text-blue-600" />
              <span>Fuel &amp; Cost Savings</span>
            </div>
            <select
              value={savingsPeriod}
              onChange={(e) => setSavingsPeriod(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none cursor-pointer"
            >
              <option>This Month</option>
              <option>Quarter to Date</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 my-auto">
            {/* Circular Progress Ring */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r={radius} stroke="#E2E8F0" strokeWidth="8" fill="none" />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  stroke="#10B981"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-extrabold text-slate-900 leading-none">{pct}%</span>
                <span className="text-[10px] text-slate-500 font-semibold mt-0.5">Savings</span>
              </div>
            </div>

            {/* Financial & CO2 Summary */}
            <div className="flex-1 space-y-1">
              <div className="text-xl font-extrabold text-slate-900">
                ₹{Number(savings.fuelCostSavedInr || 124000).toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-slate-500">Fuel Cost Saved</div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                &uarr; +{savings.vsLastMonthPct || 18}% vs last month
              </div>
            </div>

            {/* CO2 Reduced */}
            <div className="pl-4 border-l border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5">
                <Leaf className="w-4 h-4 text-emerald-600" />
                <span className="text-lg font-extrabold text-slate-900">{savings.co2ReducedKg} kg</span>
              </div>
              <div className="text-[11px] text-slate-500">CO&#8322; Reduced</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
