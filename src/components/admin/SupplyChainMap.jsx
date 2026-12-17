import React, { useEffect, useRef, useState, useCallback } from 'react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  Layers,
  ZoomIn,
  ZoomOut,
  Compass,
  Radio,
  AlertTriangle,
  Truck,
  Warehouse,
  Factory,
  Maximize2,
  RefreshCw,
  BrainCircuit,
  Crosshair,
  Radar,
  Play,
  Pause,
  RotateCcw,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Gauge,
  Thermometer,
  Zap,
  AlertOctagon,
  UserCheck,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { SYNTHETIC_DIGITAL_TWINS } from '../../services/syntheticDigitalTwins';
import { fetchServerMapsConfig } from '../../services/googleMapsService';
import {
  getComprehensiveTelemetryXAI,
  calculateHaversineDistance,
  calculateKinematics,
  calculateThermalHeatTransfer,
} from '../../services/explainableAIModel';
import { ExplainableAIInspector } from '../common/ExplainableAIInspector';
import { GoogleMapsActionTracker } from '../mapping/GoogleMapsActionTracker';
import L from 'leaflet';

// Synthetic GPS Corridor for Truck #TRK-4587 along Mumbai - Pune - Hyderabad
const CORRIDOR_WAYPOINTS = [
  { lat: 18.96, lng: 72.82, name: 'Mumbai Central Hub (Origin)', speed: 55, temp: 19.8 },
  { lat: 19.03, lng: 73.02, name: 'Navi Mumbai Expressway Entry', speed: 68, temp: 20.2 },
  { lat: 18.7885, lng: 73.3426, name: 'Khopoli Ghat (Current Bottleneck)', speed: 42, temp: 21.4 },
  { lat: 18.75, lng: 73.41, name: 'Lonavala Incline Pass', speed: 38, temp: 21.8 },
  { lat: 18.52, lng: 73.85, name: 'Pune Transit Hub', speed: 52, temp: 21.0 },
  { lat: 18.15, lng: 74.58, name: 'Daund Junction', speed: 64, temp: 20.5 },
  { lat: 17.68, lng: 75.32, name: 'Pandharpur Logistics Waypoint', speed: 70, temp: 20.1 },
  { lat: 17.65, lng: 75.90, name: 'Solapur Terminal', speed: 66, temp: 20.0 },
  { lat: 17.38, lng: 78.48, name: 'Hyderabad Depot (Destination SLA)', speed: 50, temp: 19.5 },
];

