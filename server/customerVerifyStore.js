/**
 * DISTRIBUTIVE COVERING — CUSTOMER DELIVERY OTP & BARCODE SCAN VERIFICATION STORE
 * Supports backend env/runtime API keys (CUSTOMER_OTP_API_KEY, CUSTOMER_BARCODE_API_KEY),
 * cryptographic 6-digit OTP generation with expiry & attempt limits,
 * authoritative Order/Shipment/SKU barcode validation, and real-time SSE sync across portals.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const CUSTOMER_VERIFY_DB_FILE = path.resolve('data', 'customer_verify_db.json');

function maskSecret(val = '') {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return `${s.slice(0, 3)}••••••${s.slice(-4)}`;
}

// Runtime overrides (kept strictly in server memory; env takes default precedence if non-empty)
const SERVER_RUNTIME_KEYS = {
  otpApiKey: '',
  otpWebhookUrl: '',
  barcodeApiKey: '',
  barcodeLookupUrl: '',
};

let CUSTOMER_VERIFY_DB = {
  activeOtps: {}, // orderId -> { code, orderId, trackingId, contact, expiresAt, attempts, createdAt, verified, mode }
  otpAuditLogs: [],
  barcodeScanHistory: [],
};

export function loadCustomerVerifyDatabase() {
  try {
    if (fs.existsSync(CUSTOMER_VERIFY_DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CUSTOMER_VERIFY_DB_FILE, 'utf8'));
      CUSTOMER_VERIFY_DB = {
        activeOtps: parsed.activeOtps || {},
        otpAuditLogs: parsed.otpAuditLogs || [],
        barcodeScanHistory: parsed.barcodeScanHistory || [],
      };
      console.log(
        `🔐 Loaded Customer OTP & Barcode DB: ${CUSTOMER_VERIFY_DB.barcodeScanHistory.length} scans, ${CUSTOMER_VERIFY_DB.otpAuditLogs.length} OTP events.`
      );
    } else {
      saveCustomerVerifyDatabase();
    }
  } catch (err) {
    console.warn('Customer Verify DB load fallback:', err.message);
  }
}

export function saveCustomerVerifyDatabase() {
  try {
    const dir = path.dirname(CUSTOMER_VERIFY_DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CUSTOMER_VERIFY_DB_FILE, JSON.stringify(CUSTOMER_VERIFY_DB, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save Customer Verify DB:', err.message);
  }
}

function resolveApiKeyConfig(req) {
  const envOtpKey = String(process.env.CUSTOMER_OTP_API_KEY || '').trim();
  const envOtpUrl = String(process.env.OTP_WEBHOOK_PROVIDER_URL || '').trim();
  const envBarcodeKey = String(process.env.CUSTOMER_BARCODE_API_KEY || '').trim();
  const envBarcodeUrl = String(process.env.BARCODE_LOOKUP_PROVIDER_URL || '').trim();

  const headerOtpKey = String(req?.headers?.['x-otp-api-key'] || '').trim();
  const headerBarcodeKey = String(req?.headers?.['x-barcode-api-key'] || '').trim();

  const otpApiKey = headerOtpKey || SERVER_RUNTIME_KEYS.otpApiKey || envOtpKey;
  const otpWebhookUrl = SERVER_RUNTIME_KEYS.otpWebhookUrl || envOtpUrl;
  const barcodeApiKey = headerBarcodeKey || SERVER_RUNTIME_KEYS.barcodeApiKey || envBarcodeKey;
  const barcodeLookupUrl = SERVER_RUNTIME_KEYS.barcodeLookupUrl || envBarcodeUrl;

  return {
    otpApiKey,
    otpWebhookUrl,
    barcodeApiKey,
    barcodeLookupUrl,
    otpConfigured: Boolean(otpApiKey),
    barcodeConfigured: Boolean(barcodeApiKey),
    otpMode: otpApiKey && otpWebhookUrl ? 'LIVE_EXTERNAL_OTP_API' : otpApiKey ? 'REALTIME_KEY_SECURED_GATEWAY' : 'SIMULATED_DEMO_GATEWAY',
    barcodeMode: barcodeApiKey && barcodeLookupUrl ? 'LIVE_EXTERNAL_BARCODE_API' : barcodeApiKey ? 'REALTIME_KEY_SECURED_SCANNER' : 'AUTHORITATIVE_LOCAL_LEDGER',
  };
}

export function registerCustomerVerifyRoutes(
  app,
  {
    getOrders,
    getShipments,
    getInventory,
    addActivity,
    addNotification,
    saveMainDb,
    broadcastEvent,
  }
) {
  // 1. Read API Key Readiness & Customer Verification Status (NEVER exposes raw API keys)
  app.get('/api/customer/verify/status', (req, res) => {
    const cfg = resolveApiKeyConfig(req);
    const sanitizedOtps = {};
    for (const [orderId, rec] of Object.entries(CUSTOMER_VERIFY_DB.activeOtps || {})) {
      sanitizedOtps[orderId] = {
        orderId: rec.orderId,
        trackingId: rec.trackingId,
        contact: rec.contact,
        verified: Boolean(rec.verified),
        verifiedAt: rec.verifiedAt || null,
        expiresAt: rec.expiresAt,
        attemptsRemaining: Math.max(0, 3 - Number(rec.attempts || 0)),
        mode: rec.mode,
        // Only expose demo code when explicitly running in local simulated gateway
        demoOtpPreview: !rec.verified && rec.mode === 'SIMULATED_DEMO_GATEWAY' ? rec.code : undefined,
      };
    }

    res.json({
      apiConfig: {
        otpConfigured: cfg.otpConfigured,
        otpMode: cfg.otpMode,
        otpKeyMasked: maskSecret(cfg.otpApiKey),
        otpWebhookConfigured: Boolean(cfg.otpWebhookUrl),
        barcodeConfigured: cfg.barcodeConfigured,
        barcodeMode: cfg.barcodeMode,
        barcodeKeyMasked: maskSecret(cfg.barcodeApiKey),
        barcodeWebhookConfigured: Boolean(cfg.barcodeLookupUrl),
      },
      activeOtps: sanitizedOtps,
      otpAuditLogs: CUSTOMER_VERIFY_DB.otpAuditLogs.slice(0, 15),
      barcodeScanHistory: CUSTOMER_VERIFY_DB.barcodeScanHistory.slice(0, 20),
    });
  });

  // 2. Configure / Test Real-Time Customer API Keys in Server Memory (Masked back to client)
  app.post('/api/customer/verify/api-keys', (req, res) => {
    const {
      otpApiKey,
      otpWebhookUrl,
      barcodeApiKey,
      barcodeLookupUrl,
      clear = false,
    } = req.body || {};

    if (clear) {
      SERVER_RUNTIME_KEYS.otpApiKey = '';
      SERVER_RUNTIME_KEYS.otpWebhookUrl = '';
      SERVER_RUNTIME_KEYS.barcodeApiKey = '';
      SERVER_RUNTIME_KEYS.barcodeLookupUrl = '';
    } else {
      if (typeof otpApiKey === 'string' && otpApiKey.trim()) SERVER_RUNTIME_KEYS.otpApiKey = otpApiKey.trim();
      if (typeof otpWebhookUrl === 'string') SERVER_RUNTIME_KEYS.otpWebhookUrl = otpWebhookUrl.trim();
      if (typeof barcodeApiKey === 'string' && barcodeApiKey.trim()) SERVER_RUNTIME_KEYS.barcodeApiKey = barcodeApiKey.trim();
      if (typeof barcodeLookupUrl === 'string') SERVER_RUNTIME_KEYS.barcodeLookupUrl = barcodeLookupUrl.trim();
    }

    const cfg = resolveApiKeyConfig(req);
    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Customer Portal Security',
      action: 'Updated Real-Time OTP / Barcode API Configuration',
      details: `OTP Mode: ${cfg.otpMode} • Barcode Mode: ${cfg.barcodeMode} (Keys kept strictly server-side).`,
      timestamp: 'Just now',
      type: 'customer',
    });

    res.json({
      success: true,
      message: clear ? 'Runtime API keys cleared; reverted to environment/default mode.' : 'Real-time API keys stored securely in server memory.',
      apiConfig: {
        otpConfigured: cfg.otpConfigured,
        otpMode: cfg.otpMode,
        otpKeyMasked: maskSecret(cfg.otpApiKey),
        barcodeConfigured: cfg.barcodeConfigured,
        barcodeMode: cfg.barcodeMode,
        barcodeKeyMasked: maskSecret(cfg.barcodeApiKey),
      },
    });
  });

  // 3. Generate & Dispatch Customer Handover OTP
  app.post('/api/customer/otp/generate', async (req, res) => {
    const { orderId = '#ORD-7842', phone = '+91 99123 55678', email = 'praveen@email.com', channel = 'SMS' } = req.body || {};
    const cfg = resolveApiKeyConfig(req);
    const cleanOrderId = String(orderId).trim();

    const orders = getOrders ? getOrders() : [];
    const matchedOrder = orders.find((o) => o.id === cleanOrderId) || orders[0];
    const trackingId = matchedOrder?.trackingId || 'TRK-4587';

    const existing = CUSTOMER_VERIFY_DB.activeOtps[cleanOrderId];
    if (existing && !existing.verified && Date.now() - Date.parse(existing.createdAt) < 10000) {
      return res.status(429).json({
        error: 'Please wait a few seconds before requesting a new OTP code.',
        retryAfterSec: 10,
      });
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    let externalDispatchStatus = 'SIMULATED_LOCAL_DISPATCH';
    if (cfg.otpApiKey && cfg.otpWebhookUrl) {
      try {
        const resp = await fetch(cfg.otpWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': cfg.otpApiKey,
            Authorization: `Bearer ${cfg.otpApiKey}`,
          },
          body: JSON.stringify({
            orderId: cleanOrderId,
            trackingId,
            recipientPhone: phone,
            recipientEmail: email,
            channel,
            otpCode,
            message: `Distributive Covering Delivery Handover OTP for ${cleanOrderId}: ${otpCode} (Valid 5 mins).`,
          }),
        });
        externalDispatchStatus = resp.ok ? 'EXTERNAL_WEBHOOK_DELIVERED' : `EXTERNAL_HTTP_${resp.status}`;
      } catch {
        externalDispatchStatus = 'EXTERNAL_WEBHOOK_FALLBACK';
      }
    }

    const otpRecord = {
      code: otpCode,
      orderId: cleanOrderId,
      trackingId,
      contact: channel === 'EMAIL' ? email : phone,
      channel,
      createdAt: nowIso,
      expiresAt,
      attempts: 0,
      verified: false,
      mode: cfg.otpMode,
      externalDispatchStatus,
    };
    CUSTOMER_VERIFY_DB.activeOtps[cleanOrderId] = otpRecord;
    CUSTOMER_VERIFY_DB.otpAuditLogs.unshift({
      id: `OTP-${Date.now().toString().slice(-5)}`,
      orderId: cleanOrderId,
      trackingId,
      action: 'OTP_GENERATED',
      channel,
      mode: cfg.otpMode,
      status: externalDispatchStatus,
      timestamp: nowIso,
    });
    CUSTOMER_VERIFY_DB.otpAuditLogs = CUSTOMER_VERIFY_DB.otpAuditLogs.slice(0, 30);

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Customer Handover Security',
      action: `Delivery OTP Generated for ${cleanOrderId}`,
      details: `Sent via ${channel} (${cfg.otpMode}) for ${trackingId}. Expires in 5 minutes.`,
      timestamp: 'Just now',
      type: 'customer',
    });

    saveCustomerVerifyDatabase();
    broadcastEvent?.('CUSTOMER_OTP_SENT', {
      orderId: cleanOrderId,
      trackingId,
      mode: cfg.otpMode,
      expiresAt,
    });

    res.json({
      success: true,
      orderId: cleanOrderId,
      trackingId,
      mode: cfg.otpMode,
      externalDispatchStatus,
      expiresInSec: 300,
      expiresAt,
      // Returned in demo/local testing mode when no external live SMS webhook delivers it to a real phone
      demoOtpPreview: externalDispatchStatus === 'EXTERNAL_WEBHOOK_DELIVERED' ? undefined : otpCode,
      message:
        externalDispatchStatus === 'EXTERNAL_WEBHOOK_DELIVERED'
          ? `Live 6-digit OTP transmitted via configured external API to ${otpRecord.contact}.`
          : `6-digit delivery OTP generated (${cfg.otpMode}).`,
    });
  });

  // 4. Verify Delivery Handover OTP & Sync Completed Delivery Across All Portals
  app.post('/api/customer/otp/verify', (req, res) => {
    const { orderId = '#ORD-7842', code = '' } = req.body || {};
    const cleanOrderId = String(orderId).trim();
    const submitted = String(code).trim();
    const rec = CUSTOMER_VERIFY_DB.activeOtps[cleanOrderId];

    if (!rec) {
      return res.status(404).json({ error: `No active delivery OTP found for ${cleanOrderId}. Generate a new OTP first.` });
    }
    if (rec.verified) {
      return res.json({
        success: true,
        alreadyVerified: true,
        message: `Delivery handover for ${cleanOrderId} is already OTP-verified.`,
        orderId: cleanOrderId,
      });
    }
    if (Date.now() > Date.parse(rec.expiresAt)) {
      return res.status(400).json({ error: 'OTP expired (5-minute window elapsed). Please request a new OTP.' });
    }
    if (rec.attempts >= 3) {
      return res.status(429).json({ error: 'Maximum OTP attempts exceeded. Generate a fresh OTP code.' });
    }

    if (submitted !== rec.code) {
      rec.attempts += 1;
      saveCustomerVerifyDatabase();
      return res.status(400).json({
        error: `Invalid OTP code. ${Math.max(0, 3 - rec.attempts)} attempt(s) remaining.`,
        attemptsRemaining: Math.max(0, 3 - rec.attempts),
      });
    }

    const nowIso = new Date().toISOString();
    rec.verified = true;
    rec.verifiedAt = nowIso;

    const orders = getOrders ? getOrders() : [];
    const shipments = getShipments ? getShipments() : [];
    const ord = orders.find((o) => o.id === cleanOrderId);
    if (ord) {
      ord.status = 'Delivered (OTP Verified)';
      ord.otpVerified = true;
      ord.otpVerifiedAt = nowIso;
    }
    const shp = shipments.find((s) => s.id === rec.trackingId);
    if (shp) {
      shp.status = 'Delivered';
      shp.routeProgress = 100;
      shp.lastUpdate = `Customer OTP Verified • ${new Date().toLocaleTimeString('en-US', { hour12: false })}`;
    }

    CUSTOMER_VERIFY_DB.otpAuditLogs.unshift({
      id: `OTP-${Date.now().toString().slice(-5)}`,
      orderId: cleanOrderId,
      trackingId: rec.trackingId,
      action: 'OTP_VERIFIED_DELIVERY_CONFIRMED',
      channel: rec.channel,
      mode: rec.mode,
      status: 'VERIFIED',
      timestamp: nowIso,
    });

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Customer Handover Verification',
      action: `OTP Verified Delivery Confirmed: ${cleanOrderId}`,
      details: `Customer verified 6-digit handover OTP for ${rec.trackingId}. Shared Order & Shipment marked Delivered.`,
      timestamp: 'Just now',
      type: 'customer',
    });

    addNotification?.({
      title: `Customer Delivery OTP Verified (${cleanOrderId})`,
      message: `Handover completed cleanly for ${rec.trackingId}. Admin & Worker ledgers synced.`,
      type: 'success',
      channel: 'Customer Portal OTP',
      recipient: 'Admin, Worker & Customer',
    });

    saveMainDb?.();
    saveCustomerVerifyDatabase();
    broadcastEvent?.('CUSTOMER_OTP_VERIFIED', {
      orderId: cleanOrderId,
      trackingId: rec.trackingId,
      verifiedAt: nowIso,
    });

    res.json({
      success: true,
      verified: true,
      orderId: cleanOrderId,
      trackingId: rec.trackingId,
      verifiedAt: nowIso,
      message: `OTP verified! Delivery handover confirmed for ${cleanOrderId} and synced to Admin & Worker portals.`,
    });
  });

  // 5. Customer Package Barcode / QR Scan Verification (Camera, Image, or Manual + Optional External API)
  app.post('/api/customer/barcode/verify', async (req, res) => {
    const { barcode = '', orderId = '', scanMode = 'MANUAL_ENTRY' } = req.body || {};
    const trimmed = String(barcode).trim();
    if (!trimmed) {
      return res.status(400).json({ error: 'Barcode / QR string is required.' });
    }

    const cfg = resolveApiKeyConfig(req);
    const clean = trimmed.toLowerCase();
    const orders = getOrders ? getOrders() : [];
    const shipments = getShipments ? getShipments() : [];
    const inventory = getInventory ? getInventory() : [];

    const matchedOrder = orders.find(
      (o) =>
        String(o.id || '').toLowerCase() === clean ||
        String(o.sku || '').toLowerCase() === clean ||
        String(o.trackingId || '').toLowerCase() === clean ||
        (orderId && String(o.id || '').toLowerCase() === String(orderId).toLowerCase() && String(o.sku || '').toLowerCase() === clean)
    );
    const matchedShipment = shipments.find(
      (s) =>
        String(s.id || '').toLowerCase() === clean ||
        String(s.trackingNumber || '').toLowerCase() === clean
    );
    const matchedSku = inventory.find((i) => String(i.sku || '').toLowerCase() === clean);

    // Optional external Barcode Lookup API call using server-side key
    let externalMatch = null;
    if (cfg.barcodeApiKey && cfg.barcodeLookupUrl) {
      try {
        const resp = await fetch(cfg.barcodeLookupUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': cfg.barcodeApiKey,
            Authorization: `Bearer ${cfg.barcodeApiKey}`,
          },
          body: JSON.stringify({ barcode: trimmed, orderId }),
        });
        if (resp.ok) {
          externalMatch = await resp.json().catch(() => null);
        }
      } catch {
        // External API unreachable — fall back cleanly to authoritative order/inventory check
      }
    }

    const isAuthentic = Boolean(matchedOrder || matchedShipment || matchedSku || externalMatch?.valid);
    const nowIso = new Date().toISOString();

    if (matchedOrder) {
      matchedOrder.barcodeVerified = true;
      matchedOrder.barcodeVerifiedAt = nowIso;
    }

    const scanRecord = {
      id: `CSCN-${Date.now().toString().slice(-5)}`,
      barcode: trimmed,
      scanMode,
      status: isAuthentic ? 'VERIFIED_AUTHENTIC_SEAL' : 'UNRECOGNIZED_BARCODE',
      matchedOrderId: matchedOrder?.id || orderId || null,
      matchedSku: matchedSku?.sku || matchedOrder?.sku || null,
      matchedProduct:
        externalMatch?.productName ||
        matchedOrder?.product ||
        matchedSku?.name ||
        matchedShipment?.productName ||
        'Unknown Item',
      matchedTrackingId: matchedShipment?.id || matchedOrder?.trackingId || null,
      verificationSource: externalMatch
        ? 'EXTERNAL_BARCODE_API'
        : isAuthentic
        ? cfg.barcodeMode
        : 'NO_LEDGER_MATCH',
      verifiedAt: nowIso,
    };

    CUSTOMER_VERIFY_DB.barcodeScanHistory.unshift(scanRecord);
    CUSTOMER_VERIFY_DB.barcodeScanHistory = CUSTOMER_VERIFY_DB.barcodeScanHistory.slice(0, 30);

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Customer Barcode Scanner',
      action: `Customer Package Scan: ${trimmed} -> ${scanRecord.status}`,
      details: `${scanRecord.matchedProduct} (${scanMode}) • Source: ${scanRecord.verificationSource}.`,
      timestamp: 'Just now',
      type: 'customer',
    });

    if (isAuthentic) {
      addNotification?.({
        title: `Customer Verified Package Seal (${trimmed})`,
        message: `${scanRecord.matchedProduct} authenticated via ${scanMode}.`,
        type: 'success',
        channel: 'Customer Barcode Verify',
        recipient: 'Admin, Worker & Customer',
      });
    }

    saveMainDb?.();
    saveCustomerVerifyDatabase();
    broadcastEvent?.('CUSTOMER_BARCODE_VERIFIED', { scan: scanRecord });

    res.json({
      success: true,
      authentic: isAuthentic,
      scan: scanRecord,
      message: isAuthentic
        ? `Authentic seal verified: ${scanRecord.matchedProduct} (${trimmed}).`
        : `No matching shipment, order, or SKU record found for "${trimmed}".`,
    });
  });
}
