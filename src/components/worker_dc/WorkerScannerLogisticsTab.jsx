import React, { useState } from 'react';
import { QrCode, Camera, CheckCircle2, AlertTriangle, Truck, ArrowRight, PackageCheck } from 'lucide-react';

export function WorkerScannerLogisticsTab({
  mode = 'scanner', // 'scanner' | 'logistics'
  workspace,
  onScanCode,
  onVerifyInbound,
  onOutboundDispatch,
}) {
  const [scanType, setScanType] = useState('PRODUCT_QR');
  const [code, setCode] = useState('SKU-005');
  const [qty, setQty] = useState(1);
  const [scanResult, setScanResult] = useState(null);
  const [cameraSimActive, setCameraSimActive] = useState(false);

  const scanHistory = workspace?.scanHistory || [];
  const inbound = workspace?.inboundManifests || [];
  const outbound = workspace?.outboundShipments || [];
  const canApproveDispatch =
    workspace?.role === 'warehouse_supervisor' || workspace?.role === 'warehouse_manager';

  const handleScan = async (e) => {
    e?.preventDefault();
    const res = await onScanCode({ code, scanType, qty });
    setScanResult(res);
  };

  if (mode === 'logistics') {
    return (
      <div className="space-y-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            <span>Inbound &amp; Outbound Logistics Operations</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify inbound goods receipts, temperature & damage checks, outbound packing checklists, driver handovers & synchronized dispatch proofs.
          </p>
        </div>

        {/* Inbound Arrivals */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Inbound Expected Truck Arrivals &amp; Goods Receipt</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {inbound.map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-blue-700">{m.id} &bull; {m.truckId}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      m.status === 'RECEIVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <div className="font-bold text-slate-900">{m.product}</div>
                <div className="text-[11px] text-slate-600">
                  Supplier: {m.supplier} &bull; Dock: <strong>{m.dock}</strong> &bull; Qty: <strong>{m.expectedQty}</strong> &bull; Expected Temp: {m.expectedTempC}
                </div>
                {m.status !== 'RECEIVED' && (
                  <button
                    onClick={() => onVerifyInbound({ manifestId: m.id, receivedQty: m.expectedQty, tempOk: true, damagedCount: 0 })}
                    className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                  >
                    Confirm Goods Receipt, Temp &amp; Register Stock
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Outbound Shipments & Driver Handover */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Outbound Shipment Preparation, QR Verification &amp; Driver Handover</h3>
          <div className="space-y-2.5">
            {outbound.slice(0, 4).map((shp) => (
              <div key={shp.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{shp.id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {shp.trackingNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                      {shp.status}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 mt-1">{shp.productName || 'Enterprise Cargo Load'}</div>
                  <div className="text-[11px] text-slate-500">
                    Driver: <strong>{shp.driver}</strong> &bull; Carrier: {shp.carrier} &bull; ETA: {shp.eta}
                  </div>
                </div>

                <button
                  onClick={() => onOutboundDispatch({ shipmentId: shp.id, driverName: shp.driver, checklistComplete: true })}
                  className={`px-4 py-2 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer ${
                    canApproveDispatch
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                  title={canApproveDispatch ? 'Confirm dispatch & sync Admin + Customer' : 'Requires Warehouse Supervisor/Manager role (enforced on backend)'}
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>{canApproveDispatch ? 'Approve & Issue Proof of Dispatch' : 'Dispatch (Supervisor Approval Required)'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-blue-600" />
            <span>Barcode &amp; QR Operational Scanning Terminal</span>
          </h2>
          <p className="text-xs text-slate-500">
            Verify Products, Shipments, Batches, Racks, Loading &amp; Unloading with duplicate-scan detection synced live to backend.
          </p>
        </div>

        <button
          onClick={() => setCameraSimActive(!cameraSimActive)}
          className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer ${
            cameraSimActive
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{cameraSimActive ? 'Camera Viewport Active' : 'Open Optical Camera'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Scanner Console */}
        <form onSubmit={handleScan} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          {cameraSimActive && (
            <div className="p-4 rounded-xl bg-slate-100 border-2 border-dashed border-blue-400 text-center space-y-1.5">
              <QrCode className="w-10 h-10 text-blue-600 mx-auto" />
              <div className="font-bold text-slate-800">Optical Barcode / QR Reticle Ready</div>
              <div className="text-[11px] text-slate-500">Supports USB Laser Scanners, Camera API, or Manual Code Entry below</div>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">Verification Mode</label>
            <select
              value={scanType}
              onChange={(e) => setScanType(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800"
            >
              <option value="PRODUCT_QR">Product QR Verification</option>
              <option value="SHIPMENT_QR">Shipment QR Verification</option>
              <option value="BATCH_ID">Batch Identification</option>
              <option value="RACK_BIN">Rack &amp; Bin Identification</option>
              <option value="LOADING_VERIFY">Outbound Loading Verification</option>
              <option value="UNLOADING_VERIFY">Inbound Unloading Verification</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Scan / Manual Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SKU-005, TK-001, SHP-1025, RACK-A1"
                className="w-full p-2 rounded-lg border border-slate-200 font-mono text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full p-2 rounded-lg border border-slate-200 font-mono text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['SKU-005', 'TK-001', 'SHP-1025', 'RACK-B1'].map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setCode(preset)}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 font-mono text-[10px] font-bold text-slate-700 cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Verify &amp; Record Scan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {scanResult && (
            <div
              className={`p-3 rounded-xl border flex items-start gap-2 ${
                scanResult.status === 'DUPLICATE_SCAN'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {scanResult.status === 'DUPLICATE_SCAN' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">{scanResult.status}</div>
                <div className="text-[11px]">{scanResult.message}</div>
              </div>
            </div>
          )}
        </form>

        {/* Scan Audit History */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Recent Scan History ({scanHistory.length})</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {scanHistory.map((s) => (
              <div key={s.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{s.code}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[10px] font-bold">
                      {s.scanType}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800 mt-0.5">{s.matchedEntity}</div>
                  <div className="text-[10px] text-slate-500">
                    Location: {s.location} &bull; Qty: {s.qtyVerified} &bull; By: {s.scannedBy}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
