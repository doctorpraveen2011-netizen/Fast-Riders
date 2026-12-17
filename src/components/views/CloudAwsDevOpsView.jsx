import React, { useState, useEffect, useCallback } from 'react';
import {
  Cloud,
  Server,
  GitBranch,
  Activity,
  FileCode2,
  Rocket,
  ShieldCheck,
  Database,
  Bell,
  BellOff,
  HardDriveUpload,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { CloudDevSecOpsPanel } from '../security/CloudDevSecOpsPanel';
import { unlockAudioContext, startEmergencyAlarmLoop, stopEmergencyAlarm } from '../../services/alarmSoundService';

export function CloudAwsDevOpsView({ onOpenSocSettings }) {
  const {
    showToast,
    recentOrders = [],
    inventoryAlerts = [],
    disruptions = [],
    workerTasks = [],
    notifications = [],
    metrics,
  } = useSystemState();

  const buildDerivedCloudFromContext = useCallback(() => {
    const ordersCount = recentOrders.length || 10;
    const shipmentsCount = Math.max(metrics?.activeShipments?.value ? 9 : ordersCount, 9);
    const openDisruptions = disruptions.filter((d) => d.status !== 'Mitigated').length;
    const unreadNotifs = notifications.filter((n) => n.unread).length;
    const activeQueueDepth = openDisruptions + unreadNotifs + 2;
    const recTasks = Math.max(2, Math.min(8, Math.ceil((shipmentsCount * 0.4 + openDisruptions * 0.6 + activeQueueDepth * 0.25) / 2)));

    return {
      isLiveAws: false,
      isContextBaseline: true,
      hostTelemetry: {
        hostname: 'distributive-ap-south-1',
        platform: 'Node 20 + FastAPI ML Sidecar',
        cpuPct: +(14 + activeQueueDepth * 1.4).toFixed(1),
        memUsedPct: 48.6,
        storageUsedPct: 5.7,
        storageUsedMb: 3.65,
        datasetFilesCount: 16,
        networkMbps: +(18.5 + ordersCount * 0.9).toFixed(1),
        apiLatencyMs: 12.4,
        dbLatencyMs: 3.7,
      },
      featureWorkload: {
        ordersCount,
        shipmentsCount,
        activeShipmentsCount: Math.max(1, shipmentsCount - 1),
        inventoryCount: inventoryAlerts.length || 20,
        warehousesCount: 7,
        workerTasksCount: workerTasks.length || 7,
        scanHistoryCount: 3,
        openDisruptionsCount: openDisruptions,
        unreadNotificationsCount: unreadNotifs,
        reportsCount: 4,
        iqDocumentsCount: 3,
        iqMemoriesCount: 7,
        iqConversationsCount: 4,
        cisaKevTrackedCount: 8,
        criticalCvesCount: 0,
        delhiveryRowsCount: 3930,
        dataCoRowsCount: 100,
        weatherStationsCount: 7,
        activeQueueDepth,
        recommendedEcsTasks: recTasks,
        storageStats: { totalMb: 3.65, fileCount: 16 },
        delhiveryMlEval: { accuracy: 0.6521, test_rows: 983 },
      },
      clusterState: {
        clusterName: 'distributive-covering-production',
        region: 'ap-south-1',
        runningTasks: recTasks,
        desiredTasks: recTasks,
        minTasks: 2,
        maxTasks: 8,
        fargateCpu: 1024,
        fargateMemoryMb: 2048,
      },
      cloudwatchAlarms: [
        { id: 'CW-ECS-CPU', alarmName: 'ECS Fargate CPU Utilization', namespace: 'AWS/ECS', metric: 'CPUUtilization', currentValue: `${(14 + activeQueueDepth * 1.4).toFixed(1)}%`, threshold: '75%', state: 'OK', severity: 'Warning' },
        { id: 'CW-API-LATENCY', alarmName: 'Express + FastAPI P95 Latency', namespace: 'AWS/ApplicationELB', metric: 'TargetResponseTime', currentValue: '12.4 ms', threshold: '250 ms', state: 'OK', severity: 'High' },
        { id: 'CW-SQS-DEPTH', alarmName: 'Operational SQS Alert Queue', namespace: 'AWS/SQS', metric: 'ApproximateNumberOfMessagesVisible', currentValue: `${activeQueueDepth} msgs`, threshold: '25 msgs', state: 'OK', severity: 'Warning' },
      ],
      s3SyncJobs: [
        { id: 'S3-LIVE-BASE', bucket: 'distributive-covering-evidence-production', objectsSynced: ordersCount + shipmentsCount + 8, label: 'Delhivery + DataCo + CISA KEV Baseline Sync', sha256Digest: 'sha256-feature-sync-ready-0001', mode: 'LOCAL_SEALED_VAULT' },
      ],
      awsServices: [
        { id: 'aws-ecs', service: 'AWS ECS Fargate Cluster', region: 'ap-south-1 (Mumbai)', status: 'LOCAL_CONTAINER_READY', detail: `${recTasks}/${recTasks} tasks active (${shipmentsCount} corridors, ${openDisruptions} open disruptions)` },
        { id: 'aws-eks', service: 'Amazon EKS Auto-Scaling Node Group', region: 'ap-south-1', status: 'TERRAFORM_PROVISIONED', detail: `Policy 2–8 pods • Live Queue ${activeQueueDepth} operational events` },
        { id: 'aws-rds', service: 'Amazon RDS PostgreSQL 16 (Multi-AZ)', region: 'ap-south-1', status: 'LOCAL_JSON_FALLBACK', detail: `${ordersCount} Orders • ${shipmentsCount} Shipments • 3,930 Delhivery trips` },
        { id: 'aws-redis', service: 'Amazon ElastiCache Redis 7', region: 'ap-south-1', status: 'IN_MEMORY_CACHE', detail: '3 RAG Docs • 7 Memories • 4 Copilot threads cached' },
        { id: 'aws-s3', service: 'Amazon S3 + KMS Evidence Vault', region: 'ap-south-1', status: 'LOCAL_VAULT_SEALED', detail: 'Tamper-evident forensic SHA-256 ledger active' },
        { id: 'aws-sagemaker', service: 'AWS SageMaker / Bedrock ML Endpoints', region: 'ap-south-1', status: 'ACTIVE_LOCAL_SIDECAR', detail: 'Delhivery XGBoost Holdout Acc: 65.2% (983 rows)' },
        { id: 'aws-lambda', service: 'AWS Lambda GPS Webhook Ingestor', region: 'ap-south-1', status: 'EXPRESS_WEBHOOK_ACTIVE', detail: '12 GPS frames • 3 QR scans • 100 DataCo SKUs processed' },
        { id: 'aws-sqs', service: 'Amazon SQS + SNS Alert Bus', region: 'ap-south-1', status: 'SSE_EVENT_BUS_ACTIVE', detail: `Queue depth: ${activeQueueDepth} (${unreadNotifs} unread notifs + ${openDisruptions} disruptions)` },
        { id: 'aws-cloudwatch', service: 'Amazon CloudWatch + AWS WAF + IAM', region: 'ap-south-1', status: 'MONITORING_OK', detail: '3 CW rules • 8 US CISA KEV advisories tracked' },
      ],
      monitoringStack: {
        prometheus: { endpoint: 'http://127.0.0.1:8001/metrics', status: 'SCRAPING' },
        grafana: { dashboard: 'Distributive Covering Twin & SOC Observability', status: 'PROVISIONED' },
      },
      pythonFastApi: { status: 'ONLINE' },
      credentialsRequiredNote: 'Driven live by project datasets & host telemetry. Configure AWS IAM keys in .env to bind live AWS accounts.',
    };
  }, [recentOrders.length, inventoryAlerts.length, disruptions, workerTasks.length, notifications, metrics?.activeShipments?.value]);

  const [activeSubTab, setActiveSubTab] = useState('aws'); // 'aws' | 'devops' | 'alarms' | 'iac'
  const [cloud, setCloud] = useState(() => buildDerivedCloudFromContext());
  const [iacFiles, setIacFiles] = useState([]);
  const [selectedIacId, setSelectedIacId] = useState('terraform');
  const [copiedId, setCopiedId] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    setCloud((prev) => (prev?.isContextBaseline ? buildDerivedCloudFromContext() : prev));
  }, [buildDerivedCloudFromContext]);

  const loadCloudData = useCallback(async () => {
    const controller = new AbortController();
    const tId = setTimeout(() => controller.abort(), 5000);
    try {
      const mRes = await fetch('/api/cloud/metrics', { signal: controller.signal });
      if (mRes.ok) {
        const mJson = await mRes.json();
        setCloud({ ...mJson, isContextBaseline: false });
      }
      // Load IaC blueprints non-blocking so AWS telemetry appears immediately
      fetch('/api/cloud/iac/blueprint')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.files) setIacFiles(d.files);
        })
        .catch(() => {});
    } catch (e) {
      console.warn('Cloud metrics fetch notice:', e?.message);
    } finally {
      clearTimeout(tId);
    }
  }, []);

  useEffect(() => {
    loadCloudData();
    const timer = setInterval(loadCloudData, 12000);
    return () => clearInterval(timer);
  }, [loadCloudData]);

  const fetchWithTimeout = async (url, options = {}, timeoutMs = 5000) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(id);
    }
  };

  const handleScaleEcs = async (delta) => {
    const current = cloud?.clusterState?.desiredTasks || 2;
    const next = Math.max(1, Math.min(8, current + delta));
    setBusyAction(true);
    try {
      const res = await fetchWithTimeout('/api/cloud/aws/scale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({ desiredTasks: next }),
      });
      if (res.ok) {
        await loadCloudData();
        showToast(`AWS ECS Fargate scaled to ${next} running tasks (${cloud?.clusterState?.region || 'ap-south-1'}).`, 'success');
      }
    } catch (e) {
      showToast(`Scale request timed out: ${e?.message || 'retry'}`, 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const handleS3Sync = async () => {
    setBusyAction(true);
    try {
      const res = await fetchWithTimeout('/api/cloud/aws/s3-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({ objectCount: 24, label: 'Platform Telemetry, SOC & Evidence PDF/CSV Sync' }),
      });
      if (res.ok) {
        const d = await res.json();
        await loadCloudData();
        showToast(`Synced ${d.syncJob.objectsSynced} objects to ${d.syncJob.mode} (${d.syncJob.sha256Digest.slice(0, 12)}...).`, 'success');
      }
    } catch (e) {
      showToast(`S3 Sync timed out: ${e?.message || 'retry'}`, 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const handleOptimizeFeatureLoad = async () => {
    setBusyAction(true);
    try {
      const res = await fetchWithTimeout('/api/cloud/aws/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
      });
      if (res.ok) {
        const d = await res.json();
        await loadCloudData();
        showToast(
          `AWS auto-tuned ECS Fargate (${d.previousTasks} -> ${d.optimalTasks} tasks) & sealed S3 snapshot ${d.snapshot?.id}.`,
          'success'
        );
      }
    } catch (e) {
      showToast(`Auto-optimize timed out: ${e?.message || 'retry'}`, 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCloudWatchAlarm = async (alarmId, action) => {
    if (action === 'trigger') {
      unlockAudioContext();
      startEmergencyAlarmLoop('cloudwatch-alarm');
    } else {
      stopEmergencyAlarm('cloudwatch-alarm');
    }
    setBusyAction(true);
    try {
      const res = await fetchWithTimeout('/api/cloud/aws/cloudwatch-alarm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'admin' },
        body: JSON.stringify({ alarmId, action }),
      });
      if (res.ok) {
        await loadCloudData();
        showToast(
          action === 'trigger'
            ? `CloudWatch Alarm ${alarmId} triggered — audible alert & notification dispatched!`
            : `CloudWatch Alarm ${alarmId} resolved to OK.`,
          action === 'trigger' ? 'warning' : 'success',
          { silentAudio: true }
        );
      }
    } catch (e) {
      showToast(`CloudWatch action timed out: ${e?.message || 'retry'}`, 'warning');
    } finally {
      setBusyAction(false);
    }
  };

  const copyBlueprint = (file) => {
    if (!file) return;
    navigator.clipboard?.writeText(file.content).catch(() => {});
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const cs = cloud?.clusterState || {};
  const fw = cloud?.featureWorkload || {};
  const alarms = cloud?.cloudwatchAlarms || [];
  const s3Jobs = cloud?.s3SyncJobs || [];
  const activeAlarmsCount = alarms.filter((a) => a.state === 'ALARM').length;
  const activeIacFile = iacFiles.find((f) => f.id === selectedIacId) || iacFiles[0];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-[#123670] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
              <Cloud className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">
                Cloud Computing, AWS Infrastructure &amp; DevOps Platform
              </h1>
              <p className="text-[11px] text-blue-100">
                Region: {cs.region || 'ap-south-1'} • ECS Fargate, EKS, RDS PostgreSQL 16, ElastiCache Redis, S3 + KMS, Lambda, CloudWatch &amp; CI/CD
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-full font-bold text-[11px] border ${
                cloud?.isLiveAws
                  ? 'bg-emerald-500/20 border-emerald-300 text-emerald-100'
                  : 'bg-sky-500/20 border-sky-300 text-sky-100'
              }`}
            >
              {cloud?.isLiveAws ? 'AWS IAM Connected' : 'Local Container + AWS IaC Ready'}
            </span>
            {onOpenSocSettings && (
              <button
                onClick={onOpenSocSettings}
                className="px-3 py-1.5 bg-white text-[#123670] hover:bg-blue-50 font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Open AI SOC</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-Tab Selector */}
        <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'aws', label: 'AWS Cloud & ECS Compute', icon: Server },
              { id: 'devops', label: 'DevOps CI/CD Pipeline', icon: GitBranch },
              { id: 'alarms', label: `CloudWatch Alarms (${activeAlarmsCount} Active)`, icon: Activity },
              { id: 'iac', label: 'Terraform & ECS Blueprints (IaC)', icon: FileCode2 },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeSubTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveSubTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#123670] text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOptimizeFeatureLoad}
              disabled={busyAction}
              className="px-3 py-1.5 bg-[#123670] hover:bg-blue-900 disabled:opacity-60 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>Auto-Optimize AWS for Live Feature Load</span>
            </button>
            <button
              onClick={loadCloudData}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
              <span>Refresh Telemetry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feature-Data -> AWS Resource Allocation Bar */}
      {cloud?.featureWorkload && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">Delhivery + Shipments</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {(fw.delhiveryRowsCount || 0).toLocaleString()} trips
            </div>
            <div className="text-[10px] text-blue-700 font-medium">{fw.shipmentsCount || 0} live corridors • ECS Target {fw.recommendedEcsTasks || 2}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">DataCo Orders &amp; Tasks</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {fw.ordersCount || 0} / {fw.workerTasksCount || 0}
            </div>
            <div className="text-[10px] text-slate-600">{fw.dataCoRowsCount || 0} SKUs • {fw.scanHistoryCount || 0} QR scans</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">Distributive IQ + RAG</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {fw.iqDocumentsCount || 0} docs • {fw.iqMemoriesCount || 0} mem
            </div>
            <div className="text-[10px] text-slate-600">{fw.iqConversationsCount || 0} active threads cached</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">SQS Alert Queue Depth</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {fw.activeQueueDepth ?? 0} pending
            </div>
            <div className="text-[10px] text-amber-700">{fw.openDisruptionsCount || 0} disruptions • {fw.unreadNotificationsCount || 0} unread</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">US CISA KEV Security</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {fw.cisaKevTrackedCount || 0} advisories
            </div>
            <div className="text-[10px] text-rose-700 font-semibold">{fw.criticalCvesCount || 0} Critical CVEs tracked</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">EBS / S3 Dataset Size</div>
            <div className="text-base font-extrabold text-slate-900 font-mono">
              {fw.storageStats?.totalMb ?? 0} MB
            </div>
            <div className="text-[10px] text-emerald-700">{fw.storageStats?.fileCount || 0} files • {fw.weatherStationsCount || 0} WMO feeds</div>
          </div>
        </div>
      )}

      {/* TAB 1: AWS Cloud & ECS Auto-Scaling Compute */}
      {activeSubTab === 'aws' && (
        <div className="space-y-4">
          {/* Interactive AWS Operational Controls Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            {/* ECS Fargate Auto-Scaler */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <Server className="w-4 h-4 text-blue-600" />
                  <span>AWS ECS Fargate Auto-Scaler</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-bold">
                  {cs.runningTasks || 2} / {cs.maxTasks || 8} TASKS
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                Cluster: <code className="font-mono text-slate-800">{cs.clusterName || 'distributive-covering-production'}</code>
                <br />
                Compute Profile: {cs.fargateCpu || 1024} vCPU units • {cs.fargateMemoryMb || 2048} MB RAM per task
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleScaleEcs(-1)}
                  disabled={busyAction || (cs.desiredTasks || 2) <= 1}
                  className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>Scale In (-1)</span>
                </button>
                <button
                  onClick={() => handleScaleEcs(1)}
                  disabled={busyAction || (cs.desiredTasks || 2) >= 8}
                  className="flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Scale Out (+1)</span>
                </button>
              </div>
            </div>

            {/* S3 + KMS Evidence Sync */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <HardDriveUpload className="w-4 h-4 text-blue-600" />
                  <span>Amazon S3 + KMS Evidence Sync</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold">
                  {s3Jobs.length} SNAPSHOTS
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                Latest Digest:{' '}
                <code className="font-mono text-slate-800">
                  {s3Jobs[0]?.sha256Digest ? `${s3Jobs[0].sha256Digest.slice(0, 18)}...` : 'Ready'}
                </code>
                <br />
                Bucket: <code className="font-mono text-slate-800">{s3Jobs[0]?.bucket || 'distributive-covering-evidence-production'}</code>
              </div>
              <button
                onClick={handleS3Sync}
                disabled={busyAction}
                className="w-full py-1.5 px-3 bg-[#123670] hover:bg-blue-900 text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <HardDriveUpload className="w-3.5 h-3.5" />
                <span>Sync Reports &amp; Telemetry to S3 Vault</span>
              </button>
            </div>

            {/* Quick CloudWatch Alarm & Sound Test */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-600" />
                  <span>AWS CloudWatch + Alarm Sound</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                    activeAlarmsCount > 0
                      ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {activeAlarmsCount > 0 ? `${activeAlarmsCount} ALARM` : 'ALL OK'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                SNS Topic + Dashboard Audio Engine trigger live notifications &amp; audible alert sirens when AWS thresholds breach.
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleCloudWatchAlarm('CW-ECS-CPU', 'trigger')}
                  disabled={busyAction}
                  className="flex-1 py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Test CW Alarm</span>
                </button>
                <button
                  onClick={() => handleCloudWatchAlarm('CW-ECS-CPU', 'resolve')}
                  disabled={busyAction}
                  className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  <BellOff className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          </div>

          <CloudDevSecOpsPanel mode="cloud" showToast={showToast} sharedCloud={cloud} onRefreshCloud={loadCloudData} />
        </div>
      )}

      {/* TAB 2: DevOps CI/CD Pipeline */}
      {activeSubTab === 'devops' && <CloudDevSecOpsPanel mode="devsecops" showToast={showToast} sharedCloud={cloud} onRefreshCloud={loadCloudData} />}

      {/* TAB 3: CloudWatch Alarms & Observability */}
      {activeSubTab === 'alarms' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
          <div className="px-5 py-3 bg-[#123670] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-200" />
              <span className="font-bold text-sm">Amazon CloudWatch Alarms, Prometheus Scrapers &amp; S3 Sync Audit</span>
            </div>
            <span className="text-[11px] font-mono text-blue-100">
              Prometheus: {cloud?.monitoringStack?.prometheus?.status || 'CONFIGURED'} • Grafana: {cloud?.monitoringStack?.grafana?.status || 'PROVISIONED'}
            </span>
          </div>

          <div className="p-5 space-y-5">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <tr>
                    <th className="p-3">Alarm ID</th>
                    <th className="p-3">Rule / Namespace</th>
                    <th className="p-3">Metric</th>
                    <th className="p-3">Current / Threshold</th>
                    <th className="p-3">State</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alarms.map((a) => (
                    <tr key={a.id} className={a.state === 'ALARM' ? 'bg-rose-50/40' : ''}>
                      <td className="p-3 font-mono font-bold text-slate-900">{a.id}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{a.alarmName}</div>
                        <div className="text-[10px] font-mono text-slate-500">{a.namespace}</div>
                      </td>
                      <td className="p-3 font-mono text-slate-700">{a.metric}</td>
                      <td className="p-3 font-mono">
                        <span className={a.state === 'ALARM' ? 'text-rose-700 font-bold' : 'text-slate-900'}>{a.currentValue}</span>{' '}
                        <span className="text-slate-400">/ {a.threshold}</span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                            a.state === 'ALARM' ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {a.state}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCloudWatchAlarm(a.id, a.state === 'ALARM' ? 'resolve' : 'trigger')}
                            className={`px-2.5 py-1 rounded font-bold text-[10px] cursor-pointer ${
                              a.state === 'ALARM'
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {a.state === 'ALARM' ? 'Resolve OK' : 'Trigger Test'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* S3 Sync Ledger */}
            <div>
              <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-600" />
                <span>Amazon S3 + KMS Evidence Sync History</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {s3Jobs.slice(0, 6).map((j) => (
                  <div key={j.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-slate-900 truncate">{j.id} • {j.mode}</div>
                      <div className="text-[11px] text-slate-600 truncate">{j.label || j.bucket}</div>
                      <div className="text-[10px] font-mono text-slate-400">SHA-256: {j.sha256Digest?.slice(0, 24)}...</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-bold shrink-0">
                      {j.objectsSynced} objs
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Terraform & ECS IaC Inspector */}
      {activeSubTab === 'iac' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden text-xs">
          <div className="px-5 py-3 bg-[#123670] text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-sky-200" />
              <span className="font-bold text-sm">AWS Infrastructure as Code (Terraform HCL, ECS Task Definition, GitHub Actions)</span>
            </div>
            {activeIacFile && (
              <button
                onClick={() => copyBlueprint(activeIacFile)}
                className="px-3 py-1 bg-white/15 hover:bg-white/25 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === activeIacFile.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === activeIacFile.id ? 'Copied' : 'Copy File'}</span>
              </button>
            )}
          </div>

          <div className="p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {iacFiles.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedIacId(f.id)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold border transition-all cursor-pointer ${
                    activeIacFile?.id === f.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>

            {activeIacFile && (
              <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[500px]">
                {activeIacFile.content}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
