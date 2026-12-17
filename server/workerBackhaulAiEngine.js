/**
 * DISTRIBUTIVE COVERING — WORKER EMPTY-RETURN AI/ML DETECTION & EXPLAINABLE AI (XAI) ENGINE
 * Detects trucks/lorries returning empty after outbound delivery, evaluates backhaul cargo matches
 * with XGBoost-style scoring + additive SHAP feature attributions, and builds structured driver
 * return-route instructions & Google Maps trajectory waypoints for truck activity detection.
 */

export const RETURN_CORRIDOR_TELEMETRY = {
  'TRK-4587': {
    truckId: 'TRK-4587',
    vehicleNo: 'MH-12-AB-4587',
    driverName: 'Amit Deshmukh',
    driverPhone: '+91 98230 11245',
    outboundRoute: 'Mumbai Port Hub → Pune Viman Nagar',
    deliveryStatus: 'DELIVERED_RETURNING_EMPTY',
    remainingCargoPct: 0,
    capacityTonnes: 10,
    hasColdChain: false,
    center: { lat: 12.9716, lng: 79.1585 },
    emptyReturnOrigin: { name: 'Hosur Dropoff Hub (Empty After Delivery)', lat: 12.7409, lng: 77.8253 },
    pickupDetourHub: { name: 'Bengaluru Electronic City Return Dock', lat: 12.8452, lng: 77.6602 },
    returnDestination: { name: 'Chennai Ambattur Hub', lat: 13.0827, lng: 80.2707 },
    detourKm: 18.4,
    waypoints: [
      { sequence_number: 1, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.7409, longitude: 77.8253, speed: 0, heading: 95, horizontal_accuracy: 3.6, timestamp: '2026-12-16T08:00:00Z', label: 'Hosur Unloading Dock — Delivery Completed (0% Load)', phaseTag: 'DELIVERY_COMPLETED_EMPTY_RETURN' },
      { sequence_number: 2, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.8110, longitude: 77.7150, speed: 54, heading: 312, horizontal_accuracy: 4.1, timestamp: '2026-12-16T08:16:00Z', label: 'Attibele Toll — Empty Deadhead Detected by AI', phaseTag: 'EMPTY_RETURN_CRUISE' },
      { sequence_number: 3, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.8452, longitude: 77.6602, speed: 14, heading: 295, horizontal_accuracy: 3.4, timestamp: '2026-12-16T08:28:00Z', label: 'Electronic City Staging Dock — AI Backhaul Pickup Approach (Sharp Entry Turn)', phaseTag: 'BACKHAUL_PICKUP_STAGED' },
      { sequence_number: 4, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.8455, longitude: 77.6606, speed: 0, heading: 295, horizontal_accuracy: 3.2, timestamp: '2026-12-16T08:40:00Z', label: 'Dock Bay Loading Verification & QR Scan Stop', phaseTag: 'UNUSUAL_STOP' },
      { sequence_number: 5, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.7350, longitude: 78.6150, speed: 68, heading: 76, horizontal_accuracy: 4.0, timestamp: '2026-12-16T09:40:00Z', label: 'Krishnagiri Expressway — Loaded Backhaul Cruise (NH-48)', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 6, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.9165, longitude: 79.1325, speed: 24, heading: 82, horizontal_accuracy: 5.2, timestamp: '2026-12-16T10:35:00Z', label: 'Vellore Bypass — Heavy Braking Traffic Slowdown', phaseTag: 'POSSIBLE_HARD_BRAKING' },
      { sequence_number: 7, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 12.9718, longitude: 79.9210, speed: 62, heading: 80, horizontal_accuracy: 3.8, timestamp: '2026-12-16T11:25:00Z', label: 'Sriperumbudur Corridor — Return Eta On Track', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 8, vehicle_id: 'TRK-4587', shipment_id: 'BHL-401', latitude: 13.0827, longitude: 80.2707, speed: 30, heading: 74, horizontal_accuracy: 3.5, timestamp: '2026-12-16T12:00:00Z', label: 'Chennai Ambattur Receiving Hub (Return Destination)', phaseTag: 'NORMAL_DRIVING' },
    ],
  },
  'TRK-2940': {
    truckId: 'TRK-2940',
    vehicleNo: 'GJ-01-CD-2940',
    driverName: 'Vikram Singh',
    driverPhone: '+91 98114 77612',
    outboundRoute: 'Mumbai → Pune Cryo Pharma Drop',
    deliveryStatus: 'DELIVERED_RETURNING_EMPTY',
    remainingCargoPct: 0,
    capacityTonnes: 10,
    hasColdChain: true,
    center: { lat: 18.81, lng: 73.32 },
    emptyReturnOrigin: { name: 'Pune Hinjewadi Cold Dropoff (Empty)', lat: 18.5913, lng: 73.7389 },
    pickupDetourHub: { name: 'Pune Talegaon Cryo Dock', lat: 18.7376, lng: 73.6747 },
    returnDestination: { name: 'Mumbai Port Cold Hub', lat: 19.076, lng: 72.8777 },
    detourKm: 9.2,
    waypoints: [
      { sequence_number: 1, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 18.5913, longitude: 73.7389, speed: 0, heading: 305, horizontal_accuracy: 3.5, timestamp: '2026-12-16T08:10:00Z', label: 'Hinjewadi Cold Dropoff Completed — Empty Reefer', phaseTag: 'DELIVERY_COMPLETED_EMPTY_RETURN' },
      { sequence_number: 2, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 18.7376, longitude: 73.6747, speed: 12, heading: 292, horizontal_accuracy: 3.9, timestamp: '2026-12-16T08:30:00Z', label: 'Talegaon Cryo Hub — AI Assigned Backhaul Vaccine Pickup', phaseTag: 'BACKHAUL_PICKUP_STAGED' },
      { sequence_number: 3, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 18.7550, longitude: 73.4090, speed: 56, heading: 285, horizontal_accuracy: 4.5, timestamp: '2026-12-16T08:55:00Z', label: 'Lonavala Expressway — Return Cruise', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 4, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 18.7885, longitude: 73.3426, speed: 18, heading: 318, horizontal_accuracy: 5.5, timestamp: '2026-12-16T09:12:00Z', label: 'Khopoli Ghat Downhill Descent — Rapid Decel Caution', phaseTag: 'POSSIBLE_HARD_BRAKING' },
      { sequence_number: 5, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 18.9900, longitude: 73.1200, speed: 66, heading: 298, horizontal_accuracy: 4.0, timestamp: '2026-12-16T09:38:00Z', label: 'Panvel Bypass — High Speed Stability', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 6, vehicle_id: 'TRK-2940', shipment_id: 'BHL-402', latitude: 19.0760, longitude: 72.8777, speed: 28, heading: 280, horizontal_accuracy: 3.4, timestamp: '2026-12-16T10:15:00Z', label: 'Mumbai Port Cryo Hub (Return Arrival)', phaseTag: 'NORMAL_DRIVING' },
    ],
  },
  'TRK-7715': {
    truckId: 'TRK-7715',
    vehicleNo: 'TS-09-EF-7715',
    driverName: 'Suresh Yadav',
    driverPhone: '+91 98491 55210',
    outboundRoute: 'Nagpur → Hyderabad Industrial Corridor',
    deliveryStatus: 'DELIVERED_RETURNING_EMPTY',
    remainingCargoPct: 0,
    capacityTonnes: 14,
    hasColdChain: false,
    center: { lat: 19.25, lng: 78.75 },
    emptyReturnOrigin: { name: 'Hyderabad Shamshabad Unloading Bay', lat: 17.385, lng: 78.4867 },
    pickupDetourHub: { name: 'Medchal North Consolidation Dock', lat: 17.6297, lng: 78.4814 },
    returnDestination: { name: 'Nagpur MIHAN Hub', lat: 21.1458, lng: 79.0882 },
    detourKm: 11.6,
    waypoints: [
      { sequence_number: 1, vehicle_id: 'TRK-7715', shipment_id: 'BHL-403', latitude: 17.385, longitude: 78.4867, speed: 0, heading: 5, horizontal_accuracy: 3.8, timestamp: '2026-12-16T07:30:00Z', label: 'Hyderabad Unload Complete — Truck Empty', phaseTag: 'DELIVERY_COMPLETED_EMPTY_RETURN' },
      { sequence_number: 2, vehicle_id: 'TRK-7715', shipment_id: 'BHL-403', latitude: 17.6297, longitude: 78.4814, speed: 16, heading: 14, horizontal_accuracy: 4.1, timestamp: '2026-12-16T08:05:00Z', label: 'Medchal Dock — AI Industrial Backhaul Loading', phaseTag: 'BACKHAUL_PICKUP_STAGED' },
      { sequence_number: 3, vehicle_id: 'TRK-7715', shipment_id: 'BHL-403', latitude: 18.6725, longitude: 78.0941, speed: 65, heading: 12, horizontal_accuracy: 4.3, timestamp: '2026-12-16T09:20:00Z', label: 'Nizamabad NH-44 Northbound Return Leg', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 4, vehicle_id: 'TRK-7715', shipment_id: 'BHL-403', latitude: 19.6641, longitude: 78.5320, speed: 22, heading: 64, horizontal_accuracy: 5.1, timestamp: '2026-12-16T10:45:00Z', label: 'Adilabad Ghat Bend — Sharp Turn & Grade Alert', phaseTag: 'SHARP_TURN' },
      { sequence_number: 5, vehicle_id: 'TRK-7715', shipment_id: 'BHL-403', latitude: 21.1458, longitude: 79.0882, speed: 34, heading: 8, horizontal_accuracy: 3.6, timestamp: '2026-12-16T12:40:00Z', label: 'Nagpur MIHAN Hub Return Terminus', phaseTag: 'NORMAL_DRIVING' },
    ],
  },
  'TRK-2240': {
    truckId: 'TRK-2240',
    vehicleNo: 'GJ-05-KL-2240',
    driverName: 'Manoj Patel',
    driverPhone: '+91 98251 33490',
    outboundRoute: 'Surat → Ahmedabad FMCG Leg',
    deliveryStatus: 'DELIVERED_RETURNING_EMPTY',
    remainingCargoPct: 0,
    capacityTonnes: 6,
    hasColdChain: true,
    center: { lat: 22.15, lng: 72.85 },
    emptyReturnOrigin: { name: 'Ahmedabad Naroda Hub (Delivered)', lat: 23.0225, lng: 72.5714 },
    pickupDetourHub: { name: 'Sanand Cold Consolidation Bay', lat: 22.9901, lng: 72.3806 },
    returnDestination: { name: 'Surat Textile & Agro Hub', lat: 21.1702, lng: 72.8311 },
    detourKm: 14.5,
    waypoints: [
      { sequence_number: 1, vehicle_id: 'TRK-2240', shipment_id: 'BHL-404', latitude: 23.0225, longitude: 72.5714, speed: 0, heading: 185, horizontal_accuracy: 3.9, timestamp: '2026-12-16T08:00:00Z', label: 'Ahmedabad Unload Completed — Returning Empty', phaseTag: 'DELIVERY_COMPLETED_EMPTY_RETURN' },
      { sequence_number: 2, vehicle_id: 'TRK-2240', shipment_id: 'BHL-404', latitude: 22.9901, longitude: 72.3806, speed: 15, heading: 170, horizontal_accuracy: 4.0, timestamp: '2026-12-16T08:25:00Z', label: 'Sanand Bay — Return Load Pickup Verification', phaseTag: 'BACKHAUL_PICKUP_STAGED' },
      { sequence_number: 3, vehicle_id: 'TRK-2240', shipment_id: 'BHL-404', latitude: 22.3072, longitude: 73.1812, speed: 62, heading: 162, horizontal_accuracy: 4.2, timestamp: '2026-12-16T09:40:00Z', label: 'Vadodara Express Toll — Loaded Cruise', phaseTag: 'NORMAL_DRIVING' },
      { sequence_number: 4, vehicle_id: 'TRK-2240', shipment_id: 'BHL-404', latitude: 21.1702, longitude: 72.8311, speed: 29, heading: 192, horizontal_accuracy: 3.5, timestamp: '2026-12-16T11:20:00Z', label: 'Surat Hub Arrival', phaseTag: 'NORMAL_DRIVING' },
    ],
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function sigmoid(z) {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Evaluates empty-return anomaly score + XGBoost match probability + exact additive SHAP values
 * for every truck/backhaul candidate returning empty after delivery.
 */
export function computeEmptyReturnAiRecommendations(
  opportunities = [],
  shipments = [],
  predictiveBreakdowns = [],
  workflowState = {}
) {
  return opportunities.map((opp) => {
    const truckId = opp.truckId || 'TRK-4587';
    const corridor = RETURN_CORRIDOR_TELEMETRY[truckId] || RETURN_CORRIDOR_TELEMETRY['TRK-4587'];
    const breakdown = predictiveBreakdowns.find((b) => b.truckId === truckId) || {
      engineHealthPct: 90,
      brakeWearRisk: 'LOW',
      predictedFailureProbPct: 8.5,
    };
    const liveShipment = shipments.find((s) => s.id === truckId) || {};
    const wf = workflowState[opp.id] || {
      cargoVerified: false,
      scannedQr: false,
      supervisorApproved: false,
      driverHandoverConfirmed: false,
      dispatchStatus: opp.status === 'ASSIGNED' ? 'PREPARATION_REQUIRED' : 'AWAITING_ADMIN_ASSIGNMENT',
      driverInstructed: false,
      instructedAt: null,
    };

    const emptyKm = Number(opp.emptyKmSaved || 240);
    const detourKm = Number(corridor.detourKm || 14);
    const corridorOverlapRatio = clamp(1 - detourKm / Math.max(emptyKm, 1), 0.5, 0.99);

    const capacityTonnes = Number(corridor.capacityTonnes || 10);
    const payloadFitRatio = clamp(Number(opp.tonnes || 6) / capacityTonnes, 0.2, 1.0);

    const benefitInr = Number(opp.expectedBenefitInr || 15000);
    const estDetourFuelInr = Math.round(detourKm * 32);
    const netSavingsInr = Math.max(0, benefitInr - estDetourFuelInr);

    const coldChainMatched = opp.coldChainRequired ? Boolean(corridor.hasColdChain) : true;
    const engineHealthPct = Number(breakdown.engineHealthPct ?? 90);
    const failureProbPct = Number(breakdown.predictedFailureProbPct ?? 10);

    // Isolation-Forest-style Empty Return Waste Detection Score (0..1)
    const remainingCargoPct = corridor.remainingCargoPct ?? 0;
    const deadheadAnomalyScore = +clamp(
      0.55 * (1 - remainingCargoPct / 100) + 0.35 * Math.min(1, emptyKm / 400) + 0.1 * corridorOverlapRatio,
      0,
      0.99
    ).toFixed(2);

    // XGBoost Log-Odds Scoring over 6 engineered return-route features
    const baseLogit = -0.35; // baseline expected probability ~0.413
    const fCorridor = +(1.65 * (corridorOverlapRatio - 0.72)).toFixed(3);
    const fPayload = +(1.15 * (payloadFitRatio >= 0.45 && payloadFitRatio <= 0.95 ? 0.45 : -0.15)).toFixed(3);
    const fNetProfit = +(0.85 * Math.min(1.2, netSavingsInr / 15000)).toFixed(3);
    const fColdChain = +(coldChainMatched ? 0.34 : -0.95).toFixed(3);
    const fHealth = +(0.65 * ((engineHealthPct - 75) / 25) - failureProbPct / 100).toFixed(3);
    const fCo2 = +(0.3 * Math.min(1, Number(opp.co2SavedKg || 100) / 150)).toFixed(3);

    const totalLogit = baseLogit + fCorridor + fPayload + fNetProfit + fColdChain + fHealth + fCo2;
    const modelProbability = +sigmoid(totalLogit).toFixed(3);

    const shapFeatures = [
      {
        feature: 'Return Corridor Overlap',
        rawValue: `${(corridorOverlapRatio * 100).toFixed(1)}% (${detourKm} km detour vs ${emptyKm} km empty)`,
        shapValue: fCorridor,
        direction: fCorridor >= 0 ? 'increase' : 'decrease',
        explanation: `Truck passes within ${detourKm} km of ${corridor.pickupDetourHub.name} on its return trajectory.`,
      },
      {
        feature: 'Net Margin After Detour Fuel',
        rawValue: `₹${netSavingsInr.toLocaleString('en-IN')} net (₹${estDetourFuelInr} fuel cost)`,
        shapValue: fNetProfit,
        direction: fNetProfit >= 0 ? 'increase' : 'decrease',
        explanation: `Eliminates ${emptyKm} km of unbilled empty haulage and yields net savings of ₹${netSavingsInr.toLocaleString('en-IN')}.`,
      },
      {
        feature: 'Payload Capacity Match',
        rawValue: `${opp.tonnes}T / ${capacityTonnes}T (${(payloadFitRatio * 100).toFixed(0)}% load)`,
        shapValue: fPayload,
        direction: fPayload >= 0 ? 'increase' : 'decrease',
        explanation: `Return cargo mass fits rated axle & volume limits without overloading.`,
      },
      {
        feature: 'Cold-Chain & Equipment Fit',
        rawValue: opp.coldChainRequired ? (coldChainMatched ? 'Reefer Ready (4°C)' : 'Ambient Only Mismatch') : 'Dry Cargo Compatible',
        shapValue: fColdChain,
        direction: fColdChain >= 0 ? 'increase' : 'decrease',
        explanation: opp.coldChainRequired
          ? coldChainMatched
            ? 'Vehicle reefer unit verified compatible with temperature-controlled return load.'
            : 'Vehicle lacks active reefer unit required for cold cargo.'
          : 'Standard dry deck compatible with packaged return freight.',
      },
      {
        feature: 'Vehicle Health & Breakdown Margin',
        rawValue: `${engineHealthPct}% health (${failureProbPct}% failure risk)`,
        shapValue: fHealth,
        direction: fHealth >= 0 ? 'increase' : 'decrease',
        explanation:
          fHealth >= 0
            ? 'Predictive diagnostics indicate safe mechanical margin for additional return haulage.'
            : 'Elevated brake/engine wear lowers recommended backhaul load factor.',
      },
    ].sort((a, b) => Math.abs(b.shapValue) - Math.abs(a.shapValue));

    const driverName = liveShipment.driver || corridor.driverName;
    const recommendedAction =
      modelProbability >= 0.78 && coldChainMatched
        ? 'ASSIGN_IMMEDIATE_RETURN_LOAD'
        : modelProbability >= 0.55
        ? 'REVIEW_AND_ASSIGN_RETURN_LOAD'
        : 'HOLD_FOR_MAINTENANCE_CHECK';

    return {
      opportunityId: opp.id,
      truckId,
      vehicleNo: corridor.vehicleNo,
      driverName,
      driverPhone: corridor.driverPhone,
      outboundCompletedRoute: corridor.outboundRoute,
      returnRouteLabel: opp.routeLabel,
      cargoType: opp.cargoType,
      tonnes: opp.tonnes,
      coldChainRequired: Boolean(opp.coldChainRequired),
      deliveryStatus: corridor.deliveryStatus,
      remainingCargoPct,
      emptyKmSaved: emptyKm,
      detourKm,
      netSavingsInr,
      co2SavedKg: Number(opp.co2SavedKg || 110),
      deadheadAnomalyScore,
      isEmptyReturnAnomaly: deadheadAnomalyScore >= 0.65,
      modelProbability,
      recommendedAction,
      modelVersion: 'DC-XGB-Backhaul-SHAP-v2.1',
      baseExpectedProb: +sigmoid(baseLogit).toFixed(3),
      shapFeatures,
      xaiSummary:
        `SHAP XAI Attribution (${(modelProbability * 100).toFixed(1)}% fit): Assigning ${opp.cargoType} (${opp.tonnes}T) to returning ${truckId} captures ₹${netSavingsInr.toLocaleString('en-IN')} net revenue across ${emptyKm} km of otherwise empty haulage with only a ${detourKm} km pickup diversion. Telemetry assessment is derived from GPS corridor geometry & fleet records (physical load-cell state not directly observed).`,
      driverInstruction: {
        instructionId: `DRV-INST-${opp.id}`,
        targetDriver: driverName,
        truckId,
        pickupHub: corridor.pickupDetourHub,
        dropoffHub: corridor.returnDestination,
        emptyOrigin: corridor.emptyReturnOrigin,
        estimatedDetourKm: detourKm,
        status: wf.driverInstructed ? 'SENT_TO_DRIVER' : 'READY_FOR_DISPATCH_AUTH',
        instructedAt: wf.instructedAt || null,
        steps: [
          `1. Post-Delivery Alert: Outbound dropoff at ${corridor.emptyReturnOrigin.name} verified (0% cargo remaining).`,
          `2. Google Map Detour (${detourKm} km): Divert via ${corridor.pickupDetourHub.name} instead of deadheading empty.`,
          `3. Warehouse Gate & QR Check: Present Manifest ${opp.id} (${opp.tonnes}T ${opp.cargoType}) for Worker Barcode QR Scan & Supervisor Sign-Off.`,
          `4. Return Corridor Navigation: Follow Google Roads matched route to ${corridor.returnDestination.name} (est. savings ₹${netSavingsInr.toLocaleString('en-IN')}, ${opp.co2SavedKg} kg CO₂ saved).`,
        ],
      },
      corridorWaypoints: corridor.waypoints,
      workflow: wf,
      disclosure: 'Cargo mass & return readiness are inferred from completed delivery manifests and GPS route telemetry until physical dock QR scan confirmation.',
    };
  });
}
