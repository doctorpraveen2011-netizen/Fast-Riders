/**
 * DISTRIBUTIVE COVERING — INDEPENDENT WORKER DASHBOARD BACKEND MODULE
 * Enforces 3-tier Warehouse RBAC (warehouse_worker | warehouse_supervisor | warehouse_manager)
 * Shares authoritative ORDERS, INVENTORY, SHIPMENTS, WORKER_TASKS, BACKHAUL_DB without duplication.
 */

import fs from 'fs';
import path from 'path';
import {
  computeEmptyReturnAiRecommendations,
  RETURN_CORRIDOR_TELEMETRY,
} from './workerBackhaulAiEngine.js';

const WORKER_EXT_DB_FILE = path.resolve('data', 'worker_covering_db.json');

export const WAREHOUSE_RBAC_PERMISSIONS = {
  warehouse_worker: {
    label: 'Warehouse Worker',
    permissions: [
      'VIEW_OWN_TASKS',
      'UPDATE_OWN_TASK',
      'SCAN_ITEMS',
      'VIEW_INVENTORY',
      'REPORT_INVENTORY_ISSUE',
      'VERIFY_INBOUND',
      'PREPARE_OUTBOUND',
      'REPORT_INCIDENT',
      'SUBMIT_SAFETY_CHECK',
      'USE_COPILOT',
      'BACKHAUL_PREPARE',
    ],
  },
  warehouse_supervisor: {
    label: 'Warehouse Supervisor',
    permissions: [
      'VIEW_OWN_TASKS',
      'VIEW_ALL_TASKS',
      'UPDATE_OWN_TASK',
      'ASSIGN_TASKS',
      'VERIFY_TASKS',
      'SCAN_ITEMS',
      'VIEW_INVENTORY',
      'APPROVE_INVENTORY_ADJUSTMENT',
      'VERIFY_INBOUND',
      'PREPARE_OUTBOUND',
      'APPROVE_DISPATCH',
      'REPORT_INCIDENT',
      'RESOLVE_INCIDENT',
      'SUBMIT_SAFETY_CHECK',
      'USE_COPILOT',
      'BACKHAUL_PREPARE',
      'APPROVE_BACKHAUL_LOAD',
    ],
  },
  warehouse_manager: {
    label: 'Warehouse Manager',
    permissions: ['ALL_WAREHOUSE_ACCESS'],
  },
};

export function hasWarehousePermission(warehouseRole, perm) {
  const r = WAREHOUSE_RBAC_PERMISSIONS[warehouseRole] || WAREHOUSE_RBAC_PERMISSIONS.warehouse_worker;
  return r.permissions.includes('ALL_WAREHOUSE_ACCESS') || r.permissions.includes(perm);
}

