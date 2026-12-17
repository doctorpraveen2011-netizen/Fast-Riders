import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  EyeOff,
  Activity,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Users,
  Cloud,
  FileCheck,
  Gavel,
  RefreshCw,
  Sliders,
  Play,
} from 'lucide-react';

const SOC_MODULES = [
  { id: 'overview', label: '1. Security Overview', icon: Shield },
  { id: 'threat_intel', label: '2. Threat Intelligence', icon: ShieldAlert },
  { id: 'dlp', label: '3. Sensitive Data & DLP', icon: EyeOff },
  { id: 'ai_risk', label: '4. AI Risk (15% Engine)', icon: Cpu },
  { id: 'events', label: '5. Event Monitoring', icon: Activity },
  { id: 'rbac', label: '6. Access Control (RBAC)', icon: Users },
  { id: 'vuln', label: '7. Vulnerability Mgmt', icon: FileWarning },
  { id: 'response', label: '8. Incident Response', icon: CheckCircle2 },
  { id: 'cloud_sec', label: '9. Cloud Security', icon: Cloud },
  { id: 'audit', label: '10. Audit & Legal', icon: Gavel },
];

const IR_STEPS = [
  '1. Detect suspicious behaviour',
  '2. Calculate explainable risk score',
  '3. Identify affected systems & accounts',
  '4. Collect immutable logs',
  '5. Generate explainable incident report',
  '6. Recommend containment actions',
  '7. Obtain administrator authorization',
  '8. Execute approved response actions',
  '9. Preserve SHA-256 forensic evidence',
  '10. Generate final & legal summary',
];

function RiskBadge({ score }) {
  if (score >= 80)
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
        Critical ({score}%)
      </span>
    );
  if (score >= 60)
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        High risk ({score}%)
      </span>
    );
  if (score >= 40)
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
        Elevated risk ({score}%)
      </span>
    );
  if (score >= 15)
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
        Early warning ({score}%)
      </span>
    );
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
      Normal ({score}%)
    </span>
  );
}

