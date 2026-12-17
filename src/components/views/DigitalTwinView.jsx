import React, { useState, useEffect } from 'react';
import {
  Radio,
  Truck,
  Gauge,
  Thermometer,
  Compass,
  Fuel,
  Activity,
  RefreshCw,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Zap,
  MapPin,
  ChevronDown,
  Layers,
  Search,
  Plus,
  Minus,
  Maximize2,
  Crosshair,
  Sliders,
  Check,
  Send,
  Eye,
  Cpu,
  Wifi,
  Warehouse,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { SYNTHETIC_DIGITAL_TWINS } from '../../services/syntheticDigitalTwins';
import { HolographicPlantTwin } from '../digitaltwin/HolographicPlantTwin';
import { IsometricCorridorTwin } from '../digitaltwin/IsometricCorridorTwin';
import { LogisticsCommandCenter } from '../digitaltwin/LogisticsCommandCenter';
import { SupplyChainMap } from '../admin/SupplyChainMap';
import { WarehouseFloorMap } from '../worker/WarehouseFloorMap';
import { getComprehensiveTelemetryXAI } from '../../services/explainableAIModel';
import { ExplainableAIInspector } from '../common/ExplainableAIInspector';

export function DigitalTwinView({ onOpenSettingsSoc }) {
  const { showToast, disruptions, customerProfile } = useSystemState();

  // Primary Active Twin Mode: 'command' (3D Command Center) | 'corridor' | 'plant' | 'fleet' | 'split'
  const [activeTwinView, setActiveTwinView] = useState('command');

  // Inner Fleet GIS View Mode: 'googlemap' | 'corridorTwin' | 'floorplan'
  const [fleetMapMode, setFleetMapMode] = useState('googlemap');

  // All synthetic vehicles
  const [vehiclesList] = useState(SYNTHETIC_DIGITAL_TWINS);

  // Selected vehicle ID (defaults to TRK-4587 as in user reference image)
  const [selectedVehicleId, setSelectedVehicleId] = useState('TRK-4587');

  // Active vehicle object
  const activeVehicle =
    vehiclesList.find((v) => v.id === selectedVehicleId) || vehiclesList[0];

  // Live telematics state (allows updates on GPS ping)
  const [telematics, setTelematics] = useState(activeVehicle.telematics);
  const [vehicleLocation, setVehicleLocation] = useState(activeVehicle.currentCoords);
  const [isPinging, setIsPinging] = useState(false);
  const [lastPingTimestamp, setLastPingTimestamp] = useState('Just now');

  // Category filter
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Sync telematics when active vehicle changes
  useEffect(() => {
    setTelematics(activeVehicle.telematics);
    setVehicleLocation(activeVehicle.currentCoords);
  }, [activeVehicle.id]);

  // Periodic Telematics simulation in 'live' mode
  useEffect(() => {
    const interval = setInterval(() => {
      setTelematics((prev) => {
        const speedDelta = (Math.random() - 0.5) * 2;
        const rpmDelta = Math.round((Math.random() - 0.5) * 40);
        return {
          ...prev,
          speedKmH: Math.max(25, Math.min(85, Math.round(prev.speedKmH + speedDelta))),
          engineRpm: Math.max(1200, Math.min(2600, prev.engineRpm + rpmDelta)),
        };
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [activeVehicle.id]);

  // Transmit Live GPS Ping action
  const handleTransmitPing = async () => {
    setIsPinging(true);
    try {
      await fetch('/api/digital-twin/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId: activeVehicle.id }),
      }).catch(() => {});

      // Slightly drift vehicle coordinate along route
      const step = 0.003;
      setVehicleLocation((prev) => [
        prev[0] + (Math.random() - 0.45) * step,
        prev[1] + (Math.random() - 0.45) * step,
      ]);

      setLastPingTimestamp(new Date().toLocaleTimeString());
      showToast(
        `Live GPS telemetry packet transmitted for ${activeVehicle.id} (${activeVehicle.plate}). CAN bus synced!`,
        'success'
      );
    } finally {
      setIsPinging(false);
    }
  };

  // Compute Live Explainable AI (XAI) Model Results
  const xaiData = getComprehensiveTelemetryXAI({
    vehicle: {
      ...activeVehicle,
      currentCoords: vehicleLocation,
    },
    disruptions,
    customerProfile,
    telematics,
  });

  return (
    <div className="space-y-4 pt-1">
      {/* ========================================================= */}
      {/* 0. PRIMARY DIGITAL TWIN ARCHETYPE SWITCHER                */}
      {/* ========================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 pl-1">
            <Radio className="w-4 h-4 text-cyan-600 animate-pulse" />
            <span>Digital Twin Mode:</span>
          </span>

          <button
            onClick={() => setActiveTwinView('command')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTwinView === 'command'
                ? 'bg-[#123670] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>3D Command Center (New)</span>
          </button>

          <button
            onClick={() => setActiveTwinView('corridor')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTwinView === 'corridor'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Warehouse className="w-3.5 h-3.5 text-white" />
            <span>🏭 3D Warehouse & Corridor Twin</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-white/20 text-white">
              Reference Format
            </span>
          </button>

          <button
            onClick={() => setActiveTwinView('fleet')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTwinView === 'fleet'
                ? 'bg-slate-900 text-cyan-300 shadow-sm border border-cyan-500/50'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-blue-400" />
            <span>🚚 Logistics Fleet Highway GIS</span>
          </button>

          <button
            onClick={() => setActiveTwinView('plant')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTwinView === 'plant'
                ? 'bg-slate-900 text-cyan-300 shadow-sm border border-cyan-500/50'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>🏭 Industrial Complex</span>
          </button>

          <button
            onClick={() => setActiveTwinView('split')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTwinView === 'split'
                ? 'bg-slate-900 text-cyan-300 shadow-sm border border-cyan-500/50'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span>⚡ Dual Unified Twin (Both)</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono pr-2 text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          <span>ISO-28000 Twin Standard Compliant</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 0.5 ENTERPRISE 3D LOGISTICS COMMAND CENTER                */}
      {/* ========================================================= */}
      {activeTwinView === 'command' && (
        <LogisticsCommandCenter showToast={showToast} onOpenSettingsSoc={onOpenSettingsSoc} />
      )}

      {/* ========================================================= */}
      {/* 1. ISOMETRIC CORRIDOR & SUPPLY CHAIN TWIN (REFERENCE)     */}
      {/* ========================================================= */}
      {(activeTwinView === 'corridor' || activeTwinView === 'split') && (
        <IsometricCorridorTwin showToast={showToast} />
      )}

      {/* ========================================================= */}
      {/* 2. HOLOGRAPHIC INDUSTRIAL PLANT DIGITAL TWIN              */}
      {/* ========================================================= */}
      {(activeTwinView === 'plant' || activeTwinView === 'split') && (
        <HolographicPlantTwin showToast={showToast} />
      )}

      {/* ========================================================= */}
      {/* 3. LOGISTICS FLEET HIGHWAY GIS MAP & VEHICLE TELEMATICS   */}
      {/* ========================================================= */}
      {(activeTwinView === 'fleet' || activeTwinView === 'split') && (
        <div className="space-y-4 pt-2">
          {/* TOP HEADER: Icon, Title, Truck Selector, Ping Button */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md flex-shrink-0">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>

              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Vehicle Digital Twin & IoT Telematics Stream
                  </h1>

                  {/* Truck Selector Dropdown */}
                  <div className="relative inline-flex items-center">
                    <select
                      value={selectedVehicleId}
                      onChange={(e) => setSelectedVehicleId(e.target.value)}
                      className="text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-2.5 py-1 pr-6 appearance-none cursor-pointer hover:bg-blue-100 transition-colors shadow-xs"
                    >
                      {vehiclesList.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.badge} • {v.plate} ({v.carrier})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-blue-600 absolute right-1.5 pointer-events-none" />
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-0.5">
                  Cellular GPS telemetry beacon, engine CAN bus diagnostics & temperature sensor suite
                </p>
              </div>
            </div>

            {/* Top-Right Action Button: Transmit Live GPS Ping */}
            <button
              onClick={handleTransmitPing}
              disabled={isPinging}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isPinging ? 'animate-spin' : ''}`} />
              <span>Transmit Live GPS Ping</span>
            </button>
          </div>

          {/* FLEET ARCHETYPE FILTER TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              <span className="font-bold text-slate-800">Fleet Archetype:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: 'All Fleet (6)' },
                  { id: 'P1', label: '⚡ P1 Reefer & Cryo (2)' },
                  { id: 'EV', label: '🔋 EV Clean Linehaul (1)' },
                  { id: 'HEAVY', label: '🚚 Heavy Freight (3)' },
                ].map((f) => {
                  const isActive = categoryFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => {
                        setCategoryFilter(f.id);
                        const matching = vehiclesList.filter((v) => {
                          if (f.id === 'ALL') return true;
                          if (f.id === 'P1') return v.carrierTag.includes('P1') || v.carrierTag.includes('Cold');
                          if (f.id === 'EV') return v.carrierTag.includes('EV');
                          if (f.id === 'HEAVY') return v.carrierTag.includes('Heavy') || v.carrierTag.includes('Container');
                          return true;
                        });
                        if (matching.length > 0 && !matching.some((m) => m.id === activeVehicle.id)) {
                          setSelectedVehicleId(matching[0].id);
                        }
                      }}
                      className={`px-2.5 py-1 font-bold rounded-lg transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-slate-500">Live Telemetry:</span>
              <span className="font-bold text-emerald-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Packet Locked (Ping: {lastPingTimestamp})</span>
              </span>
            </div>
          </div>

          {/* 6 KPI TELEMETRY METRIC CARDS ROW */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {/* Metric 1: Speed */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Gauge className="w-3.5 h-3.5 text-blue-500" /> Speed
              </span>
              <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
                {telematics.speedKmH} <span className="text-xs text-slate-400 font-normal">km/h</span>
              </div>
            </div>

            {/* Metric 2: Engine RPM */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Zap className="w-3.5 h-3.5 text-purple-500" /> Engine RPM
              </span>
              <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
                {telematics.engineRpm} <span className="text-xs text-slate-400 font-normal">RPM</span>
              </div>
            </div>

            {/* Metric 3: Fuel Level */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Fuel className="w-3.5 h-3.5 text-emerald-500" /> Fuel Level
              </span>
              <div className="text-xl font-extrabold text-emerald-600 mt-1 font-mono">
                {telematics.fuelPct}%
              </div>
            </div>

            {/* Metric 4: Cargo Temp */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Thermometer className="w-3.5 h-3.5 text-teal-500" /> Cargo Temp
              </span>
              <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
                {telematics.cargoTemperatureC}°C
              </div>
            </div>

            {/* Metric 5: Heading */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Compass className="w-3.5 h-3.5 text-indigo-500" /> Heading
              </span>
              <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
                {telematics.heading}
              </div>
            </div>

            {/* Metric 6: GPS Precision */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-slate-500 flex items-center gap-1 font-medium">
                <Radio className="w-3.5 h-3.5 text-blue-500" /> GPS Precision
              </span>
              <div className="text-xl font-extrabold text-blue-600 mt-1 font-mono">
                ±{telematics.gpsAccuracyMeters}m
              </div>
            </div>
          </div>

          {/* MAIN WORKSPACE (LEFT 8 COLS / RIGHT 4 COLS) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Robust GIS Twin + Multi-Tier Diagnostic Specs (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              {/* Card 1: Multi-Mode Digital Twin Engine with ZERO BLANK CONTAINERS */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Mode Selector Ribbon */}
                <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-xs">
                      Supply Chain Network • Digital Twin Engine
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Live Synced
                    </span>
                  </div>

                  <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-xs font-semibold">
                    <button
                      onClick={() => setFleetMapMode('googlemap')}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        fleetMapMode === 'googlemap'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      🌐 Google Maps GIS
                    </button>
                    <button
                      onClick={() => setFleetMapMode('corridorTwin')}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        fleetMapMode === 'corridorTwin'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      🏭 3D Warehouse Twin
                    </button>
                    <button
                      onClick={() => setFleetMapMode('floorplan')}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        fleetMapMode === 'floorplan'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      🏢 2D Floorplan
                    </button>
                  </div>
                </div>

                {/* Content Renderer */}
                <div className="w-full">
                  {fleetMapMode === 'googlemap' && <SupplyChainMap />}
                  {fleetMapMode === 'corridorTwin' && (
                    <div className="p-3">
                      <IsometricCorridorTwin showToast={showToast} />
                    </div>
                  )}
                  {fleetMapMode === 'floorplan' && (
                    <div className="p-3">
                      <WarehouseFloorMap />
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: >_ Multi-Tier Twin Diagnostic Specs */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-mono font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="text-blue-600">&gt;_</span> Multi-Tier Twin Diagnostic Specs
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Synchronized (Live)
                  </span>
                </div>

                {/* 3 Columns Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Column 1: CHASSIS & ENGINE TWIN */}
                  <div className="space-y-2.5 p-3 rounded-lg bg-slate-50/70 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                        CHASSIS & ENGINE TWIN
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Structural stress</span>
                        <div className="flex items-center gap-1 font-mono">
                          <span className="font-bold text-slate-800">
                            {activeVehicle.diagnostics.chassis.structuralStress}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                            {activeVehicle.diagnostics.chassis.structuralStressStatus}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-500">Engine Vibration</span>
                          <span className="font-mono font-bold text-slate-800">
                            {activeVehicle.diagnostics.chassis.engineVibrationHz} Hz
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-full rounded-full transition-all"
                            style={{
                              width: `${(activeVehicle.diagnostics.chassis.engineVibrationHz / activeVehicle.diagnostics.chassis.engineVibrationMax) * 100}%`,
                            }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-500">Brake Pad Wear</span>
                          <span className="font-mono font-bold text-slate-800">
                            {activeVehicle.diagnostics.chassis.brakePadWearPct}% Wear
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-purple-600 h-full rounded-full transition-all"
                            style={{ width: `${activeVehicle.diagnostics.chassis.brakePadWearPct}%` }}
                          ></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-500">Oil Life</span>
                          <span className="font-mono font-bold text-slate-800">
                            {activeVehicle.diagnostics.chassis.oilLifePct}% Remaining
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all"
                            style={{ width: `${activeVehicle.diagnostics.chassis.oilLifePct}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: ENVIRONMENTAL & CARGO TWIN */}
                  <div className="space-y-2.5 p-3 rounded-lg bg-slate-50/70 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                        ENVIRONMENTAL & CARGO TWIN
                      </span>
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Cargo Area Temp</span>
                        <span className="font-mono font-bold text-slate-800">
                          {activeVehicle.diagnostics.environmental.cargoAreaTemp}
                        </span>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-500">Humidity</span>
                          <span className="font-mono font-bold text-slate-800">
                            {activeVehicle.diagnostics.environmental.humidityPct}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-teal-500 h-full rounded-full transition-all"
                            style={{ width: `${activeVehicle.diagnostics.environmental.humidityPct}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Door State</span>
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                          {activeVehicle.diagnostics.environmental.doorState}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Refrigeration compressor</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                          {activeVehicle.diagnostics.environmental.refrigerationCompressor}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Column 3: SLA RISK PREDICTION TWIN */}
                  <div className="space-y-2.5 p-3 rounded-lg bg-slate-50/70 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                        SLA RISK PREDICTION TWIN
                      </span>
                      <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Predicted arrival</span>
                        <span className="font-mono font-bold text-slate-800">
                          {activeVehicle.diagnostics.sla.predictedArrival}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Traffic Delay deviation simulation</span>
                        <span className="font-mono font-bold text-amber-600">
                          {activeVehicle.diagnostics.sla.trafficDelaySimulation}
                        </span>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-500">Route deviation alert</span>
                          <span className="font-mono font-bold text-slate-800">
                            {activeVehicle.diagnostics.sla.routeDeviationAlert}
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-indigo-600 h-full rounded-full transition-all"
                            style={{ width: `${Math.max(5, activeVehicle.diagnostics.sla.routeDeviationPct * 20)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Vehicle Specs & Digital Twin Model Status */}
            <div className="lg:col-span-4 space-y-4">
              {/* Card 1: Vehicle Specifications */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-bold text-slate-900 text-sm">Vehicle Specifications</span>
                  <span className="font-mono text-xs font-bold text-blue-600">
                    {activeVehicle.carrier}
                  </span>
                </div>

                <div className="space-y-2 text-slate-600">
                  <div className="flex justify-between">
                    <span>Assigned Driver:</span>
                    <span className="font-bold text-slate-900">{activeVehicle.driver}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>License Plate:</span>
                    <span className="font-mono font-semibold text-slate-800">{activeVehicle.plate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Carrier Contact:</span>
                    <span className="font-mono text-slate-800">{activeVehicle.carrierContact}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current Location:</span>
                    <span className="font-semibold text-slate-800">{activeVehicle.currentLocation}</span>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Route Progress:</span>
                      <span className="font-bold text-blue-600 font-mono">{activeVehicle.routeProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all"
                        style={{ width: `${activeVehicle.routeProgress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-slate-500 block text-[11px] mb-0.5">Delay Factor:</span>
                    <span className="text-red-600 font-bold leading-tight block text-[11px]">
                      {activeVehicle.delayFactor}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: >_ Digital Twin Model Status & Description */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-mono font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="text-blue-600">&gt;_</span> Digital Twin Model Status & Description
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Synchronized (Live)
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-bold text-slate-800 text-[11px]">
                    <span>DIGITAL TWIN DEFINITION</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                    {activeVehicle.twinModel.definition}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between font-bold text-slate-800 text-[11px]">
                    <span>Mapping Integration & Sync Info</span>
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                    {activeVehicle.twinModel.mappingSync}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                    {activeVehicle.twinModel.nodeDetail}
                  </p>

                  <div className="space-y-1.5 pt-1 text-[11px] text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0"></span>
                      <span>Visual telemetry connection sync indicator ({activeVehicle.twinModel.syncRate})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0"></span>
                      <span>{activeVehicle.twinModel.satelliteVerification}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Explainable AI (XAI) Model Inspector */}
            <ExplainableAIInspector xaiData={xaiData} />
          </div>
        </div>
      )}
    </div>
  );
}
