import React, { useState, useEffect } from 'react';
import { Upload, X, FileSpreadsheet, CheckCircle2, Sparkles, Database, ArrowRight, RefreshCw } from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

const SAMPLE_TEMPLATES = {
  orders: {
    label: 'Customer & Admin Orders (CSV)',
    format: 'csv',
    data: `orderId,customer,product,priority,status,eta,amount,warehouse,trackingId
ORD-9101,Praveen,Medical Cold-Chain Vaccine Box,P1 Urgent,In Transit,1h 45m (Synced Live),24500,Pune Hub,TRK-4587
ORD-9102,Praveen,Smart Industrial Sensor Kit,P2 High,Confirmed,3h 10m,16800,Mumbai Hub,TRK-2940`,
  },
  shipments: {
    label: 'Live Fleet GPS Telemetry (JSON)',
    format: 'json',
    data: JSON.stringify(
      [
        {
          vehicle_id: 'TRK-4587',
          latitude: 18.755,
          longitude: 73.405,
          speedKmH: 68,
          temperature: '32°C',
          currentWaypoint: 'Lonavala Express Bypass (Imported Live)',
        },
        {
          vehicle_id: 'TRK-3721',
          latitude: 12.9716,
          longitude: 77.5946,
          speedKmH: 61,
          temperature: '4.3°C',
          currentWaypoint: 'Bengaluru Electronic City Gate',
        },
      ],
      null,
      2
    ),
  },
  backhaul: {
    label: 'Backhaul Return Loads (CSV)',
    format: 'csv',
    data: `origin,destination,tonnes,expectedBenefitInr,profitability,truckId,cargoType,customer
Chennai,Bengaluru,9.0,19200,High Profitability,TRK-3721,Auto Precision Components,Praveen (Consolidated Return)`,
  },
  alerts: {
    label: 'Fleet Incident / Telemetry Alerts (JSON)',
    format: 'json',
    data: JSON.stringify(
      [
        {
          truckId: 'TRK-4587',
          type: 'Temperature Deviation',
          severity: 'Medium',
          location: 'Lonavala Climb NH-48',
          rootCause: 'Reefer compressor fluctuation +1.8°C above setpoint',
          recommendedAction: 'Auto-adjust compressor duty cycle to 92%',
        },
      ],
      null,
      2
    ),
  },
};

export function RealtimeDataImportModal() {
  const { isImportModalOpen, setIsImportModalOpen, importRealtimeData } = useSystemState();
  const [datasetType, setDatasetType] = useState('orders');
  const [format, setFormat] = useState('csv');
  const [rawData, setRawData] = useState(SAMPLE_TEMPLATES.orders.data);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [provenance, setProvenance] = useState(null);
  const [syncingTrusted, setSyncingTrusted] = useState(false);

  useEffect(() => {
    if (!isImportModalOpen) return;
    fetch('/api/datasets/provenance')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProvenance(d))
      .catch(() => {});
  }, [isImportModalOpen]);

  if (!isImportModalOpen) return null;

  const handleSyncTrusted = async () => {
    setSyncingTrusted(true);
    try {
      const res = await fetch('/api/datasets/sync-trusted', { method: 'POST' });
      if (res.ok) {
        const d = await res.json();
        if (d.provenance) setProvenance(d.provenance);
        setResult({ message: 'Synced Kaggle Delhivery, DataCo, CISA KEV & Open-Meteo datasets!' });
      }
    } finally {
      setSyncingTrusted(false);
    }
  };

  const handleTemplateSelect = (type) => {
    setDatasetType(type);
    const tpl = SAMPLE_TEMPLATES[type];
    setFormat(tpl.format);
    setRawData(tpl.data);
    setResult(null);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    setFormat(isCsv ? 'csv' : 'json');
    const reader = new FileReader();
    reader.onload = () => {
      setRawData(String(reader.result || ''));
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await importRealtimeData({
        datasetType,
        format,
        rawData,
        sourceLabel: `Realtime ${format.toUpperCase()} Import (${datasetType})`,
      });
      setResult(res);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden text-xs">
        <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900">Real-Time Data Import Engine (CSV / JSON)</h2>
              <p className="text-[11px] text-slate-500">
                Ingests live orders, GPS telemetry, backhaul loads & alerts across Admin &amp; Customer Dashboards
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsImportModalOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Verified External Kaggle & Official Dataset Provenance Box */}
          {provenance?.sources?.length > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Active Trusted External Datasets (Admin &amp; Worker Stores)</span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncTrusted}
                  disabled={syncingTrusted}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingTrusted ? 'animate-spin' : ''}`} />
                  <span>{syncingTrusted ? 'Syncing...' : 'Re-Sync Trusted Feeds'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {provenance.sources.map((s) => (
                  <div key={s.id} className="bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5">
                    <div className="font-bold text-slate-900 truncate">{s.title}</div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {s.origin} &bull; <strong>{Number(s.rowsIngested).toLocaleString()}</strong> rows
                    </div>
                  </div>
                ))}
              </div>
              {provenance.mlEvaluation && (
                <div className="text-[10px] font-mono text-emerald-900">
                  Chronological Delhivery XGBoost Holdout ({provenance.mlEvaluation.test_rows} trips): Acc{' '}
                  {(provenance.mlEvaluation.accuracy * 100).toFixed(1)}% &bull; Macro F1{' '}
                  {provenance.mlEvaluation.macro_f1}
                </div>
              )}
            </div>
          )}

          {/* Dataset Type Pills */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">1. Select Target Operational Stream</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(SAMPLE_TEMPLATES).map(([key, tpl]) => (
                <button
                  key={key}
                  onClick={() => handleTemplateSelect(key)}
                  className={`px-3 py-2 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                    datasetType === key
                      ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="capitalize font-bold">{key}</div>
                  <div className="text-[10px] text-slate-500 truncate">{tpl.format.toUpperCase()} Sync</div>
                </button>
              ))}
            </div>
          </div>

          {/* File Upload + Format Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <label className="flex items-center gap-2 text-blue-700 font-bold cursor-pointer hover:underline">
              <Upload className="w-4 h-4" />
              <span>Upload .CSV or .JSON file</span>
              <input type="file" accept=".csv,.json,.txt" onChange={handleFileUpload} className="hidden" />
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Format:</span>
              {['csv', 'json'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`px-2.5 py-1 rounded-md font-mono font-bold uppercase text-[10px] cursor-pointer ${
                    format === f ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Payload Editor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">2. Real-Time Payload</label>
              <span className="text-[10px] text-slate-400">Broadcasts via SSE to Admin Overview &amp; Customer Portal</span>
            </div>
            <textarea
              value={rawData}
              onChange={(e) => setRawData(e.target.value)}
              rows={8}
              className="w-full p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {result?.success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{result.message}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={() => setIsImportModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleImport}
              disabled={busy || !rawData.trim()}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{busy ? 'Importing & Syncing...' : 'Import & Sync in Real-Time'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