export function SecurityOperationsCenter({ showToast }) {
  const [activeModule, setActiveModule] = useState('overview');
  const [socData, setSocData] = useState(null);
  const [devsecops, setDevsecops] = useState(null);
  const [cloudData, setCloudData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Interactive 15% Early-Warning Risk Simulator Inputs
  const [simSignals, setSimSignals] = useState({
    failed_auth_attempts: 3,
    unusual_login_location: false,
    api_requests_per_min: 95,
    privilege_escalation_attempts: 0,
    sensitive_download_mb: 12,
    unusual_db_access_count: 8,
    unusual_file_modifications: 0,
    threshold: 15,
  });
  const [riskResult, setRiskResult] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  // DLP Mask Tester
  const [maskInput, setMaskInput] = useState('driver.kumar@distributive.io');
  const [maskType, setMaskType] = useState('EMAIL');
  const [maskOutput, setMaskOutput] = useState(null);

  const loadSoc = useCallback(async () => {
    try {
      const [sRes, dRes, cRes] = await Promise.all([
        fetch('/api/soc/overview'),
        fetch('/api/devsecops/pipeline'),
        fetch('/api/cloud/metrics'),
      ]);
      if (sRes.ok) setSocData(await sRes.json());
      if (dRes.ok) setDevsecops(await dRes.json());
      if (cRes.ok) setCloudData(await cRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSoc();
  }, [loadSoc]);

  const handleEvaluateRisk = async (createAlert = true) => {
    setEvaluating(true);
    try {
      const res = await fetch('/api/soc/risk-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({ ...simSignals, createAlert }),
      });
      if (res.ok) {
        const json = await res.json();
        setRiskResult(json.evaluation);
        await loadSoc();
        if (json.alertCreated) {
          showToast?.(`SOC ${json.evaluation.badge_label} (${json.evaluation.risk_score}%) recorded cleanly.`, 'warning');
        }
      }
    } finally {
      setEvaluating(false);
    }
  };

  const handleContainAlert = async (alertId) => {
    try {
      const res = await fetch(`/api/soc/alerts/${alertId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({
          actionName: 'Administrator Containment: Revoke Session & Seal Forensic Log',
          status: 'CONTAINED',
        }),
      });
      if (res.ok) {
        await loadSoc();
        showToast?.(`Alert ${alertId} contained & SHA-256 forensic hash preserved.`, 'success');
      }
    } catch {}
  };

  const handleGenerateLegalSummary = async (incidentId) => {
    try {
      const res = await fetch('/api/soc/legal-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({
          incidentId,
          topic: `SOC Forensic & Regulatory Compliance Brief (${incidentId})`,
        }),
      });
      if (res.ok) {
        await loadSoc();
        showToast?.('Preliminary Legal Adviser brief generated from verified evidence.', 'success');
      }
    } catch {}
  };

  const handleTestMask = async () => {
    try {
      const res = await fetch('/api/soc/dlp/mask-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: maskInput, type: maskType }),
      });
      if (res.ok) setMaskOutput(await res.json());
    } catch {}
  };

  if (loading && !socData) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
        <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
        <span>Loading Security Operations Center (SIEM + DLP + 15% Early-Warning AI)...</span>
      </div>
    );
  }

  const summary = socData?.summary || {};
  const dlp = socData?.dlpMetrics || {};
  const alerts = socData?.alerts || [];
  const events = socData?.events || [];
  const assets = socData?.sensitiveAssets || [];
  const auditLogs = socData?.auditLogs || [];
  const irActions = socData?.incidentActions || [];
  const rbacRoles = socData?.rbacRoles || {};
  const legalNotes = socData?.legalNotes || [];
  const vulns = devsecops?.vulnerabilities || [];

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-slate-900">
      {/* Navy-Blue SIEM Banner */}
      <div className="px-5 py-3 bg-[#123670] text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-300" />
            <h2 className="font-bold text-sm tracking-wide uppercase">
              AI Security Operations Center (SOC) — Detect → Prevent → Protect → Respond → Recover
            </h2>
          </div>
          <p className="text-[11px] text-blue-100 mt-0.5">
            15% Early-Warning Behavioural Engine • Isolation Forest + XGBoost • DLP Masking • Zero Plaintext Secrets
          </p>
        </div>

        <div className="flex items-center gap-2">
          <RiskBadge score={summary.currentRiskScore ?? 18.4} />
          <button
            onClick={loadSoc}
            className="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-lg text-[11px] font-semibold cursor-pointer"
          >
            Refresh SIEM
          </button>
        </div>
      </div>

      {/* 10 SOC Module Pills */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
        {SOC_MODULES.map((m) => {
          const Icon = m.icon;
          const active = activeModule === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setActiveModule(m.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#123670] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-5 space-y-5 text-xs">
        {/* --------------------------------------------------------------- */}
        {/* MODULE 1: SECURITY OVERVIEW                                      */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Overall Security Health', val: `${summary.securityHealthPct ?? 92.6}%`, sub: 'Continuous telemetry', color: 'text-emerald-700' },
                { label: 'Current Risk Score', val: `${summary.currentRiskScore ?? 24.5}%`, sub: `Early Warning >= ${socData?.earlyWarningThreshold ?? 15}%`, color: 'text-amber-700' },
                { label: 'Threats Detected', val: summary.threatsDetected ?? 3, sub: 'DEMO + SIEM events', color: 'text-slate-900' },
                { label: 'Threats Prevented', val: summary.threatsPrevented ?? 11, sub: 'DLP + Auto-block', color: 'text-blue-700' },
                { label: 'Sensitive Exposure Alerts', val: summary.sensitiveDataExposureAlerts ?? 1, sub: 'DLP guarded', color: 'text-rose-700' },
                { label: 'Suspicious Login Attempts', val: summary.suspiciousLoginAttempts ?? 1, sub: 'Geo/credential probes', color: 'text-amber-700' },
                { label: 'Active Security Incidents', val: summary.activeSecurityIncidents ?? 2, sub: 'Investigation queue', color: 'text-rose-700' },
                { label: 'Protected Assets', val: summary.protectedAssets ?? 13, sub: 'Hubs + PII + Keys', color: 'text-emerald-700' },
              ].map((kpi) => (
                <div key={kpi.label} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">{kpi.label}</div>
                  <div className={`text-xl font-extrabold font-mono ${kpi.color}`}>{kpi.val}</div>
                  <div className="text-[10px] text-slate-400">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Real-Time Security Event Timeline & Investigation Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>Active Early-Warning Alerts (15% Policy)</span>
                  <span className="text-[10px] font-mono text-slate-500">Demonstration + Live Audit</span>
                </div>
                <div className="space-y-2.5">
                  {alerts.slice(0, 4).map((alt) => (
                    <div key={alt.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{alt.title}</span>
                        <RiskBadge score={alt.risk_score} />
                      </div>
                      <div className="text-[11px] text-slate-600 font-mono">
                        Asset: {alt.affected_asset} • Account: {alt.affected_account}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {(alt.explainable_factors || []).map((f, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-700">
                            {f.feature}: <strong className="text-rose-700">{f.contribution}</strong>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] font-mono text-slate-500">
                          Status: <b>{alt.status}</b> {alt.is_demonstration ? '• [DEMO]' : ''}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleGenerateLegalSummary(alt.id)}
                            className="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Legal Brief
                          </button>
                          {alt.status !== 'CONTAINED' && (
                            <button
                              onClick={() => handleContainAlert(alt.id)}
                              className="px-2 py-1 rounded bg-[#123670] text-white text-[10px] font-semibold hover:bg-blue-800 cursor-pointer"
                            >
                              Authorize Containment
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="font-bold text-slate-900">SIEM Timeline &amp; Anomaly Telemetry</div>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {events.map((ev) => (
                    <div key={ev.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-800">
                          {ev.event_type} • {ev.xgboost_threat_class}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            ev.severity === 'HIGH' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ev.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{ev.explanation}</p>
                      <div className="text-[10px] font-mono text-slate-400">
                        IP: {ev.source_ip} | IsolationForest: {ev.isolation_forest_score} | {ev.is_demonstration ? 'DEMO' : 'LIVE'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 2 & 5: THREAT INTELLIGENCE & EVENT MONITORING             */}
        {/* --------------------------------------------------------------- */}
        {(activeModule === 'threat_intel' || activeModule === 'events') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900">
                Hybrid Threat Detection (Isolation Forest + XGBoost + SIEM Correlation)
              </div>
              <span className="text-[11px] text-slate-500">
                Unusual events are evaluated probabilistically — not automatically branded as confirmed attacks.
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <tr>
                    <th className="p-2.5">Event ID</th>
                    <th className="p-2.5">Vector / Threat Class</th>
                    <th className="p-2.5">Affected Asset</th>
                    <th className="p-2.5">Isolation Forest</th>
                    <th className="p-2.5">Risk Contribution</th>
                    <th className="p-2.5">Explanation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 font-mono font-semibold text-slate-900">
                        {ev.id} {ev.is_demonstration && <span className="text-[9px] text-amber-700">[DEMO]</span>}
                      </td>
                      <td className="p-2.5 font-mono text-blue-700">{ev.xgboost_threat_class}</td>
                      <td className="p-2.5 text-slate-700">{ev.affected_asset}</td>
                      <td className="p-2.5 font-mono">{ev.isolation_forest_score}</td>
                      <td className="p-2.5 font-mono font-bold text-rose-700">+{ev.risk_contribution}%</td>
                      <td className="p-2.5 text-slate-600">{ev.explanation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 3: SENSITIVE DATA PROTECTION & DLP                        */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'dlp' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
              {[
                { label: 'Total Classified', val: dlp.totalClassifiedRecords?.toLocaleString() },
                { label: 'Restricted Records', val: dlp.restrictedRecords?.toLocaleString() },
                { label: 'Suspicious Access', val: dlp.suspiciousAccessAttempts },
                { label: 'Blocked Exports', val: dlp.blockedExportAttempts },
                { label: 'Unresolved Alerts', val: dlp.unresolvedAlerts },
                { label: 'Encryption Coverage', val: `${dlp.encryptionCoveragePct ?? 100}%` },
              ].map((d) => (
                <div key={d.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-[10px] font-semibold text-slate-500">{d.label}</div>
                  <div className="text-lg font-extrabold text-slate-900 font-mono">{d.val}</div>
                </div>
              ))}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                  <tr>
                    <th className="p-2.5">Asset Name</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Classification</th>
                    <th className="p-2.5">Masked Sample (Zero Plaintext)</th>
                    <th className="p-2.5">Encryption</th>
                    <th className="p-2.5">Blocked Exports</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assets.map((a) => (
                    <tr key={a.id}>
                      <td className="p-2.5 font-semibold text-slate-900">{a.asset_name}</td>
                      <td className="p-2.5 font-mono text-[11px] text-slate-600">{a.category}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.classification === 'RESTRICTED'
                              ? 'bg-rose-100 text-rose-800'
                              : a.classification === 'CONFIDENTIAL'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {a.classification}
                        </span>
                      </td>
                      <td className="p-2.5 font-mono text-[11px] text-slate-700">{a.sample_masked}</td>
                      <td className="p-2.5 text-emerald-700 font-semibold">{a.encryption_standard}</td>
                      <td className="p-2.5 font-mono font-bold text-rose-600">{a.blocked_export_attempts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Interactive DLP Masking Tester */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-800">Test DLP Masking Policy:</span>
              <select
                value={maskType}
                onChange={(e) => setMaskType(e.target.value)}
                className="border border-slate-200 bg-white rounded-lg px-2 py-1 text-xs"
              >
                <option value="EMAIL">Email</option>
                <option value="PHONE">Phone Number</option>
                <option value="BANK_ACCOUNT">Bank Account</option>
                <option value="API_KEY">API Key / Token</option>
              </select>
              <input
                value={maskInput}
                onChange={(e) => setMaskInput(e.target.value)}
                className="flex-1 min-w-[200px] border border-slate-200 bg-white rounded-lg px-2.5 py-1 text-xs font-mono"
              />
              <button
                onClick={handleTestMask}
                className="px-3 py-1 bg-[#123670] text-white rounded-lg font-bold cursor-pointer"
              >
                Apply Mask
              </button>
              {maskOutput && (
                <span className="font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  {maskOutput.originalClassification}: {maskOutput.maskedOutput}
                </span>
              )}
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 4: AI EARLY-WARNING ENGINE (15% RISK THRESHOLD)           */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'ai_risk' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900 flex items-center justify-between">
                <span>Configure Behavioural Signals &amp; 15% Early-Warning Policy</span>
                <Sliders className="w-4 h-4 text-blue-600" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'failed_auth_attempts', label: 'Failed Logins' },
                  { key: 'api_requests_per_min', label: 'API Freq (/min)' },
                  { key: 'privilege_escalation_attempts', label: 'Priv Escalation Attempts' },
                  { key: 'sensitive_download_mb', label: 'Sensitive Export (MB)' },
                  { key: 'unusual_db_access_count', label: 'Unusual DB Reads' },
                  { key: 'unusual_file_modifications', label: 'File Integrity Mods' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">{f.label}</label>
                    <input
                      type="number"
                      value={simSignals[f.key]}
                      onChange={(e) => setSimSignals({ ...simSignals, [f.key]: Number(e.target.value) })}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simSignals.unusual_login_location}
                    onChange={(e) => setSimSignals({ ...simSignals, unusual_login_location: e.target.checked })}
                  />
                  <span>Unusual Login Geolocation / ASN</span>
                </label>

                <button
                  onClick={() => handleEvaluateRisk(true)}
                  disabled={evaluating}
                  className="px-4 py-1.5 bg-[#123670] hover:bg-blue-800 text-white font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{evaluating ? 'Scoring...' : 'Evaluate Risk & Trigger Policy'}</span>
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                <strong>Policy Calibration:</strong> 0–14% Normal • 15–39% Early warning • 40–59% Elevated risk • 60–79% High risk • 80–100% Critical. The 15% threshold is an early-warning behavioural signal, not deterministic prediction of an attack.
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="font-bold text-sm text-slate-900">Explainable AI Risk Output</div>
              {riskResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-extrabold font-mono text-slate-900">{riskResult.risk_score}%</span>
                    <RiskBadge score={riskResult.risk_score} />
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">Engine: {riskResult.engine}</div>
                  <div className="space-y-1.5">
                    {(riskResult.explainable_contributions || []).map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="font-semibold text-slate-800">
                          {c.feature} ({c.value})
                        </span>
                        <span className="font-mono font-bold text-rose-700">+{c.contribution}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">
                  Adjust behavioural telemetry signals on the left and click <b>Evaluate Risk</b> to inspect explainable score attributions.
                </div>
              )}
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 6: ACCESS CONTROL (RBAC)                                  */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'rbac' && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                <tr>
                  <th className="p-2.5">Role</th>
                  <th className="p-2.5">Least-Privilege Policy Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(rbacRoles).map(([roleKey, info]) => (
                  <tr key={roleKey}>
                    <td className="p-2.5 font-bold text-slate-900">
                      {info.label} <span className="font-mono text-slate-400">({roleKey})</span>
                    </td>
                    <td className="p-2.5 flex flex-wrap gap-1">
                      {info.permissions.map((p) => (
                        <span key={p} className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-mono text-[10px]">
                          {p}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 7: VULNERABILITY MANAGEMENT                               */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'vuln' && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                <tr>
                  <th className="p-2.5">Scanner</th>
                  <th className="p-2.5">Target Package / File</th>
                  <th className="p-2.5">CVE / Rule</th>
                  <th className="p-2.5">Severity</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Remediation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vulns.map((v) => (
                  <tr key={v.id}>
                    <td className="p-2.5 font-mono font-bold text-[#123670]">{v.scanner}</td>
                    <td className="p-2.5 font-mono text-slate-800">{v.package_or_file}</td>
                    <td className="p-2.5 font-mono">{v.cve_or_rule}</td>
                    <td className="p-2.5 font-bold">{v.severity}</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        {v.status}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-600">{v.remediation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 8: INCIDENT RESPONSE WORKFLOW                             */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'response' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-bold text-slate-900">Standardized 10-Step Incident Response Playbook</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {IR_STEPS.map((s) => (
                  <div key={s} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-medium text-slate-700">
                    {s}
                  </div>
                ))}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="font-bold text-slate-900">Recorded Containment &amp; Forensic Evidence Actions</div>
              {irActions.map((act) => (
                <div key={act.id} className="p-2.5 rounded-lg border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{act.action_name}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-mono">
                      {act.execution_status}
                    </span>
                  </div>
                  {act.forensic_hash && (
                    <div className="text-[10px] font-mono text-slate-500 truncate">
                      SHA-256 Seal: {act.forensic_hash}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 9: CLOUD SECURITY                                         */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'cloud_sec' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="font-bold text-slate-900">Prometheus &amp; Grafana Telemetry</div>
              <div className="text-slate-600">Endpoint: {cloudData?.monitoringStack?.prometheus?.endpoint}</div>
              <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[10px]">
                {cloudData?.monitoringStack?.prometheus?.status}
              </span>
            </div>
            <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="font-bold text-slate-900">Wazuh Host Security &amp; FIM</div>
              <div className="text-slate-600">{cloudData?.monitoringStack?.wazuh?.ruleset}</div>
              <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-mono text-[10px]">
                {cloudData?.monitoringStack?.wazuh?.alertsOpen} Tracked Alerts
              </span>
            </div>
            <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="font-bold text-slate-900">Encryption &amp; Secrets Posture</div>
              <div className="text-slate-600">TLS 1.3 + AES-256-GCM + Zero Hardcoded Secrets</div>
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px]">
                100% COMPLIANT
              </span>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------- */}
        {/* MODULE 10: AUDIT & LEGAL ADVISER                                 */}
        {/* --------------------------------------------------------------- */}
        {activeModule === 'audit' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {legalNotes.map((n) => (
                <div key={n.id} className="border border-slate-200 rounded-xl p-3.5 space-y-1.5 bg-slate-50/50">
                  <div className="font-bold text-slate-900">{n.title}</div>
                  <p className="text-slate-700"><b>Technical Findings:</b> {n.technical_findings}</p>
                  <p className="text-[#123670]"><b>Legal Interpretation:</b> {n.legal_interpretation}</p>
                  <p className="text-amber-700"><b>Unverified Assumptions:</b> {n.unverified_assumptions}</p>
                </div>
              ))}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                  <tr>
                    <th className="p-2.5">Audit ID</th>
                    <th className="p-2.5">Actor / Role</th>
                    <th className="p-2.5">Action</th>
                    <th className="p-2.5">Resource</th>
                    <th className="p-2.5">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="p-2.5 font-mono">{a.id}</td>
                      <td className="p-2.5">{a.actor_id} ({a.actor_role})</td>
                      <td className="p-2.5 font-mono">{a.action}</td>
                      <td className="p-2.5 text-slate-600">{a.resource}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.decision === 'DENY' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {a.decision}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
