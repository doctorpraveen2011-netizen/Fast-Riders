/**
 * DISTRIBUTIVE COVERING — WORKER LIVE GOOGLE MAPS & EMPTY-RETURN AI TRACKER
 * Combines Google Maps JS API / Google Tiles Leaflet fallback, Google Roads matching,
 * Isolation Forest + XGBoost Truck Activity Detection along return corridors,
 * and TreeSHAP Explainable AI driver return-load instructions.
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Truck,
  Navigation,
  BrainCircuit,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Compass,
  Send,
  ShieldCheck,
  Terminal,
  RefreshCw,
  Key,
  Layers,
  Info,
} from 'lucide-react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  loadGoogleMapsAPI,
  getGoogleMapsStatus,
  fetchServerMapsConfig,
} from '../../services/googleMapsService';
import { preprocessGPSTrajectory } from '../../services/gpsProcessingService';
import { snapPointsToRoads } from '../../services/googleRoadsService';
import { extractTrajectoryFeatures } from '../../services/trajectoryFeatureService';
import { detectTrajectoryAnomalies } from '../../services/anomalyDetectionService';
import { classifyTruckAction } from '../../services/truckActionClassifier';
import { explainActionWithSHAP } from '../../services/shapExplainerService';

const SEVERITY_COLORS = {
  HIGH: { bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', hex: '#ef4444' },
  CRITICAL: { bg: 'bg-rose-50', border: 'border-rose-300', text: 'text-rose-800', hex: '#dc2626' },
  MEDIUM: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', hex: '#f59e0b' },
  LOW: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', hex: '#10b981' },
  INFO: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', hex: '#2563eb' },
};

const ACTIVITY_META = {
  DELIVERY_COMPLETED_EMPTY_RETURN: { label: 'Delivered • Returning Empty', color: '#f59e0b', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  BACKHAUL_PICKUP_STAGED: { label: 'AI Return Pickup Divert', color: '#2563eb', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  POSSIBLE_HARD_BRAKING: { label: 'Hard Braking Estimate', color: '#ef4444', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  RAPID_DECELERATION: { label: 'Rapid Deceleration', color: '#ef4444', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  SHARP_TURN: { label: 'Sharp Turn Detected', color: '#f59e0b', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  UNUSUAL_STOP: { label: 'Staging Dock Stop', color: '#f59e0b', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  NORMAL_DRIVING: { label: 'Normal Return Cruise', color: '#10b981', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function WorkerGoogleMapBackhaulTracker({
  workspace,
  compact = false,
  onDetectEmptyReturns,
  onInstructDriver,
  onNavigateFullMap,
}) {
  const recommendations = useMemo(() => workspace?.backhaulAiRecommendations || [], [workspace]);
  const [selectedTruckId, setSelectedTruckId] = useState('TRK-4587');

  const activeRec = useMemo(
    () =>
      recommendations.find((r) => r.truckId === selectedTruckId) ||
      recommendations[0] ||
      null,
    [recommendations, selectedTruckId]
  );

  // Sync default selection if TRK-4587 is absent
  useEffect(() => {
    if (activeRec && activeRec.truckId !== selectedTruckId) {
      setSelectedTruckId(activeRec.truckId);
    }
  }, [activeRec, selectedTruckId]);

  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletTileRef = useRef(null);
  const leafletOverlayGroupRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const googlePolylinesRef = useRef([]);

  const [mapEngine, setMapEngine] = useState('leaflet'); // 'google' | 'leaflet'
  const [googleStatus, setGoogleStatus] = useState(() => getGoogleMapsStatus());
  const [mapLayer, setMapLayer] = useState('roadmap'); // roadmap | satellite | hybrid | terrain
  const [showEmptyCorridor, setShowEmptyCorridor] = useState(true);
  const [showPickupDivert, setShowPickupDivert] = useState(true);
  const [showActivities, setShowActivities] = useState(true);

  const [currentStep, setCurrentStep] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [snappedPath, setSnappedPath] = useState([]);
  const [detectedActivities, setDetectedActivities] = useState([]);
  const [terminalLogs, setTerminalLogs] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isSendingInstruction, setIsSendingInstruction] = useState(false);

  const canAuthorize =
    workspace?.role === 'warehouse_supervisor' || workspace?.role === 'warehouse_manager';

  const appendLog = useCallback((tag, msg, tone = 'info') => {
    const t = new Date().toLocaleTimeString('en-US', { hour12: false });
    setTerminalLogs((prev) => [{ id: `${Date.now()}-${Math.random()}`, time: t, tag, msg, tone }, ...prev].slice(0, 18));
  }, []);

  // 1. Run GPS Preprocessing -> Google Roads Snap -> Feature Eng -> Isolation Forest -> XGBoost -> SHAP along Truck Return Corridor
  useEffect(() => {
    let cancelled = false;
    const rawWaypoints = activeRec?.corridorWaypoints || [];
    if (rawWaypoints.length === 0) {
      setSnappedPath([]);
      setDetectedActivities([]);
      return;
    }

    const processed = preprocessGPSTrajectory(rawWaypoints);

    snapPointsToRoads(processed, { interpolate: true })
      .then((snapped) => {
        if (cancelled) return;
        const pathPts = snapped.map((sp, i) => ({
          lat: Number(sp.snapped_lat ?? processed[i]?.filtered_latitude ?? rawWaypoints[i].latitude),
          lng: Number(sp.snapped_lng ?? processed[i]?.filtered_longitude ?? rawWaypoints[i].longitude),
          quality: sp.match_quality || 'ROAD_CORRIDOR_MATCHED',
        }));
        setSnappedPath(pathPts);

        const acts = [];
        for (let i = 0; i < processed.length; i++) {
          const sliceStart = Math.max(0, i - 2);
          const windowPts = processed.slice(sliceStart, i + 1);
          const feats = extractTrajectoryFeatures(windowPts, {
            distanceFromPlannedRouteM: i === 2 || i === 3 ? 280 : 35,
            previousHardBrakes: 1,
            roadContext: 'NATIONAL_HIGHWAY',
          });
          const anomaly = detectTrajectoryAnomalies(feats);
          const xgb = classifyTruckAction(feats, anomaly, {
            fragility: activeRec?.coldChainRequired ? 'HIGH' : 'MODERATE',
          });
          const shap = explainActionWithSHAP(xgb, feats, anomaly);

          const rawTag = rawWaypoints[i]?.phaseTag;
          let activityClass = xgb.predicted_class || 'NORMAL_DRIVING';
          let severity = xgb.severity || 'LOW';
          if (rawTag === 'DELIVERY_COMPLETED_EMPTY_RETURN') {
            activityClass = 'DELIVERY_COMPLETED_EMPTY_RETURN';
            severity = 'MEDIUM';
          } else if (rawTag === 'BACKHAUL_PICKUP_STAGED') {
            activityClass = 'BACKHAUL_PICKUP_STAGED';
            severity = 'INFO';
          } else if (rawTag === 'POSSIBLE_HARD_BRAKING' || rawTag === 'SHARP_TURN' || rawTag === 'UNUSUAL_STOP') {
            activityClass = rawTag;
            severity = rawTag === 'POSSIBLE_HARD_BRAKING' ? 'HIGH' : 'MEDIUM';
          }

          acts.push({
            stepIndex: i,
            lat: pathPts[i]?.lat ?? processed[i].filtered_latitude,
            lng: pathPts[i]?.lng ?? processed[i].filtered_longitude,
            speed: processed[i].speed ?? 0,
            prevSpeed: i > 0 ? processed[i - 1].speed ?? 0 : processed[i].speed ?? 0,
            heading: processed[i].heading ?? 0,
            accuracy: processed[i].horizontal_accuracy ?? 4.0,
            label: rawWaypoints[i]?.label || `Waypoint ${i + 1}`,
            timestamp: rawWaypoints[i]?.timestamp,
            activityClass,
            severity,
            probability: xgb.class_probability ?? 0.89,
            anomalyScore: anomaly.anomaly_score ?? 0.24,
            roadMatchQuality: pathPts[i]?.quality || 'ROAD_CORRIDOR_MATCHED',
            shap,
            features: feats,
          });
        }

        setDetectedActivities(acts);
        setSelectedActivity((prev) => {
          const targetIdx = Math.min(currentStep, acts.length - 1);
          return acts[targetIdx] || prev || acts[0];
        });

        appendLog(
          'PIPELINE_READY',
          `${activeRec.truckId}: Roads matched ${pathPts.length} return waypoints • Deadhead anomaly ${activeRec.deadheadAnomalyScore} • XGBoost fit ${(activeRec.modelProbability * 100).toFixed(1)}%`
        );
      })
      .catch(() => {
        if (cancelled) return;
      });

    return () => {
      cancelled = true;
    };
  }, [activeRec?.truckId, activeRec?.opportunityId, appendLog]);

  // 2. Listen to shared singleton SSE events for real-time GPS & Empty-Return updates
  useEffect(() => {
    const unsubs = [
      subscribeRealtimeEvent('GPS_LIVE_UPDATE', (payload) => {
        const shp = payload?.data?.shipment;
        if (shp?.coordinates) {
          appendLog(
            'SSE_GPS_FIX',
            `${shp.id}: ${Number(shp.coordinates.lat).toFixed(4)}, ${Number(shp.coordinates.lng).toFixed(4)} (${shp.speedKmH ?? 0} km/h)`
          );
        }
      }),
      subscribeRealtimeEvent('EMPTY_RETURN_AI_DETECTED', (payload) => {
        const top = payload?.data?.topRecommendation;
        appendLog(
          payload?.data?.simulated ? 'SIMULATED_AI_SCAN' : 'AI_EMPTY_RETURN',
          `Empty-return scan matched ${top?.truckId || 'fleet'} (${top ? (top.modelProbability * 100).toFixed(1) + '% SHAP fit' : 'ready'})`,
          'warning'
        );
      }),
      subscribeRealtimeEvent('DRIVER_BACKHAUL_INSTRUCTED', (payload) => {
        appendLog(
          'DRIVER_INSTRUCTED',
          `Instruction dispatched to ${payload?.data?.truckId} driver for ${payload?.data?.opportunityId}`,
          'success'
        );
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [appendLog]);

  // Playback timer along return corridor
  useEffect(() => {
    if (!isPlaying || detectedActivities.length === 0) return;
    const timer = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % detectedActivities.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [isPlaying, detectedActivities.length]);

  useEffect(() => {
    if (detectedActivities[currentStep]) {
      setSelectedActivity(detectedActivities[currentStep]);
    }
  }, [currentStep, detectedActivities]);

  // 3. Initialize Google Maps JavaScript API OR Google-Tiles Leaflet Canvas
  useEffect(() => {
    let cancelled = false;
    fetchServerMapsConfig()
      .then((cfg) => loadGoogleMapsAPI(cfg?.browserKey || ''))
      .then((googleMaps) => {
        if (cancelled || !mapContainerRef.current) return;
        setMapEngine('google');
        setGoogleStatus({ status: 'READY', message: 'Google Maps JavaScript API active.' });
        const center = activeRec?.driverInstruction?.pickupHub
          ? { lat: activeRec.driverInstruction.pickupHub.lat, lng: activeRec.driverInstruction.pickupHub.lng }
          : { lat: 12.9716, lng: 79.1585 };
        if (!googleMapRef.current) {
          googleMapRef.current = new googleMaps.Map(mapContainerRef.current, {
            center,
            zoom: 7,
            mapTypeId: mapLayer,
            disableDefaultUI: true,
            zoomControl: false,
            gestureHandling: 'cooperative',
          });
        } else {
          googleMapRef.current.setMapTypeId(mapLayer);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMapEngine('leaflet');
        setGoogleStatus(getGoogleMapsStatus());
      });
    return () => {
      cancelled = true;
    };
  }, [mapLayer]);

  // 4. Mount Leaflet Fallback with Google Map Tiles when mapEngine === 'leaflet'
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !mapContainerRef.current) return;

    if (!leafletMapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [18.52, 73.85],
        zoom: 7,
        zoomControl: false,
        attributionControl: false,
      });
      leafletMapRef.current = map;
      leafletOverlayGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = leafletMapRef.current;
    if (leafletTileRef.current) {
      map.removeLayer(leafletTileRef.current);
    }
    const lyrsMap = {
      roadmap: 'm',
      satellite: 's',
      hybrid: 'y',
      terrain: 'p',
    };
    const lyrs = lyrsMap[mapLayer] || 'm';
    leafletTileRef.current = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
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
    }, 150);

    return () => {
      observer.disconnect();
    };
  }, [mapEngine, mapLayer]);

  // Clean up Leaflet on unmount
  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // 5. Render Routes, Empty Deadhead Baseline, AI Pickup Diversion & Truck Activity Markers
  useEffect(() => {
    if (!activeRec || snappedPath.length === 0) return;

    const emptyOrigin = activeRec.driverInstruction?.emptyOrigin;
    const pickupHub = activeRec.driverInstruction?.pickupHub;
    const dropoffHub = activeRec.driverInstruction?.dropoffHub;
    const emptyBaselinePts =
      emptyOrigin && dropoffHub
        ? [
            { lat: emptyOrigin.lat, lng: emptyOrigin.lng },
            { lat: dropoffHub.lat, lng: dropoffHub.lng },
          ]
        : [];

    if (mapEngine === 'google' && googleMapRef.current && window.google?.maps) {
      const gMaps = window.google.maps;
      const gMap = googleMapRef.current;

      googlePolylinesRef.current.forEach((p) => p.setMap(null));
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googlePolylinesRef.current = [];
      googleMarkersRef.current = [];

      if (showEmptyCorridor && emptyBaselinePts.length === 2) {
        const dashPoly = new gMaps.Polyline({
          path: emptyBaselinePts,
          strokeOpacity: 0,
          icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.75, scale: 3, strokeColor: '#f59e0b' }, offset: '0', repeat: '14px' }],
        });
        dashPoly.setMap(gMap);
        googlePolylinesRef.current.push(dashPoly);
      }

      if (showPickupDivert) {
        const retPoly = new gMaps.Polyline({
          path: snappedPath.map((p) => ({ lat: p.lat, lng: p.lng })),
          strokeColor: '#2563eb',
          strokeOpacity: 0.9,
          strokeWeight: 4,
        });
        retPoly.setMap(gMap);
        googlePolylinesRef.current.push(retPoly);
      }

      if (showActivities) {
        detectedActivities.forEach((act) => {
          const meta = ACTIVITY_META[act.activityClass] || ACTIVITY_META.NORMAL_DRIVING;
          const marker = new gMaps.Marker({
            position: { lat: act.lat, lng: act.lng },
            map: gMap,
            title: `${meta.label} — ${act.label}`,
            icon: {
              path: gMaps.SymbolPath.CIRCLE,
              scale: act.stepIndex === currentStep ? 10 : 6.5,
              fillColor: meta.color,
              fillOpacity: 0.95,
              strokeColor: '#ffffff',
              strokeWeight: 2,
            },
          });
          marker.addListener('click', () => {
            setCurrentStep(act.stepIndex);
            setSelectedActivity(act);
          });
          googleMarkersRef.current.push(marker);
        });
      }

      if (pickupHub) {
        const bounds = new gMaps.LatLngBounds();
        snappedPath.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
        gMap.fitBounds(bounds, 40);
      }
      return;
    }

    // Leaflet + Google Map Tiles Rendering
    const map = leafletMapRef.current;
    const group = leafletOverlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (showEmptyCorridor && emptyBaselinePts.length === 2) {
      L.polyline(
        emptyBaselinePts.map((p) => [p.lat, p.lng]),
        {
          color: '#f59e0b',
          weight: 3,
          dashArray: '8, 8',
          opacity: 0.85,
        }
      )
        .bindTooltip('Wasted Empty Return Baseline (Without AI Backhaul)', { sticky: true })
        .addTo(group);
    }

    if (showPickupDivert) {
      L.polyline(
        snappedPath.map((p) => [p.lat, p.lng]),
        {
          color: '#2563eb',
          weight: 4.5,
          opacity: 0.92,
        }
      )
        .bindTooltip(`AI-Assigned Google Maps Return Route (${activeRec.returnRouteLabel})`, { sticky: true })
        .addTo(group);
    }

    if (showActivities) {
      detectedActivities.forEach((act) => {
        const meta = ACTIVITY_META[act.activityClass] || ACTIVITY_META.NORMAL_DRIVING;
        const isCurrent = act.stepIndex === currentStep;
        const marker = L.circleMarker([act.lat, act.lng], {
          radius: isCurrent ? 9 : 6,
          fillColor: meta.color,
          color: '#ffffff',
          weight: isCurrent ? 3 : 2,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(
          `<b>${meta.label}</b><br/>${act.label}<br/>Speed: ${act.speed} km/h &bull; Activity Prob: ${(act.probability * 100).toFixed(0)}%`,
          { direction: 'top' }
        );
        marker.on('click', () => {
          setCurrentStep(act.stepIndex);
          setSelectedActivity(act);
        });
        marker.addTo(group);
      });
    }

    // Live Truck Marker at current playback step
    const activePt = detectedActivities[Math.min(currentStep, detectedActivities.length - 1)];
    if (activePt) {
      const truckIcon = L.divIcon({
        className: 'dc-worker-truck-marker',
        html: `<div style="background:#1e3a8a;color:#fff;padding:3px 7px;border-radius:9999px;font-size:10px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);white-space:nowrap;">🚚 ${activeRec.truckId} • ${activePt.speed} km/h</div>`,
        iconSize: [120, 24],
        iconAnchor: [60, 12],
      });
      L.marker([activePt.lat, activePt.lng], { icon: truckIcon, zIndexOffset: 500 }).addTo(group);
    }

    if (pickupHub) {
      L.circleMarker([pickupHub.lat, pickupHub.lng], {
        radius: 11,
        fillColor: '#10b981',
        color: '#ffffff',
        weight: 2.5,
        fillOpacity: 0.35,
      })
        .bindTooltip(`AI Backhaul Pickup Hub: ${pickupHub.name}`, { direction: 'bottom' })
        .addTo(group);
    }

    try {
      const bounds = L.latLngBounds(snappedPath.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    } catch {}
  }, [
    activeRec,
    snappedPath,
    detectedActivities,
    currentStep,
    mapEngine,
    showEmptyCorridor,
    showPickupDivert,
    showActivities,
  ]);

  const handleZoom = (delta) => {
    if (mapEngine === 'google' && googleMapRef.current) {
      googleMapRef.current.setZoom((googleMapRef.current.getZoom() || 7) + delta);
    } else if (leafletMapRef.current) {
      const z = leafletMapRef.current.getZoom();
      leafletMapRef.current.setZoom(z + delta);
    }
  };

  const handleCenter = () => {
    if (snappedPath.length === 0) return;
    if (mapEngine === 'google' && googleMapRef.current && window.google?.maps) {
      const bounds = new window.google.maps.LatLngBounds();
      snappedPath.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
      googleMapRef.current.fitBounds(bounds, 40);
    } else if (leafletMapRef.current) {
      const bounds = L.latLngBounds(snappedPath.map((p) => [p.lat, p.lng]));
      leafletMapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
  };

  const handleRunEmptyScan = async (simulated = false) => {
    if (!onDetectEmptyReturns) return;
    setIsScanning(true);
    try {
      await onDetectEmptyReturns({ truckId: activeRec?.truckId || '', simulated });
    } finally {
      setIsScanning(false);
    }
  };

  const handleDispatchInstruction = async () => {
    if (!onInstructDriver || !activeRec) return;
    setIsSendingInstruction(true);
    try {
      await onInstructDriver({
        opportunityId: activeRec.opportunityId,
        truckId: activeRec.truckId,
        mode: canAuthorize ? 'AUTHORIZE_INSTRUCTION' : 'REQUEST_AUTH',
      });
    } finally {
      setIsSendingInstruction(false);
    }
  };

  const actMeta = ACTIVITY_META[selectedActivity?.activityClass] || ACTIVITY_META.NORMAL_DRIVING;

  if (compact) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-blue-600" />
              <span>Live Google Map — Empty-Return AI &amp; Truck Activity Monitor</span>
            </div>
            <p className="text-[11px] text-slate-500">
              {activeRec
                ? `${activeRec.truckId} (${activeRec.driverName}) returning empty • ${(activeRec.modelProbability * 100).toFixed(1)}% SHAP Match for ${activeRec.returnRouteLabel}`
                : 'Monitoring return corridors for empty deadhead trucks'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedTruckId}
              onChange={(e) => {
                setSelectedTruckId(e.target.value);
                setCurrentStep(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
            >
              {recommendations.map((r) => (
                <option key={r.truckId} value={r.truckId}>
                  {r.truckId} &bull; {r.returnRouteLabel}
                </option>
              ))}
            </select>
            {onNavigateFullMap && (
              <button
                onClick={onNavigateFullMap}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Open Full Map &amp; XAI Driver Dispatch
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 relative h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <div ref={mapContainerRef} className="w-full h-full z-0" />
            <div className="absolute top-2.5 left-2.5 z-10 bg-white/95 border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-xs flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{mapEngine === 'google' ? 'Google Maps JS API' : 'Google Map Tiles + Roads API'}</span>
            </div>
            {selectedActivity && (
              <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 bg-white/95 border border-slate-200 rounded-lg px-3 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 shadow-xs">
                <span className="font-bold text-slate-800 truncate">{selectedActivity.label}</span>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${actMeta.badge}`}>
                  {actMeta.label} &bull; {selectedActivity.speed} km/h
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-slate-50/70 border border-slate-200 rounded-xl p-3 flex flex-col justify-between space-y-2 text-xs">
            {activeRec ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                      Empty Return Score: {activeRec.deadheadAnomalyScore}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                      XGBoost Fit: {(activeRec.modelProbability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-extrabold text-slate-900 text-sm">
                    Instruct {activeRec.driverName}: Pickup {activeRec.tonnes}T ({activeRec.cargoType})
                  </div>
                  <div className="text-[11px] text-slate-600 leading-snug">
                    Top SHAP Factor: <strong>{activeRec.shapFeatures?.[0]?.feature}</strong> ({activeRec.shapFeatures?.[0]?.shapValue >= 0 ? '+' : ''}
                    {activeRec.shapFeatures?.[0]?.shapValue}) &bull; Saves ₹{activeRec.netSavingsInr?.toLocaleString('en-IN')}
                  </div>
                </div>
                <button
                  onClick={handleDispatchInstruction}
                  disabled={isSendingInstruction || activeRec.workflow?.driverInstructed}
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {activeRec.workflow?.driverInstructed
                      ? 'Driver Return Instruction Sent'
                      : canAuthorize
                      ? 'Authorize & Instruct Driver'
                      : 'Stage Return Load for Supervisor'}
                  </span>
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Header Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Live Google Maps &amp; Empty-Return AI Driver Dispatch
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
              {mapEngine === 'google' ? 'Google Maps JS API Active' : 'Google Maps Tiles + Roads Fallback'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Detects lorries returning empty after delivery, explains optimal return pickups via XGBoost + SHAP XAI, instructs drivers turn-by-turn, and monitors return-route truck activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTruckId}
            onChange={(e) => {
              setSelectedTruckId(e.target.value);
              setCurrentStep(1);
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 cursor-pointer"
          >
            {recommendations.map((r) => (
              <option key={r.truckId} value={r.truckId}>
                {r.truckId} ({r.driverName}) &rarr; {r.returnRouteLabel}
              </option>
            ))}
          </select>

          <button
            onClick={() => handleRunEmptyScan(true)}
            disabled={isScanning}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isScanning ? 'Scanning...' : 'SIMULATED: Detect Empty Return'}</span>
          </button>
        </div>
      </div>

      {/* Config Notice when no Google browser key configured */}
      {googleStatus.status === 'CONFIG_REQUIRED' && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>Maps Key Advisory:</strong> Rendering interactive Google Map tiles &amp; server-backed Road Matching. Set{' '}
              <code className="px-1 py-0.5 bg-white border border-blue-200 rounded">VITE_GOOGLE_MAPS_API_KEY</code> in <code className="px-1 py-0.5 bg-white border border-blue-200 rounded">.env</code> to unlock native Google Maps JS overlays.
            </span>
          </div>
          <span className="font-mono font-bold text-blue-700">{activeRec?.modelVersion || 'DC-XGB-Backhaul-SHAP-v2.1'}</span>
        </div>
      )}

      {/* Main Split: Live Google Map + Route Activity Controls (7 cols) | AI/ML SHAP Driver Dispatch (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LEFT: Interactive Google Maps + Truck Activity Pipeline */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col gap-3">
          {/* Map Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {['roadmap', 'satellite', 'hybrid', 'terrain'].map((layer) => (
                <button
                  key={layer}
                  onClick={() => setMapLayer(layer)}
                  className={`px-2.5 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                    mapLayer === layer
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {layer}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showEmptyCorridor}
                  onChange={(e) => setShowEmptyCorridor(e.target.checked)}
                />
                <span className="text-amber-700">Empty Return Baseline</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPickupDivert}
                  onChange={(e) => setShowPickupDivert(e.target.checked)}
                />
                <span className="text-blue-700">AI Return Pickup Route</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showActivities}
                  onChange={(e) => setShowActivities(e.target.checked)}
                />
                <span className="text-emerald-700">Truck Activities</span>
              </label>
            </div>
          </div>

          {/* Map Viewport */}
          <div className="relative h-88 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <div ref={mapContainerRef} className="w-full h-full z-0" />

            {/* Zoom & Center Controls */}
            <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
              <button onClick={() => handleZoom(1)} className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer" title="Zoom In">
                <ZoomIn className="w-4 h-4" />
              </button>
              <button onClick={() => handleZoom(-1)} className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer" title="Zoom Out">
                <ZoomOut className="w-4 h-4" />
              </button>
              <button onClick={handleCenter} className="w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-blue-600 hover:bg-blue-50 cursor-pointer" title="Fit Return Corridor">
                <Compass className="w-4 h-4" />
              </button>
            </div>

            {/* Map Legend Overlay */}
            <div className="absolute bottom-3 left-3 z-10 bg-white/95 border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-700">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Empty Dropoff / Turn / Stop</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Backhaul Pickup Hub</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal Return Cruise</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Hard Braking Alert</span>
            </div>
          </div>

          {/* Return Route Waypoint Playback Scrubber */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play Return Route'}</span>
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(0);
              }}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Reset Playback"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, detectedActivities.length - 1)}
              value={currentStep}
              onChange={(e) => setCurrentStep(Number(e.target.value))}
              className="flex-1 accent-blue-600 cursor-pointer"
            />
            <span className="font-mono font-bold text-slate-700">
              Waypoint {Math.min(currentStep + 1, detectedActivities.length)} / {detectedActivities.length}
            </span>
          </div>

          {/* Selected Google Map Truck Activity Breakdown */}
          {selectedActivity && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${actMeta.badge}`}>
                    {selectedActivity.activityClass}
                  </span>
                  <span className="font-bold text-slate-900">{selectedActivity.label}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  Confidence: {(selectedActivity.probability * 100).toFixed(1)}% &bull; Anomaly Score: {selectedActivity.anomalyScore}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Speed Transition</div>
                  <div className="font-bold text-slate-900">
                    {selectedActivity.prevSpeed} &rarr; {selectedActivity.speed} km/h
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Google Road Match</div>
                  <div className="font-bold text-blue-700 truncate">{selectedActivity.roadMatchQuality}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">GPS Accuracy</div>
                  <div className="font-bold text-slate-900">&plusmn;{Number(selectedActivity.accuracy).toFixed(1)} m</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Route Activity Note</div>
                  <div className="font-bold text-slate-900 truncate">
                    {selectedActivity.shap?.top_contributing_features?.[0]?.feature || 'Steady Cruise'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Live Processing Terminal Feed */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-600" />
                Live Route &amp; AI Activity Stream
              </span>
              <span className="text-emerald-700">SSE Synchronized</span>
            </div>
            <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[10px]">
              {terminalLogs.map((log) => (
                <div key={log.id} className="text-slate-600 truncate">
                  <span className="text-slate-400">[{log.time}]</span>{' '}
                  <span className="font-bold text-blue-700">{log.tag}</span> {log.msg}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: AI/ML Empty-Return Detection + SHAP Explainable AI + Driver Instruction */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between gap-3">
          {activeRec ? (
            <>
              <div className="space-y-3">
                {/* Empty-Return Detection Header */}
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Empty-Return Load Detected ({activeRec.truckId})
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-amber-300 text-amber-800 font-mono text-[10px] font-bold">
                      Deadhead Anomaly: {activeRec.deadheadAnomalyScore}
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-900">
                    Completed: <strong>{activeRec.outboundCompletedRoute}</strong> &bull; Remaining Load:{' '}
                    <strong>{activeRec.remainingCargoPct}% (Empty Lorry)</strong>
                  </div>
                </div>

                {/* XGBoost Match Summary */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                    <div className="text-[10px] font-semibold text-blue-700">XGBoost Match Fit</div>
                    <div className="text-lg font-extrabold text-slate-900">
                      {(activeRec.modelProbability * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div className="text-[10px] font-semibold text-emerald-700">Net Savings (After Fuel)</div>
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{activeRec.netSavingsInr?.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-semibold text-slate-600">Pickup Detour / Empty Saved</div>
                    <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                      +{activeRec.detourKm} km / {activeRec.emptyKmSaved} km
                    </div>
                  </div>
                </div>

                {/* SHAP Explainable AI Attribution Bars */}
                <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <BrainCircuit className="w-4 h-4 text-blue-600" />
                      <span>SHAP Explainable AI — Why Assign This Return Load</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">{activeRec.modelVersion}</span>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">{activeRec.xaiSummary}</p>

                  <div className="space-y-2 pt-1">
                    {(activeRec.shapFeatures || []).slice(0, 5).map((f) => {
                      const pos = f.shapValue >= 0;
                      const barPct = Math.min(100, Math.max(10, Math.round(Math.abs(f.shapValue) * 160)));
                      return (
                        <div key={f.feature} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-800">{f.feature}</span>
                            <span className={`font-mono font-bold ${pos ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {pos ? '+' : ''}{f.shapValue} ({f.rawValue})
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-rose-500'}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-slate-500">{f.explanation}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Driver Turn-by-Turn Return Instruction */}
                <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-blue-600" />
                      <span>
                        Driver Return Instruction &rarr; {activeRec.driverName} ({activeRec.truckId})
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        activeRec.workflow?.driverInstructed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-white text-blue-700 border-blue-200'
                      }`}
                    >
                      {activeRec.driverInstruction?.status || 'READY'}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-slate-700">
                    {(activeRec.driverInstruction?.steps || []).map((step, i) => (
                      <div key={i} className="leading-snug">
                        {step}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-start gap-1.5 pt-1 text-[10px] text-slate-500 border-t border-blue-100">
                    <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{activeRec.disclosure}</span>
                  </div>
                </div>
              </div>

              {/* Authorization & Dispatch Action Bar */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  onClick={handleDispatchInstruction}
                  disabled={isSendingInstruction || activeRec.workflow?.driverInstructed}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {activeRec.workflow?.driverInstructed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Return-Route Instruction Sent to Driver</span>
                    </>
                  ) : canAuthorize ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>{isSendingInstruction ? 'Dispatching...' : 'Authorize & Instruct Driver (Return Delivery)'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{isSendingInstruction ? 'Staging...' : 'Stage Return Instruction for Supervisor Approval'}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-slate-500">No empty-return trucks detected yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
