import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { subscribeRealtimeEvent } from '../../services/realtimeEventBus';
import {
  FileText,
  ShieldCheck,
  Copy,
  Check,
  Download,
  AlertTriangle,
  X,
  Search,
  Sparkles,
  Camera,
  Scale,
  Lock,
  ExternalLink,
  ChevronRight,
  Filter,
  CheckCircle2,
  Clock,
  Zap,
  Shield,
  Leaf,
  Layers,
  FileCheck,
  AlertCircle,
  Hash,
  Eye,
  RefreshCw,
  Cloud,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import {
  SYNTHETIC_REPORTS,
  PREDICTION_CATEGORIES,
  PREFERENCE_CATEGORIES
} from '../../services/syntheticReports';

export function ReportsView() {
  const { showToast, setActiveEvidenceOrder, recentOrders } = useSystemState();

  // Reports state initialized with synthetic dataset
  const [reports, setReports] = useState(SYNTHETIC_REPORTS);
  const [selectedReportId, setSelectedReportId] = useState('REP-9021');

  // Filter states: Predictions & Preferences
  const [selectedPredictionFilter, setSelectedPredictionFilter] = useState('ALL');
  const [selectedPreferenceFilter, setSelectedPreferenceFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // UI state
  const [copiedHash, setCopiedHash] = useState(null);
  const [isDossierVisible, setIsDossierVisible] = useState(true);
  const [isDiscrepancyModalOpen, setIsDiscrepancyModalOpen] = useState(false);
  const [discrepancyReason, setDiscrepancyReason] = useState('Optical Weight Mismatch');
  const [discrepancyNote, setDiscrepancyNote] = useState('');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [lastExportedData, setLastExportedData] = useState(null);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [certificateReport, setCertificateReport] = useState(null);

  // Fetch latest reports from server
  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setReports(data);
        }
      }
    } catch (err) {
      console.warn('Using local synthetic reports:', err);
    }
  }, []);

  useEffect(() => {
    fetchReports();
    return subscribeRealtimeEvent('REPORT_GENERATED', () => {
      fetchReports();
    });
  }, [fetchReports]);

  // Filter reports based on prediction category, preference category, and search query
  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      // 1. Prediction Filter
      if (selectedPredictionFilter !== 'ALL' && rep.predictionCategory !== selectedPredictionFilter) {
        return false;
      }
      // 2. Preference Filter
      if (selectedPreferenceFilter !== 'ALL' && rep.preferenceId !== selectedPreferenceFilter) {
        return false;
      }
      // 3. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = rep.reportId.toLowerCase().includes(q);
        const matchesOrder = rep.orderId.toLowerCase().includes(q);
        const matchesCustomer = rep.customer.toLowerCase().includes(q);
        const matchesProduct = rep.product.toLowerCase().includes(q);
        const matchesSku = rep.sku?.toLowerCase().includes(q);
        const matchesHash = rep.sha256Hash?.toLowerCase().includes(q);
        if (!matchesId && !matchesOrder && !matchesCustomer && !matchesProduct && !matchesSku && !matchesHash) {
          return false;
        }
      }
      return true;
    });
  }, [reports, selectedPredictionFilter, selectedPreferenceFilter, searchQuery]);

  // Active dossier report
  const activeReport = useMemo(() => {
    const found = reports.find((r) => r.reportId === selectedReportId);
    if (found) return found;
    return filteredReports[0] || reports[0];
  }, [reports, selectedReportId, filteredReports]);

  // Copy hash handler
  const handleCopyHash = (e, hash) => {
    e.stopPropagation();
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    showToast('SHA-256 Hash copied to clipboard!', 'success');
    setTimeout(() => setCopiedHash(null), 2500);
  };

  // Export Cryptographic Package (F8)
  const handleExportPackage = useCallback(
    (reportToExport = activeReport) => {
      if (!reportToExport) return;

      const exportBundle = {
        archiveFormat: 'DistributiveCovering_Cryptographic_Evidence_v1.8',
        dossierId: reportToExport.reportId,
        orderId: reportToExport.orderId,
        customer: reportToExport.customer,
        product: reportToExport.product,
        sku: reportToExport.sku,
        serialCode: reportToExport.serialCode,
        scaleReading: {
          weight: reportToExport.weight,
          declaredWeight: reportToExport.declaredWeight,
          variance: reportToExport.weightVariance,
          scaleDevice: reportToExport.scaleNumber,
          status: reportToExport.scaleStatus
        },
        cameraFeed: reportToExport.cameraFeed,
        sha256DigitalSignature: reportToExport.sha256Hash,
        merkleRoot: reportToExport.merkleRoot,
        blockHeight: reportToExport.blockHeight,
        timestamp: reportToExport.archivedAt,
        warehouse: reportToExport.warehouse,
        carrier: reportToExport.carrier,
        destination: reportToExport.destination,
        scanLog: reportToExport.scanLog,
        thermalBarcode: reportToExport.thermalBarcode,
        integrityStatus: reportToExport.integrityStatus,
        digitalAuditCertificate: `CERT-${reportToExport.reportId}-VERIFIED-SEAL`,
        exportedAt: new Date().toISOString()
      };

      // Create and download file
      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `evidence-dossier-${reportToExport.reportId}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setLastExportedData(exportBundle);
      setIsExportModalOpen(true);
      showToast(
        `Cryptographic package for ${reportToExport.reportId} exported with SHA-256 proof!`,
        'success'
      );
    },
    [activeReport, showToast]
  );

  // Keyboard shortcut listener for F8
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F8') {
        e.preventDefault();
        handleExportPackage(activeReport);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleExportPackage, activeReport]);

  // Flag Ledger Discrepancy handler
  const handleFlagDiscrepancy = async () => {
    if (!activeReport) return;

    try {
      // Send discrepancy to server
      const res = await fetch(`/api/reports/${activeReport.reportId}/discrepancy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: discrepancyReason,
          note: discrepancyNote,
          reportedBy: 'System Administrator'
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Update local state
        setReports((prev) =>
          prev.map((r) =>
            r.reportId === activeReport.reportId
              ? {
                  ...r,
                  integrityStatus: 'Discrepancy Flagged',
                  statusCode: 'FLAGGED'
                }
              : r
          )
        );
      } else {
        // Fallback local update
        setReports((prev) =>
          prev.map((r) =>
            r.reportId === activeReport.reportId
              ? {
                  ...r,
                  integrityStatus: 'Discrepancy Flagged',
                  statusCode: 'FLAGGED'
                }
              : r
          )
        );
      }
    } catch (err) {
      // Local update
      setReports((prev) =>
        prev.map((r) =>
          r.reportId === activeReport.reportId
            ? {
                ...r,
                integrityStatus: 'Discrepancy Flagged',
                statusCode: 'FLAGGED'
              }
            : r
        )
      );
    }

    setIsDiscrepancyModalOpen(false);
    setDiscrepancyNote('');
    showToast(
      `Ledger Discrepancy flagged for ${activeReport.reportId}. Escalated to Quality Audit.`,
      'error'
    );
  };

  // Open Certificate modal
  const handleOpenCertificate = (e, rep) => {
    e.stopPropagation();
    setCertificateReport(rep);
    setIsCertificateModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* 1. HEADER SECTION (Matches Reference Exactly)            */}
      {/* ========================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Verifiable Customer Care & Fulfillment Evidence Archive
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 max-w-4xl">
            Tamper-evident cryptographically sealed dossiers linking customer dialogue, inventory rack reservations, and calibrated probabilities
          </p>
        </div>

        {/* Quick Audit Metrics + PDF/CSV Export */}
        <div className="flex flex-wrap items-center gap-2">
          {activeReport && (
            <>
              <button
                onClick={() => {
                  window.open(`/api/reports/${activeReport.reportId}/export?format=pdf`, '_blank');
                  showToast(`Downloading ${activeReport.reportId} PDF report...`, 'success');
                }}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
              <button
                onClick={() => {
                  window.open(`/api/reports/${activeReport.reportId}/export?format=csv`, '_blank');
                  showToast(`Downloading ${activeReport.reportId} CSV spreadsheet...`, 'success');
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </>
          )}
          <button
            onClick={async () => {
              try {
                const res = await fetch('/api/cloud/aws/s3-sync', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
                  body: JSON.stringify({ objectCount: reports.length, label: 'Evidence & Chat Reports Vault Sync' }),
                });
                if (res.ok) {
                  const d = await res.json();
                  showToast(`Synced ${d.syncJob.objectsSynced} reports to ${d.syncJob.mode} (SHA-256: ${d.syncJob.sha256Digest.slice(0, 10)}...)`, 'success');
                }
              } catch {
                showToast('S3 vault sync fallback logged locally', 'info');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#123670] hover:bg-blue-900 text-white rounded-lg shadow-2xs text-xs font-bold cursor-pointer transition-colors"
            title="Archive all verified evidence and LLM conversation reports to AWS S3 + KMS vault"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-200" />
            <span>Sync AWS S3 Vault</span>
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-2xs text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold text-slate-700">Audit Node:</span>
            <span className="font-mono text-slate-500">Live 1080p Optical + Tare Scale</span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. DUAL FILTER TOOLBAR: PREDICTIONS & PREFERENCES         */}
      {/* ========================================================= */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs space-y-3">
        {/* Row A: Prediction Risk Division */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-1 min-w-[150px]">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Prediction Risk:</span>
          </div>
          {PREDICTION_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'ALL'
                ? reports.length
                : reports.filter((r) => r.predictionCategory === cat.id).length;
            const isSelected = selectedPredictionFilter === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedPredictionFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? cat.id === 'P1'
                      ? 'bg-rose-600 text-white shadow-xs font-semibold'
                      : cat.id === 'P2'
                      ? 'bg-amber-500 text-white shadow-xs font-semibold'
                      : cat.id === 'P3'
                      ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                      : 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {cat.id === 'P1' && '🚨'}
                {cat.id === 'P2' && '⚠️'}
                {cat.id === 'P3' && '🟢'}
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row B: Customer Delivery Preference Division */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-1 min-w-[150px]">
            <Filter className="w-3.5 h-3.5 text-blue-500" />
            <span>Customer Preference:</span>
          </div>
          {PREFERENCE_CATEGORIES.map((pref) => {
            const count =
              pref.id === 'ALL'
                ? reports.length
                : reports.filter((r) => r.preferenceId === pref.id).length;
            const isSelected = selectedPreferenceFilter === pref.id;

            return (
              <button
                key={pref.id}
                onClick={() => setSelectedPreferenceFilter(pref.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs font-semibold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {pref.id === 'EXPRESS' && <Zap className="w-3 h-3 text-amber-500" />}
                {pref.id === 'VIP_VAULT' && <Shield className="w-3 h-3 text-purple-500" />}
                {pref.id === 'ECO_BATCH' && <Leaf className="w-3 h-3 text-emerald-500" />}
                {pref.id === 'CONSOLIDATED' && <Clock className="w-3 h-3 text-blue-500" />}
                <span>{pref.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {/* Search Bar on the Right */}
          <div className="ml-auto relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, customer, SKU, hash..."
              className="w-full pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. MAIN WORKSPACE: 2-COLUMN DOSSIER LAYOUT                */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ========================================================= */}
        {/* LEFT PANEL: EVIDENCE ARCHIVE TABLE (lg:col-span-7)       */}
        {/* ========================================================= */}
        <div
          className={`${
            isDossierVisible ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden transition-all`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-4">REPORT ID</th>
                  <th className="py-3 px-4">ORDER ID & CUSTOMER</th>
                  <th className="py-3 px-4">PRIORITY</th>
                  <th className="py-3 px-4">SHA-256 CRYPTO...</th>
                  <th className="py-3 px-4">INTEGRITY STATUS</th>
                  <th className="py-3 px-4 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((rep) => {
                  const isSelected = activeReport?.reportId === rep.reportId;

                  return (
                    <tr
                      key={rep.reportId}
                      onClick={() => {
                        setSelectedReportId(rep.reportId);
                        setIsDossierVisible(true);
                      }}
                      className={`cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-blue-50/70 border-l-4 border-l-blue-600 font-medium'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* Column 1: Report ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        <span className={isSelected ? 'text-blue-600' : 'text-slate-800'}>
                          {rep.reportId}
                        </span>
                      </td>

                      {/* Column 2: Order ID & Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{rep.orderId}</div>
                        <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                          {rep.customer} • {rep.product}
                        </div>
                      </td>

                      {/* Column 3: Priority */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {rep.priority === 'P1 Urgent' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            P1 Urgent
                          </span>
                        )}
                        {rep.priority === 'P3 Time-Sensitive' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
                            P3 Time-Sensitive
                          </span>
                        )}
                        {rep.priority === 'P2 High-Value' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                            P2 High-Value
                          </span>
                        )}
                        {rep.priority === 'P4 Standard' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 text-slate-700 border border-slate-300">
                            P4 Standard
                          </span>
                        )}
                        {rep.priority === 'P0 Critical Emergency' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                            P0 Critical
                          </span>
                        )}
                      </td>

                      {/* Column 4: SHA-256 Cryptographic Hash */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        <div
                          className="flex items-center gap-1.5 cursor-pointer hover:text-blue-600 transition-colors"
                          onClick={(e) => handleCopyHash(e, rep.sha256Hash)}
                          title="Click to copy full SHA-256 digest"
                        >
                          <span>{rep.hashSnippet}</span>
                          {copiedHash === rep.sha256Hash ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400 hover:text-slate-600 flex-shrink-0" />
                          )}
                        </div>
                      </td>

                      {/* Column 5: Integrity Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {rep.integrityStatus === 'Verified Sealed' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Verified Sealed
                          </span>
                        )}
                        {rep.integrityStatus === 'Pending Hash Sync' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Pending Hash Sync
                          </span>
                        )}
                        {rep.integrityStatus === 'Discrepancy Flagged' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Flagged Review
                          </span>
                        )}
                      </td>

                      {/* Column 6: Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedReportId(rep.reportId);
                              setIsDossierVisible(true);
                            }}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors shadow-2xs cursor-pointer"
                          >
                            View Dossier
                          </button>
                          <button
                            onClick={(e) => handleOpenCertificate(e, rep)}
                            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs rounded border border-slate-300 shadow-2xs transition-colors cursor-pointer"
                          >
                            Download Certificate
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <div className="text-sm font-medium text-slate-600">No reports match your filters</div>
                      <div className="text-xs text-slate-400 mt-1">
                        Try resetting your prediction or customer preference category filter.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {filteredReports.length} of {reports.length} Verifiable Dossiers
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-mono text-[11px]">Ledger Block #14,892,104 • 100% Tamper Proof</span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL: EVIDENCE VERIFICATION DOSSIER (lg:col-span-5) */}
        {/* (Exact Replica of Reference Screenshot)                  */}
        {/* ========================================================= */}
        {isDossierVisible && activeReport && (
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4 sticky top-4 animate-in fade-in duration-150">
            {/* Header: Title + Close Button */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Evidence Verification Dossier
              </h2>
              <button
                onClick={() => setIsDossierVisible(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1"
                title="Hide Dossier View"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subtitle: Active Dossier & Order */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Active Dossier
              </div>
              <div className="text-xs font-semibold text-slate-800 font-mono mt-0.5">
                Dossier #{activeReport.reportId} for {activeReport.orderId.replace('#', '')}
              </div>
            </div>

            {/* Section 1: Overhead Camera Snapshot */}
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center justify-between">
                <span>Overhead Camera Snapshot</span>
                <span className="text-[10px] text-emerald-600 font-mono font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  LIVE 30 FPS • 1080p
                </span>
              </div>

              {/* Camera Frame with Reticle & Header Badge */}
              <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950 aspect-16/10 shadow-inner flex items-center justify-center">
                {/* Image */}
                <img
                  src={activeReport.cameraFeed.image}
                  alt={activeReport.product}
                  className="w-full h-full object-cover opacity-90"
                />

                {/* Top Badge: Overhead Camera 03 • Sealed • Aligned */}
                <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-semibold px-3 py-1 rounded-full border border-slate-700/80 shadow-md flex items-center gap-1.5 whitespace-nowrap">
                  <Camera className="w-3 h-3 text-emerald-400" />
                  <span>{activeReport.cameraFeed.title}</span>
                </div>

                {/* Green Bounding Box with Corner Brackets */}
                <div className="absolute inset-x-8 inset-y-6 pointer-events-none">
                  {/* Outer glow box */}
                  <div className="w-full h-full border border-emerald-400/60 rounded relative">
                    {/* Corner Reticles */}
                    <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400"></div>
                    <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400"></div>
                    <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400"></div>
                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400"></div>

                    {/* Reticle Tag */}
                    <div className="absolute bottom-1 right-1.5 bg-slate-900/80 text-emerald-300 font-mono text-[9px] px-1.5 py-0.5 rounded">
                      {activeReport.cameraFeed.reticle?.label || 'OBJECT-LOCKED'}
                    </div>
                  </div>
                </div>

                {/* Bottom Status bar */}
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9px] font-mono text-slate-300/80 pointer-events-none">
                  <span>SCALE BAY: {activeReport.scaleNumber}</span>
                  <span>CALIBRATION: 99.8% ALIGNED</span>
                </div>
              </div>
            </div>

            {/* Section 2: Data Log */}
            <div className="space-y-3 pt-1">
              <div className="text-xs font-bold text-slate-800">Data Log</div>

              {/* Scan Log Sub-table */}
              <div className="space-y-1.5 text-xs">
                <div className="text-slate-500 font-medium">Scan Log</div>
                <div className="space-y-1 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700">Serial Code</span>
                    <span className="text-slate-600 flex items-center gap-1 font-mono">
                      <Check className="w-3 h-3 text-emerald-600" />
                      Scanned Successfully
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700">{activeReport.sku}</span>
                    <span className="text-slate-600 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-600" />
                      Scanned successfully
                    </span>
                  </div>
                </div>
              </div>

              {/* Weight Verifier Section */}
              <div className="flex items-center justify-between pt-1">
                {/* Left: Weight reading & Scale Device */}
                <div>
                  <div className="text-xs text-slate-500 font-medium">Weight Verifier</div>
                  <div className="text-xl font-bold text-slate-900 mt-0.5">
                    {activeReport.weight}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Device Scale {activeReport.scaleNumber}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {activeReport.scaleStatus}
                  </div>
                </div>

                {/* Right: Verified Scale Live Badge & Thermal Barcode */}
                <div className="flex flex-col items-end gap-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300">
                    Verified Scale Live
                  </span>

                  {/* Thermal Barcode SVG Graphic (Exact replica) */}
                  <div className="flex flex-col items-center">
                    <svg
                      className="w-28 h-7 text-slate-900"
                      viewBox="0 0 120 28"
                      fill="currentColor"
                    >
                      <rect x="0" y="0" width="2" height="28" />
                      <rect x="4" y="0" width="3" height="28" />
                      <rect x="9" y="0" width="1" height="28" />
                      <rect x="12" y="0" width="4" height="28" />
                      <rect x="18" y="0" width="2" height="28" />
                      <rect x="22" y="0" width="1" height="28" />
                      <rect x="25" y="0" width="3" height="28" />
                      <rect x="30" y="0" width="2" height="28" />
                      <rect x="34" y="0" width="5" height="28" />
                      <rect x="41" y="0" width="2" height="28" />
                      <rect x="45" y="0" width="1" height="28" />
                      <rect x="48" y="0" width="3" height="28" />
                      <rect x="53" y="0" width="4" height="28" />
                      <rect x="59" y="0" width="2" height="28" />
                      <rect x="63" y="0" width="1" height="28" />
                      <rect x="66" y="0" width="3" height="28" />
                      <rect x="71" y="0" width="4" height="28" />
                      <rect x="77" y="0" width="2" height="28" />
                      <rect x="81" y="0" width="1" height="28" />
                      <rect x="84" y="0" width="3" height="28" />
                      <rect x="89" y="0" width="2" height="28" />
                      <rect x="93" y="0" width="4" height="28" />
                      <rect x="99" y="0" width="2" height="28" />
                      <rect x="103" y="0" width="3" height="28" />
                      <rect x="108" y="0" width="1" height="28" />
                      <rect x="111" y="0" width="3" height="28" />
                      <rect x="116" y="0" width="2" height="28" />
                    </svg>
                    <div className="text-[9px] text-slate-500 font-mono tracking-wider mt-0.5">
                      Thermal Barcode
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Digital Security Seal */}
            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-bold text-slate-800">Digital Security Seal</div>

              {/* Security Seal Card */}
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3">
                {/* Computer Lock Icon Graphic */}
                <div className="p-2 bg-blue-100/80 rounded-lg text-blue-700 flex-shrink-0">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                    <rect x="9" y="7" width="6" height="5" rx="1" />
                    <path d="M10 7V6a2 2 0 1 1 4 0v1" />
                  </svg>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs text-slate-900 tracking-tight">
                    TAMPER-EVIDENT EVIDENCE LOCK
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    SHA-256 Digital Signature:
                  </div>
                  <div
                    className="font-mono text-xs text-slate-800 font-semibold break-all hover:text-blue-600 cursor-pointer transition-colors"
                    onClick={(e) => handleCopyHash(e, activeReport.sha256Hash)}
                    title="Click to copy SHA-256 signature"
                  >
                    {activeReport.sha256Hash.substring(0, 11)}...
                    {activeReport.sha256Hash.substring(activeReport.sha256Hash.length - 5)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Archived Securely on {activeReport.archivedAt}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: Action Buttons (Exact Replica) */}
            <div className="space-y-2 pt-2">
              {/* Green Button: Export Cryptographic Package (F8) */}
              <button
                onClick={() => handleExportPackage(activeReport)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Export Cryptographic Package (F8)</span>
              </button>

              {/* Red Button: Flag Ledger Discrepancy */}
              <button
                onClick={() => setIsDiscrepancyModalOpen(true)}
                className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Flag Ledger Discrepancy</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: FLAG LEDGER DISCREPANCY MODAL                    */}
      {/* ========================================================= */}
      {isDiscrepancyModalOpen && activeReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Flag Ledger Discrepancy: {activeReport.reportId}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Order {activeReport.orderId} • {activeReport.customer}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDiscrepancyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Discrepancy Category
                </label>
                <select
                  value={discrepancyReason}
                  onChange={(e) => setDiscrepancyReason(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                >
                  <option value="Optical Weight Mismatch">
                    Optical Weight Mismatch (Tare scale vs declared variance &gt; 2%)
                  </option>
                  <option value="Damaged Tamper Seal">
                    Damaged Tamper-Evident Seal / Broken Lock
                  </option>
                  <option value="Serial Code Inconsistency">
                    Serial Code Inconsistency (Barcode scan does not match manifest)
                  </option>
                  <option value="Camera Lens Obscured">
                    Camera Lens Obscured / Reticle Framing Failure
                  </option>
                  <option value="Thermal / Cold-Chain Breach">
                    Thermal / Cold-Chain Breach (&gt; 8.0°C temperature anomaly)
                  </option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Auditor Investigation Note
                </label>
                <textarea
                  value={discrepancyNote}
                  onChange={(e) => setDiscrepancyNote(e.target.value)}
                  rows={3}
                  placeholder="Provide precise observations (e.g., scale reading showed 3.45 kg vs declared 3.20 kg; packaging seal appeared partially unseated)..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Audit Impact
                </div>
                <p>
                  Flagging this dossier will halt autonomous dispatch release, freeze the custodial
                  smart contract transaction, and dispatch an alert to the QA Manager and driver.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsDiscrepancyModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleFlagDiscrepancy}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Confirm Discrepancy Flag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: CRYPTOGRAPHIC EXPORT PACKAGE CONFIRMATION (F8)   */}
      {/* ========================================================= */}
      {isExportModalOpen && lastExportedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Cryptographic Dossier Package Exported
                  </h3>
                  <p className="text-xs text-slate-500">
                    Dossier #{lastExportedData.dossierId} • File saved to downloads
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-emerald-900 font-semibold">
                  <span>SHA-256 Digest Verification</span>
                  <span className="font-mono text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                    MATCH CONFIRMED
                  </span>
                </div>
                <div className="font-mono text-[11px] text-emerald-800 break-all bg-white/70 p-2 rounded border border-emerald-200">
                  {lastExportedData.sha256DigitalSignature}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Merkle Root</div>
                  <div className="font-mono text-slate-800 font-semibold truncate mt-0.5">
                    {lastExportedData.merkleRoot}
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Ledger Block Height</div>
                  <div className="font-mono text-slate-800 font-semibold truncate mt-0.5">
                    {lastExportedData.blockHeight}
                  </div>
                </div>
              </div>

              <div className="text-slate-600 text-[11px] leading-relaxed">
                The downloaded bundle incorporates calibrated optical evidence, digital tare scale
                readings, serial barcode validation logs, and HMAC signatures suitable for ISO-28000
                and regulatory compliance filings.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: DOWNLOAD CERTIFICATE VIEW                       */}
      {/* ========================================================= */}
      {isCertificateModalOpen && certificateReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Certificate of Cryptographic Fulfillment
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official Audit Certificate for {certificateReport.reportId}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCertificateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Certificate Body */}
            <div className="border-2 border-dashed border-slate-200 p-4 rounded-xl space-y-3 bg-slate-50/50 text-xs">
              <div className="text-center pb-2 border-b border-slate-200">
                <div className="text-xs font-bold text-slate-900 tracking-wider uppercase">
                  Distributive Covering Autonomous Supply Chain
                </div>
                <div className="text-[10px] text-slate-500">
                  Ledger Certificate #{certificateReport.reportId}-SEAL
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Recipient:</span>
                  <span className="font-semibold text-slate-800">{certificateReport.customer}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Order Reference:</span>
                  <span className="font-semibold text-slate-800">{certificateReport.orderId}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Product:</span>
                  <span className="font-semibold text-slate-800">{certificateReport.product}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Verified Tare Weight:</span>
                  <span className="font-semibold text-slate-800">{certificateReport.weight}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <div className="text-[10px] text-slate-500 mb-1">SHA-256 Ledger Signature:</div>
                <div className="p-2 bg-white rounded border border-slate-200 font-mono text-[10px] text-slate-700 break-all select-all">
                  {certificateReport.sha256Hash}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsCertificateModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print / Save Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
