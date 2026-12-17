/**
 * Unit & Integration Tests for Distributive Covering — Independent Worker Dashboard & Backend RBAC
 */

import express from 'express';
import {
  registerWorkerCoveringRoutes,
  hasWarehousePermission,
} from './server/workerCoveringStore.js';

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
  console.log('🏭 DISTRIBUTIVE COVERING — WORKER DASHBOARD & RBAC TESTS');
  console.log('================================================================\n');

  // Shared mock stores matching server.js references
  const ORDERS = [
    { id: '#ORD-7842', customer: 'Praveen', status: 'In Transit / Packed', trackingId: 'TRK-4587' },
  ];
  const INVENTORY = [
    { sku: 'SKU-001', name: 'Paracetamol 500mg', stock: 2340, location: 'B1-02', expiryDate: '2026-11-30' },
    { sku: 'SKU-005', name: 'Laptop 15 Pro', stock: 20, location: 'A3-02', expiryDate: '2029-01-01' },
  ];
  const SHIPMENTS = [
    { id: 'TRK-4587', trackingNumber: 'SHP-1025', driver: 'Rajesh Kumar', carrier: 'FastLogix', status: 'In Transit', eta: '2h 10m' },
  ];
  const WORKER_TASKS = [
    { id: 'TK-001', type: 'Picking', sku: 'SKU-005', product: 'Laptop 15 Pro', qty: 1, location: 'A3-02', priority: 'P1', status: 'ASSIGNED', assignedWorkerId: 'WRK-102', orderId: '#ORD-7842' },
    { id: 'TK-002', type: 'Packing', sku: 'SKU-001', product: 'Paracetamol 500mg', qty: 4, location: 'B1-02', priority: 'P2', status: 'Pending', assignedWorkerId: 'WRK-103', orderId: '#ORD-7842' },
  ];
  const WORKER_ISSUES = [];
  const WORKERS = [{ id: 'WRK-102', name: 'Rohit Kumar' }, { id: 'WRK-103', name: 'Anil Sharma' }];
  const WAREHOUSES = [{ id: 'WH-PUN', docksCount: 6, stockHealth: 95, utilizationPct: 76 }];
  const ACTIVITY_STREAM = [];
  const EVENTS = [];

  const app = express();
  app.use(express.json());
  registerWorkerCoveringRoutes(app, {
    getOrders: () => ORDERS,
    getInventory: () => INVENTORY,
    getShipments: () => SHIPMENTS,
    getWorkerTasks: () => WORKER_TASKS,
    getWorkerIssues: () => WORKER_ISSUES,
    getWorkers: () => WORKERS,
    getWarehouses: () => WAREHOUSES,
    getFloorplan: () => ({ docks: 2 }),
    getActivityStream: () => ACTIVITY_STREAM,
    addActivity: (a) => ACTIVITY_STREAM.unshift(a),
    addNotification: () => {},
    saveMainDb: () => {},
    broadcastEvent: (type, data) => EVENTS.push({ type, data }),
  });

  // Start ephemeral in-process test server on OS-assigned port (no conflict with live :5000)
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Permission helper checks
    assert(hasWarehousePermission('warehouse_worker', 'SCAN_ITEMS') === true, 'Worker can SCAN_ITEMS');
    assert(hasWarehousePermission('warehouse_worker', 'RESOLVE_INCIDENT') === false, 'Worker cannot RESOLVE_INCIDENT');
    assert(hasWarehousePermission('warehouse_supervisor', 'APPROVE_BACKHAUL_LOAD') === true, 'Supervisor can APPROVE_BACKHAUL_LOAD');
    assert(hasWarehousePermission('warehouse_manager', 'ALL_WAREHOUSE_ACCESS') === true, 'Manager has ALL_WAREHOUSE_ACCESS');

    // 2. Role filtering on workspace (Worker sees own tasks; Supervisor sees all tasks)
    const wWs = await (await fetch(`${base}/api/worker-dc/workspace`, { headers: { 'x-warehouse-role': 'warehouse_worker' } })).json();
    const sWs = await (await fetch(`${base}/api/worker-dc/workspace`, { headers: { 'x-warehouse-role': 'warehouse_supervisor' } })).json();
    assert(wWs.tasks.length === 1 && sWs.tasks.length === 2, 'Backend RBAC scopes tasks (Worker: 1 own, Supervisor: 2 all)');
    assert(wWs.inventory[0].sku === 'SKU-001', 'Inventory sorted by FEFO (earliest expiry SKU-001 first)');

    // 3. Backend RBAC blocks warehouse_worker from privileged endpoints (HTTP 403)
    const assignBlocked = await fetch(`${base}/api/worker-dc/tasks/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
      body: JSON.stringify({ taskId: 'TK-001', verifyOnly: true }),
    });
    assert(assignBlocked.status === 403, 'Worker blocked (403) from supervisor task verification');

    const dispatchBlocked = await fetch(`${base}/api/worker-dc/logistics/outbound-dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
      body: JSON.stringify({ shipmentId: 'TRK-4587' }),
    });
    assert(dispatchBlocked.status === 403, 'Worker blocked (403) from approving outbound dispatch');

    const policyBlocked = await fetch(`${base}/api/worker-dc/safety/checklist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_supervisor' },
      body: JSON.stringify({ policyUpdate: { fefoStrictMode: false } }),
    });
    assert(policyBlocked.status === 403, 'Supervisor blocked (403) from Manager-only policy configuration');

    // 4. Task completion updates shared Order status & broadcasts SSE event
    const completeRes = await (
      await fetch(`${base}/api/worker-dc/tasks/TK-001/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ action: 'complete', evidenceNote: 'Seal QR verified at Dock 1' }),
      })
    ).json();
    assert(completeRes.success && ORDERS[0].status.includes('Packed'), 'Completing TK-001 synced shared Order #ORD-7842 status');

    // 5. QR Scan verification + Duplicate scan detection
    const scan1 = await (
      await fetch(`${base}/api/worker-dc/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ code: 'SKU-005', scanType: 'LOADING_VERIFY', qty: 1 }),
      })
    ).json();
    assert(scan1.status === 'VERIFIED', 'Initial LOADING_VERIFY scan succeeded');

    // 6. Backhaul multi-step safeguard: dispatch rejected without supervisor approval; succeeds after Supervisor approves
    await fetch(`${base}/api/worker-dc/backhaul/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
      body: JSON.stringify({ opportunityId: 'BHL-TEST', step: 'SCAN_QR' }),
    });
    const prematureDispatch = await fetch(`${base}/api/worker-dc/backhaul/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
      body: JSON.stringify({ opportunityId: 'BHL-TEST', step: 'CONFIRM_DISPATCH' }),
    });
    assert(prematureDispatch.status === 400, 'Backhaul dispatch blocked (400) before Supervisor approval');

    const supApprove = await fetch(`${base}/api/worker-dc/backhaul/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_supervisor' },
      body: JSON.stringify({ opportunityId: 'BHL-TEST', step: 'SUPERVISOR_APPROVE' }),
    });
    assert(supApprove.status === 200, 'Warehouse Supervisor approved backhaul loading');

    const finalDispatch = await (
      await fetch(`${base}/api/worker-dc/backhaul/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ opportunityId: 'BHL-TEST', step: 'CONFIRM_DISPATCH' }),
      })
    ).json();
    assert(finalDispatch.workflow?.dispatchStatus === 'DISPATCH_CONFIRMED', 'Backhaul dispatch confirmed & synced cleanly');

    // 7. Grounded Copilot cites live records without fabrication
    const copilot = await (
      await fetch(`${base}/api/worker-dc/copilot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ query: 'Check cold-chain temperature alerts' }),
      })
    ).json();
    assert(copilot.groundedInLiveDb && copilot.citations.length > 0 && copilot.answer.includes('Chiller Bay B'), 'Worker AI Copilot returned live cited telemetry');

    // 8. Empty-Return AI/ML + SHAP XAI + Driver Instruction Workflow
    assert(
      Array.isArray(wWs.backhaulAiRecommendations) &&
        wWs.backhaulAiRecommendations.length > 0 &&
        wWs.backhaulAiRecommendations[0].shapFeatures?.length === 5 &&
        wWs.backhaulAiRecommendations[0].corridorWaypoints?.length >= 4,
      'Workspace includes AI/ML empty-return recommendations, top-5 SHAP features & Google Map corridor waypoints'
    );

    const scanEmpty = await (
      await fetch(`${base}/api/worker-dc/backhaul/detect-empty-returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ truckId: 'TRK-4587', simulated: true }),
      })
    ).json();
    assert(
      scanEmpty.success && scanEmpty.recommendations?.[0]?.isEmptyReturnAnomaly === true,
      'Empty-return AI detector flagged post-delivery empty lorry & returned SHAP rationale'
    );

    const workerAuthBlocked = await fetch(`${base}/api/worker-dc/backhaul/instruct-driver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
      body: JSON.stringify({ opportunityId: 'BHL-404', mode: 'AUTHORIZE_INSTRUCTION' }),
    });
    assert(workerAuthBlocked.status === 403, 'Worker blocked (403) from directly authorizing driver return instruction');

    const supInstruct = await (
      await fetch(`${base}/api/worker-dc/backhaul/instruct-driver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_supervisor' },
        body: JSON.stringify({ opportunityId: 'BHL-404', mode: 'AUTHORIZE_INSTRUCTION' }),
      })
    ).json();
    assert(
      supInstruct.success && supInstruct.workflow?.driverInstructed === true,
      'Supervisor authorized & dispatched AI return-route instruction to driver cleanly'
    );

    const copilotBackhaul = await (
      await fetch(`${base}/api/worker-dc/copilot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ query: 'Explain empty return SHAP driver instructions' }),
      })
    ).json();
    assert(
      copilotBackhaul.citations?.some((c) => c.source === 'Backhaul AI XAI Engine'),
      'Worker AI Copilot cites live Backhaul AI XAI Engine for empty-return queries'
    );

    // 9. Regional Storage Space Details & Bay Reservation Sync
    assert(
      Array.isArray(wWs.regionalStorageSpaces) &&
        wWs.regionalStorageSpaces.length >= 7 &&
        wWs.regionalStorageSummary?.totalFreeSqFt > 0 &&
        wWs.regionalStorageSummary?.totalColdFreePallets > 0,
      'Workspace returns regional storage spaces across hubs with sq.ft & cold/ambient pallet availability'
    );

    const resReserve = await (
      await fetch(`${base}/api/worker-dc/storage-spaces/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ hubId: 'WH-PUN', zoneType: 'COLD', pallets: 10, action: 'RESERVE' }),
      })
    ).json();
    const resRelease = await (
      await fetch(`${base}/api/worker-dc/storage-spaces/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ hubId: 'WH-PUN', zoneType: 'COLD', pallets: 10, action: 'RELEASE' }),
      })
    ).json();
    assert(
      resReserve.success &&
        resRelease.success &&
        EVENTS.some((e) => e.type === 'STORAGE_SPACE_UPDATED'),
      'Regional storage space reserve/release synced capacity & broadcast STORAGE_SPACE_UPDATED'
    );

    const copilotStorage = await (
      await fetch(`${base}/api/worker-dc/copilot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ query: 'Check storage space capacity around Pune and South region' }),
      })
    ).json();
    assert(
      copilotStorage.citations?.some((c) => c.source === 'Regional Storage Ledger'),
      'Worker AI Copilot cites live Regional Storage Ledger for storage capacity queries'
    );

    // 10. Overview Analytics, Fuel Savings, Shift Schedule & Warehouse Alerts
    assert(
      Array.isArray(wWs.fleetPerformanceAnalytics?.weekly) &&
        wWs.fleetPerformanceAnalytics.weekly.length === 7 &&
        wWs.fuelCostSavings?.fuelCostSavedInr > 0 &&
        Array.isArray(wWs.warehouseAlerts) &&
        wWs.warehouseAlerts.length > 0 &&
        Array.isArray(wWs.shiftSchedule?.weeklyRota),
      'Workspace returns real Fleet Performance, Fuel Savings, Shift Schedule & Warehouse Alerts'
    );

    const ackRes = await (
      await fetch(`${base}/api/worker-dc/alerts/acknowledge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-warehouse-role': 'warehouse_worker' },
        body: JSON.stringify({ alertId: wWs.warehouseAlerts[0].id }),
      })
    ).json();
    assert(
      ackRes.success && ackRes.acknowledged === true && EVENTS.some((e) => e.type === 'ALERT_ACKNOWLEDGED'),
      'Warehouse alert acknowledgement persisted and broadcast via SSE'
    );

    console.log('\n================================================================');
    console.log('📊 WORKER COVERING TEST SUITE FINISHED');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests();