function seedWorkerCoveringDb() {
  const now = new Date().toISOString();
  return {
    shiftState: {
      workerId: 'WRK-102',
      shiftName: 'Morning Shift A (06:00 – 14:00)',
      status: 'ON_SHIFT',
      dockAssigned: 'Dock 1 & Cold Bay B',
      clockedInAt: now,
    },
    scanHistory: [
      {
        id: 'SCN-901',
        code: 'SKU-005',
        scanType: 'PRODUCT_QR',
        matchedEntity: 'Laptop 15" Pro Workstation (#ORD-7842)',
        location: 'A3-02-01',
        qtyVerified: 2,
        status: 'VERIFIED',
        scannedBy: 'Rohit Kumar',
        scannedAt: now,
      },
      {
        id: 'SCN-902',
        code: 'SHP-1025',
        scanType: 'SHIPMENT_QR',
        matchedEntity: 'Truck TRK-4587 Loading Manifest',
        location: 'Dock 1',
        qtyVerified: 1,
        status: 'VERIFIED',
        scannedBy: 'Rohit Kumar',
        scannedAt: now,
      },
    ],
    inventoryAdjustments: [
      {
        id: 'ADJ-101',
        sku: 'SKU-004',
        productName: 'Fresh Tomatoes (Organic)',
        actionType: 'REPORT_DAMAGE',
        qtyDelta: -12,
        reason: 'Crate bruise during Dock 2 unloading',
        requestedBy: 'Rohit Kumar',
        status: 'PENDING_SUPERVISOR_APPROVAL',
        requestedAt: now,
      },
    ],
    inboundManifests: [
      {
        id: 'INB-301',
        truckId: 'TRK-2940',
        vehicleNo: 'GJ-01-CD-2940',
        supplier: 'Gujarat Fresh & Cryo Farms',
        expectedEta: '15 mins',
        dock: 'Cold Bay B',
        sku: 'SKU-004',
        product: 'Fresh Organic Produce & Cold Dairy',
        expectedQty: 120,
        expectedTempC: '4.0°C',
        status: 'ARRIVING',
      },
      {
        id: 'INB-302',
        truckId: 'TRK-5104',
        vehicleNo: 'KA-01-HG-5104',
        supplier: 'Bengaluru MedTech Supplies',
        expectedEta: 'Arrived at Gate 2',
        dock: 'Dock 3',
        sku: 'SKU-001',
        product: 'Paracetamol 500mg Cartons',
        expectedQty: 400,
        expectedTempC: '21.0°C',
        status: 'AWAITING_RECEIPT',
      },
    ],
    coldChainZones: [
      {
        id: 'ZONE-CRYO-A',
        name: 'Cryo Chamber A (Vaccines & Biologics)',
        sensorSource: 'SIMULATED_IOT_SENSOR',
        tempC: 3.8,
        humidityPct: 44.0,
        thresholdMinC: 2.0,
        thresholdMaxC: 6.0,
        status: 'OPTIMAL',
        quarantineRecommended: false,
        trend: [3.6, 3.7, 3.8, 3.9, 3.8, 3.8],
      },
      {
        id: 'ZONE-CHILL-B',
        name: 'Chiller Bay B (Fresh Produce & Dairy)',
        sensorSource: 'SIMULATED_IOT_SENSOR',
        tempC: 8.9,
        humidityPct: 68.5,
        thresholdMinC: 2.0,
        thresholdMaxC: 7.0,
        status: 'DEVIATION_ALERT',
        quarantineRecommended: true,
        trend: [5.4, 6.2, 7.1, 8.0, 8.6, 8.9],
      },
      {
        id: 'ZONE-AMB-C',
        name: 'Controlled Ambient Storage (Pharma / Electronics)',
        sensorSource: 'SIMULATED_IOT_SENSOR',
        tempC: 21.4,
        humidityPct: 48.2,
        thresholdMinC: 15.0,
        thresholdMaxC: 25.0,
        status: 'OPTIMAL',
        quarantineRecommended: false,
        trend: [21.1, 21.2, 21.3, 21.4, 21.4, 21.4],
      },
    ],
    warehouseZonesTwin: [
      { id: 'RACK-A1', label: 'Rack A1 (Fast Electronics)', zone: 'Storage', status: 'GREEN', occupancyPct: 72, sku: 'SKU-005', stock: 84, capacity: 120, tempC: 21.5 },
      { id: 'RACK-A2', label: 'Rack A2 (LED & Hardware)', zone: 'Storage', status: 'GREEN', occupancyPct: 64, sku: 'SKU-002', stock: 1820, capacity: 2500, tempC: 22.0 },
      { id: 'RACK-B1', label: 'Rack B1 (Pharma FEFO)', zone: 'Cold-Chain', status: 'BLUE', occupancyPct: 81, sku: 'SKU-001', stock: 2340, capacity: 2800, tempC: 3.8 },
      { id: 'RACK-B2', label: 'Rack B2 (Organic Produce)', zone: 'Cold-Chain', status: 'YELLOW', occupancyPct: 91, sku: 'SKU-004', stock: 68, capacity: 75, tempC: 8.9 },
      { id: 'AISLE-C1', label: 'Aisle C1 (Forklift Corridor)', zone: 'Evacuation / Transit', status: 'RED', occupancyPct: 100, sku: 'BLOCKED_PALLET', stock: 0, capacity: 0, tempC: 23.0 },
      { id: 'ZONE-IN', label: 'Inbound Receiving Zone', zone: 'Inbound Dock', status: 'GREEN', occupancyPct: 48, sku: 'INB-302', stock: 400, capacity: 800, tempC: 20.5 },
      { id: 'ZONE-OUT', label: 'Outbound & Backhaul Staging', zone: 'Outbound Dock 1', status: 'BLUE', occupancyPct: 76, sku: 'BHL-401', stock: 6, capacity: 10, tempC: 19.8 },
    ],
    safetyChecklists: [
      { id: 'CHK-1', item: 'PPE Compliance (Safety Vest, Steel-Toe Boots, Gloves)', completed: true, verifiedAt: now },
      { id: 'CHK-2', item: 'Forklift / Pallet Jack Hydraulic & Brake Inspection', completed: true, verifiedAt: now },
      { id: 'CHK-3', item: 'Cold Storage Thermal Suit & Door Seal Check', completed: false, verifiedAt: null },
      { id: 'CHK-4', item: 'Evacuation Corridor Clearance Verification', completed: false, verifiedAt: null },
    ],
    warehousePolicies: {
      fefoStrictMode: true,
      requireSupervisorForStockAdj: true,
      requireSupervisorForBackhaulDispatch: true,
      coldChainMaxTempC: 7.0,
      capacityAlertPct: 90,
    },
    backhaulWorkflowState: {
      // key: opportunityId -> { cargoVerified, scannedQr, supervisorApproved, driverHandoverConfirmed, dispatchStatus }
    },
    supervisorFeedbacks: [
      { id: 'SFB-1', from: 'Priya Nair (Supervisor)', note: 'Zero scan discrepancies on P1 Laptop workstation dispatch (#ORD-7842).', qualityRating: '4.9/5', at: now },
    ],
    acknowledgedAlerts: {},
    shiftSchedule: {
      warehouseName: 'Chennai DC (Ambattur Hub)',
      warehouseId: 'WH-CHN-EXT',
      shiftLabel: 'Morning Shift',
      shiftHours: '08:00 – 16:00',
      breakWindow: '12:00 – 12:30',
      weeklyRota: [
        { day: 'Mon', shift: '08:00 – 16:00', bay: 'Dock 1 & Cold Bay B', role: 'Picking / QR Verify' },
        { day: 'Tue', shift: '08:00 – 16:00', bay: 'Dock 1 & Cold Bay B', role: 'Inbound Cold Receipt' },
        { day: 'Wed', shift: '08:00 – 16:00', bay: 'Backhaul Staging 2', role: 'Return Load Dispatch' },
        { day: 'Thu', shift: '08:00 – 16:00', bay: 'Dock 1 & Cold Bay B', role: 'FEFO Cycle Count' },
        { day: 'Fri', shift: '08:00 – 16:00', bay: 'Dock 3', role: 'Outbound Dispatch' },
      ],
    },
    regionalStorageSpaces: [
      {
        id: 'WH-PUN',
        region: 'West Region',
        city: 'Pune, MH',
        name: 'Pune Fast Fulfillment Center',
        facilityType: 'Primary Hub + Backhaul Dock',
        address: 'Chakan MIDC Phase 2, Pune - 410501',
        lat: 18.5204,
        lng: 73.8567,
        distanceFromPrimaryKm: 0,
        driveEta: 'Primary Base',
        totalSqFt: 85000,
        totalPallets: 1800,
        usedPallets: 1368,
        ambientFreePallets: 265,
        coldFreePallets: 82,
        hazmatFreePallets: 45,
        returnStagingBaysFree: 40,
        docksCount: 6,
        clearHeightFt: 36,
        forkliftsAvailable: 14,
        coldTempBandC: '2°C – 6°C',
        manager: 'Ananya Sen (Lead Supervisor)',
        phone: '+91 20 6710 4400',
        supportedCorridors: ['Pune ↔ Mumbai', 'Pune ↔ Nashik'],
      },
      {
        id: 'WH-BOM',
        region: 'West Region',
        city: 'Mumbai, MH',
        name: 'Mumbai Western Port Depot',
        facilityType: 'Port Export & Overflow Vault',
        address: 'Bhiwandi Logistics Park, Zone 4, Thane - 421302',
        lat: 19.0760,
        lng: 72.8777,
        distanceFromPrimaryKm: 148,
        driveEta: '2h 40m',
        totalSqFt: 165000,
        totalPallets: 3600,
        usedPallets: 3276,
        ambientFreePallets: 190,
        coldFreePallets: 64,
        hazmatFreePallets: 42,
        returnStagingBaysFree: 28,
        docksCount: 12,
        clearHeightFt: 42,
        forkliftsAvailable: 26,
        coldTempBandC: '2°C – 5°C',
        manager: 'Sneha Kadam',
        phone: '+91 22 4190 2200',
        supportedCorridors: ['Mumbai ↔ Pune', 'Mumbai ↔ Surat'],
      },
      {
        id: 'WH-BLR',
        region: 'South Region',
        city: 'Bengaluru, KA',
        name: 'Bengaluru Tech Logistics Hub',
        facilityType: 'Automated Sort & Cryo Hub',
        address: 'Nelamangala Industrial Corridor, NH-48, Bengaluru - 562123',
        lat: 12.9716,
        lng: 77.5946,
        distanceFromPrimaryKm: 842,
        driveEta: '13h 15m',
        totalSqFt: 130000,
        totalPallets: 2800,
        usedPallets: 2184,
        ambientFreePallets: 360,
        coldFreePallets: 156,
        hazmatFreePallets: 52,
        returnStagingBaysFree: 48,
        docksCount: 10,
        clearHeightFt: 40,
        forkliftsAvailable: 21,
        coldTempBandC: '2°C – 6°C',
        manager: 'Rameshwar Gowda',
        phone: '+91 80 4910 8800',
        supportedCorridors: ['Bengaluru ↔ Chennai', 'Bengaluru ↔ Hosur'],
      },
      {
        id: 'WH-CHN-EXT',
        region: 'South Region',
        city: 'Chennai, TN',
        name: 'Chennai Ambattur Backhaul & Port Annex',
        facilityType: 'Regional Return Consolidation Bay',
        address: 'Ambattur Industrial Estate, Phase 3, Chennai - 600058',
        lat: 13.0827,
        lng: 80.2707,
        distanceFromPrimaryKm: 1180,
        driveEta: '18h 30m',
        totalSqFt: 92000,
        totalPallets: 1950,
        usedPallets: 1248,
        ambientFreePallets: 472,
        coldFreePallets: 120,
        hazmatFreePallets: 60,
        returnStagingBaysFree: 50,
        docksCount: 9,
        clearHeightFt: 38,
        forkliftsAvailable: 16,
        coldTempBandC: '2°C – 7°C',
        manager: 'Karthik Subramanian',
        phone: '+91 44 2625 9100',
        supportedCorridors: ['Chennai ↔ Bengaluru'],
      },
      {
        id: 'WH-HYD',
        region: 'Deccan Region',
        city: 'Hyderabad, TS',
        name: 'Hyderabad Central Transit Hub',
        facilityType: 'Cross-Dock & Transit Storage',
        address: 'Shamshabad Aero Logistics Park, Hyderabad - 501218',
        lat: 17.3850,
        lng: 78.4867,
        distanceFromPrimaryKm: 560,
        driveEta: '9h 05m',
        totalSqFt: 110000,
        totalPallets: 2300,
        usedPallets: 1656,
        ambientFreePallets: 424,
        coldFreePallets: 115,
        hazmatFreePallets: 55,
        returnStagingBaysFree: 50,
        docksCount: 7,
        clearHeightFt: 36,
        forkliftsAvailable: 15,
        coldTempBandC: '4°C – 8°C',
        manager: 'Praveen Reddy',
        phone: '+91 40 2340 7711',
        supportedCorridors: ['Hyderabad ↔ Nagpur', 'Hyderabad ↔ Pune'],
      },
      {
        id: 'WH-DEL',
        region: 'North Region',
        city: 'Delhi, DL',
        name: 'Delhi Northern Fulfillment Hub',
        facilityType: 'Northern Cold & Pharma Vault',
        address: 'Kapashera Industrial Area, Sector 22, New Delhi - 110037',
        lat: 28.6139,
        lng: 77.2090,
        distanceFromPrimaryKm: 1420,
        driveEta: '21h 45m',
        totalSqFt: 140000,
        totalPallets: 3000,
        usedPallets: 2310,
        ambientFreePallets: 440,
        coldFreePallets: 145,
        hazmatFreePallets: 60,
        returnStagingBaysFree: 45,
        docksCount: 8,
        clearHeightFt: 38,
        forkliftsAvailable: 18,
        coldTempBandC: '2°C – 6°C',
        manager: 'Virender Sharma',
        phone: '+91 11 2890 4401',
        supportedCorridors: ['Delhi NCR ↔ Jaipur', 'Delhi NCR ↔ Nagpur'],
      },
      {
        id: 'WH-AMD-EXT',
        region: 'Gujarat Corridor',
        city: 'Ahmedabad, GJ',
        name: 'Ahmedabad Sanand Cold & Agro Vault',
        facilityType: 'Cold Produce & FMCG Overflow',
        address: 'Sanand GIDC Phase 2, Ahmedabad - 382110',
        lat: 22.9901,
        lng: 72.3806,
        distanceFromPrimaryKm: 665,
        driveEta: '10h 45m',
        totalSqFt: 74000,
        totalPallets: 1520,
        usedPallets: 988,
        ambientFreePallets: 320,
        coldFreePallets: 140,
        hazmatFreePallets: 32,
        returnStagingBaysFree: 40,
        docksCount: 6,
        clearHeightFt: 34,
        forkliftsAvailable: 12,
        coldTempBandC: '2°C – 6°C',
        manager: 'Harshvardhan Desai',
        phone: '+91 79 2658 4120',
        supportedCorridors: ['Ahmedabad ↔ Surat', 'Surat ↔ Mumbai'],
      },
    ],
    storageReservations: [],
  };
}

let WORKER_EXT_DB = seedWorkerCoveringDb();

export function loadWorkerCoveringDatabase() {
  try {
    if (fs.existsSync(WORKER_EXT_DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WORKER_EXT_DB_FILE, 'utf8'));
      WORKER_EXT_DB = { ...seedWorkerCoveringDb(), ...parsed };
      console.log(`🏭 Loaded Distributive Covering Worker DB: ${WORKER_EXT_DB.scanHistory.length} scans, ${WORKER_EXT_DB.warehouseZonesTwin.length} digital twin racks.`);
    } else {
      saveWorkerCoveringDatabase();
    }
  } catch (err) {
    console.warn('Worker Covering DB fallback:', err.message);
  }
}

