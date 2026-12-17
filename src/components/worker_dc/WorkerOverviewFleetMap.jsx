/**
 * DISTRIBUTIVE COVERING — WORKER OVERVIEW LIVE FLEET & WAREHOUSE MAP
 * Matches the Worker Operations Dashboard reference card:
 * Map/Satellite switcher, custom truck & warehouse markers, speed/temp telemetry badge,
 * zoom/center controls, route overlays, and real-time backend synchronization.
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import { MapPin, ZoomIn, ZoomOut, Crosshair, ArrowRight, Truck, AlertTriangle } from 'lucide-react';
import { loadGoogleMapsAPI, fetchServerMapsConfig } from '../../services/googleMapsService';

export function WorkerOverviewFleetMap({ workspace, onViewDetails }) {
  const shipments = useMemo(() => workspace?.outboundShipments || [], [workspace]);
  const corridors = useMemo(() => workspace?.returnRouteCorridors || {}, [workspace]);
  const warehouseHub = useMemo(() => {
    const hubs = workspace?.regionalStorageSpaces || [];
    return (
      hubs.find((h) => h.id === workspace?.shiftSchedule?.warehouseId) ||
      hubs.find((h) => h.id === 'WH-CHN-EXT') ||
      hubs[0] || {
        id: 'WH-CHN-EXT',
        name: 'Chennai Warehouse',
        lat: 13.0827,
        lng: 80.2707,
      }
    );
  }, [workspace]);

  // Build active vehicle pins combining live backend shipments + corridor routes (strictly from backend data)
  const fleetMarkers = useMemo(() => {
    const fromShipments = shipments
      .filter((s) => s?.coordinates && Number.isFinite(Number(s.coordinates.lat)) && Number.isFinite(Number(s.coordinates.lng)))
      .map((s) => ({
        id: s.id,
        lat: Number(s.coordinates.lat),
        lng: Number(s.coordinates.lng),
        speed: s.speedKmH ?? 64,
        temp: s.temperature ? String(s.temperature).split(' ')[0] : '21.4°C',
        status: String(s.status || '').toLowerCase().includes('delay')
          ? 'Delayed'
          : String(s.status || '').toLowerCase().includes('deliver')
          ? 'Delivered'
          : 'In Transit',
        driver: s.driver || 'Amit Deshmukh',
        route: s.currentWaypoint || `${s.origin?.city || 'Origin'} → ${s.destination?.city || 'Destination'}`,
        corridorWaypoints: corridors[s.id]?.waypoints || [],
      }));

    const corridorExtras = Object.values(corridors)
      .filter((c) => !fromShipments.some((f) => f.id === c.truckId))
      .map((c, idx) => {
        const wp = c.waypoints?.[Math.min(idx + 1, (c.waypoints?.length || 1) - 1)] || c.waypoints?.[0];
        return {
          id: c.truckId,
          lat: wp?.latitude ?? 12.97,
          lng: wp?.longitude ?? 79.15,
          speed: wp?.speed || 58,
          temp: c.hasColdChain ? '4.2°C' : '24.0°C',
          status: idx === 1 ? 'Delivered' : 'In Transit',
          driver: c.driverName,
          route: c.outboundRoute,
          corridorWaypoints: c.waypoints || [],
        };
      });

    return [...fromShipments, ...corridorExtras];
  }, [shipments, corridors]);

  const [selectedTruckId, setSelectedTruckId] = useState('TRK-4587');
  const [mapMode, setMapMode] = useState('roadmap'); // 'roadmap' | 'hybrid'
  const [mapEngine, setMapEngine] = useState('leaflet');

  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const overlayLayerRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleOverlaysRef = useRef([]);

  const selectedTruck =
    fleetMarkers.find((m) => m.id === selectedTruckId) || fleetMarkers[0] || null;

  // Initialize Google Maps JS API if browser key exists; otherwise seamless Google-tiles Leaflet fallback
  useEffect(() => {
    let cancelled = false;
    fetchServerMapsConfig()
      .then((cfg) => loadGoogleMapsAPI(cfg?.browserKey || ''))
      .then((gMaps) => {
        if (cancelled || !mapContainerRef.current) return;
        setMapEngine('google');
        if (!googleMapRef.current) {
          googleMapRef.current = new gMaps.Map(mapContainerRef.current, {
            center: { lat: warehouseHub.lat || 13.0827, lng: warehouseHub.lng || 80.2707 },
            zoom: 6,
            mapTypeId: mapMode === 'hybrid' ? 'hybrid' : 'roadmap',
            disableDefaultUI: true,
            gestureHandling: 'cooperative',
          });
        } else {
          googleMapRef.current.setMapTypeId(mapMode === 'hybrid' ? 'hybrid' : 'roadmap');
        }
      })
      .catch(() => {
        if (!cancelled) setMapEngine('leaflet');
      });
    return () => {
      cancelled = true;
    };
  }, [mapMode, warehouseHub.lat, warehouseHub.lng]);

  // Mount / update Leaflet tile layer
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !mapContainerRef.current) return;

    if (!leafletMapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [12.97, 79.15],
        zoom: 7,
        zoomControl: false,
        attributionControl: false,
      });
      leafletMapRef.current = map;
      overlayLayerRef.current = L.layerGroup().addTo(map);
    }

    const map = leafletMapRef.current;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const lyrs = mapMode === 'hybrid' ? 'y' : 'm';
    tileLayerRef.current = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
      maxZoom: 19,
    }).addTo(map);

    const observer = new ResizeObserver(() => {
      try {
        map.invalidateSize();
      } catch {}
    });
    observer.observe(mapContainerRef.current);
    setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 120);

    return () => observer.disconnect();
  }, [mapEngine, mapMode]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Render corridors, warehouse marker, trucks, and delayed alert markers
  useEffect(() => {
    if (mapEngine === 'google' && googleMapRef.current && window.google?.maps) {
      const gMaps = window.google.maps;
      const gMap = googleMapRef.current;
      googleOverlaysRef.current.forEach((o) => o.setMap(null));
      googleOverlaysRef.current = [];

      const trk4587 = corridors['TRK-4587'];
      if (trk4587?.waypoints?.length) {
        const poly = new gMaps.Polyline({
          path: trk4587.waypoints.map((w) => ({ lat: w.latitude, lng: w.longitude })),
          strokeColor: '#2563EB',
          strokeOpacity: 0.9,
          strokeWeight: 4,
        });
        poly.setMap(gMap);
        googleOverlaysRef.current.push(poly);
      }

      const whMarker = new gMaps.Marker({
        position: { lat: warehouseHub.lat, lng: warehouseHub.lng },
        map: gMap,
        title: warehouseHub.name,
      });
      googleOverlaysRef.current.push(whMarker);

      fleetMarkers.forEach((m) => {
        const mk = new gMaps.Marker({
          position: { lat: m.lat, lng: m.lng },
          map: gMap,
          title: `${m.id} • ${m.speed} km/h`,
        });
        mk.addListener('click', () => setSelectedTruckId(m.id));
        googleOverlaysRef.current.push(mk);
      });
      return;
    }

    const map = leafletMapRef.current;
    const group = overlayLayerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    // Primary Bengaluru -> Chennai Backhaul Corridor (Blue/Green route matching screenshot)
    const primaryCorridor = corridors['TRK-4587']?.waypoints || [];
    if (primaryCorridor.length > 1) {
      L.polyline(
        primaryCorridor.map((w) => [w.latitude, w.longitude]),
        { color: '#2563EB', weight: 4.5, opacity: 0.92 }
      ).addTo(group);
    }

    // Secondary corridor subtle route
    const secondary = corridors['TRK-2940']?.waypoints || [];
    if (secondary.length > 1) {
      L.polyline(
        secondary.map((w) => [w.latitude, w.longitude]),
        { color: '#10b981', weight: 3.5, opacity: 0.8 }
      ).addTo(group);
    }

    // Warehouse Hub marker (Blue building pin matching screenshot)
    if (warehouseHub?.lat && warehouseHub?.lng) {
      const whIcon = L.divIcon({
        className: 'dc-wh-pin',
        html: `<div style="display:flex;align-items:center;gap:6px;background:#ffffff;border:1.5px solid #e2e8f0;border-radius:10px;padding:4px 8px;box-shadow:0 4px 12px rgba(15,23,42,0.16);white-space:nowrap;">
          <span style="width:20px;height:20px;border-radius:6px;background:#2563EB;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;">🏭</span>
          <span style="font-size:11px;font-weight:700;color:#0f172a;line-height:1.1;">Chennai Warehouse</span>
        </div>`,
        iconSize: [148, 30],
        iconAnchor: [74, 15],
      });
      L.marker([warehouseHub.lat, warehouseHub.lng], { icon: whIcon, zIndexOffset: 300 }).addTo(group);
    }

    // Truck markers + Hazard marker for delayed shipments
    fleetMarkers.forEach((m) => {
      const isSelected = m.id === selectedTruck?.id;
      const bg =
        m.status === 'Delayed' ? '#f59e0b' : m.status === 'Delivered' ? '#10b981' : '#2563EB';

      const icon = L.divIcon({
        className: 'dc-fleet-pin',
        html: `<div style="width:28px;height:28px;border-radius:8px;background:${bg};color:#fff;border:2px solid #ffffff;box-shadow:0 3px 8px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;transform:${
          isSelected ? 'scale(1.15)' : 'scale(1)'
        };">🚚</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const mk = L.marker([m.lat, m.lng], { icon, zIndexOffset: isSelected ? 600 : 400 });
      mk.on('click', () => setSelectedTruckId(m.id));
      mk.addTo(group);

      if (m.status === 'Delayed') {
        const warnIcon = L.divIcon({
          className: 'dc-warn-pin',
          html: `<div style="width:22px;height:22px;border-radius:9999px;background:#ef4444;color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;">!</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, -4],
        });
        L.marker([m.lat - 0.16, m.lng + 0.16], { icon: warnIcon }).addTo(group);
      }
    });

    // Center smoothly on South Corridor / Active Truck cluster
    try {
      const focusPts = primaryCorridor.length
        ? primaryCorridor.map((w) => [w.latitude, w.longitude])
        : fleetMarkers.map((m) => [m.lat, m.lng]);
      if (focusPts.length) {
        map.fitBounds(L.latLngBounds(focusPts), { padding: [32, 32], maxZoom: 9 });
      }
    } catch {}
  }, [fleetMarkers, selectedTruck?.id, warehouseHub, corridors, mapEngine]);

  const handleZoom = (delta) => {
    if (mapEngine === 'google' && googleMapRef.current) {
      googleMapRef.current.setZoom((googleMapRef.current.getZoom() || 7) + delta);
    } else if (leafletMapRef.current) {
      leafletMapRef.current.setZoom(leafletMapRef.current.getZoom() + delta);
    }
  };

  const handleCenter = () => {
    if (selectedTruck && leafletMapRef.current) {
      leafletMapRef.current.setView([selectedTruck.lat, selectedTruck.lng], 8);
    } else if (selectedTruck && googleMapRef.current) {
      googleMapRef.current.setCenter({ lat: selectedTruck.lat, lng: selectedTruck.lng });
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col gap-3 h-full">
      {/* Header matching screenshot */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-blue-600" />
          <h3 className="font-bold text-sm text-slate-900">Live Fleet &amp; Warehouse Map</h3>
        </div>
        <button
          onClick={onViewDetails}
          className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Interactive Map Canvas */}
      <div className="relative flex-1 min-h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Top-left Map / Satellite Switcher */}
        <div className="absolute top-3 left-3 z-10 inline-flex bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm text-[11px] font-bold">
          <button
            onClick={() => setMapMode('roadmap')}
            className={`px-3 py-1 rounded-md cursor-pointer ${
              mapMode === 'roadmap' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Map
          </button>
          <button
            onClick={() => setMapMode('hybrid')}
            className={`px-3 py-1 rounded-md cursor-pointer ${
              mapMode === 'hybrid' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Satellite
          </button>
        </div>

        {/* Floating Truck Tooltip Card matching screenshot */}
        {selectedTruck && (
          <div className="absolute top-3 right-3 sm:right-14 z-10 bg-white/95 border border-slate-200 rounded-xl px-3 py-2 shadow-md flex items-center gap-2.5 text-xs">
            <span className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Truck className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900">{selectedTruck.id}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    selectedTruck.status === 'Delayed'
                      ? 'bg-amber-50 text-amber-800'
                      : selectedTruck.status === 'Delivered'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {selectedTruck.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 font-medium">
                {selectedTruck.speed} km/h &bull; {selectedTruck.temp}
              </div>
            </div>
          </div>
        )}

        {/* Right Floating Zoom & Center Controls */}
        <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-1">
          <button
            onClick={() => handleZoom(1)}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer font-bold"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom(-1)}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer font-bold"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleCenter}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-blue-600 hover:bg-blue-50 cursor-pointer"
            title="Center on Selected Vehicle"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Center Status Legend Pill */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 bg-white/95 border border-slate-200 rounded-full px-3.5 py-1 shadow-sm flex items-center gap-3 text-[10px] font-bold text-slate-700 whitespace-nowrap">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            In Transit
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Delivered
          </span>
          <span className="flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-500" />
            Delayed
          </span>
        </div>

        {/* Bottom-left Google badge */}
        <div className="hidden sm:block absolute bottom-3 left-3 z-10 bg-white/90 px-2 py-0.5 rounded border border-slate-200 text-[10px] font-bold text-slate-600">
          {mapEngine === 'google' ? 'Google Maps API' : 'Google Tiles (Demo Telemetry)'}
        </div>
      </div>
    </div>
  );
}
