/**
 * DISTRIBUTIVE COVERING — BACKHAUL OPTIMIZATION, PREDICTIVE BREAKDOWN & REAL-TIME DATA IMPORT STORE
 * Persists to data/backhaul_realtime_db.json and syncs live with Admin & Customer dashboards via SSE.
 */

import fs from 'fs';
import path from 'path';

const BACKHAUL_DB_FILE = path.resolve('data', 'backhaul_realtime_db.json');

function seedBackhaulDatabase() {
  const now = new Date().toISOString();
  return {
    opportunities: [
      {
        id: 'BHL-401',
        origin: 'Bengaluru',
        destination: 'Chennai',
        routeLabel: 'Bengaluru → Chennai',
        tonnes: 6,
        expectedBenefitInr: 15000,
        profitability: 'High Profitability',
        matchScorePct: 96,
        co2SavedKg: 112,
        emptyKmSaved: 346,
        truckId: 'TRK-4587',
        cargoType: 'Electronics & Retail Consolidations',
        coldChainRequired: false,
        status: 'AVAILABLE',
        assignedToCustomer: 'Praveen (Consolidated Corridor)',
        createdAt: now,
      },
      {
        id: 'BHL-402',
        origin: 'Pune',
        destination: 'Mumbai',
        routeLabel: 'Pune → Mumbai',
        tonnes: 8.5,
        expectedBenefitInr: 18500,
        profitability: 'High Profitability',
        matchScorePct: 94,
        co2SavedKg: 145,
        emptyKmSaved: 152,
        truckId: 'TRK-2940',
        cargoType: 'Cryogenic Pharma & Vaccines (4°C)',
        coldChainRequired: true,
        status: 'AVAILABLE',
        assignedToCustomer: 'MedCare Mumbai / Praveen',
        createdAt: now,
      },
      {
        id: 'BHL-403',
        origin: 'Hyderabad',
        destination: 'Nagpur',
        routeLabel: 'Hyderabad → Nagpur',
        tonnes: 12,
        expectedBenefitInr: 24000,
        profitability: 'High Profitability',
        matchScorePct: 91,
        co2SavedKg: 210,
        emptyKmSaved: 500,
        truckId: 'TRK-7715',
        cargoType: 'Industrial Spare Assemblies',
        coldChainRequired: false,
        status: 'AVAILABLE',
        assignedToCustomer: 'Enterprise Hub',
        createdAt: now,
      },
      {
        id: 'BHL-404',
        origin: 'Ahmedabad',
        destination: 'Surat',
        routeLabel: 'Ahmedabad → Surat',
        tonnes: 4.2,
        expectedBenefitInr: 9800,
        profitability: 'Moderate Profitability',
        matchScorePct: 88,
        co2SavedKg: 78,
        emptyKmSaved: 265,
        truckId: 'TRK-2240',
        cargoType: 'Packaged FMCG Produce',
        coldChainRequired: true,
        status: 'AVAILABLE',
        assignedToCustomer: 'Gujarat Retail Chain',
        createdAt: now,
      },
    ],
    savingsSummary: {
      savingsPct: 18,
      fuelCostSavedInr: 124000,
      co2ReducedKg: 742,
      fuelEfficiencyPct: 93.5,
      onTimeDeliveriesPct: 96.4,
      totalFleetCount: 128,
      emptyMilesEliminatedKm: 1840,
      loadsAssignedCount: 14,
      vsLastMonthPct: 18,
    },
    weeklyFleetPerformance: [
      { day: 'Mon', deliveries: 82, delays: 38 },
      { day: 'Tue', deliveries: 91, delays: 34 },
      { day: 'Wed', deliveries: 92, delays: 31 },
      { day: 'Thu', deliveries: 88, delays: 19 },
      { day: 'Fri', deliveries: 62, delays: 54 },
      { day: 'Sat', deliveries: 52, delays: 12 },
      { day: 'Sun', deliveries: 76, delays: 44 },
    ],
    predictiveBreakdowns: [
      {
        truckId: 'TRK-4587',
        route: 'Mumbai → Khopoli → Pune',
        engineHealthPct: 84,
        brakeWearRisk: 'MODERATE',
        coldChainStatus: '4.4°C Stable',
        predictedFailureProbPct: 19.2,
        recommendation: 'Inspect front brake pads after Khopoli descent',
      },
      {
        truckId: 'TRK-3721',
        route: 'Bengaluru → Hosur Corridor',
        engineHealthPct: 68,
        brakeWearRisk: 'HIGH',
        coldChainStatus: '22.0°C Ambient',
        predictedFailureProbPct: 64.5,
        recommendation: 'Schedule alternator & coolant pressure diagnostic',
      },
      {
        truckId: 'TRK-2940',
        route: 'Surat → Mumbai Express',
        engineHealthPct: 96,
        brakeWearRisk: 'LOW',
        coldChainStatus: '4.1°C Cryo Optimal',
        predictedFailureProbPct: 4.8,
        recommendation: 'Healthy — eligible for Backhaul Return Load',
      },
      {
        truckId: 'TRK-2099',
        route: 'Pune → Nashik',
        engineHealthPct: 93,
        brakeWearRisk: 'LOW',
        coldChainStatus: '19.5°C Standard',
        predictedFailureProbPct: 7.4,
        recommendation: 'Delivery Completed — idle ready for backhaul',
      },
    ],
    recentAlertsSeed: [
      {
        id: 'ALT-OV-1',
        truckId: 'TRK-3721',
        title: 'Unexpected Stop',
        severity: 'danger',
        timeAgo: '2 min ago',
      },
      {
        id: 'ALT-OV-2',
        truckId: 'TRK-4587',
        title: 'Temperature Deviation',
        severity: 'warning',
        timeAgo: '5 min ago',
      },
      {
        id: 'ALT-OV-3',
        truckId: 'TRK-2099',
        title: 'Delivery Completed',
        severity: 'info',
        timeAgo: '12 min ago',
      },
    ],
    importHistory: [],
  };
}

