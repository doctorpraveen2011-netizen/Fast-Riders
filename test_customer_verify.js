/**
 * Unit & Integration Tests for Customer Delivery OTP, Barcode Scan & Server API Key Safety
 */

import express from 'express';
import { registerCustomerVerifyRoutes } from './server/customerVerifyStore.js';

function assert(cond, msg) {
  if (!cond) {
    console.error(`  ✗ [FAIL] ${msg}`);
    process.exitCode = 1;
  } else {
    console.log(`  ✓ [PASS] ${msg}`);
  }
}

async function runTests() {
  console.log('\n================================================================');
  console.log('🔐 CUSTOMER DELIVERY OTP & BARCODE SCAN VERIFICATION TESTS');
  console.log('================================================================\n');

  const ORDERS = [
    { id: '#ORD-TEST', customer: 'Praveen', product: 'Laptop 15" Pro', sku: 'SKU-005', trackingId: 'TRK-4587', status: 'In Transit' },
  ];
  const SHIPMENTS = [
    { id: 'TRK-4587', trackingNumber: 'SHP-1025', productName: 'Laptop 15" Pro', status: 'In Transit' },
  ];
  const INVENTORY = [
    { sku: 'SKU-005', name: 'Laptop 15" Pro Workstation' },
  ];
  const EVENTS = [];

  const app = express();
  app.use(express.json());
  registerCustomerVerifyRoutes(app, {
    getOrders: () => ORDERS,
    getShipments: () => SHIPMENTS,
    getInventory: () => INVENTORY,
    addActivity: () => {},
    addNotification: () => {},
    saveMainDb: () => {},
    broadcastEvent: (type, data) => EVENTS.push({ type, data }),
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Server API Keys never leaked in plain text
    const saveKeys = await (
      await fetch(`${base}/api/customer/verify/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otpApiKey: 'sk_live_demo_otp_9876',
          barcodeApiKey: 'sk_live_demo_bar_4321',
        }),
      })
    ).json();
    assert(
      saveKeys.success &&
        saveKeys.apiConfig.otpConfigured &&
        !JSON.stringify(saveKeys).includes('sk_live_demo_otp_9876') &&
        saveKeys.apiConfig.otpKeyMasked.endsWith('9876'),
      'Runtime API keys stored server-side and strictly masked in JSON response'
    );

    await fetch(`${base}/api/customer/verify/api-keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: true }),
    });

    // 2. OTP Generate + Wrong Attempt + Valid Verify Sync
    const gen = await (
      await fetch(`${base}/api/customer/otp/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: '#ORD-TEST', phone: '+91 99123 55678', channel: 'SMS' }),
      })
    ).json();
    assert(
      gen.success && /^\d{6}$/.test(gen.demoOtpPreview || '') && gen.expiresInSec === 300,
      'Generated 6-digit OTP with 300s expiry cleanly'
    );

    const wrongVerify = await fetch(`${base}/api/customer/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: '#ORD-TEST', code: '000000' }),
    });
    assert(wrongVerify.status === 400, 'Rejected invalid OTP attempt (400)');

    const okVerify = await (
      await fetch(`${base}/api/customer/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: '#ORD-TEST', code: gen.demoOtpPreview }),
      })
    ).json();
    assert(
      okVerify.success &&
        okVerify.verified &&
        ORDERS[0].status === 'Delivered (OTP Verified)' &&
        SHIPMENTS[0].status === 'Delivered' &&
        EVENTS.some((e) => e.type === 'CUSTOMER_OTP_VERIFIED'),
      'Verified OTP synced shared Order/Shipment to Delivered & broadcast CUSTOMER_OTP_VERIFIED'
    );

    // 3. Customer Package Barcode Verification
    const goodScan = await (
      await fetch(`${base}/api/customer/barcode/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: 'SKU-005', orderId: '#ORD-TEST', scanMode: 'CAMERA_LIVE' }),
      })
    ).json();
    assert(
      goodScan.authentic === true &&
        goodScan.scan?.status === 'VERIFIED_AUTHENTIC_SEAL' &&
        EVENTS.some((e) => e.type === 'CUSTOMER_BARCODE_VERIFIED'),
      'Authenticated valid SKU-005 package barcode & broadcast CUSTOMER_BARCODE_VERIFIED'
    );

    const badScan = await (
      await fetch(`${base}/api/customer/barcode/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: 'FAKE-999999', scanMode: 'MANUAL_ENTRY' }),
      })
    ).json();
    assert(
      badScan.authentic === false && badScan.scan?.status === 'UNRECOGNIZED_BARCODE',
      'Flagged unrecognized package barcode without fabricating match'
    );

    console.log('\n================================================================');
    console.log('📊 CUSTOMER OTP & BARCODE TEST SUITE FINISHED');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests();
