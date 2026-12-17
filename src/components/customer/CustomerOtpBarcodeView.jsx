/**
 * DISTRIBUTIVE COVERING — CUSTOMER DELIVERY OTP & BARCODE SCANNER MODULE
 * Supports server-side Real-Time API keys (.env or runtime-configured, masked cleanly),
 * 6-digit Delivery Handover OTP generation & verification with TTL/rate limits,
 * Live Camera BarcodeDetector + image upload + manual seal verification,
 * and SSE synchronization across Customer, Worker, and Admin dashboards.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  KeyRound,
  QrCode,
  ShieldCheck,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  Send,
  RefreshCw,
  Lock,
  Upload,
  Sparkles,
  Clock,
  Settings,
  Trash2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';

export function CustomerOtpBarcodeView({
  orders = [],
  customerProfile = {},
  preselectedOrderId = '',
  showToast,
  onSyncRefresh,
}) {
  const [statusData, setStatusData] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(
    preselectedOrderId || orders[0]?.id || '#ORD-7842'
  );
  const [channel, setChannel] = useState('SMS');
  const [otpInput, setOtpInput] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Barcode Scanner States
  const [barcodeInput, setBarcodeInput] = useState('SKU-005');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanLoopRef = useRef(null);

  // API Key Config Drawer States (submitted strictly to backend memory)
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [otpApiKey, setOtpApiKey] = useState('');
  const [otpWebhookUrl, setOtpWebhookUrl] = useState('');
  const [barcodeApiKey, setBarcodeApiKey] = useState('');
  const [barcodeLookupUrl, setBarcodeLookupUrl] = useState('');
  const [savingKeys, setSavingKeys] = useState(false);

  const loadVerificationStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/customer/verify/status');
      if (res.ok) {
        const json = await res.json();
        setStatusData(json);
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    loadVerificationStatus();
    return subscribeRealtimeEvent(
      ['CUSTOMER_OTP_SENT', 'CUSTOMER_OTP_VERIFIED', 'CUSTOMER_BARCODE_VERIFIED'],
      () => {
        loadVerificationStatus();
        onSyncRefresh?.();
      }
    );
  }, [loadVerificationStatus, onSyncRefresh]);

  const activeOtp = statusData?.activeOtps?.[selectedOrderId] || null;

  // Countdown ticker for active unverified OTP
  useEffect(() => {
    if (!activeOtp?.expiresAt || activeOtp?.verified) {
      setSecondsLeft(0);
      return;
    }
    const updateTick = () => {
      const rem = Math.max(0, Math.floor((Date.parse(activeOtp.expiresAt) - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [activeOtp?.expiresAt, activeOtp?.verified]);

  // Clean up camera stream on unmount
  const stopCamera = useCallback(() => {
    if (scanLoopRef.current) {
      clearInterval(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleSaveApiKeys = async (e) => {
    e?.preventDefault();
    setSavingKeys(true);
    try {
      const res = await fetch('/api/customer/verify/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otpApiKey,
          otpWebhookUrl,
          barcodeApiKey,
          barcodeLookupUrl,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setOtpApiKey('');
        setBarcodeApiKey('');
        showToast?.(json.message || 'Real-time API keys updated securely.', 'success');
        await loadVerificationStatus();
      }
    } finally {
      setSavingKeys(false);
    }
  };

  const handleClearApiKeys = async () => {
    setSavingKeys(true);
    try {
      await fetch('/api/customer/verify/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clear: true }),
      });
      setOtpWebhookUrl('');
      setBarcodeLookupUrl('');
      showToast?.('Cleared runtime API keys; reverted to defaults.', 'info');
      await loadVerificationStatus();
    } finally {
      setSavingKeys(false);
    }
  };

  const handleGenerateOtp = async () => {
    setOtpLoading(true);
    setOtpMessage(null);
    try {
      const res = await fetch('/api/customer/otp/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrderId,
          phone: customerProfile?.phone || '+91 99123 55678',
          email: customerProfile?.email || 'praveen@email.com',
          channel,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpMessage({ type: 'error', text: json.error || 'Could not generate OTP.' });
        showToast?.(json.error || 'OTP error', 'warning');
      } else {
        setOtpMessage({ type: 'success', text: json.message });
        showToast?.(json.message, 'success');
        await loadVerificationStatus();
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    if (!otpInput.trim()) return;
    setOtpLoading(true);
    setOtpMessage(null);
    try {
      const res = await fetch('/api/customer/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: selectedOrderId, code: otpInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpMessage({ type: 'error', text: json.error || 'OTP verification failed.' });
        showToast?.(json.error || 'Invalid OTP', 'warning');
      } else {
        setOtpMessage({ type: 'success', text: json.message });
        setOtpInput('');
        showToast?.(json.message, 'success');
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
        await loadVerificationStatus();
        onSyncRefresh?.();
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const verifyBarcodeValue = useCallback(
    async (value, scanMode = 'MANUAL_ENTRY') => {
      const clean = String(value || '').trim();
      if (!clean) return;
      setScanLoading(true);
      try {
        const res = await fetch('/api/customer/barcode/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ barcode: clean, orderId: selectedOrderId, scanMode }),
        });
        const json = await res.json();
        setScanResult(json);
        if (json?.authentic) {
          showToast?.(json.message, 'success');
          confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
        } else {
          showToast?.(json?.message || json?.error || 'Unrecognized barcode', 'warning');
        }
        await loadVerificationStatus();
        onSyncRefresh?.();
      } finally {
        setScanLoading(false);
      }
    },
    [selectedOrderId, showToast, loadVerificationStatus, onSyncRefresh]
  );

  const startLiveCamera = async () => {
    setCameraError('');
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Camera access unavailable in this browser context. Use image upload or manual barcode entry below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({
          formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a'],
        });
        scanLoopRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes?.length > 0 && barcodes[0]?.rawValue) {
              const detected = barcodes[0].rawValue;
              setBarcodeInput(detected);
              stopCamera();
              await verifyBarcodeValue(detected, 'CAMERA_LIVE');
            }
          } catch {
            // frame detect ignored
          }
        }, 450);
      } else {
        setCameraError('Camera preview active, but native BarcodeDetector is unsupported here. Enter/scan code manually below.');
      }
    } catch {
      setCameraError('Camera permission denied or no webcam found. Use image scan or manual entry below.');
      stopCamera();
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window && typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(file);
        const detector = new window.BarcodeDetector({
          formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a'],
        });
        const detected = await detector.detect(bmp);
        if (detected?.length > 0 && detected[0]?.rawValue) {
          setBarcodeInput(detected[0].rawValue);
          await verifyBarcodeValue(detected[0].rawValue, 'IMAGE_UPLOAD_SCAN');
          return;
        }
      } catch {
        // fallback below
      }
    }
    showToast?.('Could not decode barcode from image automatically; enter code manually to verify.', 'info');
  };

  const apiCfg = statusData?.apiConfig || {};
  const fmtTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5 text-xs">
      {/* HEADER + REALTIME API KEYS STATUS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <span>Customer Delivery OTP &amp; Package Barcode Verification</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Secure delivery handover with 6-digit OTP verification and package seal barcode authentication synced live with Admin &amp; Warehouse portals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full border font-bold text-[11px] ${
              apiCfg.otpConfigured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            OTP: {apiCfg.otpMode || 'SIMULATED_DEMO_GATEWAY'}
            {apiCfg.otpKeyMasked ? ` (${apiCfg.otpKeyMasked})` : ''}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full border font-bold text-[11px] ${
              apiCfg.barcodeConfigured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-blue-50 text-blue-700 border-blue-200'
            }`}
          >
            Barcode: {apiCfg.barcodeMode || 'AUTHORITATIVE_LOCAL_LEDGER'}
            {apiCfg.barcodeKeyMasked ? ` (${apiCfg.barcodeKeyMasked})` : ''}
          </span>
          <button
            onClick={() => setShowKeyConfig(!showKeyConfig)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Real-Time API Keys</span>
          </button>
        </div>
      </div>

      {/* EXPANDABLE SERVER-SIDE API KEYS CONFIGURATOR */}
      {showKeyConfig && (
        <form
          onSubmit={handleSaveApiKeys}
          className="bg-white border border-blue-200 rounded-2xl p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600" />
              <span>Configure Server-Side Real-Time OTP &amp; Barcode API Keys</span>
            </div>
            <span className="text-[11px] text-slate-500">
              Sent directly to backend memory or set via <code>CUSTOMER_OTP_API_KEY</code> / <code>CUSTOMER_BARCODE_API_KEY</code> in <code>.env</code>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-800">1. External SMS / OTP Gateway API</div>
              <input
                type="password"
                value={otpApiKey}
                onChange={(e) => setOtpApiKey(e.target.value)}
                placeholder={apiCfg.otpKeyMasked ? `Configured (${apiCfg.otpKeyMasked}) — enter new key` : 'Enter CUSTOMER_OTP_API_KEY...'}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
              <input
                type="url"
                value={otpWebhookUrl}
                onChange={(e) => setOtpWebhookUrl(e.target.value)}
                placeholder="Optional OTP Webhook URL (https://...)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-800">2. External Barcode Verification API</div>
              <input
                type="password"
                value={barcodeApiKey}
                onChange={(e) => setBarcodeApiKey(e.target.value)}
                placeholder={apiCfg.barcodeKeyMasked ? `Configured (${apiCfg.barcodeKeyMasked}) — enter new key` : 'Enter CUSTOMER_BARCODE_API_KEY...'}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
              <input
                type="url"
                value={barcodeLookupUrl}
                onChange={(e) => setBarcodeLookupUrl(e.target.value)}
                placeholder="Optional Barcode Lookup URL (https://...)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={savingKeys}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
            >
              {savingKeys ? 'Saving...' : 'Save Server API Keys'}
            </button>
            <button
              type="button"
              onClick={handleClearApiKeys}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Runtime Keys
            </button>
          </div>
        </form>
      )}

      {/* MAIN SPLIT: OTP HANDOVER VERIFICATION (6 COLS) | BARCODE SCAN VERIFICATION (6 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT: DELIVERY HANDOVER OTP */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Delivery Handover OTP Verification</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
              5-Min Expiry &bull; 3-Attempt Guard
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Active Order / Shipment</label>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 cursor-pointer"
              >
                {(orders.length ? orders : [{ id: '#ORD-7842', product: 'Laptop 15" Pro Workstation' }]).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} &bull; {o.product}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Delivery OTP Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 cursor-pointer"
              >
                <option value="SMS">SMS ({customerProfile?.phone || '+91 99123 55678'})</option>
                <option value="EMAIL">Email ({customerProfile?.email || 'praveen@email.com'})</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerateOtp}
            disabled={otpLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{otpLoading ? 'Dispatching OTP...' : 'Generate & Send Handover OTP'}</span>
          </button>

          {/* Active OTP Banner / Status */}
          {activeOtp && (
            <div
              className={`p-3 rounded-xl border space-y-1.5 ${
                activeOtp.verified
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {activeOtp.verified ? (
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    OTP Verified &amp; Delivery Handover Confirmed!
                  </span>
                  <span className="text-[10px] font-mono">Synced Live</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      OTP Active for {activeOtp.orderId}
                    </span>
                    <span className="font-mono">
                      Expires {fmtTimer} &bull; {activeOtp.attemptsRemaining} tries left
                    </span>
                  </div>
                  {activeOtp.demoOtpPreview && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-amber-200/70">
                      <span className="text-[11px]">
                        <strong>[SIMULATED GATEWAY]</strong> Demo OTP:{' '}
                        <span className="font-mono font-extrabold text-sm tracking-widest text-slate-900">
                          {activeOtp.demoOtpPreview}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpInput(activeOtp.demoOtpPreview)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 cursor-pointer"
                      >
                        Fill Code
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Verify 6-Digit Code Form */}
          <form onSubmit={handleVerifyOtp} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit OTP code"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500 font-mono text-sm font-bold tracking-widest"
            />
            <button
              type="submit"
              disabled={otpLoading || otpInput.length !== 6}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              Verify OTP
            </button>
          </form>

          {otpMessage && (
            <div
              className={`p-2.5 rounded-xl border font-semibold ${
                otpMessage.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {otpMessage.text}
            </div>
          )}

          {/* OTP Audit History */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Recent OTP Audit Log</div>
            {(statusData?.otpAuditLogs || []).length === 0 ? (
              <div className="text-slate-400">No OTP verifications recorded yet.</div>
            ) : (
              (statusData?.otpAuditLogs || []).slice(0, 4).map((log) => (
                <div key={log.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {log.orderId} &bull; {log.action}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{log.mode}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: PACKAGE BARCODE & QR SCANNER */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-blue-600" />
              <span>Package Seal &amp; Barcode Scanner</span>
            </div>
            <div className="flex items-center gap-1.5">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startLiveCamera}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" /> Live Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <CameraOff className="w-3.5 h-3.5" /> Stop Camera
                </button>
              )}
              <label className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Image
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          {cameraActive && (
            <div className="relative rounded-xl overflow-hidden border border-blue-300 bg-slate-900 h-44 flex items-center justify-center">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              <div className="absolute bottom-2 left-2 bg-white/90 text-slate-900 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                Scanning for QR / Code-128 / EAN-13...
              </div>
            </div>
          )}

          {cameraError && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Manual Scan + Quick Match Chips */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500">Quick Package Codes:</span>
              {['SKU-005', '#ORD-7842', 'TRK-4587', 'SHP-1025'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setBarcodeInput(sample);
                    verifyBarcodeValue(sample, 'QUICK_SEAL_CHECK');
                  }}
                  className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 font-mono text-[10px] font-bold cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan or enter package barcode / SKU / Tracking ID..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500 font-mono font-bold text-slate-800"
              />
              <button
                type="button"
                disabled={scanLoading}
                onClick={() => verifyBarcodeValue(barcodeInput, 'MANUAL_ENTRY')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{scanLoading ? 'Checking...' : 'Verify Barcode'}</span>
              </button>
            </div>
          </div>

          {/* Scan Result Box */}
          {scanResult && (
            <div
              className={`p-3 rounded-xl border space-y-1.5 ${
                scanResult.authentic
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>{scanResult.message}</span>
                <span className="font-mono text-[10px]">{scanResult.scan?.verificationSource}</span>
              </div>
              {scanResult.scan?.authentic !== false && scanResult.scan?.matchedProduct && (
                <div className="text-[11px] text-slate-700">
                  Product: <strong>{scanResult.scan.matchedProduct}</strong> &bull; Tracking:{' '}
                  <strong>{scanResult.scan.matchedTrackingId || 'Linked'}</strong>
                </div>
              )}
            </div>
          )}

          {/* Recent Barcode Scan Audit Log */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Verified Package Scan History</div>
            {(statusData?.barcodeScanHistory || []).length === 0 ? (
              <div className="text-slate-400">No package barcodes scanned yet.</div>
            ) : (
              (statusData?.barcodeScanHistory || []).slice(0, 4).map((sc) => (
                <div key={sc.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="font-mono font-bold text-blue-700">{sc.barcode}</span>{' '}
                    <span className="text-slate-700">&rarr; {sc.matchedProduct}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${
                      sc.status === 'VERIFIED_AUTHENTIC_SEAL'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {sc.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
