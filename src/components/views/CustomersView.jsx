import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  ShoppingCart,
  ArrowRight,
  AlertTriangle,
  X,
  Play,
  Pause,
  Maximize2,
  Lock,
  Unlock,
  Plus,
  Sparkles,
  Search,
  ExternalLink,
  ChevronDown,
  Navigation,
  Check,
  Sliders,
  FileText,
  BadgeAlert,
  Info,
  Box,
  Package,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { SYNTHETIC_CUSTOMERS } from '../../services/syntheticCustomers';
import L from 'leaflet';

export function CustomersView() {
  const { setCurrentRole, showToast } = useSystemState();

  // All synthetic customers
  const [customersList, setCustomersList] = useState(SYNTHETIC_CUSTOMERS);

  // Selected customer ID (defaults to CUST-4018 / Praveen)
  const [selectedCustomerId, setSelectedCustomerId] = useState('CUST-4018');

  // Active customer object
  const activeCustomer =
    customersList.find((c) => c.id === selectedCustomerId) || customersList[0];

  // Preference Category Filter: 'ALL' | 'P1' | 'P2' | 'P3' | 'P4'
  const [selectedPreferenceFilter, setSelectedPreferenceFilter] = useState('ALL');

  // Customer states (allow updates via modals and buttons)
  const [speedPrefs, setSpeedPrefs] = useState(activeCustomer.speedPreferences);
  const [fulfillmentTag, setFulfillmentTag] = useState(activeCustomer.fulfillmentTag);
  const [identityStatus, setIdentityStatus] = useState(activeCustomer.identityStatus);
  const [accountFlags, setAccountFlags] = useState(activeCustomer.accountFlags);

  // Modals state
  const [isUpdatePrefsModalOpen, setIsUpdatePrefsModalOpen] = useState(false);
  const [isAddDocModalOpen, setIsAddDocModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isAuditLogModalOpen, setIsAuditLogModalOpen] = useState(false);

  // Selected video order for inspection
  const [inspectedOrder, setInspectedOrder] = useState(activeCustomer.orderHistory[0]);

  // Document form
  const [docType, setDocType] = useState('Aadhaar / National ID Card');

  // Action Loading
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Re-sync states when active customer changes
  useEffect(() => {
    setSpeedPrefs(activeCustomer.speedPreferences);
    setFulfillmentTag(activeCustomer.fulfillmentTag);
    setIdentityStatus(activeCustomer.identityStatus);
    setAccountFlags(activeCustomer.accountFlags);
    setInspectedOrder(activeCustomer.orderHistory[0]);
  }, [selectedCustomerId]);

  // =========================================================================
  // LEAFLET MAP REFERENCES:
  // 1. Mini Google Map Inset (Left Panel)
  // 2. Satellite Mapping & Delivery Integration (Central Workspace)
  // =========================================================================
  const miniMapContainerRef = useRef(null);
  const miniMapInstanceRef = useRef(null);
  const miniMapMarkerRef = useRef(null);

  const satelliteMapContainerRef = useRef(null);
  const satelliteMapInstanceRef = useRef(null);
  const deliveryMarkerRef = useRef(null);
  const targetPinRef = useRef(null);

  // 1. Initialize Mini Google Map Inset (Road Layer lyrs=m)
  useEffect(() => {
    if (!miniMapContainerRef.current) return;
    const coords = activeCustomer.coordinates || [18.5626, 73.9168];

    if (!miniMapInstanceRef.current) {
      const map = L.map(miniMapContainerRef.current, {
        center: coords,
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
      });

      // Google Maps Road Layer
      L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 19,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }).addTo(map);

      // Customer Location Pin
      const pinIcon = L.divIcon({
        className: 'custom-customer-pin',
        html: `<div style="display:flex; flex-direction:column; align-items:center;">
          <div style="background:#EF4444; width:14px; height:14px; border-radius:50%; border:2px solid white; box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>
          <div style="background:white; color:#1E293B; font-size:9px; font-weight:bold; padding:1px 4px; border-radius:4px; box-shadow:0 1px 4px rgba(0,0,0,0.2); white-space:nowrap; margin-top:2px;">
            ${activeCustomer.buildingName}
          </div>
        </div>`,
        iconSize: [80, 32],
        iconAnchor: [40, 7],
      });

      const marker = L.marker(coords, { icon: pinIcon }).addTo(map);
      miniMapMarkerRef.current = marker;
      miniMapInstanceRef.current = map;
    } else {
      miniMapInstanceRef.current.invalidateSize();
      miniMapInstanceRef.current.flyTo(coords, 15, { duration: 1 });
      if (miniMapMarkerRef.current) {
        miniMapMarkerRef.current.setLatLng(coords);
      }
    }
  }, [activeCustomer.id]);

  // 2. Initialize Satellite Mapping & Delivery Integration (Satellite Layer lyrs=s)
  useEffect(() => {
    if (!satelliteMapContainerRef.current) return;
    const coords = activeCustomer.coordinates || [18.5626, 73.9168];
    const fleetPos = activeCustomer.transitVehicleCoordinates || [18.5615, 73.9142];

    if (!satelliteMapInstanceRef.current) {
      const map = L.map(satelliteMapContainerRef.current, {
        center: coords,
        zoom: 17,
        zoomControl: false,
        attributionControl: false,
      });

      // Google Satellite Tile Layer
      L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }).addTo(map);

      // Target Drop Pin (Red)
      const targetDropIcon = L.divIcon({
        className: 'custom-target-drop-pin',
        html: `<div style="background:#EF4444; color:white; font-size:9px; font-weight:bold; padding:3px 7px; border-radius:6px; box-shadow:0 2px 8px rgba(0,0,0,0.6); border:2px solid white; white-space:nowrap; display:flex; align-items:center; gap:3px;">
          <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:white;"></span>
          <span>Target Drop: ${activeCustomer.unitNumber}, ${activeCustomer.buildingName}</span>
        </div>`,
        iconSize: [160, 24],
        iconAnchor: [80, 12],
      });
      targetPinRef.current = L.marker(coords, { icon: targetDropIcon }).addTo(map);

      // Current Fleet Position Pin (Blue)
      const fleetIcon = L.divIcon({
        className: 'custom-fleet-pin',
        html: `<div style="background:#2563EB; color:white; font-size:9px; font-weight:bold; padding:3px 7px; border-radius:6px; box-shadow:0 2px 8px rgba(37,99,235,0.7); border:2px solid white; white-space:nowrap; display:flex; align-items:center; gap:3px;">
          <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#93C5FD; animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span>Current Fleet Position</span>
        </div>`,
        iconSize: [130, 24],
        iconAnchor: [65, 12],
      });
      deliveryMarkerRef.current = L.marker(fleetPos, { icon: fleetIcon }).addTo(map);

      satelliteMapInstanceRef.current = map;
    } else {
      satelliteMapInstanceRef.current.invalidateSize();
      satelliteMapInstanceRef.current.flyTo(coords, 17, { duration: 1.2 });
      if (targetPinRef.current) {
        targetPinRef.current.setLatLng(coords);
      }
      if (deliveryMarkerRef.current) {
        deliveryMarkerRef.current.setLatLng(fleetPos);
      }
    }
  }, [activeCustomer.id]);

  // Periodic Fleet Transit Drifting Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (!deliveryMarkerRef.current) return;
      const cur = deliveryMarkerRef.current.getLatLng();
      const target = activeCustomer.coordinates;
      const deltaLat = (target[0] - cur.lat) * 0.05 + (Math.random() - 0.5) * 0.0001;
      const deltaLng = (target[1] - cur.lng) * 0.05 + (Math.random() - 0.5) * 0.0001;
      const newPos = [cur.lat + deltaLat, cur.lng + deltaLng];
      deliveryMarkerRef.current.setLatLng(newPos);
    }, 2500);

    return () => clearInterval(interval);
  }, [activeCustomer.id]);

  // 1. Action: Update Delivery Preferences
  const handleSavePreferences = async () => {
    setIsActionLoading(true);
    try {
      await fetch('/api/customers/update-preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: activeCustomer.id,
          speedPreferences: speedPrefs,
          fulfillmentTag,
        }),
      }).catch(() => {});

      setIsUpdatePrefsModalOpen(false);
      showToast(
        `Delivery speed preferences updated for ${activeCustomer.name} (${fulfillmentTag}).`,
        'success'
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  // 2. Action: Add Verification Document
  const handleAddDocument = async () => {
    setIsActionLoading(true);
    try {
      await fetch('/api/customers/add-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: activeCustomer.id,
          docType,
        }),
      }).catch(() => {});

      setIdentityStatus((prev) => ({
        ...prev,
        tierValidation: true,
        lastVerificationDate: 'Just now',
      }));

      setIsAddDocModalOpen(false);
      showToast(
        `Verification document (${docType}) validated for ${activeCustomer.name}. Cryptographic signature confirmed!`,
        'success'
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  // 3. Action: Deactivate / Restrict Account Toggle
  const handleToggleRestriction = async () => {
    const nextRestricted = !accountFlags.isRestricted;
    setIsActionLoading(true);
    try {
      await fetch('/api/customers/toggle-restriction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: activeCustomer.id,
          isRestricted: nextRestricted,
        }),
      }).catch(() => {});

      setAccountFlags((prev) => ({
        ...prev,
        isRestricted: nextRestricted,
        goodStanding: !nextRestricted,
      }));

      showToast(
        nextRestricted
          ? `Account ${activeCustomer.id} restricted. Delivery holds active.`
          : `Restriction cleared for ${activeCustomer.name}. Good standing restored.`,
        nextRestricted ? 'warning' : 'success'
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  // Filter customers by selected preference category
  const filteredCustomers = customersList.filter((cust) => {
    if (selectedPreferenceFilter === 'ALL') return true;
    if (selectedPreferenceFilter === 'P1') return cust.preferenceCategory.includes('P1');
    if (selectedPreferenceFilter === 'P2') return cust.preferenceCategory.includes('P2');
    if (selectedPreferenceFilter === 'P3') return cust.preferenceCategory.includes('P3');
    if (selectedPreferenceFilter === 'P4') return cust.preferenceCategory.includes('P4');
    return true;
  });

  return (
    <div className="space-y-4 pt-1">
      {/* ========================================================= */}
      {/* TOP HEADER: Title, Subtitle & Switch to Portal View       */}
      {/* ========================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Customer Registry & Preference Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Identity verification tiers, delivery speed preferences, and verified customer history
          </p>
        </div>

        {/* Top-Right Action Button matching screenshot */}
        <button
          onClick={() => setCurrentRole('customer')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Switch to {activeCustomer.name}'s Portal View</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* PREFERENCE CATEGORY FILTER TOOLBAR                        */}
      {/* (User requested: more synthetic based on preference)      */}
      {/* ========================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-800">Customer Preference Tier:</span>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All Customers (6)' },
              { id: 'P1', label: '⚡ P1 Urgent Priority (2)' },
              { id: 'P2', label: '⭐ P2 High-Value VIP (2)' },
              { id: 'P3', label: '🌿 P3 Standard Eco (1)' },
              { id: 'P4', label: '🕒 P4 Flex-Saver (1)' },
            ].map((cat) => {
              const isActive = selectedPreferenceFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedPreferenceFilter(cat.id);
                    const matching = customersList.filter((c) => {
                      if (cat.id === 'ALL') return true;
                      if (cat.id === 'P1') return c.preferenceCategory.includes('P1');
                      if (cat.id === 'P2') return c.preferenceCategory.includes('P2');
                      if (cat.id === 'P3') return c.preferenceCategory.includes('P3');
                      if (cat.id === 'P4') return c.preferenceCategory.includes('P4');
                      return true;
                    });
                    if (matching.length > 0 && !matching.some((m) => m.id === activeCustomer.id)) {
                      setSelectedCustomerId(matching[0].id);
                    }
                  }}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Customer Preference Tag */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-slate-500">Active Preference:</span>
          <span className="font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
            {activeCustomer.preferenceTag}
          </span>
        </div>
      </div>

      {/* Account Restriction Alert if active */}
      {accountFlags.isRestricted && (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-xl p-3 shadow-md text-rose-900 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-rose-600 animate-bounce" />
            <span>ACCOUNT UNDER TEMPORARY RESTRICTION: Delivery holds active for safety verification.</span>
          </div>
          <button
            onClick={handleToggleRestriction}
            className="px-3 py-1 bg-rose-600 text-white text-xs font-bold rounded-lg hover:bg-rose-700 cursor-pointer"
          >
            Clear Restriction
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3-COLUMN MAIN WORKSPACE (MATCHING USER SCREENSHOT)        */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ========================================================= */}
        {/* COLUMN 1: LEFT PANEL - Primary Profile & Metrics (col-span-3) */}
        {/* ========================================================= */}
        <div className="lg:col-span-3 space-y-4">
          {/* Card 1: Primary Profile */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <h2 className="text-xs font-bold text-slate-900">Primary Profile</h2>
              {/* Customer Switcher Dropdown */}
              <select
                value={activeCustomer.id}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="text-[11px] font-bold bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-slate-800 cursor-pointer"
              >
                {filteredCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            {/* Profile Avatar & Info */}
            <div className="flex items-start gap-3">
              <div className="relative">
                <img
                  src={activeCustomer.avatar}
                  alt={activeCustomer.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm ring-2 ring-blue-500/30"
                />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] shadow-xs">
                  <Check className="w-2.5 h-2.5" />
                </div>
              </div>

              <div>
                <div className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5 leading-tight">
                  <span>{activeCustomer.name}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 fill-blue-600 text-white" />
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Customer ID: {activeCustomer.id}
                </div>
                <div className="mt-1">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    ● {activeCustomer.tier}
                  </span>
                </div>
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-1.5 text-xs text-slate-700 pt-1">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span className="font-medium text-slate-800">{activeCustomer.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span className="font-mono text-slate-800">{activeCustomer.phone}</span>
              </div>
              <div className="flex items-start gap-2 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-slate-800 block text-[11px]">Delivery Address:</span>
                  <span className="text-[11px] text-slate-600 leading-snug">
                    {activeCustomer.deliveryAddress}
                  </span>
                </div>
              </div>
            </div>

            {/* Mini Google Map Inset matching screenshot */}
            <div className="relative rounded-lg overflow-hidden border border-slate-200 shadow-inner h-[110px] mt-2">
              <div ref={miniMapContainerRef} className="w-full h-full z-0"></div>
              {/* Google Watermark Attribution */}
              <div className="absolute bottom-1 left-2 z-10 text-[8px] font-sans font-bold text-slate-600 bg-white/70 px-1 rounded pointer-events-none">
                Google
              </div>
              <div className="absolute bottom-1 right-2 z-10 text-[7px] text-slate-500 bg-white/70 px-1 rounded pointer-events-none">
                Map data ©2026 Google
              </div>
            </div>
          </div>

          {/* Card 2: Performance & Loyalty Metrics */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900">Performance & Loyalty Metrics</h3>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-[11px]">Customer Lifetime Value (LTV):</span>
                <span className="font-bold text-slate-900 font-mono text-xs">
                  {activeCustomer.lifetimeValue}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-[11px]">Orders Placed:</span>
                <span className="font-bold text-slate-900 font-mono text-xs">
                  {activeCustomer.ordersPlaced}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-[11px]">Return Rate:</span>
                <span className="font-bold text-slate-900 font-mono text-xs">
                  {activeCustomer.returnRate}
                </span>
              </div>
            </div>

            {/* Verified Customer History Banner */}
            <div className="pt-2 border-t border-slate-100">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">Verified Customer History</span>
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 2: CENTRAL WORKSPACE - Order SLA & Satellite Map   */}
        {/* ========================================================= */}
        <div className="lg:col-span-6 space-y-4">
          {/* Card 1: Order & Service SLA History */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-bold text-slate-900">Order & Service SLA History</h2>

            {/* Columns Header */}
            <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-100">
              <div className="col-span-6">Recent Order</div>
              <div className="col-span-3">Order Status</div>
              <div className="col-span-3 text-right">Mini Photo Verification</div>
            </div>

            {/* Orders List */}
            <div className="space-y-3">
              {activeCustomer.orderHistory.map((ord, idx) => (
                <div
                  key={ord.orderId}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl border border-slate-100 hover:border-slate-200 transition-all text-xs"
                >
                  {/* Order Spec */}
                  <div className="col-span-6 flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 flex-shrink-0">
                      {idx === 0 ? <Box className="w-4 h-4 text-blue-600" /> : idx === 1 ? <Box className="w-4 h-4 text-rose-500" /> : <Box className="w-4 h-4 text-slate-700" />}
                    </div>
                    <div>
                      <div className="font-mono font-bold text-slate-900 text-[11px] leading-tight">
                        {ord.orderId}
                      </div>
                      <div className="font-semibold text-slate-800 text-[11px]">
                        {ord.title}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ord.subtitle}
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="col-span-3">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        ord.status === 'Packed'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : ord.status.includes('On-Time')
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>

                  {/* Mini Photo / Video Verification Thumbnail */}
                  <div className="col-span-3 flex justify-end">
                    {ord.hasVideoVerification ? (
                      <div
                        onClick={() => {
                          setInspectedOrder(ord);
                          setIsVideoModalOpen(true);
                        }}
                        className="relative w-24 h-12 rounded-lg overflow-hidden border border-slate-300 shadow-xs cursor-pointer group"
                      >
                        <img
                          src={ord.verificationImage || '/inspection_camera_laptop.jpg'}
                          alt="Warehouse Verification"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center">
                          <div className="w-6 h-6 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                            <Play className="w-3 h-3 ml-0.5 text-blue-600 fill-blue-600" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Satellite Mapping & Delivery Integration */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Satellite Mapping & Delivery Integration
                </h3>
              </div>
              <button
                onClick={() => setIsAuditLogModalOpen(true)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Visual Audit Log
              </button>
            </div>

            {/* Google Satellite View with 3D Wireframe Bounding Box matching screenshot */}
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 h-[300px] shadow-lg">
              {/* Underlying Real Google Satellite Tiles */}
              <div ref={satelliteMapContainerRef} className="w-full h-full z-0 opacity-90 filter contrast-110"></div>

              {/* 3D Wireframe / Bounding Box Highlighting Target Apartment Tower */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" viewBox="0 0 500 300">
                {/* 3D Isometric Green Bounding Box around Rohan Heights Tower */}
                <polygon
                  points="250,150 320,130 350,200 280,220"
                  fill="rgba(16, 185, 129, 0.2)"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                <line x1="250" y1="150" x2="250" y2="230" stroke="#10B981" strokeWidth="2.5" />
                <line x1="320" y1="130" x2="320" y2="210" stroke="#10B981" strokeWidth="2.5" />
                <line x1="350" y1="200" x2="350" y2="270" stroke="#10B981" strokeWidth="2.5" />
                <line x1="280" y1="220" x2="280" y2="290" stroke="#10B981" strokeWidth="2.5" />
                <line x1="250" y1="230" x2="280" y2="290" stroke="#10B981" strokeWidth="2.5" />
                <line x1="280" y1="290" x2="350" y2="270" stroke="#10B981" strokeWidth="2.5" />
              </svg>

              {/* Top-Left HUD Badge: Real-time Tracker GPS */}
              <div className="absolute top-3 left-3 z-20 bg-slate-950/90 backdrop-blur-md border border-slate-700 rounded-lg p-2 text-white font-mono text-[9px] shadow-xl space-y-0.5 pointer-events-none">
                <div className="font-bold flex items-center gap-1.5 text-blue-400">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
                  <span>Real-time Tracker GPS</span>
                </div>
                <div className="text-slate-300">● Transit vehicle dot</div>
              </div>

              {/* Bottom-Right Tactical HUD: Terminal Vision Overlay */}
              <div className="absolute bottom-3 right-3 z-20 bg-slate-950/90 backdrop-blur-md border border-slate-700 rounded-lg p-2.5 text-white font-mono text-[9px] shadow-xl space-y-1 pointer-events-none">
                <div className="font-bold text-slate-200">Terminal Vision Overlay</div>
                <div className="text-slate-300">
                  Target: {Number(activeCustomer?.coordinates?.[0] ?? 18.5626).toFixed(3)}° N, {Number(activeCustomer?.coordinates?.[1] ?? 73.9168).toFixed(3)}° E
                </div>
                <div className="text-slate-300">Transit: 12 km/h</div>
                <div className="pt-0.5 flex items-center gap-1 text-emerald-400 font-bold">
                  <Check className="w-3 h-3" />
                  <span>SHA-256: 4f1a9... telemetry secure</span>
                </div>
              </div>

              {/* Google Watermark Attribution */}
              <div className="absolute bottom-1 left-2 z-10 text-[8px] font-sans text-slate-400 bg-slate-950/60 px-1.5 py-0.5 rounded pointer-events-none">
                Map data ©2026 Google
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 3: RIGHT PANEL - Preferences, Identity & Actions   */}
        {/* ========================================================= */}
        <div className="lg:col-span-3 space-y-4">
          {/* Card 1: Delivery Speed Preferences (Donut Chart) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900">Delivery Speed Preferences</h3>

            {/* Donut Chart SVG & Legend matching screenshot */}
            <div className="flex items-center gap-4 pt-1">
              {/* Donut SVG */}
              <div className="w-24 h-24 relative flex-shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                  {/* Slice 1: Urgent 75% (Blue) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#2563EB"
                    strokeWidth="18"
                    strokeDasharray={`${speedPrefs.urgent * 2.38} 238`}
                    strokeDashoffset="0"
                  />
                  {/* Slice 2: Standard 15% (Green) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#10B981"
                    strokeWidth="18"
                    strokeDasharray={`${speedPrefs.standard * 2.38} 238`}
                    strokeDashoffset={`-${speedPrefs.urgent * 2.38}`}
                  />
                  {/* Slice 3: Same-Day 10% (Amber / Orange) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#F59E0B"
                    strokeWidth="18"
                    strokeDasharray={`${speedPrefs.sameDay * 2.38} 238`}
                    strokeDashoffset={`-${(speedPrefs.urgent + speedPrefs.standard) * 2.38}`}
                  />
                </svg>
                {/* Center Hole Cutout */}
                <div className="absolute inset-4 rounded-full bg-white flex items-center justify-center shadow-inner">
                  <span className="text-[10px] font-extrabold text-slate-900 font-mono">
                    {speedPrefs.urgent}%
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="space-y-1.5 text-[11px] leading-tight">
                <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 flex-shrink-0"></span>
                  <span>P1 Urgent (Priority) <b>{speedPrefs.urgent}%</b> Preferred</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0"></span>
                  <span>Standard <b>{speedPrefs.standard}%</b></span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 flex-shrink-0"></span>
                  <span>Same-Day <b>{speedPrefs.sameDay}%</b></span>
                </div>
              </div>
            </div>

            {/* Fulfillment Tag Pill */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Fulfillment tag:</span>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                {fulfillmentTag}
              </span>
            </div>
          </div>

          {/* Card 2: Identity Verification Status */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs">
            <h3 className="text-xs font-bold text-slate-900">Identity Verification Status</h3>

            <div className="space-y-2 pt-0.5">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </div>
                <span>Address Verified (Geo-fencing)</span>
              </div>

              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </div>
                <span>Phone Verified (OTP)</span>
              </div>

              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </div>
                <div>
                  <span>ID/Identity Tier Validation</span>
                  <span className="block text-[10px] text-slate-400 font-normal">
                    (Cryptographic Signature)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Account Flags & Alerts */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs">
            <h3 className="text-xs font-bold text-slate-900">Account Flags & Alerts</h3>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </div>
                <span className="font-bold text-slate-800">
                  {accountFlags.goodStanding ? 'Good Standing' : 'Flagged for Review'}
                </span>
              </div>

              {accountFlags.vipRouting && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-amber-900 font-bold text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>VIP Priority Routing Active</span>
                </div>
              )}
            </div>
          </div>

          {/* Card 4: Action Buttons matching screenshot */}
          <div className="space-y-2 pt-1">
            {/* Button 1 (Blue): Update Preferences */}
            <button
              onClick={() => setIsUpdatePrefsModalOpen(true)}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-4 h-4" />
              <span>Update Preferences</span>
            </button>

            {/* Button 2 (Green): Add Verification Document */}
            <button
              onClick={() => setIsAddDocModalOpen(true)}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Add Verification Document</span>
            </button>

            {/* Button 3 (Red): Deactivate/Restrict Account */}
            <button
              onClick={handleToggleRestriction}
              disabled={isActionLoading}
              className={`w-full py-2.5 px-4 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                accountFlags.isRestricted
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {accountFlags.isRestricted ? (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Restore Account Access</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Deactivate/Restrict Account</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: UPDATE PREFERENCES MODAL                         */}
      {/* ========================================================= */}
      {isUpdatePrefsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Update Delivery Preferences</h3>
                  <p className="text-xs text-slate-500">{activeCustomer.name} ({activeCustomer.id})</p>
                </div>
              </div>
              <button
                onClick={() => setIsUpdatePrefsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* P1 Urgent Slider */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>P1 Urgent (Priority)</span>
                  <span className="text-blue-600 font-mono">{speedPrefs.urgent}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  value={speedPrefs.urgent}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    const remaining = 100 - val;
                    setSpeedPrefs({
                      urgent: val,
                      standard: Math.round(remaining * 0.6),
                      sameDay: Math.round(remaining * 0.4),
                    });
                  }}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Standard Slider */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Standard Scheduled</span>
                  <span className="text-emerald-600 font-mono">{speedPrefs.standard}%</span>
                </div>
                <div className="text-[10px] text-slate-400">Balanced consolidated routing</div>
              </div>

              {/* Same-Day Slider */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Same-Day Express</span>
                  <span className="text-amber-600 font-mono">{speedPrefs.sameDay}%</span>
                </div>
                <div className="text-[10px] text-slate-400">Intra-city rapid handoff</div>
              </div>

              {/* Fulfillment Tag Selector */}
              <div className="space-y-1 pt-1 border-t border-slate-100">
                <label className="font-bold text-slate-700">Fulfillment Tag</label>
                <select
                  value={fulfillmentTag}
                  onChange={(e) => setFulfillmentTag(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg font-semibold text-slate-800"
                >
                  <option value="Direct Express Only">Direct Express Only</option>
                  <option value="Medical Emergency Priority">Medical Emergency Priority</option>
                  <option value="White-Glove Vault Hand-off">White-Glove Vault Hand-off</option>
                  <option value="Eco-Batching Allowed">Eco-Batching Allowed</option>
                  <option value="Scheduled Two-Hour Slot">Scheduled Two-Hour Slot</option>
                  <option value="Consolidated Delivery Window">Consolidated Delivery Window</option>
                </select>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsUpdatePrefsModalOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePreferences}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: ADD VERIFICATION DOCUMENT MODAL                  */}
      {/* ========================================================= */}
      {isAddDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Add Verification Document</h3>
                  <p className="text-xs text-slate-500">Tier Validation: {activeCustomer.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddDocModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg font-semibold text-slate-800"
                >
                  <option value="Aadhaar / National ID Card">Aadhaar / National ID Card</option>
                  <option value="Medical License / Prescription Proof">Medical License / Prescription Proof</option>
                  <option value="Corporate GSTIN / Business Proof">Corporate GSTIN / Business Proof</option>
                  <option value="Passport / Consular ID">Passport / Consular ID</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Document Serial / Identifier</label>
                <input
                  type="text"
                  placeholder="e.g. AADH-9912-4410-8812"
                  defaultValue="AADH-9912-4410-8812"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg font-mono font-bold text-slate-800"
                />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Zero-Knowledge Proof: Encrypted SHA-256 hash stored on tamper-evident ledger.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAddDocModalOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddDocument}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
              >
                Verify & Attach Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: WAREHOUSE PACKING EVIDENCE VIDEO MODAL           */}
      {/* ========================================================= */}
      {isVideoModalOpen && inspectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
          <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl max-w-lg w-full p-4 space-y-3 text-white animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Play className="w-4 h-4 text-blue-400 fill-blue-400" />
                  <span>Warehouse Packing Video Verification</span>
                </h3>
                <p className="text-[10px] text-slate-400 font-mono">
                  {inspectedOrder.orderId}: {inspectedOrder.title} • {activeCustomer.name}
                </p>
              </div>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-800 h-64">
              <img
                src={inspectedOrder.verificationImage || '/inspection_camera_laptop.jpg'}
                alt="Packing evidence"
                className="w-full h-full object-cover filter contrast-110"
              />
              <div className="absolute top-2 left-2 bg-slate-950/80 px-2 py-0.5 rounded text-[9px] font-mono text-cyan-300 border border-slate-700">
                QC Conveyor Cam 3 • Pune Bhiwandi Hub
              </div>
              <div className="absolute bottom-2 left-2 bg-emerald-950/90 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-500/60 flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>Packed & Cryptographically Sealed</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-slate-400">
              <span>Timestamp: 10:24 AM (Gate Clearance Approved)</span>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: VISUAL AUDIT LOG MODAL                           */}
      {/* ========================================================= */}
      {isAuditLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Visual Audit Log</h3>
                  <p className="text-xs text-slate-500">Delivery Geo-fencing & Telemetry Signatures</p>
                </div>
              </div>
              <button
                onClick={() => setIsAuditLogModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-800">Target Geofence:</div>
                <div className="text-slate-600">{activeCustomer.buildingName} ({activeCustomer.coordinates.join(', ')})</div>
                <div className="text-emerald-700 font-bold text-[10px] mt-1">✓ Geofence Radius Locked: 25 meters</div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-800">Fleet Telemetry Signature:</div>
                <div className="text-slate-600">Transit Speed: 12 km/h • ETA: 8 minutes</div>
                <div className="text-blue-700 font-bold text-[10px] mt-1">✓ AES-256 Encrypted Telemetry Active</div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsAuditLogModalOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Close Audit Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
