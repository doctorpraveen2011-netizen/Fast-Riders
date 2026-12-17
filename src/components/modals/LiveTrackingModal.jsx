import React from 'react';
import {
  X,
  Truck,
  MapPin,
  Clock,
  Radio,
  Compass,
  Thermometer,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

export function LiveTrackingModal() {
  const {
    activeTrackingShipment,
    setActiveTrackingShipment,
    simulateGpsTick,
    shipmentDetails,
    customerProfile,
    setIsDriverTransferOpen,
    setTransferTargetShipment,
  } = useSystemState();

  if (!activeTrackingShipment) return null;

  const shp = shipmentDetails || activeTrackingShipment;

  const terminalEvents = [
    { time: '10:15:02', event: 'ORDER CONFIRMED', detail: `#ORD-7842 Authenticated • ${customerProfile?.name || 'Praveen'}`, status: 'done' },
    { time: '10:18:40', event: 'STOCK RESERVED', detail: 'Zone A, Rack 02, Bin 03 (Eligible Stock Locked)', status: 'done' },
    { time: '10:32:15', event: 'PICKED AT WAREHOUSE', detail: 'Worker: Rohit Kumar (Task TK-001)', status: 'done' },
    { time: '10:45:00', event: 'BARCODE VERIFIED', detail: 'Scan Match: BC-89012345005 (Tamper-Proof Box Sealed)', status: 'done' },
    { time: '11:00:20', event: 'LOADED AT DOCK 1', detail: 'Manifest TRK-4587 • FastLogix Bay 1', status: 'done' },
    { time: '11:12:45', event: 'DISPATCHED', detail: 'Vehicle MH-12-AB-4587 • Driver Rajesh Kumar', status: 'done' },
    { time: '11:45:10', event: 'GPS CHECKPOINT', detail: 'Khopoli Toll Plaza Passed (Speed 52 km/h)', status: 'done' },
    { time: '12:05:00', event: 'DISRUPTION DETECTED', detail: 'NH-48 Waterlogging • Delay Alert Triggered', status: 'warning' },
    { time: '12:10:30', event: 'REVISED ETA ISSUED', detail: 'ETA adjusted to 2h 15m (Suburban corridor active)', status: 'active' },
    { time: '12:28:00', event: 'CURRENT POSITION', detail: 'Pune Suburban Ring Road (Velocity 42 km/h, Heading SE)', status: 'current' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Radio className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <span>Shipment Digital Twin & Live Telemetry Tracking</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-bold">
                  {shp.id || 'TRK-4587'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Shipping ID: {shp.trackingNumber || 'SHP-1025'} • Carrier: {shp.carrier || 'FastLogix'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={simulateGpsTick}
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Simulate GPS Tick
            </button>
            <button
              onClick={() => setActiveTrackingShipment(null)}
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* Telemetry Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-blue-500" />
                Current Speed
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 font-mono">
                {shp.speedKmH || 42} <span className="text-xs text-slate-400 font-normal">km/h</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-indigo-500" />
                Heading & Lane
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 font-mono">
                {shp.heading || 'SE'} <span className="text-xs text-slate-400 font-normal">Arterial Link</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-emerald-500" />
                Cargo Sensor
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 font-mono">
                {shp.temperature || '21.4°C'}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                Revised ETA
              </div>
              <div className="text-lg font-bold text-red-600 mt-1 font-mono">
                {shp.eta || '2h 15m'}
              </div>
            </div>
          </div>

          {/* Route Progress Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Mumbai Warehouse Hub &rarr; Pune Viman Nagar</span>
              <span className="font-bold text-blue-600">{shp.routeProgress}% Completed</span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-700"
                style={{ width: `${shp.routeProgress}%` }}
              ></div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Origin: Mumbai Hub (0 km)</span>
              <span>
                GPS:{' '}
                {shp.coordinates?.lat != null &&
                shp.coordinates?.lng != null &&
                Number.isFinite(Number(shp.coordinates.lat)) &&
                Number.isFinite(Number(shp.coordinates.lng))
                  ? `${Number(shp.coordinates.lat).toFixed(4)}, ${Number(shp.coordinates.lng).toFixed(4)}`
                  : '18.7885, 73.3426'}
              </span>
              <span>Destination: Pune (148 km)</span>
            </div>
          </div>

          {/* Terminal-Style Real-Time Event Audit Timeline */}
          <div className="bg-slate-900 rounded-xl p-4 text-slate-100 font-mono shadow-md">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-slate-200 uppercase tracking-wider">
                  Micro-Event Telemetry Log (Chronological Audit)
                </span>
              </div>
              <span className="text-[10px] text-slate-400">Live Socket Connected</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-2 text-xs">
              {terminalEvents.map((ev, i) => (
                <div key={i} className="flex items-start gap-3 hover:bg-slate-800/50 p-1 rounded transition-colors">
                  <span className="text-slate-400 text-[11px] flex-shrink-0">[{ev.time}]</span>
                  <span
                    className={`font-bold px-1.5 py-0.2 rounded text-[10px] flex-shrink-0 ${
                      ev.status === 'warning'
                        ? 'bg-red-900/80 text-red-300'
                        : ev.status === 'current'
                        ? 'bg-blue-900/80 text-blue-300 animate-pulse'
                        : 'bg-emerald-900/60 text-emerald-300'
                    }`}
                  >
                    {ev.event}
                  </span>
                  <span className="text-slate-300">{ev.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Driver verified: <b>{shp.driver || 'Rajesh Kumar'}</b> ({shp.vehicle || 'MH-12-AB-4587'}) • Cellular Telemetry Active</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTransferTargetShipment(shp);
                setIsDriverTransferOpen(true);
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>⇄ Transfer Driver</span>
            </button>
            <button
              onClick={() => setActiveTrackingShipment(null)}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
            >
              Close Telemetry
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