export function SupplyChainMap() {
  const {
    mapNodes,
    shipmentDetails,
    isBackendConnected,
    disruptions,
    customerProfile,
    isTruckStopped,
    emergencyHaltTruck,
    setIsDriverTransferOpen,
    setTransferTargetShipment,
  } = useSystemState();
  const [showXaiDrawer, setShowXaiDrawer] = useState(false);
  const [mapViewMode, setMapViewMode] = useState('action_tracker'); // 'action_tracker' | 'network'

  // Holographic & Truck Detection States
  const [isHoloMode, setIsHoloMode] = useState(false);
  const [isTruckLocked, setIsTruckLocked] = useState(false);
  const [showTruckHud, setShowTruckHud] = useState(true);
  const [isMovingSim, setIsMovingSim] = useState(false);
  const [currentWaypointIndex, setCurrentWaypointIndex] = useState(2); // Defaults to Khopoli (index 2)
  const [truckPos, setTruckPos] = useState({ lat: 18.7885, lng: 73.3426 });
  const [simSpeed, setSimSpeed] = useState(1); // 1x, 2x, 4x

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const lidarRingsLayerRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const moveTimerRef = useRef(null);

  // Map view layers: 'roadmap' | 'satellite' | 'hybrid' | 'terrain'
  const [mapLayerType, setMapLayerType] = useState('terrain');
  const [activeTab, setActiveTab] = useState('live');
  const [mapsApiStatus, setMapsApiStatus] = useState(null);
  const [liveRouteInfo, setLiveRouteInfo] = useState(null);

  useEffect(() => {
    fetchServerMapsConfig().then(setMapsApiStatus);
  }, []);

  // Sync Truck Position from Real-Time Backend API / SSE Telemetry
  useEffect(() => {
    const lat = Number(shipmentDetails?.coordinates?.lat);
    const lng = Number(shipmentDetails?.coordinates?.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && !isMovingSim) {
      setTruckPos({ lat, lng });
    }
  }, [shipmentDetails?.coordinates?.lat, shipmentDetails?.coordinates?.lng, isMovingSim]);

  // Real-time SSE listener for GPS_LIVE_UPDATE and server Google Routes ETA check
  useEffect(() => {
    return subscribeRealtimeEvent('GPS_LIVE_UPDATE', (parsed) => {
      const s = parsed?.data?.shipment;
      if (
        s?.coordinates &&
        Number.isFinite(Number(s.coordinates.lat)) &&
        Number.isFinite(Number(s.coordinates.lng))
      ) {
        setTruckPos({ lat: Number(s.coordinates.lat), lng: Number(s.coordinates.lng) });
      }
    });
  }, []);

  useEffect(() => {
    if (mapViewMode !== 'network') return;
    fetch('/api/maps/routes/compute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: truckPos,
        destination: { lat: 18.5679, lng: 73.9143 },
        speedKmH: shipmentDetails?.speedKmH || 54,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setLiveRouteInfo(d))
      .catch(() => {});
  }, [mapViewMode, truckPos.lat, truckPos.lng, shipmentDetails?.speedKmH]);

  // Google Maps Tile URLs (mt1.google.com)
  const GOOGLE_TILE_URLS = {
    roadmap: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    satellite: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    hybrid: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    terrain: 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
  };

  // Current active waypoint telematics
  const activeWp = CORRIDOR_WAYPOINTS[currentWaypointIndex] || CORRIDOR_WAYPOINTS[2];
  const currentSpeed = isTruckStopped ? 0 : activeWp.speed;
  const currentTemp = activeWp.temp;

  // Compute Live Explainable AI (XAI) Model Results
  const xaiData = getComprehensiveTelemetryXAI({
    vehicle: {
      id: shipmentDetails?.id || 'TRK-4587',
      driver: shipmentDetails?.driver || 'Rajesh Kumar',
      currentCoords: [truckPos.lat, truckPos.lng],
      locationNode: activeWp.name,
    },
    disruptions,
    customerProfile,
    telematics: {
      speedKmH: currentSpeed,
      cargoTemperatureC: currentTemp,
      engineRpm: currentSpeed < 45 ? 2250 : 1850,
      vibrationG: activeWp.name.includes('Bottleneck') ? 0.26 : activeWp.name.includes('Incline') ? 0.16 : 0.06,
      inclinePct: activeWp.name.includes('Ghat') ? 4.8 : activeWp.name.includes('Incline') ? 3.4 : 0.6,
      ambientTempC: currentTemp > 30 ? 42.0 : 32.5,
    },
  });

  // Calculate Deterministic Kinematics and Heat Transfer
  const kinematics = calculateKinematics({
    currentSpeedKmH: currentSpeed,
    prevSpeedKmH: currentSpeed + 3,
    vehicleMassKg: 24000,
  });

  const thermal = calculateThermalHeatTransfer({
    cargoTempC: currentTemp,
    ambientTempC: 32.5,
  });

  // Initialize Leaflet Map with Google Maps Tiles whenever National Network Overview is active
  useEffect(() => {
    if (mapViewMode !== 'network' || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch {}
      mapInstanceRef.current = null;
    }

    if (mapContainerRef.current._leaflet_id) {
      try {
        delete mapContainerRef.current._leaflet_id;
      } catch {}
    }

    let resizeObserver;
    try {
      const map = L.map(mapContainerRef.current, {
        center: [19.0, 75.5],
        zoom: 6,
        zoomControl: false,
        attributionControl: false,
      });

      const tileUrl = GOOGLE_TILE_URLS[mapLayerType] || GOOGLE_TILE_URLS.roadmap;
      const tileLayer = L.tileLayer(tileUrl, {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }).addTo(map);

      tileLayerRef.current = tileLayer;
      markersLayerRef.current = L.layerGroup().addTo(map);
      routeLayerRef.current = L.layerGroup().addTo(map);
      lidarRingsLayerRef.current = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;

      setTimeout(() => {
        try {
          map.invalidateSize();
        } catch {}
      }, 100);

      resizeObserver = new ResizeObserver(() => {
        try {
          map.invalidateSize();
        } catch {}
      });
      resizeObserver.observe(mapContainerRef.current);
    } catch (err) {
      console.warn('Leaflet map init handled safely:', err);
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
        markersLayerRef.current = null;
        routeLayerRef.current = null;
        lidarRingsLayerRef.current = null;
      }
    };
  }, [mapViewMode]);

  // Update Google Maps Layer when layer type changes
  useEffect(() => {
    if (mapInstanceRef.current && tileLayerRef.current) {
      tileLayerRef.current.setUrl(GOOGLE_TILE_URLS[mapLayerType]);
    }
  }, [mapLayerType]);

  // Apply or Remove Holographic CSS filter to Map Tiles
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

  // Handle Truck Movement Simulation along Corridor
  useEffect(() => {
    if (isMovingSim) {
      const intervalMs = Math.max(1200 / simSpeed, 400);
      moveTimerRef.current = setInterval(() => {
        setCurrentWaypointIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % CORRIDOR_WAYPOINTS.length;
          const nextWp = CORRIDOR_WAYPOINTS[nextIndex];
          setTruckPos({ lat: nextWp.lat, lng: nextWp.lng });

          // If truck is locked to camera, pan smoothly
          if (isTruckLocked && mapInstanceRef.current) {
            mapInstanceRef.current.panTo([nextWp.lat, nextWp.lng], { animate: true, duration: 0.8 });
          }

          // Push real-time GPS update to backend API so all dashboards + SSE stay synced
          fetch('/api/shipments/TRK-4587/gps-update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lat: nextWp.lat,
              lng: nextWp.lng,
              speed: nextWp.speed,
              currentWaypoint: nextWp.name,
              source: 'REALTIME_MAP_API_STREAM',
              accuracy: 4.1,
            }),
          }).catch(() => {});

          return nextIndex;
        });
      }, intervalMs);
    } else {
      if (moveTimerRef.current) clearInterval(moveTimerRef.current);
    }

    return () => {
      if (moveTimerRef.current) clearInterval(moveTimerRef.current);
    };
  }, [isMovingSim, simSpeed, isTruckLocked]);

  // Render Markers, Polylines, Holographic Reticle & Lidar Circles
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    const routeGroup = routeLayerRef.current;
    const lidarGroup = lidarRingsLayerRef.current;

    if (!map || !markersGroup || !routeGroup || !lidarGroup) return;

    markersGroup.clearLayers();
    routeGroup.clearLayers();
    lidarGroup.clearLayers();

    // 1. Draw Route Corridors (Polylines)
    if (mapNodes?.routeCorridors) {
      mapNodes.routeCorridors.forEach((route) => {
        const isDelayed = route.status === 'delayed';
        const polyline = L.polyline([route.from, route.to], {
          color: isHoloMode ? (isDelayed ? '#F43F5E' : '#06B6D4') : isDelayed ? '#EF4444' : '#2563EB',
          weight: isDelayed ? 3.5 : 2,
          opacity: isHoloMode ? 0.95 : 0.85,
          dashArray: isDelayed ? '6, 8' : '4, 6',
        }).addTo(routeGroup);

        polyline.bindTooltip(route.label, { permanent: false, direction: 'top' });
      });
    }

    // 2. Draw Active Corridor Waypoints Line
    const corridorCoords = CORRIDOR_WAYPOINTS.map((wp) => [wp.lat, wp.lng]);
    L.polyline(corridorCoords, {
      color: isHoloMode ? '#22D3EE' : '#3B82F6',
      weight: 3,
      opacity: 0.65,
      dashArray: '3, 6',
    }).addTo(routeGroup);

    // 3. Add Warehouse Markers (Blue Custom Icons)
    if (mapNodes?.warehouses) {
      mapNodes.warehouses.forEach((wh) => {
        const iconHtml = `
          <div style="width:32px;height:32px;background:${isHoloMode ? '#0284C7' : '#2563EB'};border:2.5px solid ${isHoloMode ? '#38BDF8' : '#FFFFFF'};border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px ${isHoloMode ? 'rgba(56,189,248,0.7)' : 'rgba(37,99,235,0.4)'};cursor:pointer;">
            <svg style="width:16px;height:16px;fill:white;" viewBox="0 0 24 24">
              <path d="M12 3L2 12h3v8h14v-8h3L12 3zm0 2.5l7 6.3V18h-4v-5H9v5H5v-7.2l7-6.3z"/>
            </svg>
          </div>
        `;

        const customIcon = L.divIcon({
          className: 'custom-wh-pin',
          html: iconHtml,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -18],
        });

        const marker = L.marker([wh.lat, wh.lng], { icon: customIcon }).addTo(markersGroup);

        const popupContent = `
          <div style="font-family:system-ui;padding:4px;min-width:160px;">
            <div style="font-weight:bold;font-size:13px;color:#0F172A;">${wh.name}</div>
            <div style="font-size:11px;color:#64748B;">City: <b>${wh.city}</b></div>
            <div style="font-size:11px;color:#10B981;font-weight:600;margin-top:2px;">● Stock Health: ${wh.stockHealth}%</div>
            <div style="font-size:10px;color:#94A3B8;margin-top:4px;">Capacity: ${wh.capacity || 'Active Hub'}</div>
          </div>
        `;
        marker.bindPopup(popupContent);
      });
    }

    // 4. Add Supplier Markers (Teal Custom Icons)
    if (mapNodes?.suppliers) {
      mapNodes.suppliers.forEach((sup) => {
        const iconHtml = `
          <div style="width:28px;height:28px;background:${isHoloMode ? '#0D9488' : '#0D9488'};border:2px solid ${isHoloMode ? '#2DD4BF' : '#FFFFFF'};border-radius:8px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px ${isHoloMode ? 'rgba(45,212,191,0.6)' : 'rgba(13,148,136,0.35)'};cursor:pointer;">
            <svg style="width:14px;height:14px;fill:white;" viewBox="0 0 24 24">
              <path d="M12 2l-5.5 9h11L12 2zm0 3.84L14.07 9H9.93L12 5.84zM4 13h16v7H4v-7z"/>
            </svg>
          </div>
        `;

        const customIcon = L.divIcon({
          className: 'custom-sup-pin',
          html: iconHtml,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        });

        const marker = L.marker([sup.lat, sup.lng], { icon: customIcon }).addTo(markersGroup);
        marker.bindPopup(`
          <div style="font-family:system-ui;padding:4px;">
            <div style="font-weight:bold;font-size:12px;color:#0F172A;">${sup.name}</div>
            <div style="font-size:11px;color:#0D9488;font-weight:600;">Reliability: ${sup.reliability}</div>
            <div style="font-size:10px;color:#64748B;">Location: ${sup.city}</div>
          </div>
        `);
      });
    }

    // 5. Add Disruption Hazard Hotspots (Khopoli Ghat)
    if (mapNodes?.disruptions) {
      mapNodes.disruptions.forEach((dis) => {
        const hazardHtml = `
          <div style="position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
            <div style="position:absolute;width:38px;height:38px;border-radius:50%;background:${isHoloMode ? 'rgba(244,63,94,0.45)' : 'rgba(239,68,68,0.4)'};animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
            <div style="width:26px;height:26px;background:${isHoloMode ? '#E11D48' : '#EF4444'};border:2px solid #FFFFFF;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px ${isHoloMode ? 'rgba(244,63,94,0.8)' : 'rgba(239,68,68,0.5)'};z-index:2;">
              <span style="color:white;font-weight:800;font-size:13px;line-height:1;">!</span>
            </div>
          </div>
        `;

        const hazardIcon = L.divIcon({
          className: 'custom-hazard-pin',
          html: hazardHtml,
          iconSize: [38, 38],
          iconAnchor: [19, 19],
          popupAnchor: [0, -18],
        });

        const hazardMarker = L.marker([dis.lat, dis.lng], { icon: hazardIcon }).addTo(markersGroup);
        hazardMarker.bindPopup(`
          <div style="font-family:system-ui;padding:4px;">
            <div style="font-weight:bold;font-size:12px;color:#DC2626;">⚠ ${dis.label}</div>
            <div style="font-size:11px;color:#475569;">Severity: <b>${dis.severity}</b></div>
            <div style="font-size:10px;color:#94A3B8;">Monsoon Flooding & Bottleneck Alert</div>
          </div>
        `);
      });
    }

    // 6. Holographic Lidar Detection Range Rings around Truck #TRK-4587
    if (isHoloMode || isTruckLocked) {
      // 12 km inner precision scan
      L.circle([truckPos.lat, truckPos.lng], {
        radius: 12000,
        color: '#06B6D4',
        fillColor: '#06B6D4',
        fillOpacity: 0.08,
        weight: 1.5,
        dashArray: '4, 6',
      }).addTo(lidarGroup);

      // 30 km telemetry horizon
      L.circle([truckPos.lat, truckPos.lng], {
        radius: 30000,
        color: '#3B82F6',
        fillColor: 'transparent',
        weight: 1,
        dashArray: '6, 8',
      }).addTo(lidarGroup);

      // 60 km outer radar sweep boundary
      L.circle([truckPos.lat, truckPos.lng], {
        radius: 60000,
        color: '#6366F1',
        fillColor: 'transparent',
        weight: 0.8,
        dashArray: '8, 12',
      }).addTo(lidarGroup);
    }

    // 7. Render Truck #TRK-4587 with Holographic Reticle Lock
    const isDelayed = (shipmentDetails?.status || '').toLowerCase().includes('delayed');

    let truckIconHtml = '';

    if (isTruckStopped) {
      // Critical Incident: Truck Stopped / Emergency Breakdown Marker
      truckIconHtml = `
        <div style="position:relative;width:58px;height:58px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:absolute;width:58px;height:58px;border-radius:50%;background:rgba(220,38,38,0.5);animation:ping 0.8s cubic-bezier(0,0,0.2,1) infinite;"></div>
          <div style="width:38px;height:38px;background:#DC2626;border:3px solid #FFFFFF;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 20px rgba(220,38,38,0.95);z-index:20;">
            <svg style="width:20px;height:20px;fill:white;" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
          </div>
          <div style="position:absolute;bottom:-18px;background:#7F1D1D;border:1px solid #F87171;border-radius:6px;padding:2px 6px;color:#FEE2E2;font-size:9px;font-family:monospace;font-weight:bold;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.6);z-index:22;">
            🚨 STOPPED • 0 km/h
          </div>
        </div>
      `;
    } else if (isHoloMode || isTruckLocked) {
      // Futuristic Holographic Reticle Marker
      truckIconHtml = `
        <div style="position:relative;width:64px;height:64px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <!-- Outer Rotating Cyber Ring -->
          <div class="animate-reticle-spin" style="position:absolute;width:60px;height:60px;border-radius:50%;border:2px dashed #06B6D4;opacity:0.85;"></div>
          <!-- Counter-rotating Inner Crosshair Brackets -->
          <div class="animate-reticle-spin-reverse" style="position:absolute;width:44px;height:44px;border-radius:50%;border:2px dotted #38BDF8;opacity:0.75;"></div>
          <!-- Sonar Pulse Ring -->
          <div class="animate-holo-ping" style="position:absolute;width:34px;height:34px;border-radius:50%;background:rgba(6,182,212,0.45);"></div>
          <!-- Center Vehicle Core Badge -->
          <div style="width:34px;height:34px;background:#0F172A;border:2px solid #22D3EE;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px rgba(34,211,238,0.9);z-index:10;">
            <svg style="width:18px;height:18px;fill:#22D3EE;" viewBox="0 0 24 24">
              <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
            </svg>
          </div>
          <!-- Live Telemetry Pill Attached to Marker -->
          <div style="position:absolute;bottom:-18px;background:rgba(15,23,42,0.92);backdrop-filter:blur(4px);border:1px solid #06B6D4;border-radius:6px;padding:1px 6px;color:#22D3EE;font-size:9px;font-family:monospace;font-weight:bold;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.5);z-index:12;">
            ${currentSpeed} km/h • ${currentTemp}°C
          </div>
        </div>
      `;
    } else {
      // Standard GIS Pulsing Marker
      truckIconHtml = `
        <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:absolute;width:44px;height:44px;border-radius:50%;background:${isDelayed ? 'rgba(239,68,68,0.35)' : 'rgba(37,99,235,0.35)'};animation:pulse 1.8s infinite;"></div>
          <div style="width:34px;height:34px;background:${isDelayed ? '#D97706' : '#2563EB'};border:2.5px solid #FFFFFF;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.3);z-index:2;">
            <svg style="width:16px;height:16px;fill:white;" viewBox="0 0 24 24">
              <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
            </svg>
          </div>
        </div>
      `;
    }

    const truckIcon = L.divIcon({
      className: 'custom-truck-pin',
      html: truckIconHtml,
      iconSize: isHoloMode || isTruckLocked ? [64, 64] : [44, 44],
      iconAnchor: isHoloMode || isTruckLocked ? [32, 32] : [22, 22],
      popupAnchor: [0, -24],
    });

    const truckMarker = L.marker([truckPos.lat, truckPos.lng], { icon: truckIcon }).addTo(markersGroup);
    truckMarkerRef.current = truckMarker;

    truckMarker.on('click', () => {
      setIsTruckLocked(true);
      setShowTruckHud(true);
      map.setView([truckPos.lat, truckPos.lng], 11, { animate: true });
    });

    truckMarker.bindPopup(`
      <div style="font-family:system-ui;padding:4px;min-width:190px;">
        <div style="font-weight:bold;font-size:13px;color:#0F172A;display:flex;justify-content:space-between;align-items:center;">
          <span>Truck #TRK-4587</span>
          <span style="color:#059669;font-size:10px;font-weight:bold;background:#ECFDF5;padding:1px 5px;border-radius:4px;">
            LIDAR 99.8%
          </span>
        </div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Driver: <b>${shipmentDetails?.driver || 'Rajesh Kumar'}</b></div>
        <div style="font-size:11px;color:#475569;">Vehicle: <b>${shipmentDetails?.vehicle || 'Volvo FH16 540'}</b></div>
        <div style="font-size:11px;color:#0284C7;font-weight:bold;margin-top:3px;">Waypoint: ${activeWp.name}</div>
        <div style="font-size:10px;color:#64748B;margin-top:2px;">GPS: ${Number(truckPos?.lat ?? 18.7885).toFixed(4)}° N, ${Number(truckPos?.lng ?? 73.3426).toFixed(4)}° E</div>
      </div>
    `);
  }, [mapViewMode, mapNodes, shipmentDetails, isHoloMode, isTruckLocked, truckPos, currentSpeed, currentTemp, isTruckStopped]);

  // Handler: Lock & Detect Truck Accurately
  const handleDetectTruck = useCallback(() => {
    if (!mapInstanceRef.current) return;
    setIsTruckLocked(true);
    setShowTruckHud(true);
    setIsHoloMode(true); // Automatically engage holographic mode for enhanced detection

    mapInstanceRef.current.flyTo([truckPos.lat, truckPos.lng], 11, {
      animate: true,
      duration: 1.5,
    });
  }, [truckPos]);

  // Handler: Reset National View
  const handleResetView = () => {
    setIsTruckLocked(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([19.0, 75.5], 6, { animate: true });
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col h-full relative">
      {/* Map Header with Google Map Layers & Status */}
      <div className="px-3 py-1.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white shrink-0 z-10">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold shrink-0">
            <button
              onClick={() => setMapViewMode('action_tracker')}
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer text-[11px] whitespace-nowrap ${
                mapViewMode === 'action_tracker'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5 shrink-0" />
              <span>Action & Anomaly (Google Maps)</span>
            </button>
            <button
              onClick={() => setMapViewMode('network')}
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer text-[11px] whitespace-nowrap ${
                mapViewMode === 'network'
                  ? 'bg-blue-600 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>National Network Overview</span>
            </button>
          </div>

          {isBackendConnected && (
            <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {mapsApiStatus?.browserKeyAvailable ? 'Google Maps API Live' : 'Google Maps + Live API'}
            </span>
          )}

          {mapViewMode === 'network' && liveRouteInfo && (
            <span className="hidden xl:inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 whitespace-nowrap shrink-0">
              ETA: {liveRouteInfo.etaFormatted} • {liveRouteInfo.distanceKm} km
            </span>
          )}

          {isHoloMode && (
            <span className="hidden lg:inline-flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping"></span>
              LIDAR 60Hz
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Holographic Lidar Mode Toggle Button */}
          <button
            onClick={() => setIsHoloMode(!isHoloMode)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
              isHoloMode
                ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle Holographic Cyber Lidar Google Mapping"
          >
            <Radar className={`w-3.5 h-3.5 ${isHoloMode ? 'text-cyan-400 animate-spin' : 'text-slate-500'}`} />
            <span className="hidden sm:inline">{isHoloMode ? 'Lidar ON' : 'Lidar GIS'}</span>
          </button>

          {/* XAI Model Toggle Button */}
          <button
            onClick={() => setShowXaiDrawer(!showXaiDrawer)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
              showXaiDrawer
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-cyan-500" />
            <span className="hidden sm:inline">XAI Engine</span>
          </button>

          {/* Only show Network View specific controls when in network overview mode */}
          {mapViewMode === 'network' && (
            <>
              <button
                onClick={handleDetectTruck}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                  isTruckLocked ? 'bg-blue-600 text-white border-blue-600' : 'bg-amber-500 hover:bg-amber-600 text-white'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{isTruckLocked ? 'Locked' : 'Locate TRK-4587'}</span>
              </button>

              <button
                onClick={() => setIsMovingSim(!isMovingSim)}
                className={`px-2 py-1 rounded-lg text-xs font-semibold border ${
                  isMovingSim ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'
                }`}
              >
                {isMovingSim ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>

              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
                {['roadmap', 'satellite', 'hybrid'].map((layer) => (
                  <button
                    key={layer}
                    onClick={() => setMapLayerType(layer)}
                    className={`px-2 py-0.5 rounded text-[11px] capitalize ${
                      mapLayerType === layer ? 'bg-white text-blue-600 font-bold shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {layer}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Interactive Map Canvas Container (Dual Engine) */}
      {mapViewMode === 'action_tracker' ? (
        <GoogleMapsActionTracker
          shipmentId={shipmentDetails?.trackingNumber || 'SHP-1025'}
          vehicleId={shipmentDetails?.id || 'TRK-4587'}
          isTruckStopped={isTruckStopped}
          onEmergencyHalt={() => {
            emergencyHaltTruck(
              'Emergency Mechanical Halt & Driver Inactive (Speed: 0 km/h)',
              'Khopoli Ghat (NH-48 KM 74)'
            );
          }}
          onOpenDriverTransfer={() => {
            setTransferTargetShipment(shipmentDetails);
            setIsDriverTransferOpen(true);
          }}
        />
      ) : (
        <div className="relative flex-1 min-h-[260px] w-full bg-slate-100 overflow-hidden">
          {/* Leaflet Google Maps Element */}
          <div ref={mapContainerRef} className="w-full h-full absolute inset-0 z-0" />

        {/* ============================================================== */}
        {/* CRITICAL INCIDENT BANNER: TRUCK STOPPED & IMMEDIATE REPLACEMENT */}
        {/* ============================================================== */}
        {isTruckStopped && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-xl w-11/12 bg-rose-900/95 backdrop-blur-md border-2 border-rose-500 rounded-2xl p-4 text-white shadow-2xl animate-in slide-in-from-top-4 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-rose-600 rounded-xl animate-pulse shrink-0">
                  <AlertOctagon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm tracking-tight text-white">
                      🚨 CRITICAL INCIDENT: TRUCK #{shipmentDetails?.id || 'TRK-4587'} STOPPED
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-[10px] font-bold font-mono">
                      SPEED: 0 km/h
                    </span>
                  </div>
                  <p className="text-xs text-rose-100 mt-1 leading-relaxed">
                    Vehicle halted on NH-48 Khopoli Ghat. Driver <strong>{shipmentDetails?.driver || 'Rajesh Kumar'}</strong> is inactive / breakdown detected. Urgent customer delivery (#ORD-7842) at risk!
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-rose-700/80 flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-[11px] text-rose-200 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-rose-300" />
                <span>Standby Relief Driver (Amit Deshmukh) ready at Khopoli Interchange (4.2 km away)</span>
              </div>
              <button
                onClick={() => {
                  setTransferTargetShipment(shipmentDetails);
                  setIsDriverTransferOpen(true);
                }}
                className="px-4 py-2 bg-white hover:bg-rose-50 text-rose-900 font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
              >
                <Zap className="w-4 h-4 text-rose-600 animate-bounce" />
                <span>⚡ REPLACE DRIVER IMMEDIATELY</span>
              </button>
            </div>
          </div>
        )}

        {/* RELIEF DRIVER RESUMPTION CONFIRMATION BANNER */}
        {!isTruckStopped && (shipmentDetails?.driver || '').includes('Amit Deshmukh') && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-lg w-11/12 bg-emerald-950/95 backdrop-blur-md border border-emerald-500/80 rounded-2xl p-3 text-white shadow-xl flex items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-emerald-600 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="font-bold text-xs text-emerald-300">
                  Relief Driver Active: {shipmentDetails.driver} ({shipmentDetails.driverPhone})
                </div>
                <div className="text-[10px] text-emerald-400/80">
                  Transit Resumed • Route moving at normal speed • Customer Praveen notified
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Holographic Radar Scanning Grid & Beam Overlay (Active in Holo Mode) */}
        {isHoloMode && (
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
            {/* Lidar Cyber Scanning Grid */}
            <div
              className="w-full h-full opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(6,182,212,0.15) 0%, transparent 80%), linear-gradient(rgba(6,182,212,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.2) 1px, transparent 1px)',
                backgroundSize: '100% 100%, 48px 48px, 48px 48px',
              }}
            />

            {/* Continuous Rotating Holographic Radar Sweep Beam */}
            <div
              className="absolute w-[600px] h-[600px] rounded-full animate-radar-sweep opacity-30"
              style={{
                top: 'calc(50% - 300px)',
                left: 'calc(50% - 300px)',
                background:
                  'conic-gradient(from 0deg, rgba(34,211,238,0.4) 0deg, rgba(34,211,238,0.05) 45deg, transparent 90deg, transparent 360deg)',
              }}
            />

            {/* Corner Cyber HUD Reticles */}
            <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md border border-cyan-500/50 rounded-lg px-3 py-2 text-cyan-400 font-mono text-[11px] shadow-lg">
              <div className="flex items-center gap-1.5 font-bold text-cyan-300">
                <Radar className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                <span>HOLOGRAPHIC LIDAR ENGINE ACTIVE</span>
              </div>
              <div className="text-[10px] text-cyan-500/80 mt-0.5">
                BEAM: 1,550nm • RESOLUTION: 0.05° • GPS LOCK: 14 SATELLITES
              </div>
            </div>

            {/* Real-Time Telemetry Coordinate Banner */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/85 backdrop-blur-md border border-cyan-500/40 rounded-full px-4 py-1 text-cyan-300 font-mono text-[11px] shadow-lg flex items-center gap-3">
              <span>LAT: {Number(truckPos?.lat ?? 18.7885).toFixed(4)}° N</span>
              <span className="text-cyan-700">|</span>
              <span>LNG: {Number(truckPos?.lng ?? 73.3426).toFixed(4)}° E</span>
              <span className="text-cyan-700">|</span>
              <span className="text-emerald-400">ACCURACY: 99.8%</span>
            </div>
          </div>
        )}

        {/* Floating Floating Holographic Truck Detection HUD (Appears when Truck is Locked) */}
        {isTruckLocked && showTruckHud && (
          <div className="absolute bottom-14 left-4 z-20 max-w-sm sm:max-w-md w-full bg-slate-900/95 backdrop-blur-md border border-cyan-500/60 rounded-xl p-3.5 text-white shadow-2xl transition-all">
            {/* Header Badge */}
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-2 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></div>
                <div>
                  <h4 className="font-mono font-bold text-xs text-cyan-300 flex items-center gap-1.5">
                    <span>TARGET LOCKED: #TRK-4587</span>
                    <span className="bg-cyan-500/20 text-cyan-300 text-[9px] px-1.5 py-0.2 rounded border border-cyan-400/40">
                      LIDAR 99.8%
                    </span>
                  </h4>
                  <p className="text-[10px] text-slate-400 font-sans">
                    Volvo FH16 540 Globetrotter • Driver: Rajesh Kumar
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowTruckHud(false)}
                className="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Live Kinematic Gauges */}
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-1.5 text-center">
                <div className="text-[10px] text-slate-400">Velocity</div>
                <div className="font-mono text-xs font-bold text-cyan-300">{currentSpeed} km/h</div>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-1.5 text-center">
                <div className="text-[10px] text-slate-400">Cargo Temp</div>
                <div className="font-mono text-xs font-bold text-emerald-400">{currentTemp}°C</div>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-1.5 text-center">
                <div className="text-[10px] text-slate-400">Fuel Burn</div>
                <div className="font-mono text-xs font-bold text-amber-300">{kinematics.instantaneousFuelL100km} L</div>
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-lg p-1.5 text-center">
                <div className="text-[10px] text-slate-400">Heading</div>
                <div className="font-mono text-xs font-bold text-purple-300">142° SE</div>
              </div>
            </div>

            {/* Explainable AI (XAI) Model Real-Time Telematics */}
            <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-lg p-2 mb-2.5 text-[11px]">
              <div className="flex items-center justify-between font-mono text-[10px] text-cyan-400 font-semibold mb-1">
                <span>XGBOOST + TCN + ISOLATION FOREST TELEMATICS</span>
                <span className="text-amber-400 font-bold">
                  Risk: {xaiData?.xgboost?.riskTier || 'CRITICAL_RISK'}
                </span>
              </div>
              <div className="space-y-1 text-slate-300 text-[10.5px]">
                <div className="flex justify-between">
                  <span>• XGBoost Predicted Delay:</span>
                  <span className="font-bold text-amber-300">
                    +{xaiData?.xgboost?.predictedDelayMin ?? 31.9} min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>• TCN Speed Volatility:</span>
                  <span className="font-mono text-cyan-300">
                    {xaiData?.tcn?.speedVolatilityIndex ? `${xaiData.tcn.speedVolatilityIndex}%` : '49.4%'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>• Isolation Forest Score:</span>
                  <span className="font-bold text-rose-400">
                    {xaiData?.isolationForest?.anomalyScore ?? '0.53'} (Outlier Detected)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>• SHAP Dominant Factor:</span>
                  <span className="text-slate-200">
                    {xaiData?.shap?.shapContributions?.[0]?.feature || 'NH-48 Monsoon Inundation'} (
                    {xaiData?.shap?.shapContributions?.[0]?.val ? `+${xaiData.shap.shapContributions[0].val}m` : '+18.4m'})
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Interactive Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMovingSim(!isMovingSim)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isMovingSim
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isMovingSim ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isMovingSim ? 'Pause GPS Stream' : 'Simulate GPS Stream'}</span>
              </button>

              <button
                onClick={() => setShowXaiDrawer(true)}
                className="py-1.5 px-3 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white flex items-center gap-1 cursor-pointer transition-colors"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Deep XAI</span>
              </button>

              <button
                onClick={() => {
                  setIsTruckLocked(false);
                  setShowTruckHud(false);
                }}
                className="py-1.5 px-2.5 rounded-lg text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Unlock View"
              >
                Unlock
              </button>
            </div>
          </div>
        )}

        {/* Floating Controls Overlay (Right Side) */}
        <div className="absolute right-3 top-3 flex flex-col gap-2 z-20">
          <button
            onClick={() => mapInstanceRef.current && mapInstanceRef.current.zoomIn()}
            className="w-8 h-8 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-md flex items-center justify-center transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => mapInstanceRef.current && mapInstanceRef.current.zoomOut()}
            className="w-8 h-8 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-md flex items-center justify-center transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleDetectTruck}
            className={`w-8 h-8 rounded-lg border shadow-md flex items-center justify-center transition-colors cursor-pointer ${
              isTruckLocked
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white/95 backdrop-blur-xs border-slate-200 text-amber-600 hover:bg-amber-50'
            }`}
            title="Accurately Focus on Truck #TRK-4587 (Lidar)"
          >
            <Truck className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetView}
            className="w-8 h-8 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 text-blue-600 hover:bg-blue-50 shadow-md flex items-center justify-center transition-colors cursor-pointer"
            title="Reset National View"
          >
            <Compass className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Legend */}
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3 py-1.5 shadow-md flex items-center gap-3 text-[11px] text-slate-700 z-10">
          <span className="flex items-center gap-1 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Warehouse Hub
          </span>
          <span className="flex items-center gap-1 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-600"></span> Supplier
          </span>
          <span className="flex items-center gap-1 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-2 ring-cyan-500/40 animate-pulse"></span> Truck #TRK-4587
          </span>
          <span className="flex items-center gap-1 font-medium text-red-600">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span> Disruption
          </span>
        </div>
      </div>
      )}

      {/* Expandable Explainable AI (XAI) Model Inspector */}
      {showXaiDrawer && (
        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <ExplainableAIInspector xaiData={xaiData} />
        </div>
      )}
    </div>
  );
}
