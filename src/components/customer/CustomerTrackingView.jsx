import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Navigation,
  Truck,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  Clock,
  Phone,
  Compass,
  Thermometer,
  Layers,
  ChevronRight,
  Zap,
  Radar,
  Crosshair,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { getComprehensiveTelemetryXAI } from '../../services/explainableAIModel';
import { ExplainableAIInspector } from '../common/ExplainableAIInspector';
import L from 'leaflet';

export function CustomerTrackingView() {
  const { shipmentDetails, simulateGpsTick, customerProfile } = useSystemState();
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const tileLayerRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const lidarRingsGroupRef = useRef(null);

  // Holographic & Layer States
  const [isHoloMode, setIsHoloMode] = useState(true);
  const [mapLayerType, setMapLayerType] = useState('hybrid');
  const [isTruckLocked, setIsTruckLocked] = useState(true);

  // Google Tile Layer URLs
  const GOOGLE_TILE_URLS = {
    hybrid: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    roadmap: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    satellite: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    terrain: 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
  };

  const activeShipment = shipmentDetails || {
    id: 'TRK-4587',
    driver: 'Rajesh Kumar',
    vehicle: 'MH-12-AB-4587',
    carrier: 'FastLogix Express',
    currentLocation: 'Khopoli Ghat Section, NH-48',
    coordinates: { lat: 18.7885, lng: 73.3426 },
    routeProgress: 45,
    speedKmH: 42,
    temperature: '21.4°C',
    humidity: '58.0%',
    status: 'In Transit',
    eta: '2h 15m (Revised)',
  };

  const xaiData = getComprehensiveTelemetryXAI({
    vehicle: {
      id: activeShipment.id,
      driver: activeShipment.driver,
      currentCoords: [
        activeShipment?.coordinates?.lat || 18.7885,
        activeShipment?.coordinates?.lng || 73.3426,
      ],
      locationNode: activeShipment.currentLocation,
    },
    customerProfile,
    telematics: {
      speedKmH: activeShipment.speedKmH || 42,
      cargoTemperatureC: parseFloat(activeShipment.temperature) || 21.4,
      engineRpm: (activeShipment.speedKmH || 42) < 45 ? 2200 : 1850,
      vibrationG: (activeShipment.currentLocation || '').includes('Ghat') ? 0.24 : 0.08,
      inclinePct: (activeShipment.currentLocation || '').includes('Ghat') ? 4.8 : 0.8,
    },
  });

  const truckCoords = [
    activeShipment?.coordinates?.lat || 18.7885,
    activeShipment?.coordinates?.lng || 73.3426,
  ];
  const customerCoords = customerProfile?.coordinates || [18.5626, 73.9168];

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current) return;

    if (mapRef.current._leaflet_id && !mapInstance.current) {
      delete mapRef.current._leaflet_id;
    }

    if (!mapInstance.current) {
      try {
        const map = L.map(mapRef.current, {
          center: truckCoords,
          zoom: 11,
          zoomControl: false,
          attributionControl: false,
        });

        const tileLayer = L.tileLayer(GOOGLE_TILE_URLS[mapLayerType], {
          maxZoom: 19,
          subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        }).addTo(map);

        tileLayerRef.current = tileLayer;
        lidarRingsGroupRef.current = L.layerGroup().addTo(map);

        // Apply initial holographic filter if enabled
        if (isHoloMode) {
          setTimeout(() => {
            const container = tileLayer.getContainer();
            if (container) container.classList.add('holo-map-filter');
          }, 50);
        }

        // Route Polyline (Mumbai -> Khopoli -> Pune)
        const routePoints = [
          [19.076, 72.8777],
          [19.033, 73.0297],
          [18.99, 73.12],
          [18.7885, 73.3426],
          [18.75, 73.4],
          [18.73, 73.68],
          customerCoords,
        ];

        L.polyline(routePoints, {
          color: isHoloMode ? '#22D3EE' : '#2563EB',
          weight: 5,
          opacity: 0.85,
          dashArray: '10, 8',
        }).addTo(map);

        // Warehouse Origin Marker
        const originIcon = L.divIcon({
          className: 'origin-marker',
          html: `<div style="background:#2563EB; width:26px; height:26px; border-radius:50%; border:2.5px solid white; box-shadow:0 0 12px rgba(37,99,235,0.6); display:flex; align-items:center; justify-content:center; color:white; font-size:11px; font-weight:bold;">W</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([19.076, 72.8777], { icon: originIcon }).addTo(map).bindPopup('<b>Mumbai Origin Hub</b>');

        // Customer Destination Marker
        const destIcon = L.divIcon({
          className: 'dest-marker',
          html: `<div style="background:#10B981; width:28px; height:28px; border-radius:50%; border:2.5px solid white; box-shadow:0 0 14px rgba(16,185,129,0.7); display:flex; align-items:center; justify-content:center; color:white; font-size:12px; font-weight:bold;">🏠</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker(customerCoords, { icon: destIcon })
          .addTo(map)
          .bindPopup(`<b>Destination: Viman Nagar</b><br/>Recipient: ${customerProfile?.name || 'Praveen'}`);

        // Moving Truck Marker with Holographic Reticle
        const truckIconHtml = isHoloMode
          ? `
            <div style="position:relative; width:56px; height:56px; display:flex; align-items:center; justify-content:center; cursor:pointer;">
              <div class="animate-reticle-spin" style="position:absolute; width:52px; height:52px; border-radius:50%; border:2px dashed #06B6D4; opacity:0.85;"></div>
              <div class="animate-reticle-spin-reverse" style="position:absolute; width:38px; height:38px; border-radius:50%; border:2px dotted #38BDF8; opacity:0.75;"></div>
              <div class="animate-holo-ping" style="position:absolute; width:30px; height:30px; border-radius:50%; background:rgba(6,182,212,0.45);"></div>
              <div style="background:#0F172A; width:30px; height:30px; border-radius:50%; border:2px solid #22D3EE; display:flex; align-items:center; justify-content:center; box-shadow:0 0 14px rgba(34,211,238,0.9); z-index:10; color:#22D3EE;">
                <svg style="width:16px;height:16px;fill:#22D3EE;" viewBox="0 0 24 24">
                  <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4z"/>
                </svg>
              </div>
              <div style="position:absolute; bottom:-16px; background:rgba(15,23,42,0.92); border:1px solid #06B6D4; border-radius:5px; padding:1px 5px; color:#22D3EE; font-size:9px; font-family:monospace; font-weight:bold; white-space:nowrap; z-index:12;">
                ${activeShipment.speedKmH || 42} km/h • ${activeShipment.temperature || '21.4°C'}
              </div>
            </div>
          `
          : `
            <div style="position:relative; display:flex; align-items:center; justify-content:center;">
              <div style="position:absolute; width:40px; height:40px; border-radius:50%; background:rgba(37,99,235,0.25); animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
              <div style="background:#1E293B; color:white; width:30px; height:30px; border-radius:50%; border:2.5px solid white; box-shadow:0 4px 8px rgba(0,0,0,0.4); display:flex; align-items:center; justify-content:center; font-size:14px; z-index:10;">
                🚚
              </div>
            </div>
          `;

        const truckIcon = L.divIcon({
          className: 'truck-marker',
          html: truckIconHtml,
          iconSize: isHoloMode ? [56, 56] : [30, 30],
          iconAnchor: isHoloMode ? [28, 28] : [15, 15],
        });

        const truckMarker = L.marker(truckCoords, { icon: truckIcon }).addTo(map);
        truckMarker.bindPopup(`<b>Truck #${activeShipment.id} (${activeShipment.driver})</b><br/>Speed: ${activeShipment.speedKmH || 42} km/h`);
        truckMarkerRef.current = truckMarker;

        // Render Lidar Range Rings
        if (isHoloMode && lidarRingsGroupRef.current) {
          L.circle(truckCoords, {
            radius: 12000,
            color: '#06B6D4',
            fillColor: '#06B6D4',
            fillOpacity: 0.08,
            weight: 1.5,
            dashArray: '4, 6',
          }).addTo(lidarRingsGroupRef.current);

          L.circle(truckCoords, {
            radius: 25000,
            color: '#3B82F6',
            fillColor: 'transparent',
            weight: 1,
            dashArray: '6, 8',
          }).addTo(lidarRingsGroupRef.current);
        }

        mapInstance.current = map;
      } catch (err) {
        console.warn('Tracking map init error:', err);
      }
    }

    return () => {
      if (mapInstance.current) {
        try {
          mapInstance.current.remove();
        } catch {}
        mapInstance.current = null;
      }
    };
  }, []);

  // Update map layer style
  useEffect(() => {
    if (tileLayerRef.current) {
      tileLayerRef.current.setUrl(GOOGLE_TILE_URLS[mapLayerType]);
    }
  }, [mapLayerType]);

  // Apply or remove Holographic CSS filter to Map Tiles
  useEffect(() => {
    if (!tileLayerRef.current) return;
    const container = tileLayerRef.current.getContainer();
    if (container) {
      if (isHoloMode) {
        container.classList.add('holo-map-filter');
      } else {
        container.classList.remove('holo-map-filter');
      }
    }
  }, [isHoloMode]);

  // Update truck marker & lidar rings when coordinates update
  useEffect(() => {
    if (!mapInstance.current) return;

    if (truckMarkerRef.current) {
      truckMarkerRef.current.setLatLng(truckCoords);
    }

    if (isTruckLocked) {
      mapInstance.current.panTo(truckCoords, { animate: true, duration: 0.8 });
    }

    if (lidarRingsGroupRef.current) {
      lidarRingsGroupRef.current.clearLayers();
      if (isHoloMode) {
        L.circle(truckCoords, {
          radius: 12000,
          color: '#06B6D4',
          fillColor: '#06B6D4',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '4, 6',
        }).addTo(lidarRingsGroupRef.current);

        L.circle(truckCoords, {
          radius: 25000,
          color: '#3B82F6',
          fillColor: 'transparent',
          weight: 1,
          dashArray: '6, 8',
        }).addTo(lidarRingsGroupRef.current);
      }
    }
  }, [truckCoords, isTruckLocked, isHoloMode]);

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Top Banner with Real-time GPS Actions */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Navigation className="w-4 h-4" />
            </span>
            <h2 className="font-bold text-base text-slate-900">
              Live Satellite Route GPS & Telemetry ({activeShipment.id})
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Geofence Connected
            </span>
            {isHoloMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-50 text-cyan-700 border border-cyan-300">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping"></span>
                LIDAR RADAR ACTIVE
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time geospatial position transmitted from vehicle IoT transponder #{activeShipment.vehicle}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Holographic Lidar Mode Button */}
          <button
            onClick={() => setIsHoloMode(!isHoloMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs border ${
              isHoloMode
                ? 'bg-cyan-950 text-cyan-300 border-cyan-500 ring-2 ring-cyan-500/30'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle Holographic Lidar Cyber Google Mapping"
          >
            <Radar className={`w-3.5 h-3.5 ${isHoloMode ? 'text-cyan-400 animate-spin' : 'text-slate-500'}`} />
            <span>{isHoloMode ? 'Holo Lidar ON' : 'Holo Lidar'}</span>
          </button>

          {/* Lock Truck Button */}
          <button
            onClick={() => setIsTruckLocked(!isTruckLocked)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs border ${
              isTruckLocked
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isTruckLocked ? 'Target Locked' : 'Lock Truck'}</span>
          </button>

          {/* Action: Advance GPS Tick */}
          <button
            onClick={simulateGpsTick}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Advance vehicle position forward along the highway"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-200" />
            <span>Advance GPS</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Interactive Map + Telemetry Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Map Container (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          {/* Map Top Bar with Layer Selectors */}
          <div className="px-3 py-2 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[11px] text-cyan-400 font-bold flex items-center gap-1">
              <Radar className="w-3 h-3 animate-spin" />
              GOOGLE MAP GIS TELEMETRY
            </span>

            <div className="flex items-center gap-1">
              {['hybrid', 'roadmap', 'satellite', 'terrain'].map((layer) => (
                <button
                  key={layer}
                  onClick={() => setMapLayerType(layer)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    mapLayerType === layer ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {layer}
                </button>
              ))}
            </div>
          </div>

          <div className="h-96 w-full relative bg-slate-950 overflow-hidden">
            <div ref={mapRef} className="w-full h-full z-0" />

            {/* Holographic Radar Scanning Grid & Beam Overlay */}
            {isHoloMode && (
              <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                <div
                  className="w-full h-full opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 50% 50%, rgba(6,182,212,0.15) 0%, transparent 80%), linear-gradient(rgba(6,182,212,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.2) 1px, transparent 1px)',
                    backgroundSize: '100% 100%, 48px 48px, 48px 48px',
                  }}
                />
                <div
                  className="absolute w-[460px] h-[460px] rounded-full animate-radar-sweep opacity-30"
                  style={{
                    top: 'calc(50% - 230px)',
                    left: 'calc(50% - 230px)',
                    background:
                      'conic-gradient(from 0deg, rgba(34,211,238,0.4) 0deg, rgba(34,211,238,0.05) 45deg, transparent 90deg, transparent 360deg)',
                  }}
                />
              </div>
            )}

            {/* Float Overlay Indicator */}
            <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-cyan-500/40 shadow-md text-xs space-y-1 z-20 text-white font-mono">
              <div className="font-bold text-cyan-300 flex items-center gap-1.5 text-[11px]">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                <span>Active Highway Corridor: NH-48</span>
              </div>
              <div className="text-[10px] text-slate-300">
                Waypoint: <span className="font-semibold text-white">{activeShipment.currentLocation}</span>
              </div>
              <div className="text-[9px] text-cyan-400/80">
                GPS: {Number(truckCoords?.[0] ?? 18.7885).toFixed(4)}° N, {Number(truckCoords?.[1] ?? 73.3426).toFixed(4)}° E
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs gap-3">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-700">Route Progress:</span>
              <div className="w-48 bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${activeShipment.routeProgress || 45}%` }}
                />
              </div>
              <span className="font-mono font-bold text-blue-700">{activeShipment.routeProgress || 45}%</span>
            </div>

            <span className="text-[11px] text-slate-500">
              ETA: <span className="font-bold text-slate-800">{activeShipment.eta}</span>
            </span>
          </div>
        </div>

        {/* Right: Vehicle Telemetry & Driver Card (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Driver Card */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
            <div className="font-bold text-slate-800">Assigned Carrier & Escort</div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                RK
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">{activeShipment.driver}</div>
                <div className="text-[11px] text-slate-500">Licensed CDL Heavy Escort • FastLogix</div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-slate-500">Vehicle:</span>
              <span className="font-mono font-bold text-slate-800">{activeShipment.vehicle}</span>
            </div>
          </div>

          {/* Telemetry Gauge Snapshot */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
            <div className="font-bold text-slate-800 flex items-center justify-between">
              <span>Telemetry Snapshot</span>
              <span className="text-[10px] text-emerald-600 font-mono font-bold">LIDAR: 99.8%</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-[10px] text-slate-400">Velocity</div>
                <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                  {activeShipment.speedKmH || 42} km/h
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-[10px] text-slate-400">Reefer Temp</div>
                <div className="text-base font-bold text-emerald-600 font-mono mt-0.5">
                  {activeShipment.temperature || '21.4°C'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Explainable AI (XAI) Model Inspector */}
      <ExplainableAIInspector xaiData={xaiData} />
    </div>
  );
}