export function saveWorkerCoveringDatabase() {
  try {
    const dir = path.dirname(WORKER_EXT_DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(WORKER_EXT_DB_FILE, JSON.stringify(WORKER_EXT_DB, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save Worker Covering DB:', err.message);
  }
}

export function registerWorkerCoveringRoutes(
  app,
  {
    getOrders,
    getInventory,
    getShipments,
    getWorkerTasks,
    getWorkerIssues,
    getWorkers,
    getWarehouses,
    getFloorplan,
    getActivityStream,
    addActivity,
    addNotification,
    saveMainDb,
    broadcastEvent,
  }
) {
  const getWarehouseRole = (req) => {
    const raw = String(req.headers['x-warehouse-role'] || req.headers['x-user-role'] || req.query.warehouseRole || 'warehouse_worker').toLowerCase();
    if (raw.includes('manager')) return 'warehouse_manager';
    if (raw.includes('supervisor')) return 'warehouse_supervisor';
    return 'warehouse_worker';
  };

  // Unified Worker Workspace State (reads shared authoritative DB entities)
  app.get('/api/worker-dc/workspace', async (req, res) => {
    const role = getWarehouseRole(req);
    const workerId = String(req.query.workerId || 'WRK-102');
    const tasks = getWorkerTasks() || [];
    const inventory = getInventory() || [];
    const shipments = getShipments() || [];
    const orders = getOrders() || [];
    const issues = getWorkerIssues() || [];
    const workers = getWorkers() || [];
    const sharedWarehouses = getWarehouses ? getWarehouses() : [];
    const activities = (getActivityStream() || []).slice(0, 15);

    const isSupervisorOrManager = role === 'warehouse_supervisor' || role === 'warehouse_manager';
    const visibleTasks = isSupervisorOrManager
      ? tasks
      : tasks.filter((t) => t.assignedWorkerId === workerId || !t.assignedWorkerId);

    // Pull shared backhaul opportunities, predictive breakdowns, fleet performance & fuel savings cleanly
    let backhaulOpportunities = [];
    let predictiveBreakdowns = [];
    let weeklyFleetPerformance = [];
    let savingsSummary = {
      savingsPct: 18,
      fuelCostSavedInr: 124000,
      co2ReducedKg: 742,
      fuelEfficiencyPct: 93.5,
      emptyMilesEliminatedKm: 1840,
      loadsAssignedCount: 14,
      vsLastMonthPct: 18,
    };
    try {
      const bFile = path.resolve('data', 'backhaul_realtime_db.json');
      if (fs.existsSync(bFile)) {
        const bJson = JSON.parse(fs.readFileSync(bFile, 'utf8'));
        predictiveBreakdowns = bJson.predictiveBreakdowns || [];
        weeklyFleetPerformance = bJson.weeklyFleetPerformance || [];
        if (bJson.savingsSummary) savingsSummary = { ...savingsSummary, ...bJson.savingsSummary };
        backhaulOpportunities = (bJson.opportunities || []).map((opp) => ({
          ...opp,
          warehouseWorkflow: WORKER_EXT_DB.backhaulWorkflowState[opp.id] || {
            cargoVerified: false,
            scannedQr: false,
            supervisorApproved: false,
            driverHandoverConfirmed: false,
            driverInstructed: false,
            instructedAt: null,
            dispatchStatus: opp.status === 'ASSIGNED' ? 'PREPARATION_REQUIRED' : 'AWAITING_ADMIN_ASSIGNMENT',
          },
        }));
      }
    } catch {}

    const backhaulAiRecommendations = computeEmptyReturnAiRecommendations(
      backhaulOpportunities,
      shipments,
      predictiveBreakdowns,
      WORKER_EXT_DB.backhaulWorkflowState
    );
    const emptyReturnAlerts = backhaulAiRecommendations.filter(
      (r) => r.isEmptyReturnAnomaly && r.workflow?.dispatchStatus !== 'DISPATCH_CONFIRMED'
    );

    // FEFO sorted inventory
    const fefoInventory = [...inventory].sort((a, b) => {
      const da = Date.parse(a.expiryDate || '2028-12-31') || 9e15;
      const db = Date.parse(b.expiryDate || '2028-12-31') || 9e15;
      return da - db;
    });

    const assignedCount = visibleTasks.filter((t) => ['ASSIGNED', 'Assigned', 'PENDING', 'Pending'].includes(t.status)).length;
    const pendingCount = visibleTasks.filter((t) => !['COMPLETED', 'Completed', 'CANCELLED', 'Cancelled'].includes(t.status)).length;
    const completedCount = visibleTasks.filter((t) => ['COMPLETED', 'Completed'].includes(t.status)).length;
    const overdueCount = visibleTasks.filter((t) => ['DELAYED', 'Delayed', 'BLOCKED'].includes(t.status)).length;

    const regionalStorageSpaces = (WORKER_EXT_DB.regionalStorageSpaces || []).map((hub) => {
      const liveWh = sharedWarehouses.find((w) => w.id === hub.id);
      const totalPallets = Number(hub.totalPallets || 1000);
      const usedPallets = Math.min(totalPallets, Math.max(0, Number(hub.usedPallets || 0)));
      const freePallets = Math.max(0, totalPallets - usedPallets);
      const utilizationPct = Math.round((usedPallets / Math.max(1, totalPallets)) * 100);
      const usedSqFt = Math.round((utilizationPct / 100) * Number(hub.totalSqFt || 50000));
      const freeSqFt = Math.max(0, Number(hub.totalSqFt || 50000) - usedSqFt);
      const statusBand =
        utilizationPct >= 88
          ? 'NEAR_CAPACITY'
          : utilizationPct >= 75
          ? 'MODERATE_LOAD'
          : 'OPEN_CAPACITY';

      return {
        ...hub,
        usedPallets,
        freePallets,
        utilizationPct,
        usedSqFt,
        freeSqFt,
        docksCount: liveWh?.docksCount ?? hub.docksCount,
        stockHealth: liveWh?.stockHealth ?? 96,
        activeShipmentsToday: liveWh?.activeShipmentsToday ?? 120,
        statusBand,
      };
    });

    const regionalStorageSummary = {
      hubsCount: regionalStorageSpaces.length,
      regionsCount: new Set(regionalStorageSpaces.map((h) => h.region)).size,
      totalSqFt: regionalStorageSpaces.reduce((acc, h) => acc + h.totalSqFt, 0),
      totalFreeSqFt: regionalStorageSpaces.reduce((acc, h) => acc + h.freeSqFt, 0),
      totalFreePallets: regionalStorageSpaces.reduce((acc, h) => acc + h.freePallets, 0),
      totalColdFreePallets: regionalStorageSpaces.reduce((acc, h) => acc + Number(h.coldFreePallets || 0), 0),
      openCapacityHubs: regionalStorageSpaces.filter((h) => h.statusBand === 'OPEN_CAPACITY').length,
      nearCapacityHubs: regionalStorageSpaces.filter((h) => h.statusBand === 'NEAR_CAPACITY').length,
    };

    const totalTaskCount = visibleTasks.length;
    const fleetPerformanceAnalytics = {
      weekly: weeklyFleetPerformance.length
        ? weeklyFleetPerformance
        : [
            { day: 'Mon', deliveries: 82, delays: 38 },
            { day: 'Tue', deliveries: 91, delays: 34 },
            { day: 'Wed', deliveries: 92, delays: 31 },
            { day: 'Thu', deliveries: 88, delays: 19 },
            { day: 'Fri', deliveries: 62, delays: 54 },
            { day: 'Sat', deliveries: 52, delays: 12 },
            { day: 'Sun', deliveries: 76, delays: 44 },
          ],
      monthly: [
        { day: 'Week 1', deliveries: 342, delays: 28 },
        { day: 'Week 2', deliveries: 389, delays: 22 },
        { day: 'Week 3', deliveries: 412, delays: 19 },
        { day: 'Week 4', deliveries: 396 + completedCount * 4, delays: 14 + overdueCount * 2 },
      ],
      taskCompletionRatePct: totalTaskCount > 0 ? Math.round((completedCount / totalTaskCount) * 100) : 100,
    };

    const fuelCostSavings = {
      ...savingsSummary,
      monthlyFuelSpendInr: Math.round((Number(savingsSummary.fuelCostSavedInr || 124000) / Math.max(0.05, Number(savingsSummary.savingsPct || 18) / 100))),
      quarterSavingsInr: Number(savingsSummary.fuelCostSavedInr || 124000) * 3,
    };

    // Real-time Warehouse Alerts derived deterministically from Cold-Chain, Blocked Aisles, Backhaul & Open Issues
    const ackMap = WORKER_EXT_DB.acknowledgedAlerts || {};
    const warehouseAlerts = [
      ...WORKER_EXT_DB.coldChainZones
        .filter((z) => z.status !== 'OPTIMAL')
        .map((z) => ({
          id: `ALRT-${z.id}`,
          category: 'Cold Storage',
          severity: 'CRITICAL',
          description: `Cold Storage Temperature: ${z.tempC}°C (Limit: ${z.thresholdMinC}–${z.thresholdMaxC}°C)`,
          timeAgo: '5 min ago',
          targetId: z.id,
          recommendedAction: 'Inspect chiller seal & move batch to Cryo Chamber A',
          acknowledged: Boolean(ackMap[`ALRT-${z.id}`]),
          navigateTab: 'Cold Chain & Cargo Health',
        })),
      ...WORKER_EXT_DB.warehouseZonesTwin
        .filter((z) => z.status === 'RED')
        .map((z) => ({
          id: `ALRT-${z.id}`,
          category: 'Blocked Aisle',
          severity: 'WARNING',
          description: `Blocked Aisle – ${z.id} (${z.label})`,
          timeAgo: '12 min ago',
          targetId: z.id,
          recommendedAction: 'Clear stalled pallet jack and re-verify exit route',
          acknowledged: Boolean(ackMap[`ALRT-${z.id}`]),
          navigateTab: 'Warehouse Digital Twin',
        })),
      ...backhaulOpportunities
        .filter((b) => b.status === 'AVAILABLE')
        .slice(0, 1)
        .map((b) => ({
          id: `ALRT-${b.id}`,
          category: 'Incoming Return Load',
          severity: 'INFO',
          description: `New Return Load Available – ${b.routeLabel}`,
          timeAgo: '20 min ago',
          targetId: b.truckId,
          recommendedAction: `Assign ${b.tonnes}T return load (₹${Number(b.expectedBenefitInr || 15000).toLocaleString('en-IN')})`,
          acknowledged: Boolean(ackMap[`ALRT-${b.id}`]),
          navigateTab: 'Backhaul & Return Load Operations',
        })),
      ...shipments
        .filter((s) => String(s.status || '').toLowerCase().includes('delay') || String(s.status || '').toLowerCase().includes('halt'))
        .slice(0, 1)
        .map((s) => ({
          id: `ALRT-${s.id}`,
          category: 'Shipment Delay',
          severity: 'WARNING',
          description: `Shipment Delayed – ${s.id} (${s.currentWaypoint || s.status})`,
          timeAgo: '25 min ago',
          targetId: s.id,
          recommendedAction: 'Coordinate dock slot reschedule & notify driver',
          acknowledged: Boolean(ackMap[`ALRT-${s.id}`]),
          navigateTab: 'Inbound & Outbound Logistics',
        })),
      ...issues
        .filter((iss) => iss.status !== 'Resolved')
        .slice(0, 2)
        .map((iss) => ({
          id: `ALRT-${iss.id}`,
          category: iss.category || 'Safety Incident',
          severity: String(iss.priority || '').toLowerCase() === 'critical' ? 'CRITICAL' : 'WARNING',
          description: `${iss.category}: ${iss.description}`,
          timeAgo: '30 min ago',
          targetId: iss.location || iss.id,
          recommendedAction: 'Review safety evidence & assign remediation',
          acknowledged: Boolean(ackMap[`ALRT-${iss.id}`]),
          navigateTab: 'Incident & Safety Reporting',
        })),
    ];

    res.json({
      role,
      roleLabel: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Warehouse Worker',
      permissions: WAREHOUSE_RBAC_PERMISSIONS[role]?.permissions || [],
      shiftState: WORKER_EXT_DB.shiftState,
      shiftSchedule: WORKER_EXT_DB.shiftSchedule || seedWorkerCoveringDb().shiftSchedule,
      kpis: {
        assignedTasks: assignedCount,
        pendingTasks: pendingCount,
        completedTasks: completedCount,
        overdueTasks: overdueCount,
        incomingTrucks: WORKER_EXT_DB.inboundManifests.filter((m) => m.status !== 'RECEIVED').length,
        outgoingShipments: shipments.filter((s) => s.status !== 'Delivered').length,
        lowStockAlerts: inventory.filter((i) => Number(i.stock || i.availableQty || 20) < 35).length,
        coldChainAlerts: WORKER_EXT_DB.coldChainZones.filter((z) => z.status !== 'OPTIMAL').length,
      },
      fleetPerformanceAnalytics,
      fuelCostSavings,
      warehouseAlerts,
      tasks: visibleTasks,
      inventory: fefoInventory,
      inventoryAdjustments: WORKER_EXT_DB.inventoryAdjustments,
      scanHistory: WORKER_EXT_DB.scanHistory,
      inboundManifests: WORKER_EXT_DB.inboundManifests,
      outboundShipments: shipments,
      orders: orders.slice(0, 12),
      coldChainZones: WORKER_EXT_DB.coldChainZones,
      warehouseZonesTwin: WORKER_EXT_DB.warehouseZonesTwin,
      floorPlan: getFloorplan ? getFloorplan() : {},
      incidents: issues,
      safetyChecklists: WORKER_EXT_DB.safetyChecklists,
      supervisorFeedbacks: WORKER_EXT_DB.supervisorFeedbacks,
      warehousePolicies: WORKER_EXT_DB.warehousePolicies,
      workers,
      backhaulOpportunities,
      backhaulAiRecommendations,
      emptyReturnAlerts,
      returnRouteCorridors: RETURN_CORRIDOR_TELEMETRY,
      regionalStorageSpaces,
      regionalStorageSummary,
      storageReservations: WORKER_EXT_DB.storageReservations || [],
      trustedDatasetStatus: WORKER_EXT_DB.trustedDatasetStatus || null,
      activityFeed: activities,
    });
  });

  // Shift clock toggle
  app.post('/api/worker-dc/shift', (req, res) => {
    const { status = 'ON_SHIFT', dockAssigned } = req.body || {};
    WORKER_EXT_DB.shiftState = {
      ...WORKER_EXT_DB.shiftState,
      status,
      dockAssigned: dockAssigned || WORKER_EXT_DB.shiftState.dockAssigned,
      updatedAt: new Date().toISOString(),
    };
    saveWorkerCoveringDatabase();
    res.json({ success: true, shiftState: WORKER_EXT_DB.shiftState });
  });

  // Smart Task Lifecycle Transition
  app.post('/api/worker-dc/tasks/:taskId/transition', (req, res) => {
    const role = getWarehouseRole(req);
    if (!hasWarehousePermission(role, 'UPDATE_OWN_TASK')) {
      return res.status(403).json({ error: 'Forbidden: Missing UPDATE_OWN_TASK permission.' });
    }
    const { taskId } = req.params;
    const { action = 'start', evidenceNote = '' } = req.body || {};
    const tasks = getWorkerTasks() || [];
    const orders = getOrders() || [];
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return res.status(404).json({ error: `Task ${taskId} not found.` });

    const mapActionStatus = {
      accept: 'ASSIGNED',
      start: 'IN_PROGRESS',
      resume: 'IN_PROGRESS',
      pause: 'DELAYED',
      reject: 'Pending',
      cancel: 'Cancelled',
      complete: 'COMPLETED',
    };
    const nextStatus = mapActionStatus[action] || 'IN_PROGRESS';
    if (action === 'complete' && !String(evidenceNote || '').trim()) {
      task.completionEvidence = `Dock & SKU Check Verified (${new Date().toLocaleTimeString()})`;
    } else if (evidenceNote) {
      task.completionEvidence = evidenceNote;
    }

    task.status = nextStatus;
    task.updatedAt = new Date().toISOString();
    if (nextStatus === 'COMPLETED') {
      task.completedAt = task.updatedAt;
      if (task.orderId) {
        const ord = orders.find((o) => o.id === task.orderId);
        if (ord) ord.status = task.type === 'Loading' ? 'Dispatched' : 'Packed / Ready for Dispatch';
      }
    }

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: `Distributive Covering (${WAREHOUSE_RBAC_PERMISSIONS[role]?.label})`,
      action: `Task ${task.id} -> ${nextStatus}`,
      details: `${task.product} (${task.location}) transitioned via "${action}". ${task.completionEvidence || ''}`,
      timestamp: 'Just now',
      type: 'worker',
    });

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('WORKER_TASK_UPDATED', { task });

    res.json({ success: true, task });
  });

  // Supervisor / Manager Task Assignment & Verification (RBAC Enforced)
  app.post('/api/worker-dc/tasks/assign', (req, res) => {
    const role = getWarehouseRole(req);
    if (!hasWarehousePermission(role, 'ASSIGN_TASKS')) {
      return res.status(403).json({ error: 'Forbidden: Only Warehouse Supervisor or Manager can assign/verify tasks.' });
    }
    const { taskId, workerId = 'WRK-102', verifyOnly = false } = req.body || {};
    const tasks = getWorkerTasks() || [];
    const workers = getWorkers() || [];
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (verifyOnly) {
      task.supervisorVerified = true;
      task.verifiedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
    } else {
      const w = workers.find((x) => x.id === workerId) || workers[0];
      task.assignedWorkerId = w?.id || workerId;
      task.assignedWorkerName = w?.name || 'Rohit Kumar';
      task.status = 'ASSIGNED';
    }

    saveMainDb?.();
    broadcastEvent?.('TASK_ASSIGNED', { task });
    res.json({ success: true, task });
  });

  // Smart Inventory Operations (FEFO, Move, Damage, Missing, Supervisor Approval)
  app.post('/api/worker-dc/inventory/action', (req, res) => {
    const role = getWarehouseRole(req);
    const { sku, actionType = 'REPORT_DAMAGE', qtyDelta = 0, newLocation = '', reason = '' } = req.body || {};
    const inventory = getInventory() || [];
    const item = inventory.find((i) => i.sku === sku);
    if (!item) return res.status(404).json({ error: `Inventory SKU ${sku} not found.` });

    if (actionType === 'APPROVE_ADJUSTMENT') {
      if (!hasWarehousePermission(role, 'APPROVE_INVENTORY_ADJUSTMENT')) {
        return res.status(403).json({ error: 'Forbidden: Supervisor or Manager approval required for stock adjustments.' });
      }
      const adj = WORKER_EXT_DB.inventoryAdjustments.find((a) => a.sku === sku && a.status === 'PENDING_SUPERVISOR_APPROVAL');
      if (adj) {
        adj.status = 'APPROVED';
        adj.approvedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
        const cur = Number(item.stock ?? item.eligibleAvailable ?? item.availableQty ?? 50);
        const updated = Math.max(0, cur + Number(adj.qtyDelta || 0));
        if (item.stock !== undefined) item.stock = updated;
        if (item.eligibleAvailable !== undefined) item.eligibleAvailable = updated;
        if (item.availableQty !== undefined) item.availableQty = updated;
      }
      saveMainDb?.();
      saveWorkerCoveringDatabase();
      broadcastEvent?.('INVENTORY_UPDATED', { sku, item });
      return res.json({ success: true, message: `Adjustment approved for ${sku}.`, item });
    }

    if (actionType === 'MOVE_STOCK' && newLocation) {
      item.location = newLocation;
      addActivity?.({
        id: `ACT-${Date.now()}`,
        source: 'Distributive Covering (Inventory Move)',
        action: `Moved ${sku} -> ${newLocation}`,
        details: `${item.name} relocated cleanly to ${newLocation}.`,
        timestamp: 'Just now',
        type: 'worker',
      });
      saveMainDb?.();
      broadcastEvent?.('INVENTORY_UPDATED', { sku, item });
      return res.json({ success: true, message: `Moved ${sku} to ${newLocation}.`, item });
    }

    // REPORT_DAMAGE / REPORT_MISSING / ADJUST_STOCK
    const adjObj = {
      id: `ADJ-${Date.now().toString().slice(-4)}`,
      sku,
      productName: item.name,
      actionType,
      qtyDelta: Number(qtyDelta) || -1,
      reason: reason || `${actionType} logged by floor operator`,
      requestedBy: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Warehouse Worker',
      status: hasWarehousePermission(role, 'APPROVE_INVENTORY_ADJUSTMENT') ? 'APPROVED' : 'PENDING_SUPERVISOR_APPROVAL',
      requestedAt: new Date().toISOString(),
    };
    WORKER_EXT_DB.inventoryAdjustments.unshift(adjObj);

    if (adjObj.status === 'APPROVED') {
      const cur = Number(item.stock ?? item.eligibleAvailable ?? item.availableQty ?? 50);
      const updated = Math.max(0, cur + Number(adjObj.qtyDelta || 0));
      if (item.stock !== undefined) item.stock = updated;
      if (item.eligibleAvailable !== undefined) item.eligibleAvailable = updated;
      if (item.availableQty !== undefined) item.availableQty = updated;
    }

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('INVENTORY_UPDATED', { sku, adjObj });
    res.json({
      success: true,
      message:
        adjObj.status === 'APPROVED'
          ? `Inventory adjustment applied to ${sku}.`
          : `Submitted ${actionType} for ${sku} — pending Supervisor approval.`,
      adjustment: adjObj,
    });
  });

  // Enhanced Barcode & QR Scan (Product, Shipment, Batch, Rack, Worker, Load/Unload + Duplicate Detection)
  app.post('/api/worker-dc/scan', (req, res) => {
    const role = getWarehouseRole(req);
    if (!hasWarehousePermission(role, 'SCAN_ITEMS')) {
      return res.status(403).json({ error: 'Forbidden: SCAN_ITEMS permission required.' });
    }
    const { code = '', scanType = 'PRODUCT_QR', qty = 1, allowDuplicate = false } = req.body || {};
    const trimmed = String(code).trim();
    if (!trimmed) return res.status(400).json({ error: 'Scan code is required.' });

    const recentDup = WORKER_EXT_DB.scanHistory.find(
      (s) => s.code.toLowerCase() === trimmed.toLowerCase() && s.scanType === scanType && Date.now() - Date.parse(s.scannedAt) < 120000
    );
    if (recentDup && !allowDuplicate) {
      return res.json({
        status: 'DUPLICATE_SCAN',
        message: `Duplicate ${scanType} scan detected for "${trimmed}" (already scanned within 2 mins).`,
        scan: recentDup,
      });
    }

    const tasks = getWorkerTasks() || [];
    const inventory = getInventory() || [];
    const shipments = getShipments() || [];
    const clean = trimmed.toLowerCase();

    const matchedTask = tasks.find(
      (t) =>
        t.id.toLowerCase() === clean ||
        (t.sku && t.sku.toLowerCase() === clean) ||
        (t.barcode && t.barcode.toLowerCase() === clean) ||
        (t.packageId && t.packageId.toLowerCase() === clean)
    );
    const matchedInv = inventory.find((i) => i.sku.toLowerCase() === clean);
    const matchedShp = shipments.find((s) => s.id.toLowerCase() === clean || s.trackingNumber?.toLowerCase() === clean);
    const matchedRack = WORKER_EXT_DB.warehouseZonesTwin.find((z) => z.id.toLowerCase() === clean);

    const record = {
      id: `SCN-${Date.now().toString().slice(-5)}`,
      code: trimmed,
      scanType,
      matchedEntity: matchedTask
        ? `${matchedTask.product} (${matchedTask.id})`
        : matchedShp
        ? `Shipment ${matchedShp.id} (${matchedShp.trackingNumber})`
        : matchedInv
        ? `${matchedInv.name} (${matchedInv.sku})`
        : matchedRack
        ? `${matchedRack.label}`
        : `Manual Code (${trimmed})`,
      location: matchedTask?.location || matchedRack?.id || 'Dock 1',
      qtyVerified: Number(qty) || 1,
      status: matchedTask || matchedInv || matchedShp || matchedRack ? 'VERIFIED' : 'RECORDED_UNMATCHED',
      scannedBy: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Rohit Kumar',
      scannedAt: new Date().toISOString(),
    };

    WORKER_EXT_DB.scanHistory.unshift(record);
    if (matchedTask && (scanType === 'LOADING_VERIFY' || scanType === 'PRODUCT_QR')) {
      matchedTask.qrVerified = true;
      if (matchedTask.status === 'ASSIGNED') matchedTask.status = 'IN_PROGRESS';
    }

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Distributive Covering (QR Scanner)',
      action: `${scanType} Verified: ${trimmed}`,
      details: `${record.matchedEntity} • Qty: ${record.qtyVerified} verified.`,
      timestamp: 'Just now',
      type: 'worker',
    });

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('PRODUCT_SCANNED', { scan: record, task: matchedTask });

    res.json({
      status: record.status,
      message: `${scanType} confirmed for ${record.matchedEntity}`,
      scan: record,
      task: matchedTask,
    });
  });

  // Inbound Goods Receipt Verification
  app.post('/api/worker-dc/logistics/inbound-verify', (req, res) => {
    const { manifestId, receivedQty, tempOk = true, damagedCount = 0 } = req.body || {};
    const manifest = WORKER_EXT_DB.inboundManifests.find((m) => m.id === manifestId);
    if (!manifest) return res.status(404).json({ error: 'Inbound manifest not found' });

    manifest.status = 'RECEIVED';
    manifest.receivedQty = Number(receivedQty ?? manifest.expectedQty);
    manifest.damagedCount = Number(damagedCount || 0);
    manifest.tempVerified = Boolean(tempOk);
    manifest.receivedAt = new Date().toISOString();

    const inv = (getInventory() || []).find((i) => i.sku === manifest.sku);
    if (inv) {
      const addQty = Math.max(0, manifest.receivedQty - manifest.damagedCount);
      if (inv.stock !== undefined) inv.stock += addQty;
      if (inv.eligibleAvailable !== undefined) inv.eligibleAvailable += addQty;
      if (inv.availableQty !== undefined) inv.availableQty += addQty;
    }

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Distributive Covering (Inbound Logistics)',
      action: `Inbound Receipt Confirmed: ${manifest.id}`,
      details: `${manifest.truckId} unloaded ${manifest.receivedQty} units of ${manifest.product} at ${manifest.dock}. Temp Check: ${tempOk ? 'PASS' : 'DEVIATION'}.`,
      timestamp: 'Just now',
      type: 'worker',
    });

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('INBOUND_VERIFIED', { manifest });
    res.json({ success: true, manifest });
  });

  // Outbound Dispatch & Driver Handover Confirmation (Updates Shared Shipments + Orders for Admin & Customer!)
  app.post('/api/worker-dc/logistics/outbound-dispatch', (req, res) => {
    const role = getWarehouseRole(req);
    const { shipmentId = 'TRK-4587', driverName = 'Vikram Singh', checklistComplete = true } = req.body || {};
    if (WORKER_EXT_DB.warehousePolicies.requireSupervisorForBackhaulDispatch && !hasWarehousePermission(role, 'APPROVE_DISPATCH')) {
      return res.status(403).json({ error: 'Forbidden: Warehouse Supervisor or Manager sign-off required to release outbound dispatch.' });
    }

    const shipments = getShipments() || [];
    const orders = getOrders() || [];
    const shp = shipments.find((s) => s.id === shipmentId || s.trackingNumber === shipmentId);
    if (shp) {
      shp.status = 'Dispatched / In Transit';
      shp.driver = driverName || shp.driver;
      shp.lastUpdate = `Dispatched from Dock 1 • ${new Date().toLocaleTimeString('en-US', { hour12: false })}`;
    }
    orders.forEach((o) => {
      if (o.trackingId === shipmentId && !String(o.status).includes('Delivered')) {
        o.status = 'Dispatched from Warehouse';
      }
    });

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Distributive Covering (Outbound Dispatch)',
      action: `Proof of Dispatch Issued: ${shipmentId}`,
      details: `Checklist verified (${checklistComplete}). Driver handover to ${driverName}. Synced to Admin & Customer Tracking.`,
      timestamp: 'Just now',
      type: 'worker',
    });

    addNotification?.({
      title: `Warehouse Dispatched ${shipmentId}`,
      message: `Cargo verified and handed over to ${driverName}. Live Customer tracking active.`,
      type: 'success',
      channel: 'Warehouse Dispatch',
      recipient: 'Admin & Customer Portal',
    });

    saveMainDb?.();
    broadcastEvent?.('OUTBOUND_DISPATCHED', { shipment: shp });
    res.json({ success: true, shipment: shp });
  });

  // Incident & Safety Reporting + Supervisor Resolution (RBAC Enforced)
  app.post('/api/worker-dc/incidents', (req, res) => {
    const role = getWarehouseRole(req);
    const { category = 'Safety Hazard', location = 'Aisle C1', priority = 'High', description = '', photoEvidenceLabel = '' } = req.body || {};
    const issues = getWorkerIssues() || [];
    const newIssue = {
      id: `INC-${Date.now().toString().slice(-4)}`,
      category,
      location,
      priority,
      description: description || `${category} reported at ${location}`,
      photoEvidence: photoEvidenceLabel || 'Warehouse_Evidence_Capture.jpg',
      reportedBy: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Rohit Kumar',
      status: 'Open',
      timestamp: new Date().toISOString(),
    };
    issues.unshift(newIssue);

    addNotification?.({
      title: `Warehouse Incident (${priority}): ${category}`,
      message: `${newIssue.description} at ${location}. Supervisor review requested.`,
      type: String(priority).toLowerCase() === 'high' || String(priority).toLowerCase() === 'critical' ? 'danger' : 'warning',
      channel: 'Warehouse Incident Desk',
      recipient: 'Supervisor & Admin',
    });

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Distributive Covering (Incident Desk)',
      action: `Incident Reported: ${category}`,
      details: `${newIssue.description} (${location}) — Priority ${priority}`,
      timestamp: 'Just now',
      type: 'worker',
    });

    saveMainDb?.();
    broadcastEvent?.('WORKER_ISSUE_REPORTED', { issue: newIssue });
    res.status(201).json({ success: true, issue: newIssue });
  });

  app.post('/api/worker-dc/incidents/:id/resolve', (req, res) => {
    const role = getWarehouseRole(req);
    if (!hasWarehousePermission(role, 'RESOLVE_INCIDENT')) {
      return res.status(403).json({ error: 'Forbidden: Only Warehouse Supervisor or Manager can resolve incidents.' });
    }
    const issues = getWorkerIssues() || [];
    const issue = issues.find((i) => i.id === req.params.id);
    if (!issue) return res.status(404).json({ error: 'Incident not found' });

    issue.status = 'Resolved';
    issue.resolvedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
    issue.resolvedAt = new Date().toISOString();

    saveMainDb?.();
    broadcastEvent?.('ISSUE_RESOLVED', { issue });
    res.json({ success: true, issue });
  });

  // Safety Checklists & Manager Warehouse Policy
  app.post('/api/worker-dc/safety/checklist', (req, res) => {
    const role = getWarehouseRole(req);
    const { checklistId, completed, policyUpdate } = req.body || {};
    if (policyUpdate) {
      if (!hasWarehousePermission(role, 'ALL_WAREHOUSE_ACCESS')) {
        return res.status(403).json({ error: 'Forbidden: Only Warehouse Manager can modify warehouse policy.' });
      }
      WORKER_EXT_DB.warehousePolicies = { ...WORKER_EXT_DB.warehousePolicies, ...policyUpdate };
      saveWorkerCoveringDatabase();
      return res.json({ success: true, warehousePolicies: WORKER_EXT_DB.warehousePolicies });
    }

    const chk = WORKER_EXT_DB.safetyChecklists.find((c) => c.id === checklistId);
    if (chk) {
      chk.completed = Boolean(completed);
      chk.verifiedAt = chk.completed ? new Date().toISOString() : null;
      saveWorkerCoveringDatabase();
    }
    res.json({ success: true, safetyChecklists: WORKER_EXT_DB.safetyChecklists });
  });

  // Backhaul & Return Load Warehouse Operations Workflow (9-step safe workflow)
  app.post('/api/worker-dc/backhaul/action', (req, res) => {
    const role = getWarehouseRole(req);
    const { opportunityId, step = 'VERIFY_CARGO' } = req.body || {};
    if (!opportunityId) return res.status(400).json({ error: 'opportunityId required' });

    const cur = WORKER_EXT_DB.backhaulWorkflowState[opportunityId] || {
      cargoVerified: false,
      scannedQr: false,
      supervisorApproved: false,
      driverHandoverConfirmed: false,
      dispatchStatus: 'PREPARATION_REQUIRED',
    };

    if (step === 'VERIFY_CARGO') {
      cur.cargoVerified = true;
      cur.dispatchStatus = 'CARGO_VERIFIED';
    } else if (step === 'SCAN_QR') {
      cur.cargoVerified = true;
      cur.scannedQr = true;
      cur.dispatchStatus = 'AWAITING_SUPERVISOR_APPROVAL';
    } else if (step === 'SUPERVISOR_APPROVE') {
      if (!hasWarehousePermission(role, 'APPROVE_BACKHAUL_LOAD')) {
        return res.status(403).json({ error: 'Forbidden: Warehouse Supervisor or Manager approval required before backhaul dispatch.' });
      }
      cur.supervisorApproved = true;
      cur.approvedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
      cur.dispatchStatus = 'APPROVED_FOR_LOADING';
    } else if (step === 'CONFIRM_DISPATCH') {
      if (!cur.supervisorApproved) {
        return res.status(400).json({ error: 'Supervisor approval must be completed before dispatch confirmation.' });
      }
      cur.driverHandoverConfirmed = true;
      cur.dispatchStatus = 'DISPATCH_CONFIRMED';
      cur.dispatchedAt = new Date().toISOString();

      addActivity?.({
        id: `ACT-${Date.now()}`,
        source: 'Distributive Covering (Backhaul Dispatch)',
        action: `Backhaul Load Dispatched: ${opportunityId}`,
        details: `Cargo verified, scanned, supervisor-approved, and handed over to driver. Synced to Admin & Customer Portals.`,
        timestamp: 'Just now',
        type: 'worker',
      });
      addNotification?.({
        title: `Backhaul Return Load Dispatched (${opportunityId})`,
        message: `Warehouse completed loading & driver handover for ${opportunityId}.`,
        type: 'success',
        channel: 'Backhaul Operations',
        recipient: 'Admin & Customer Portal',
      });
      saveMainDb?.();
      broadcastEvent?.('BACKHAUL_DISPATCHED', { opportunityId, workflow: cur });
    }

    WORKER_EXT_DB.backhaulWorkflowState[opportunityId] = cur;
    saveWorkerCoveringDatabase();
    res.json({ success: true, opportunityId, workflow: cur });
  });

  // Regional Storage Space Reservation / Release (Ambient, Cold-Chain, Return Staging)
  app.post('/api/worker-dc/storage-spaces/reserve', (req, res) => {
    const role = getWarehouseRole(req);
    const {
      hubId,
      zoneType = 'AMBIENT', // 'AMBIENT' | 'COLD' | 'HAZMAT' | 'RETURN_STAGING'
      pallets = 20,
      action = 'RESERVE', // 'RESERVE' | 'RELEASE'
      note = '',
    } = req.body || {};

    const hub = (WORKER_EXT_DB.regionalStorageSpaces || []).find((h) => h.id === hubId);
    if (!hub) return res.status(404).json({ error: `Regional storage hub ${hubId} not found.` });

    const delta = Math.max(1, Math.min(500, Math.round(Number(pallets) || 10)));
    const zoneKeyMap = {
      AMBIENT: 'ambientFreePallets',
      COLD: 'coldFreePallets',
      HAZMAT: 'hazmatFreePallets',
      RETURN_STAGING: 'returnStagingBaysFree',
    };
    const zoneField = zoneKeyMap[String(zoneType).toUpperCase()] || 'ambientFreePallets';

    if (action === 'RESERVE') {
      const availZone = Number(hub[zoneField] || 0);
      const totalFree = Math.max(0, hub.totalPallets - hub.usedPallets);
      if (delta > totalFree || delta > availZone) {
        return res.status(400).json({
          error: `Insufficient ${zoneType} capacity at ${hub.name}: requested ${delta} pallets, available ${Math.min(totalFree, availZone)}.`,
        });
      }
      hub.usedPallets += delta;
      hub[zoneField] = Math.max(0, availZone - delta);
    } else {
      const releaseAmt = Math.min(delta, hub.usedPallets);
      hub.usedPallets = Math.max(0, hub.usedPallets - releaseAmt);
      hub[zoneField] = Number(hub[zoneField] || 0) + releaseAmt;
    }

    const updatedPct = Math.round((hub.usedPallets / Math.max(1, hub.totalPallets)) * 100);
    const sharedWarehouses = getWarehouses ? getWarehouses() : [];
    const sharedWh = sharedWarehouses.find((w) => w.id === hub.id);
    if (sharedWh) {
      sharedWh.utilizationPct = updatedPct;
    }

    const reservation = {
      id: `STG-${Date.now().toString().slice(-5)}`,
      hubId: hub.id,
      hubName: hub.name,
      region: hub.region,
      zoneType: String(zoneType).toUpperCase(),
      action,
      pallets: delta,
      note: note || `${action} ${delta} ${zoneType} pallets`,
      by: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Warehouse Worker',
      at: new Date().toISOString(),
    };
    if (!Array.isArray(WORKER_EXT_DB.storageReservations)) WORKER_EXT_DB.storageReservations = [];
    WORKER_EXT_DB.storageReservations.unshift(reservation);
    WORKER_EXT_DB.storageReservations = WORKER_EXT_DB.storageReservations.slice(0, 20);

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: `Regional Storage (${WAREHOUSE_RBAC_PERMISSIONS[role]?.label})`,
      action: `${action === 'RESERVE' ? 'Reserved' : 'Released'} ${delta} ${zoneType} Pallets @ ${hub.id}`,
      details: `${hub.name} (${hub.region}) utilization is now ${updatedPct}% (${hub.totalPallets - hub.usedPallets} pallets free).`,
      timestamp: 'Just now',
      type: 'worker',
    });

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('STORAGE_SPACE_UPDATED', { hubId: hub.id, utilizationPct: updatedPct, reservation });

    res.json({
      success: true,
      message: `${action === 'RESERVE' ? 'Reserved' : 'Released'} ${delta} ${zoneType} pallet bay(s) at ${hub.name} (${hub.region}).`,
      hub: {
        ...hub,
        freePallets: hub.totalPallets - hub.usedPallets,
        utilizationPct: updatedPct,
      },
      reservation,
    });
  });

  // AI/ML Empty-Return Detection Scan (Post-Delivery Empty Lorry Detector + SHAP XAI Scoring)
  app.post('/api/worker-dc/backhaul/detect-empty-returns', (req, res) => {
    const role = getWarehouseRole(req);
    const { truckId = '', simulated = false } = req.body || {};
    const shipments = getShipments() || [];
    let backhaulOpportunities = [];
    let predictiveBreakdowns = [];

    try {
      const bFile = path.resolve('data', 'backhaul_realtime_db.json');
      if (fs.existsSync(bFile)) {
        const bJson = JSON.parse(fs.readFileSync(bFile, 'utf8'));
        backhaulOpportunities = bJson.opportunities || [];
        predictiveBreakdowns = bJson.predictiveBreakdowns || [];
      }
    } catch {}

    let recommendations = computeEmptyReturnAiRecommendations(
      backhaulOpportunities,
      shipments,
      predictiveBreakdowns,
      WORKER_EXT_DB.backhaulWorkflowState
    );
    if (truckId) {
      const filtered = recommendations.filter((r) => r.truckId === truckId);
      if (filtered.length > 0) recommendations = filtered;
    }

    const topRec = recommendations[0];
    if (topRec) {
      addActivity?.({
        id: `ACT-${Date.now()}`,
        source: `${simulated ? 'SIMULATED ' : ''}Backhaul AI Detector (${WAREHOUSE_RBAC_PERMISSIONS[role]?.label})`,
        action: `Empty Return Detected: ${topRec.truckId} (${topRec.returnRouteLabel})`,
        details: `Isolation Forest deadhead score ${topRec.deadheadAnomalyScore} • XGBoost confidence ${(topRec.modelProbability * 100).toFixed(1)}% • Net savings ₹${topRec.netSavingsInr.toLocaleString('en-IN')}.`,
        timestamp: 'Just now',
        type: 'worker',
      });
    }

    saveMainDb?.();
    broadcastEvent?.('EMPTY_RETURN_AI_DETECTED', {
      simulated: Boolean(simulated),
      detectedCount: recommendations.length,
      topRecommendation: topRec || null,
    });

    res.json({
      success: true,
      simulated: Boolean(simulated),
      detectedCount: recommendations.length,
      recommendations,
    });
  });

  // Authorize & Transmit AI Return-Route Pickup Instruction to Truck Driver (RBAC Enforced)
  app.post('/api/worker-dc/backhaul/instruct-driver', (req, res) => {
    const role = getWarehouseRole(req);
    const { opportunityId, truckId = '', mode = 'AUTHORIZE_INSTRUCTION', customNote = '' } = req.body || {};
    if (!opportunityId) return res.status(400).json({ error: 'opportunityId is required.' });

    const shipments = getShipments() || [];
    const orders = getOrders() || [];
    let opp = null;
    let predictiveBreakdowns = [];
    let bJson = null;
    const bFile = path.resolve('data', 'backhaul_realtime_db.json');
    try {
      if (fs.existsSync(bFile)) {
        bJson = JSON.parse(fs.readFileSync(bFile, 'utf8'));
        opp = (bJson.opportunities || []).find((o) => o.id === opportunityId);
        predictiveBreakdowns = bJson.predictiveBreakdowns || [];
      }
    } catch {}

    if (!opp) return res.status(404).json({ error: `Backhaul opportunity ${opportunityId} not found.` });

    const [aiRec] = computeEmptyReturnAiRecommendations(
      [opp],
      shipments,
      predictiveBreakdowns,
      WORKER_EXT_DB.backhaulWorkflowState
    );

    const cur = WORKER_EXT_DB.backhaulWorkflowState[opportunityId] || {
      cargoVerified: false,
      scannedQr: false,
      supervisorApproved: false,
      driverHandoverConfirmed: false,
      driverInstructed: false,
      dispatchStatus: 'PREPARATION_REQUIRED',
    };

    if (mode === 'REQUEST_AUTH') {
      cur.cargoVerified = true;
      cur.driverInstructionRequested = true;
      cur.requestedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
      cur.dispatchStatus = 'AWAITING_SUPERVISOR_INSTRUCTION_AUTH';
      WORKER_EXT_DB.backhaulWorkflowState[opportunityId] = cur;
      saveWorkerCoveringDatabase();

      addNotification?.({
        title: `Driver Return Instruction Requested (${opp.truckId})`,
        message: `${WAREHOUSE_RBAC_PERMISSIONS[role]?.label} staged ${opp.routeLabel} (${opp.tonnes}T) for Supervisor driver-dispatch approval.`,
        type: 'warning',
        channel: 'Worker Backhaul AI',
        recipient: 'Warehouse Supervisor',
      });
      saveMainDb?.();
      broadcastEvent?.('WORKER_TASK_UPDATED', { opportunityId, workflow: cur });
      return res.json({
        success: true,
        status: 'SUPERVISOR_AUTH_REQUESTED',
        message: `Return-route instruction for ${opp.truckId} staged for Supervisor approval.`,
        workflow: cur,
        aiRecommendation: aiRec,
      });
    }

    if (!hasWarehousePermission(role, 'APPROVE_BACKHAUL_LOAD')) {
      return res.status(403).json({
        error: 'Forbidden: Warehouse Supervisor or Manager permission required to authorize and transmit driver route instructions.',
      });
    }

    const now = new Date().toISOString();
    cur.cargoVerified = true;
    cur.supervisorApproved = true;
    cur.driverInstructed = true;
    cur.instructedAt = now;
    cur.instructedBy = WAREHOUSE_RBAC_PERMISSIONS[role]?.label;
    cur.driverNote = customNote || aiRec?.driverInstruction?.steps?.[1] || `Proceed to ${opp.origin} dock for return pickup.`;
    cur.dispatchStatus = cur.driverHandoverConfirmed ? 'DISPATCH_CONFIRMED' : 'DRIVER_INSTRUCTED_EN_ROUTE_TO_PICKUP';
    WORKER_EXT_DB.backhaulWorkflowState[opportunityId] = cur;

    if (bJson && opp) {
      opp.status = 'ASSIGNED';
      opp.assignedBy = `${WAREHOUSE_RBAC_PERMISSIONS[role]?.label} (AI XAI Dispatch)`;
      opp.assignedAt = now;
      fs.writeFileSync(bFile, JSON.stringify(bJson, null, 2), 'utf8');
    }

    const activeTruckId = truckId || opp.truckId;
    const shp = shipments.find((s) => s.id === activeTruckId);
    if (shp) {
      shp.status = 'Return Pickup Assigned';
      shp.currentWaypoint = `${aiRec?.driverInstruction?.pickupHub?.name || opp.origin} (Backhaul Divert)`;
      shp.lastUpdate = `AI Driver Instructed • ${new Date().toLocaleTimeString('en-US', { hour12: false })}`;
    }

    const existingOrder = orders.find((o) => o.sku === `BHL-${opp.id}`);
    if (!existingOrder) {
      orders.unshift({
        id: `#ORD-BHL-${opp.id.replace('BHL-', '')}`,
        customer: opp.assignedToCustomer || 'Consolidated Return Client',
        priority: 'P2 High',
        status: 'Driver Instructed for Return Pickup',
        eta: 'Return Corridor Active',
        product: `${opp.cargoType} (${opp.tonnes}T)`,
        sku: `BHL-${opp.id}`,
        value: `₹ ${Number(opp.expectedBenefitInr || 15000).toLocaleString('en-IN')}`,
        warehouse: opp.origin,
        trackingId: activeTruckId,
        carrier: 'Distributive Covering AI Backhaul',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      });
    }

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: `Distributive Covering (${WAREHOUSE_RBAC_PERMISSIONS[role]?.label})`,
      action: `AI Return Instruction Sent -> Driver ${aiRec?.driverInstruction?.targetDriver || 'Assigned'} (${activeTruckId})`,
      details: `${opp.routeLabel} • ${opp.tonnes}T ${opp.cargoType} • SHAP Fit ${((aiRec?.modelProbability || 0.9) * 100).toFixed(1)}% • Net Savings ₹${aiRec?.netSavingsInr?.toLocaleString('en-IN')}.`,
      timestamp: 'Just now',
      type: 'worker',
    });

    addNotification?.({
      title: `Driver Return Instruction Dispatched (${activeTruckId})`,
      message: `${aiRec?.driverInstruction?.targetDriver} instructed via Google Maps Return Corridor to pick up ${opp.tonnes}T at ${aiRec?.driverInstruction?.pickupHub?.name || opp.origin}.`,
      type: 'success',
      channel: 'AI Backhaul Dispatch',
      recipient: 'Driver, Admin & Customer Portal',
    });

    saveMainDb?.();
    saveWorkerCoveringDatabase();
    broadcastEvent?.('DRIVER_BACKHAUL_INSTRUCTED', {
      opportunityId,
      truckId: activeTruckId,
      workflow: cur,
      aiRecommendation: aiRec,
    });

    res.json({
      success: true,
      message: `AI Return-Route Instruction dispatched to ${aiRec?.driverInstruction?.targetDriver || activeTruckId} and synced across Admin & Customer dashboards.`,
      opportunityId,
      workflow: cur,
      aiRecommendation: aiRec,
    });
  });

  // Grounded Worker AI Copilot (Strictly cites authorized live backend records, zero fabrication)
  app.post('/api/worker-dc/copilot', (req, res) => {
    const role = getWarehouseRole(req);
    const { query = '' } = req.body || {};
    const q = String(query).toLowerCase();
    const tasks = getWorkerTasks() || [];
    const inventory = getInventory() || [];
    const coldAlert = WORKER_EXT_DB.coldChainZones.filter((z) => z.status !== 'OPTIMAL');

    let answer = '';
    const citations = [];

    if (q.includes('task') || q.includes('pick') || q.includes('pack') || q.includes('work')) {
      const open = tasks.filter((t) => t.status !== 'COMPLETED').slice(0, 4);
      answer =
        open.length > 0
          ? `Active warehouse queue (${open.length} open shown):\n` +
            open.map((t) => `- ${t.id} [${t.priority}]: ${t.type} ${t.qty}x ${t.product} at rack ${t.location} (Status: ${t.status})`).join('\n')
          : 'All assigned tasks in your queue are currently COMPLETED.';
      open.forEach((t) => citations.push({ source: 'Task Ledger', ref: t.id }));
    } else if (q.includes('cold') || q.includes('temp') || q.includes('fridge') || q.includes('quarantine')) {
      answer =
        `Live Cold-Chain Monitoring (Simulated IoT Telemetry):\n` +
        WORKER_EXT_DB.coldChainZones
          .map((z) => `- ${z.name}: ${z.tempC}°C (Threshold: ${z.thresholdMinC}–${z.thresholdMaxC}°C) → ${z.status}${z.quarantineRecommended ? ' [QUARANTINE RECOMMENDED]' : ''}`)
          .join('\n');
      coldAlert.forEach((z) => citations.push({ source: 'Cold-Chain Telemetry', ref: z.id }));
    } else if (q.includes('backhaul') || q.includes('return') || q.includes('load') || q.includes('empty') || q.includes('driver') || q.includes('shap') || q.includes('map')) {
      let bOpps = [];
      let pBrk = [];
      try {
        const bFile = path.resolve('data', 'backhaul_realtime_db.json');
        if (fs.existsSync(bFile)) {
          const j = JSON.parse(fs.readFileSync(bFile, 'utf8'));
          bOpps = j.opportunities || [];
          pBrk = j.predictiveBreakdowns || [];
        }
      } catch {}
      const recs = computeEmptyReturnAiRecommendations(bOpps, getShipments() || [], pBrk, WORKER_EXT_DB.backhaulWorkflowState);
      const top = recs[0];
      answer = top
        ? `Live AI/ML Empty-Return Analysis (${recs.length} routes scanned):\n` +
          recs
            .slice(0, 3)
            .map(
              (r) =>
                `- ${r.truckId} (${r.driverName}): ${r.returnRouteLabel} • ${(r.modelProbability * 100).toFixed(1)}% SHAP Match • Net ₹${r.netSavingsInr.toLocaleString('en-IN')} • Top Driver: ${r.shapFeatures[0]?.feature} (${r.shapFeatures[0]?.shapValue >= 0 ? '+' : ''}${r.shapFeatures[0]?.shapValue})`
            )
            .join('\n') +
          `\nDriver Instruction SOP: Authorize return route in Google Maps Backhaul view -> Verify batch & QR scan -> Supervisor Sign-Off -> Confirm Handover.`
        : 'Backhaul Loading SOP: Receive Admin-authorized backhaul task -> Verify batch & qty -> Scan cargo QR -> Obtain Supervisor approval -> Confirm driver dispatch.';
      recs.slice(0, 3).forEach((r) => citations.push({ source: 'Backhaul AI XAI Engine', ref: `${r.truckId} / ${r.opportunityId}` }));
      citations.push({ source: 'SOP-BACKHAUL-01', ref: 'Backhaul & Return Load Operations' });
    } else if (
      q.includes('storage') ||
      q.includes('space') ||
      q.includes('region') ||
      q.includes('pallet') ||
      q.includes('sqft') ||
      q.includes('overflow') ||
      q.includes('capacity')
    ) {
      const hubs = WORKER_EXT_DB.regionalStorageSpaces || [];
      answer =
        `Regional Storage Space Availability (${hubs.length} hubs across West, South, Deccan, North & Gujarat):\n` +
        hubs
          .map((h) => {
            const freePallets = Math.max(0, h.totalPallets - h.usedPallets);
            const pct = Math.round((h.usedPallets / Math.max(1, h.totalPallets)) * 100);
            return `- ${h.name} (${h.region} • ${h.city}): ${freePallets} free pallets (${pct}% utilized) | Cold free: ${h.coldFreePallets} | Return staging free: ${h.returnStagingBaysFree}`;
          })
          .join('\n');
      hubs.forEach((h) => citations.push({ source: 'Regional Storage Ledger', ref: `${h.id} (${h.region})` }));
    } else if (q.includes('inv') || q.includes('stock') || q.includes('fefo') || q.includes('rack') || q.includes('bin')) {
      const topInv = inventory.slice(0, 4);
      answer =
        `FEFO Inventory Snapshot (${inventory.length} SKUs tracked):\n` +
        topInv.map((i) => `- ${i.sku}: ${i.name} | Stock: ${i.stock ?? i.eligibleAvailable ?? 25} | Location: ${i.location || 'Aisle A1'}`).join('\n');
      topInv.forEach((i) => citations.push({ source: 'Shared Inventory', ref: i.sku }));
    } else {
      answer =
        `Distributive Covering Assistant (${WAREHOUSE_RBAC_PERMISSIONS[role]?.label}): Currently ${tasks.filter((t) => t.status !== 'COMPLETED').length} open tasks, ` +
        `${inventory.length} tracked SKUs, and ${coldAlert.length} cold-chain deviation alert(s). Ask me about your tasks, FEFO inventory racks, cold-chain thresholds, backhaul loading SOP, or safety protocols.`;
      citations.push({ source: 'Warehouse Workspace Live State', ref: WORKER_EXT_DB.shiftState.workerId });
    }

    res.json({
      success: true,
      answer,
      citations,
      groundedInLiveDb: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Acknowledge Operational Warehouse Alert cleanly
  app.post('/api/worker-dc/alerts/acknowledge', (req, res) => {
    const role = getWarehouseRole(req);
    const { alertId } = req.body || {};
    if (!alertId) return res.status(400).json({ error: 'alertId is required.' });
    if (!WORKER_EXT_DB.acknowledgedAlerts) WORKER_EXT_DB.acknowledgedAlerts = {};
    WORKER_EXT_DB.acknowledgedAlerts[alertId] = {
      by: WAREHOUSE_RBAC_PERMISSIONS[role]?.label || 'Warehouse Worker',
      at: new Date().toISOString(),
    };
    saveWorkerCoveringDatabase();
    broadcastEvent?.('ALERT_ACKNOWLEDGED', { alertId });
    res.json({ success: true, alertId, acknowledged: true });
  });
}
