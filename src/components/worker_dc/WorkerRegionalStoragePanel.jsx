/**
 * DISTRIBUTIVE COVERING — REGIONAL STORAGE SPACE DETAILS PANEL
 * Displays real-time warehouse storage capacity around each logistics region:
 * free sq.ft, ambient/cold-chain/hazmat/return-staging pallet bays, dock specs,
 * distance from primary hub, and interactive overflow bay reservation.
 */

import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Warehouse,
  Boxes,
  Thermometer,
  Truck,
  Phone,
  Search,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Minus,
  ArrowRight,
  Layers,
} from 'lucide-react';

const STATUS_BADGE = {
  OPEN_CAPACITY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MODERATE_LOAD: 'bg-blue-50 text-blue-700 border-blue-200',
  NEAR_CAPACITY: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function WorkerRegionalStoragePanel({
  workspace,
  compact = false,
  onReserveStorageSpace,
  onOpenFullStorage,
}) {
  const hubs = useMemo(() => workspace?.regionalStorageSpaces || [], [workspace]);
  const summary = workspace?.regionalStorageSummary || {};
  const reservations = workspace?.storageReservations || [];

  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHubId, setSelectedHubId] = useState('WH-PUN');
  const [zoneType, setZoneType] = useState('AMBIENT');
  const [palletQty, setPalletQty] = useState(20);
  const [submitting, setSubmitting] = useState(false);

  const regions = useMemo(() => {
    const uniq = Array.from(new Set(hubs.map((h) => h.region)));
    return ['ALL', ...uniq];
  }, [hubs]);

  const filteredHubs = useMemo(() => {
    return hubs
      .filter((h) => (selectedRegion === 'ALL' ? true : h.region === selectedRegion))
      .filter((h) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return `${h.name} ${h.city} ${h.region} ${h.id} ${(h.supportedCorridors || []).join(' ')}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => Number(a.distanceFromPrimaryKm || 0) - Number(b.distanceFromPrimaryKm || 0));
  }, [hubs, selectedRegion, searchTerm]);

  const activeHub =
    filteredHubs.find((h) => h.id === selectedHubId) || filteredHubs[0] || hubs[0] || null;

  const handleAction = async (action) => {
    if (!onReserveStorageSpace || !activeHub) return;
    setSubmitting(true);
    try {
      await onReserveStorageSpace({
        hubId: activeHub.id,
        zoneType,
        pallets: Number(palletQty) || 10,
        action,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (compact) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Storage Space Details Around Region ({summary.hubsCount || hubs.length} Hubs)</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Free Space: <strong>{Number(summary.totalFreeSqFt || 0).toLocaleString()} sq.ft</strong> &bull; Open Slots:{' '}
              <strong>{Number(summary.totalFreePallets || 0).toLocaleString()} pallets</strong> &bull; Cold Free:{' '}
              <strong>{Number(summary.totalColdFreePallets || 0).toLocaleString()} bays</strong>
            </p>
          </div>
          {onOpenFullStorage && (
            <button
              onClick={onOpenFullStorage}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect Regional Spaces</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {hubs.slice(0, 3).map((hub) => (
            <div key={hub.id} className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-slate-900 truncate">{hub.city}</span>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                    STATUS_BADGE[hub.statusBand] || STATUS_BADGE.OPEN_CAPACITY
                  }`}
                >
                  {hub.utilizationPct}% used
                </span>
              </div>
              <div className="text-[11px] text-slate-600 truncate">{hub.name}</div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    hub.utilizationPct >= 88
                      ? 'bg-amber-500'
                      : hub.utilizationPct >= 75
                      ? 'bg-blue-600'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hub.utilizationPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-600">
                <span>{hub.freePallets} pallets free</span>
                <span>Cold: {hub.coldFreePallets} &bull; {hub.driveEta}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Section Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Regional Storage Space Details &amp; Overflow Capacity Directory</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect available square footage, ambient racks, cold-chain chambers, hazmat safety bays, and backhaul staging capacity across neighboring regions.
          </p>
        </div>

        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter city, region, or corridor..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">Available Regional Area</div>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">
            {Number(summary.totalFreeSqFt || 0).toLocaleString()} sq.ft
          </div>
          <div className="text-[10px] text-blue-600 font-bold mt-0.5">
            of {Number(summary.totalSqFt || 0).toLocaleString()} sq.ft total network
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">Open Pallet Slots</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
            {Number(summary.totalFreePallets || 0).toLocaleString()} Bays
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
            {summary.openCapacityHubs || 0} open hubs across {summary.regionsCount || 5} regions
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">Cold-Chain Storage Free</div>
          <div className="text-xl font-extrabold text-blue-700 mt-0.5">
            {Number(summary.totalColdFreePallets || 0).toLocaleString()} Pallets
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
            2°C – 7°C Active Chambers Ready
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">Near-Capacity Overflow Alerts</div>
          <div className="text-xl font-extrabold text-amber-700 mt-0.5">
            {summary.nearCapacityHubs || 0} Hub(s)
          </div>
          <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
            Facilities &ge; 88% occupied
          </div>
        </div>
      </div>

      {/* Region Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {regions.map((reg) => (
          <button
            key={reg}
            onClick={() => setSelectedRegion(reg)}
            className={`px-3 py-1.5 rounded-full font-bold border cursor-pointer ${
              selectedRegion === reg
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {reg === 'ALL' ? 'All Regions' : reg}
          </button>
        ))}
      </div>

      {/* Main Grid: Hub List (7 cols) + Detailed Space Inspector & Bay Reservation (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-2.5">
          {filteredHubs.map((hub) => {
            const isSelected = activeHub?.id === hub.id;
            return (
              <button
                key={hub.id}
                onClick={() => setSelectedHubId(hub.id)}
                className={`w-full text-left bg-white rounded-xl border p-3.5 shadow-2xs transition-all cursor-pointer space-y-2 ${
                  isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700">{hub.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        {hub.region}
                      </span>
                      {hub.ambientWeatherTempC != null && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 font-semibold text-[10px]">
                          {hub.ambientWeatherTempC}°C ({hub.ambientHumidityPct ?? 45}% RH)
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        {hub.distanceFromPrimaryKm === 0
                          ? 'Primary Station (0 km)'
                          : `${hub.distanceFromPrimaryKm} km away (${hub.driveEta})`}
                      </span>
                    </div>
                    <div className="font-extrabold text-sm text-slate-900 mt-0.5">
                      {hub.name} &bull; <span className="text-blue-700">{hub.city}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                      STATUS_BADGE[hub.statusBand] || STATUS_BADGE.OPEN_CAPACITY
                    }`}
                  >
                    {hub.statusBand.replace('_', ' ')} ({hub.utilizationPct}%)
                  </span>
                </div>

                {/* Capacity Bar */}
                <div className="space-y-1">
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        hub.utilizationPct >= 88
                          ? 'bg-amber-500'
                          : hub.utilizationPct >= 75
                          ? 'bg-blue-600'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${hub.utilizationPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600">
                    <span>
                      Free Space: <strong className="text-slate-900">{hub.freeSqFt.toLocaleString()} sq.ft</strong> ({hub.freePallets} pallets)
                    </span>
                    <span className="font-mono text-[10px]">
                      Ambient: {hub.ambientFreePallets} | Cold: {hub.coldFreePallets} | Return Bay: {hub.returnStagingBaysFree}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Hub Storage Inspector + Reserve Bays */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3 h-fit">
          {activeHub ? (
            <>
              <div className="border-b border-slate-100 pb-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-blue-700">{activeHub.id}</span>
                  <span className="text-[11px] font-bold text-slate-500">{activeHub.facilityType}</span>
                </div>
                <h4 className="font-extrabold text-base text-slate-900 mt-0.5">{activeHub.name}</h4>
                <p className="text-[11px] text-slate-500">{activeHub.address}</p>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-600">
                  <span className="flex items-center gap-1">
                    <Warehouse className="w-3.5 h-3.5 text-blue-600" />
                    Lead: <strong>{activeHub.manager}</strong>
                  </span>
                  <span className="flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {activeHub.phone}
                  </span>
                </div>
              </div>

              {/* Zone Breakdown Grid */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-emerald-800 font-semibold">Ambient Rack Space</div>
                  <div className="text-base font-extrabold text-slate-900">{activeHub.ambientFreePallets} pallets</div>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div className="text-blue-800 font-semibold flex items-center gap-1">
                    <Thermometer className="w-3 h-3" /> Cold ({activeHub.coldTempBandC})
                  </div>
                  <div className="text-base font-extrabold text-slate-900">{activeHub.coldFreePallets} pallets</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div className="text-amber-800 font-semibold">Hazmat / Fragile Bays</div>
                  <div className="text-base font-extrabold text-slate-900">{activeHub.hazmatFreePallets} pallets</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-600 font-semibold flex items-center gap-1">
                    <Truck className="w-3 h-3 text-blue-600" /> Backhaul Staging
                  </div>
                  <div className="text-base font-extrabold text-slate-900">{activeHub.returnStagingBaysFree} bays</div>
                </div>
              </div>

              {/* Specs */}
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-100 rounded-xl p-2 text-[11px]">
                <div>
                  <div className="text-slate-500">Active Docks</div>
                  <div className="font-extrabold text-slate-900">{activeHub.docksCount} Bays</div>
                </div>
                <div>
                  <div className="text-slate-500">Clear Height</div>
                  <div className="font-extrabold text-slate-900">{activeHub.clearHeightFt} ft</div>
                </div>
                <div>
                  <div className="text-slate-500">Forklifts Ready</div>
                  <div className="font-extrabold text-slate-900">{activeHub.forkliftsAvailable}</div>
                </div>
              </div>

              {/* Corridors */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">Connected Corridors:</span>
                {(activeHub.supportedCorridors || []).map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                    {c}
                  </span>
                ))}
              </div>

              {/* Reserve / Release Overflow Bays */}
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Boxes className="w-4 h-4 text-blue-600" />
                  <span>Allocate / Release Storage Space</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={zoneType}
                    onChange={(e) => setZoneType(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
                  >
                    <option value="AMBIENT">Ambient Racks</option>
                    <option value="COLD">Cold-Chain Chamber</option>
                    <option value="HAZMAT">Hazmat / Fragile</option>
                    <option value="RETURN_STAGING">Backhaul Return Staging</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={palletQty}
                    onChange={(e) => setPalletQty(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-800"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction('RESERVE')}
                    disabled={submitting}
                    className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Reserve Pallets</span>
                  </button>
                  <button
                    onClick={() => handleAction('RELEASE')}
                    disabled={submitting}
                    className="flex-1 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 border border-slate-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>Release Pallets</span>
                  </button>
                </div>
              </div>

              {reservations.length > 0 && (
                <div className="border-t border-slate-100 pt-2 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recent Bay Allocations</div>
                  {reservations.slice(0, 3).map((r) => (
                    <div key={r.id} className="text-[11px] bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 truncate">
                        {r.action === 'RESERVE' ? '+' : '-'}{r.pallets} {r.zoneType} @ {r.hubId}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">{r.by}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
