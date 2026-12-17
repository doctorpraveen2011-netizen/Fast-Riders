import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * High-Performance 60fps Three.js WebGL Digital Twin Logistics Campus
 * - Mounts renderer & static architecture ONCE (zero WebGL teardown on clicks or telemetry ticks)
 * - Direct DOM transform positioning for 2D floating asset labels (zero React re-renders per frame)
 * - Damped smooth orbit/zoom camera response for instant tactile 3D reaction
 */
export function Logistics3DTwinCanvas({
  assets = [],
  fleetVehicles = [],
  selectedAssetId,
  onSelectAsset,
  activeSimulation = null,
}) {
  const mountRef = useRef(null);
  const badgeContainerRef = useRef(null);
  const badgeElsRef = useRef({});
  const selectionRingRef = useRef(null);
  const floodPatchRef = useRef(null);
  const truckGroupRefs = useRef([]);
  const assetsRef = useRef(assets);
  const fleetRef = useRef(fleetVehicles);
  const onSelectRef = useRef(onSelectAsset);
  const selectedIdRef = useRef(selectedAssetId);

  assetsRef.current = assets;
  fleetRef.current = fleetVehicles;
  onSelectRef.current = onSelectAsset;
  selectedIdRef.current = selectedAssetId;

  const cameraControlRef = useRef({
    azimuth: 0.58,
    elevation: 0.62,
    distance: 34,
    targetAzimuth: 0.58,
    targetElevation: 0.62,
    targetDistance: 34,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const [badgeMeta, setBadgeMeta] = useState([]);
  const [webglError, setWebglError] = useState(null);

  // Sync dynamic props into already-mounted 3D scene without recreating WebGL context
  useEffect(() => {
    const selectedAsset = assets.find((a) => a.id === selectedAssetId);
    if (selectionRingRef.current) {
      if (selectedAsset?.pos) {
        selectionRingRef.current.visible = true;
        selectionRingRef.current.position.set(selectedAsset.pos.x ?? 0, 0.08, selectedAsset.pos.z ?? 0);
      } else {
        selectionRingRef.current.visible = false;
      }
    }

    if (floodPatchRef.current) {
      const isWeatherSim =
        activeSimulation?.scenario_type === 'HEAVY_RAINFALL' ||
        activeSimulation?.scenario_type === 'FLASH_FLOODS';
      floodPatchRef.current.visible = Boolean(isWeatherSim);
    }

    // Refresh truck speeds/colors smoothly in-place
    truckGroupRefs.current.forEach((entry, idx) => {
      const veh = fleetVehicles[idx];
      if (veh) {
        entry.vehicle = veh;
        entry.speed = Math.max(0.02, (veh.speedKmH || 35) / 850);
        const isDelayed = String(veh.status || '').toLowerCase().includes('delayed') || veh.id === 'TRK-4587';
        if (entry.cabMat) {
          entry.cabMat.color.set(isDelayed ? '#dc2626' : '#1d4ed8');
        }
        if (entry.cabMesh) entry.cabMesh.userData = { vehicle: veh };
        if (entry.trailerMesh) entry.trailerMesh.userData = { vehicle: veh };
      }
    });

    setBadgeMeta(
      assets.map((a) => ({
        id: a.id,
        name: a.asset_type === 'HIGHWAY_GATEWAY' ? 'HIGHWAY GATEWAY' : String(a.asset_type || '').replace(/_/g, ' '),
        status: a.status,
      }))
    );
  }, [assets, fleetVehicles, selectedAssetId, activeSimulation]);

  // Mount Three.js scene ONCE per container lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setWebglError(err?.message || 'WebGL unavailable in this browser context');
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false; // Zero dynamic shadow-pass stall -> 2-3x faster frame times
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef4fb');
    scene.fog = new THREE.Fog('#eef4fb', 45, 90);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);

    // Bright daylight lighting (hemisphere + dual directional key/fill)
    scene.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.25));
    const dirLight = new THREE.DirectionalLight('#ffffff', 0.95);
    dirLight.position.set(18, 32, 22);
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.35);
    fillLight.position.set(-18, 14, -14);
    scene.add(fillLight);

    // Ground slab
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 60),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Landscape strips
    const greenMat = new THREE.MeshLambertMaterial({ color: '#bbf7d0' });
    const lawnNorth = new THREE.Mesh(new THREE.BoxGeometry(44, 0.08, 3), greenMat);
    lawnNorth.position.set(0, 0.04, -12.5);
    scene.add(lawnNorth);
    const lawnSouth = new THREE.Mesh(new THREE.BoxGeometry(44, 0.08, 2.2), greenMat);
    lawnSouth.position.set(0, 0.04, 15.2);
    scene.add(lawnSouth);

    const grid = new THREE.GridHelper(48, 24, '#cbd5e1', '#dce4ee');
    grid.position.y = 0.02;
    scene.add(grid);

    // Highway corridor & spine road
    const roadMat = new THREE.MeshLambertMaterial({ color: '#334155' });
    const highway = new THREE.Mesh(new THREE.BoxGeometry(64, 0.1, 4.2), roadMat);
    highway.position.set(0, 0.05, 12.6);
    scene.add(highway);

    const spineRoad = new THREE.Mesh(new THREE.BoxGeometry(36, 0.09, 2.4), roadMat);
    spineRoad.position.set(0, 0.045, 2.5);
    scene.add(spineRoad);

    const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    for (let x = -28; x <= 28; x += 3) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 0.14), lineMat);
      dash.position.set(x, 0.11, 12.6);
      scene.add(dash);
    }

    // Flood simulation patch (toggled without scene rebuild)
    const floodPatch = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.06, 4.4),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55 })
    );
    floodPatch.position.set(7.5, 0.12, 12.6);
    floodPatch.visible =
      activeSimulation?.scenario_type === 'HEAVY_RAINFALL' ||
      activeSimulation?.scenario_type === 'FLASH_FLOODS';
    scene.add(floodPatch);
    floodPatchRef.current = floodPatch;

    // Reusable selection highlight ring
    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.9, 32),
      new THREE.MeshBasicMaterial({ color: '#2563eb', side: THREE.DoubleSide })
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.visible = false;
    scene.add(selRing);
    selectionRingRef.current = selRing;

    const selectableObjects = [];
    const labelTargets = [];

    const initialAssets = assetsRef.current?.length
      ? assetsRef.current
      : [
          { id: 'HUB-MAIN', asset_type: 'MAIN_HUB', name: 'Mumbai Hub', zone: 'Navi Mumbai', status: 'NOMINAL', pos: { x: -7, z: -4 } },
          { id: 'COLD-01', asset_type: 'COLD_STORAGE', name: 'Cryo Vault', zone: 'Pune', status: 'NOMINAL', pos: { x: 6, z: -5 } },
          { id: 'BAY-A', asset_type: 'LOADING_BAY', name: 'Bay Alpha', zone: 'Dock A', status: 'NOMINAL', pos: { x: -6, z: 4 } },
          { id: 'CROSS-1', asset_type: 'CROSS_DOCK', name: 'Cross-Dock', zone: 'Spine Yard', status: 'NOMINAL', pos: { x: 4, z: 4 } },
        ];

    const dimsByType = {
      MAIN_HUB: [8.2, 2.8, 4.8],
      COLD_STORAGE: [4.8, 2.3, 4.0],
      LOADING_BAY: [4.2, 1.7, 3.2],
      SORTING_CENTER: [5.4, 2.1, 3.6],
      CROSS_DOCK: [5.2, 1.8, 3.0],
      FLEET_PARKING: [6.0, 0.3, 3.8],
      REGIONAL_HUB: [4.4, 2.0, 3.4],
      HIGHWAY_GATEWAY: [3.8, 2.4, 1.4],
    };

    const colorByType = {
      MAIN_HUB: '#1d4ed8',
      COLD_STORAGE: '#0284c7',
      LOADING_BAY: '#2563eb',
      SORTING_CENTER: '#1e40af',
      CROSS_DOCK: '#0ea5e9',
      FLEET_PARKING: '#64748b',
      REGIONAL_HUB: '#3b82f6',
      HIGHWAY_GATEWAY: '#1e293b',
    };

    const wallMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const shadowPadMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.65 });

    initialAssets.forEach((asset) => {
      if (asset.asset_type === 'HIGHWAY_GATEWAY') {
        const gx = asset.pos?.x ?? 10;
        const gz = 12.6;
        const pillarMat = new THREE.MeshLambertMaterial({ color: '#1e3a8a' });
        const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), pillarMat);
        leftP.position.set(gx, 1.2, gz - 2.1);
        const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), pillarMat);
        rightP.position.set(gx, 1.2, gz + 2.1);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 4.8), pillarMat);
        beam.position.set(gx, 2.5, gz);
        beam.userData = { asset };
        scene.add(leftP, rightP, beam);
        selectableObjects.push(beam);
        labelTargets.push({ id: asset.id, worldPos: new THREE.Vector3(gx, 3.4, gz) });
        return;
      }

      const [w, h, dep] = dimsByType[asset.asset_type] || [4, 2, 3];
      const posX = asset.pos?.x ?? 0;
      const posZ = asset.pos?.z ?? 0;
      const group = new THREE.Group();

      // Baked contact shadow pad for crisp grounding at 60fps
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.8, dep + 0.8), shadowPadMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.03;
      group.add(pad);

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), wallMat);
      body.position.y = h / 2;
      body.userData = { asset };
      group.add(body);
      selectableObjects.push(body);

      const roofColor =
        asset.status === 'ALERT' ? '#dc2626' : asset.status === 'CONGESTED' ? '#f59e0b' : colorByType[asset.asset_type] || '#2563eb';
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.2, 0.25, dep + 0.2),
        new THREE.MeshLambertMaterial({ color: roofColor })
      );
      roof.position.y = h + 0.12;
      roof.userData = { asset };
      group.add(roof);
      selectableObjects.push(roof);

      if (asset.asset_type === 'MAIN_HUB') {
        const solarMat = new THREE.MeshLambertMaterial({ color: '#1e3a8a' });
        for (let sx = -2.8; sx <= 2.8; sx += 1.4) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 2.4), solarMat);
          panel.position.set(sx, h + 0.3, 0);
          group.add(panel);
        }
      }

      if (asset.asset_type === 'COLD_STORAGE') {
        const tankMat = new THREE.MeshLambertMaterial({ color: '#bae6fd' });
        [-1.1, 1.1].forEach((offsetX) => {
          const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, h + 0.6, 14), tankMat);
          silo.position.set(offsetX, (h + 0.6) / 2, dep / 2 + 0.8);
          group.add(silo);
        });
      }

      group.position.set(posX, 0, posZ);
      scene.add(group);
      labelTargets.push({ id: asset.id, worldPos: new THREE.Vector3(posX, h + 1.1, posZ) });
    });

    // Build Animated 3D Trucks once
    truckGroupRefs.current = [];
    const activeVehicles = (fleetRef.current?.length ? fleetRef.current : [{ id: 'TRK-4587', status: 'In Transit', speedKmH: 42 }]).slice(0, 5);
    const cabGeo = new THREE.BoxGeometry(0.85, 0.85, 0.9);
    const trailerGeo = new THREE.BoxGeometry(1.9, 1.0, 0.96);
    const trailerMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

    activeVehicles.forEach((veh, idx) => {
      const tGroup = new THREE.Group();
      const isDelayed = String(veh.status || '').toLowerCase().includes('delayed') || veh.id === 'TRK-4587';
      const cabMat = new THREE.MeshLambertMaterial({ color: isDelayed ? '#dc2626' : '#1d4ed8' });
      const cab = new THREE.Mesh(cabGeo, cabMat);
      cab.position.set(0.85, 0.55, 0);
      const trailer = new THREE.Mesh(trailerGeo, trailerMat);
      trailer.position.set(-0.55, 0.62, 0);
      cab.userData = { vehicle: veh };
      trailer.userData = { vehicle: veh };
      tGroup.add(cab, trailer);
      selectableObjects.push(cab, trailer);

      const laneZ = idx % 2 === 0 ? 11.8 : 13.4;
      tGroup.position.set(-18 + idx * 8.5, 0, laneZ);
      if (idx % 2 === 1) tGroup.rotation.y = Math.PI;
      scene.add(tGroup);

      truckGroupRefs.current.push({
        mesh: tGroup,
        cabMesh: cab,
        trailerMesh: trailer,
        cabMat,
        lane: idx % 2,
        speed: Math.max(0.025, (veh.speedKmH || 35) / 850),
        vehicle: veh,
      });
    });

    // Pointer Interaction (Instant + smooth damped orbit)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      cameraControlRef.current.dragging = true;
      cameraControlRef.current.lastX = e.clientX;
      cameraControlRef.current.lastY = e.clientY;
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e) => {
      if (!cameraControlRef.current.dragging) return;
      const dx = e.clientX - cameraControlRef.current.lastX;
      const dy = e.clientY - cameraControlRef.current.lastY;
      cameraControlRef.current.lastX = e.clientX;
      cameraControlRef.current.lastY = e.clientY;
      cameraControlRef.current.targetAzimuth -= dx * 0.008;
      cameraControlRef.current.targetElevation = Math.max(
        0.24,
        Math.min(1.25, cameraControlRef.current.targetElevation + dy * 0.0065)
      );
    };

    const onPointerUp = (e) => {
      cameraControlRef.current.dragging = false;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6 && onSelectRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(selectableObjects, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData;
          if (ud?.asset) onSelectRef.current({ kind: 'ASSET', data: ud.asset });
          else if (ud?.vehicle) onSelectRef.current({ kind: 'VEHICLE', data: ud.vehicle });
        }
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      cameraControlRef.current.targetDistance = Math.max(
        16,
        Math.min(54, cameraControlRef.current.targetDistance + e.deltaY * 0.025)
      );
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const projVec = new THREE.Vector3();
    let animId;
    let lastTime = performance.now();

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dtScale = Math.min(2.5, Math.max(0.4, (now - lastTime) / 16.67));
      lastTime = now;

      const camCtrl = cameraControlRef.current;
      // Fast exponential smoothing (factor 0.28 gives snappy & fluid reaction)
      camCtrl.azimuth += (camCtrl.targetAzimuth - camCtrl.azimuth) * 0.28;
      camCtrl.elevation += (camCtrl.targetElevation - camCtrl.elevation) * 0.28;
      camCtrl.distance += (camCtrl.targetDistance - camCtrl.distance) * 0.28;

      const cosEl = Math.cos(camCtrl.elevation);
      camera.position.set(
        camCtrl.distance * cosEl * Math.sin(camCtrl.azimuth),
        camCtrl.distance * Math.sin(camCtrl.elevation),
        camCtrl.distance * cosEl * Math.cos(camCtrl.azimuth)
      );
      camera.lookAt(0, 0.5, 2);

      // Animate trucks delta-time normalized
      truckGroupRefs.current.forEach((t) => {
        if (t.lane === 0) {
          t.mesh.position.x += t.speed * dtScale;
          if (t.mesh.position.x > 26) t.mesh.position.x = -26;
        } else {
          t.mesh.position.x -= t.speed * dtScale;
          if (t.mesh.position.x < -26) t.mesh.position.x = 26;
        }
      });

      renderer.render(scene, camera);

      // Direct GPU-accelerated DOM transform update (ZERO React re-render per frame!)
      if (container) {
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 420;
        for (let i = 0; i < labelTargets.length; i++) {
          const lt = labelTargets[i];
          const el = badgeElsRef.current[lt.id];
          if (!el) continue;
          projVec.copy(lt.worldPos).project(camera);
          const x = (projVec.x * 0.5 + 0.5) * w;
          const y = (-projVec.y * 0.5 + 0.5) * h;
          const visible = projVec.z < 1 && x > 12 && x < w - 12 && y > 12 && y < h - 12;
          if (visible) {
            el.style.opacity = '1';
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            el.style.opacity = '0';
          }
        }
      }
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [assets.length]);

  const adjustZoom = (delta) => {
    cameraControlRef.current.targetDistance = Math.max(
      16,
      Math.min(54, cameraControlRef.current.targetDistance + delta)
    );
  };

  const resetCamera = () => {
    cameraControlRef.current.targetAzimuth = 0.58;
    cameraControlRef.current.targetElevation = 0.62;
    cameraControlRef.current.targetDistance = 34;
  };

  if (webglError) {
    return (
      <div className="relative w-full h-full min-h-[380px] bg-gradient-to-br from-slate-50 to-blue-50/60 p-4 flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200">
        <div className="flex items-center justify-between text-[11px] text-slate-600">
          <span className="font-bold text-slate-800">2.5D Facility Twin Fallback (WebGL Inactive)</span>
          <span className="font-mono text-blue-700">{assets.length} Nodes • {fleetVehicles.length} Vehicles</span>
        </div>

        <svg viewBox="0 0 640 280" className="w-full h-56 my-auto">
          <rect x="20" y="210" width="600" height="36" rx="6" fill="#334155" />
          <line x1="35" y1="228" x2="605" y2="228" stroke="#f8fafc" strokeWidth="2" strokeDasharray="12,10" />
          {assets.slice(0, 8).map((a, idx) => {
            const x = 45 + (idx % 4) * 145;
            const y = idx < 4 ? 36 : 120;
            const selected = selectedAssetId === a.id;
            const fill = a.status === 'ALERT' ? '#fecaca' : a.status === 'CONGESTED' ? '#fef3c7' : selected ? '#dbeafe' : '#ffffff';
            const stroke = selected ? '#1d4ed8' : a.status === 'ALERT' ? '#dc2626' : '#64748b';
            return (
              <g
                key={a.id}
                onClick={() => onSelectAsset && onSelectAsset({ kind: 'ASSET', data: a })}
                className="cursor-pointer"
              >
                <rect x={x} y={y} width="122" height="58" rx="8" fill={fill} stroke={stroke} strokeWidth={selected ? 2.5 : 1.5} />
                <text x={x + 10} y={y + 22} fontSize="10" fontWeight="700" fill="#0f172a">
                  {(a.asset_type || 'HUB').replace(/_/g, ' ').slice(0, 16)}
                </text>
                <text x={x + 10} y={y + 39} fontSize="9" fill="#475569">
                  {a.zone || a.status} • {a.capacity_pct ?? 70}%
                </text>
              </g>
            );
          })}
          {fleetVehicles.slice(0, 4).map((v, idx) => {
            const tx = 65 + idx * 145;
            return (
              <g
                key={v.id}
                onClick={() => onSelectAsset && onSelectAsset({ kind: 'VEHICLE', data: v })}
                className="cursor-pointer"
              >
                <rect x={tx} y="216" width="84" height="22" rx="4" fill={v.id === 'TRK-4587' ? '#dc2626' : '#2563eb'} />
                <text x={tx + 8} y="230" fontSize="9" fontWeight="700" fill="#ffffff">
                  {v.id} ({v.speedKmH ?? 42}k)
                </text>
              </g>
            );
          })}
        </svg>

        <div className="text-[10px] text-slate-500 flex items-center justify-between">
          <span>WebGL notice: {webglError}</span>
          <span className="font-semibold text-blue-700">Click any Hub or Truck to inspect • Or switch to Map View</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full select-none overflow-hidden rounded-xl bg-slate-100">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Direct DOM-Positioned Enterprise Asset Badges */}
      <div ref={badgeContainerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
        {badgeMeta.map((lbl) => {
          const isSelected = selectedAssetId === lbl.id;
          return (
            <button
              key={lbl.id}
              ref={(el) => {
                if (el) badgeElsRef.current[lbl.id] = el;
              }}
              type="button"
              onClick={() => {
                const found = assetsRef.current.find((a) => a.id === lbl.id);
                if (found && onSelectRef.current) onSelectRef.current({ kind: 'ASSET', data: found });
              }}
              style={{ left: 0, top: 0, opacity: 0, willChange: 'transform' }}
              className={`pointer-events-auto absolute px-2 py-0.5 rounded-md text-[10px] font-bold tracking-tight shadow-sm border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-blue-300'
                  : lbl.status === 'ALERT'
                  ? 'bg-white/95 text-rose-700 border-rose-300 hover:bg-rose-50'
                  : lbl.status === 'CONGESTED'
                  ? 'bg-white/95 text-amber-700 border-amber-300 hover:bg-amber-50'
                  : 'bg-white/95 text-slate-800 border-slate-200 hover:border-blue-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  lbl.status === 'ALERT' ? 'bg-rose-500' : lbl.status === 'CONGESTED' ? 'bg-amber-500' : 'bg-blue-600'
                }`}
              />
              <span>{lbl.name}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Zoom & Reset Controls */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1 bg-white/95 border border-slate-200 rounded-lg p-1 shadow-sm">
        <button
          type="button"
          onClick={() => adjustZoom(-5)}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
          title="Zoom In"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(5)}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer border-y border-slate-100"
          title="Zoom Out"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetCamera}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-blue-600 font-bold text-xs cursor-pointer"
          title="Reset 3D Camera"
        >
          ⌖
        </button>
      </div>
    </div>
  );
}