let BACKHAUL_DB = seedBackhaulDatabase();

export function loadBackhaulDatabase() {
  try {
    if (fs.existsSync(BACKHAUL_DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BACKHAUL_DB_FILE, 'utf8'));
      BACKHAUL_DB = { ...seedBackhaulDatabase(), ...parsed };
      console.log(
        `🚚 Loaded Backhaul & Realtime DB: ${BACKHAUL_DB.opportunities.length} opportunities, ₹${BACKHAUL_DB.savingsSummary.fuelCostSavedInr.toLocaleString('en-IN')} saved.`
      );
    } else {
      saveBackhaulDatabase();
    }
  } catch (err) {
    console.warn('Backhaul DB load fallback:', err.message);
  }
}

export function saveBackhaulDatabase() {
  try {
    const dir = path.dirname(BACKHAUL_DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(BACKHAUL_DB_FILE, JSON.stringify(BACKHAUL_DB, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save Backhaul DB:', err.message);
  }
}

function parseCsvText(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });
    return row;
  });
}

export function registerBackhaulRealtimeRoutes(
  app,
  {
    getOrders,
    getShipments,
    getDisruptions,
    getMetrics,
    addActivity,
    addNotification,
    saveMainDb,
    broadcastEvent,
  }
) {
  app.get('/api/backhaul/overview', (req, res) => {
    const disruptions = getDisruptions ? getDisruptions() : [];
    const orders = getOrders ? getOrders() : [];
    const shipments = getShipments ? getShipments() : [];

    // Blend live disruptions into Recent Alerts cleanly
    const liveDisAlerts = disruptions.slice(0, 3).map((d) => ({
      id: `DIS-${d.id}`,
      truckId: String(d.affectedEntity || 'TRK-4587').split(' ')[0].replace('#', ''),
      title: d.type || 'Operational Alert',
      severity:
        String(d.severity || '').toLowerCase() === 'high'
          ? 'danger'
          : String(d.severity || '').toLowerCase() === 'medium'
          ? 'warning'
          : 'info',
      timeAgo: d.detected || 'Just now',
      detail: d.location,
    }));

    const combinedAlerts = [...liveDisAlerts, ...BACKHAUL_DB.recentAlertsSeed].slice(0, 5);

    res.json({
      opportunities: BACKHAUL_DB.opportunities,
      savingsSummary: {
        ...BACKHAUL_DB.savingsSummary,
        liveOrdersCount: orders.length,
        liveShipmentsCount: shipments.length,
        activeAlertsCount: disruptions.filter((d) => d.status !== 'Resolved').length,
      },
      weeklyFleetPerformance: BACKHAUL_DB.weeklyFleetPerformance,
      predictiveBreakdowns: BACKHAUL_DB.predictiveBreakdowns,
      recentAlerts: combinedAlerts,
      importHistory: BACKHAUL_DB.importHistory.slice(0, 10),
    });
  });

  app.post('/api/backhaul/assign', (req, res) => {
    const { opportunityId, assignedBy = 'Admin Controller' } = req.body || {};
    const opp =
      BACKHAUL_DB.opportunities.find((o) => o.id === opportunityId) ||
      BACKHAUL_DB.opportunities.find((o) => o.status === 'AVAILABLE');

    if (!opp) {
      return res.status(404).json({ error: 'No available backhaul opportunity found' });
    }

    opp.status = 'ASSIGNED';
    opp.assignedAt = new Date().toISOString();
    opp.assignedBy = assignedBy;

    // Update Savings, Fuel Efficiency & Weekly Deliveries
    BACKHAUL_DB.savingsSummary.fuelCostSavedInr += Number(opp.expectedBenefitInr || 15000);
    BACKHAUL_DB.savingsSummary.co2ReducedKg += Number(opp.co2SavedKg || 110);
    BACKHAUL_DB.savingsSummary.emptyMilesEliminatedKm += Number(opp.emptyKmSaved || 240);
    BACKHAUL_DB.savingsSummary.loadsAssignedCount += 1;
    BACKHAUL_DB.savingsSummary.savingsPct = Math.min(35, BACKHAUL_DB.savingsSummary.savingsPct + 1);
    BACKHAUL_DB.savingsSummary.fuelEfficiencyPct = Math.min(
      99.2,
      +(BACKHAUL_DB.savingsSummary.fuelEfficiencyPct + 0.3).toFixed(1)
    );

    const todayIdx = Math.min(6, (new Date().getDay() + 6) % 7);
    if (BACKHAUL_DB.weeklyFleetPerformance[todayIdx]) {
      BACKHAUL_DB.weeklyFleetPerformance[todayIdx].deliveries += 3;
    }

    // Also sync a connected customer-visible backhaul shipment/order record if orders store is provided
    const orders = getOrders ? getOrders() : [];
    const newOrderId = `#ORD-${Math.floor(8100 + Math.random() * 1800)}`;
    const syncedOrder = {
      id: newOrderId,
      customer: opp.assignedToCustomer?.includes('Praveen') ? 'Praveen' : 'Praveen (Return Consolidation)',
      priority: 'P2 High',
      status: 'Backhaul In Transit',
      eta: '3h 20m (Optimized Backhaul)',
      product: `${opp.cargoType} (${opp.tonnes}T)`,
      sku: `BHL-${opp.id}`,
      value: `₹ ${Number(opp.expectedBenefitInr || 15000).toLocaleString('en-IN')}`,
      warehouse: opp.origin,
      trackingId: opp.truckId,
      carrier: 'Distributive Backhaul Network',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    orders.unshift(syncedOrder);
    if (getMetrics) {
      const m = getMetrics();
      if (m?.totalOrders) m.totalOrders.value += 1;
      if (m?.activeShipments) m.activeShipments.value += 1;
    }

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Backhaul Intelligence Engine (Main Dashboard)',
      action: `Backhaul Load Assigned: ${opp.routeLabel}`,
      details: `${opp.truckId} matched to ${opp.tonnes}T return load (₹${Number(opp.expectedBenefitInr).toLocaleString('en-IN')} benefit, ${opp.co2SavedKg} kg CO₂ saved). Order ${newOrderId} synced to Customer Portal.`,
      timestamp: 'Just now',
      type: 'main',
    });

    addNotification?.({
      title: `Backhaul Load Assigned: ${opp.routeLabel}`,
      message: `${opp.truckId} carrying ${opp.tonnes} Tonnes (${opp.cargoType}). Expected savings: ₹${Number(opp.expectedBenefitInr).toLocaleString('en-IN')}.`,
      type: 'success',
      channel: 'Backhaul Optimizer',
      recipient: 'Admin & Customer Portal',
    });

    saveMainDb?.();
    saveBackhaulDatabase();
    broadcastEvent?.('BACKHAUL_ASSIGNED', {
      opportunity: opp,
      savingsSummary: BACKHAUL_DB.savingsSummary,
      syncedOrder,
    });

    res.json({
      success: true,
      message: `Assigned ${opp.routeLabel} (${opp.tonnes}T) to ${opp.truckId} and synced to Customer Portal.`,
      opportunity: opp,
      savingsSummary: BACKHAUL_DB.savingsSummary,
      syncedOrder,
    });
  });

  // Real-Time CSV / JSON Data Import Endpoint (Orders, Shipments, GPS Telemetry, Backhaul Loads, Alerts)
  app.post('/api/realtime/import', (req, res) => {
    const { datasetType = 'orders', format = 'json', rawData = '', records = null, sourceLabel = 'Live CSV/JSON Import' } = req.body || {};

    let parsedRows = Array.isArray(records) ? records : [];
    if (parsedRows.length === 0 && typeof rawData === 'string' && rawData.trim()) {
      if (format === 'csv' || (!rawData.trim().startsWith('[') && !rawData.trim().startsWith('{'))) {
        parsedRows = parseCsvText(rawData);
      } else {
        try {
          const j = JSON.parse(rawData);
          parsedRows = Array.isArray(j) ? j : Array.isArray(j.records) ? j.records : [j];
        } catch (err) {
          return res.status(400).json({ error: `Invalid JSON format: ${err.message}` });
        }
      }
    }

    if (!Array.isArray(parsedRows) || parsedRows.length === 0) {
      return res.status(400).json({ error: 'No valid rows found in import payload.' });
    }

    const orders = getOrders ? getOrders() : [];
    const shipments = getShipments ? getShipments() : [];
    const disruptions = getDisruptions ? getDisruptions() : [];
    const metrics = getMetrics ? getMetrics() : null;
    let importedCount = 0;

    if (datasetType === 'orders') {
      parsedRows.forEach((row, idx) => {
        const ordId = row.id || row.orderId || `#ORD-${Math.floor(8500 + Math.random() * 1400) + idx}`;
        const newOrd = {
          id: String(ordId).startsWith('#') ? String(ordId) : `#${ordId}`,
          customer: row.customer || row.customerName || 'Praveen',
          priority: row.priority || 'P1 Urgent',
          status: row.status || 'In Transit',
          eta: row.eta || '2h 15m (Live Imported)',
          product: row.product || row.productName || 'Medical Supply Kit',
          sku: row.sku || `SKU-IMP-${idx + 1}`,
          value: row.value || `₹ ${Number(row.amount || 14500).toLocaleString('en-IN')}`,
          warehouse: row.warehouse || 'Pune Hub',
          trackingId: row.trackingId || row.vehicle_id || 'TRK-4587',
          carrier: row.carrier || 'FastLogix Express',
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        };
        orders.unshift(newOrd);
        if (metrics?.totalOrders) metrics.totalOrders.value += 1;
        importedCount += 1;
      });
      if (BACKHAUL_DB.weeklyFleetPerformance[0]) {
        BACKHAUL_DB.weeklyFleetPerformance[0].deliveries += importedCount;
      }
    } else if (datasetType === 'backhaul') {
      parsedRows.forEach((row, idx) => {
        const opp = {
          id: row.id || `BHL-${Date.now().toString().slice(-3)}-${idx}`,
          origin: row.origin || 'Pune',
          destination: row.destination || 'Bengaluru',
          routeLabel: row.routeLabel || `${row.origin || 'Pune'} → ${row.destination || 'Bengaluru'}`,
          tonnes: Number(row.tonnes || 7.5),
          expectedBenefitInr: Number(row.expectedBenefitInr || row.benefit || 16500),
          profitability: row.profitability || 'High Profitability',
          matchScorePct: Number(row.matchScorePct || 93),
          co2SavedKg: Number(row.co2SavedKg || 132),
          emptyKmSaved: Number(row.emptyKmSaved || 310),
          truckId: row.truckId || 'TRK-2940',
          cargoType: row.cargoType || 'Consolidated Freight',
          coldChainRequired: Boolean(row.coldChainRequired),
          status: 'AVAILABLE',
          assignedToCustomer: row.customer || 'Praveen (Backhaul Partner)',
          createdAt: new Date().toISOString(),
        };
        BACKHAUL_DB.opportunities.unshift(opp);
        importedCount += 1;
      });
    } else if (datasetType === 'alerts' || datasetType === 'disruptions') {
      parsedRows.forEach((row, idx) => {
        const dis = {
          id: row.id || `DIS-${Date.now().toString().slice(-3)}-${idx}`,
          type: row.type || 'Temperature Deviation',
          location: row.location || 'NH-48 Corridor',
          severity: row.severity || 'High',
          status: row.status || 'Active',
          detected: 'Just now (Live Import)',
          affectedEntity: row.truckId || row.affectedEntity || 'TRK-4587',
          rootCause: row.rootCause || row.message || 'Imported realtime sensor exception',
          impactMinutes: Number(row.impactMinutes || 35),
          ordersImpacted: Number(row.ordersImpacted || 4),
          financialRisk: row.financialRisk || '₹ 42,000',
          recommendedAction: row.recommendedAction || 'Dispatch relief vehicle or adjust reefer setpoint',
        };
        disruptions.unshift(dis);
        if (metrics?.activeDisruptions) metrics.activeDisruptions.value += 1;
        addNotification?.({
          title: `${dis.affectedEntity} – ${dis.type}`,
          message: `${dis.rootCause} (${dis.location})`,
          type: String(dis.severity).toLowerCase() === 'high' ? 'danger' : 'warning',
          channel: sourceLabel,
          recipient: 'Admin & Customer Portal',
        });
        importedCount += 1;
      });
    } else {
      // Default: 'shipments' or 'gps_telemetry'
      parsedRows.forEach((row, idx) => {
        const id = row.vehicle_id || row.id || row.truckId || 'TRK-4587';
        const lat = Number(row.latitude ?? row.lat);
        const lng = Number(row.longitude ?? row.lng);
        const speed = Number(row.speed ?? row.speedKmH ?? 64);
        const existing = shipments.find((s) => s.id === id);
        if (existing) {
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            existing.coordinates = { lat, lng };
          }
          existing.speedKmH = Number.isFinite(speed) ? speed : existing.speedKmH;
          if (row.temperature) existing.temperature = row.temperature;
          if (row.currentWaypoint || row.location) existing.currentWaypoint = row.currentWaypoint || row.location;
          existing.lastUpdate = `Live Import • ${new Date().toLocaleTimeString('en-US', { hour12: false })}`;
        } else {
          shipments.push({
            id,
            trackingNumber: row.trackingNumber || `SHP-${2000 + idx}`,
            status: row.status || 'In Transit',
            priority: row.priority || 'P2 High',
            driver: row.driver || 'Vikram Singh',
            driverPhone: row.driverPhone || '+91 98220 44110',
            vehicle: row.vehicle || id,
            carrier: row.carrier || 'Distributive Logistics',
            currentLocation: row.location || 'Imported Highway Corridor',
            currentWaypoint: row.currentWaypoint || row.location || 'Live Telemetry Fix',
            coordinates: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : { lat: 18.7885, lng: 73.3426 },
            lastUpdate: 'Just now (Realtime Import)',
            eta: row.eta || '2h 40m',
            routeProgress: Number(row.routeProgress || 45),
            speedKmH: Number.isFinite(speed) ? speed : 62,
            temperature: row.temperature || '4.5°C',
          });
          BACKHAUL_DB.savingsSummary.totalFleetCount += 1;
        }
        importedCount += 1;
      });
    }

    const importRecord = {
      id: `IMP-${Date.now().toString().slice(-5)}`,
      datasetType,
      format,
      rowsImported: importedCount,
      sourceLabel,
      importedAt: new Date().toISOString(),
    };
    BACKHAUL_DB.importHistory.unshift(importRecord);
    if (BACKHAUL_DB.importHistory.length > 25) BACKHAUL_DB.importHistory.pop();

    addActivity?.({
      id: `ACT-${Date.now()}`,
      source: 'Real-Time Data Import Engine',
      action: `Imported ${importedCount} ${datasetType} records (${format.toUpperCase()})`,
      details: `${sourceLabel} ingested ${importedCount} live records and synchronized Admin Overview & Customer Portal.`,
      timestamp: 'Just now',
      type: 'main',
    });

    saveMainDb?.();
    saveBackhaulDatabase();
    broadcastEvent?.('REALTIME_DATA_IMPORTED', { importRecord, datasetType, importedCount });

    res.status(201).json({
      success: true,
      message: `Imported ${importedCount} live ${datasetType} records and synced across Admin & Customer Dashboards.`,
      importRecord,
      savingsSummary: BACKHAUL_DB.savingsSummary,
    });
  });
}
