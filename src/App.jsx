import React, { useState } from 'react';
import { useSystemState, SystemStateProvider } from './context/SystemStateContext';
import { Header } from './components/common/Header';
import { CustomerHeader } from './components/customer/CustomerHeader';
import { NavigationSidebar } from './components/common/NavigationSidebar';

// Core Role Dashboards
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CustomerDashboard } from './components/customer/CustomerDashboard';
import { DistributiveCoveringWorkerApp } from './components/worker_dc/DistributiveCoveringWorkerApp';

// Sidebar Feature Views (Matching Reference Navigation)
import { OrdersView } from './components/views/OrdersView';
import { ShipmentsView } from './components/views/ShipmentsView';
import { TrackingMapView } from './components/views/TrackingMapView';
import { InventoryView } from './components/views/InventoryView';
import { WarehousesView } from './components/views/WarehousesView';
import { SuppliersView } from './components/views/SuppliersView';
import { CustomersView } from './components/views/CustomersView';
import { DigitalTwinView } from './components/views/DigitalTwinView';
import { DisruptionsView } from './components/views/DisruptionsView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { ReportsView } from './components/views/ReportsView';
import { NotificationsView } from './components/views/NotificationsView';
import { SettingsView } from './components/views/SettingsView';
import { TriDashboardView } from './components/views/TriDashboardView';
import { DistributiveAICopilotView } from './components/intelligence/DistributiveAICopilotView';
import { CloudAwsDevOpsView } from './components/views/CloudAwsDevOpsView';
import { BackhaulIntelligenceView } from './components/views/BackhaulIntelligenceView';

// Modals
import { PrePurchaseChatModal } from './components/modals/PrePurchaseChatModal';
import { FeasibilityCheckModal } from './components/modals/FeasibilityCheckModal';
import { VerifiableEvidenceModal } from './components/modals/VerifiableEvidenceModal';
import { DisruptionRecoveryModal } from './components/modals/DisruptionRecoveryModal';
import { LiveTrackingModal } from './components/modals/LiveTrackingModal';
import { DriverTransferModal } from './components/modals/DriverTransferModal';
import { BarcodeScannerModal } from './components/modals/BarcodeScannerModal';
import { SearchModal } from './components/modals/SearchModal';
import { RealtimeDataImportModal } from './components/modals/RealtimeDataImportModal';
import { LoginView } from './components/auth/LoginView';
import { LanguageProvider } from './context/LanguageContext';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

function DashboardContent() {
  const { currentUser, currentRole, toastMessage } = useSystemState();
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [settingsInitialTab, setSettingsInitialTab] = useState('policy');

  // Gated Authentication: If not logged in, show separated Dashboard Login
  if (!currentUser) {
    return <LoginView />;
  }

  // Toast Notification Component
  const renderToast = () => (
    toastMessage && (
      <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-medium border ${
            toastMessage.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : toastMessage.type === 'danger' || toastMessage.type === 'critical' || toastMessage.type === 'error'
              ? 'bg-rose-900 text-white border-rose-700'
              : toastMessage.type === 'warning'
              ? 'bg-amber-900 text-white border-amber-700'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {(toastMessage.type === 'warning' || toastMessage.type === 'danger' || toastMessage.type === 'critical' || toastMessage.type === 'error') && (
            <AlertTriangle className={`w-4 h-4 ${toastMessage.type === 'warning' ? 'text-amber-400' : 'text-rose-300'}`} />
          )}
          {toastMessage.type === 'info' && <Info className="w-4 h-4 text-blue-400" />}
          <span>{toastMessage.message}</span>
        </div>
      </div>
    )
  );

  // =========================================================
  // 1. SEPARATED CUSTOMER / USER DASHBOARD VIEW (Praveen)
  // Completely standalone without Admin navigation sidebar
  // =========================================================
  if (currentRole === 'customer') {
    return (
      <div className="flex flex-col h-screen w-screen overflow-hidden bg-white text-slate-900 font-sans">
        <CustomerHeader />
        <main className="flex-1 overflow-y-auto p-6 bg-white">
          <CustomerDashboard />
        </main>

        {/* Global Interactive Modals */}
        <PrePurchaseChatModal />
        <FeasibilityCheckModal />
        <VerifiableEvidenceModal />
        <DisruptionRecoveryModal />
        <LiveTrackingModal />
        <DriverTransferModal />
        <BarcodeScannerModal />
        <SearchModal />
        <RealtimeDataImportModal />

        {renderToast()}
      </div>
    );
  }

  // =========================================================
  // 2. INDEPENDENT DISTRIBUTIVE COVERING WORKER DASHBOARD
  // =========================================================
  if (currentRole === 'worker') {
    return (
      <>
        <DistributiveCoveringWorkerApp />
        {renderToast()}
      </>
    );
  }

  // =========================================================
  // 3. MAIN ADMIN PLATFORM (DisruptionIQ / Supply Chain Control)
  // Has full sidebar navigation & central autonomous telemetry
  // =========================================================
  const renderMainContent = () => {
    if (activeTab === 'AI Copilot') return <DistributiveAICopilotView />;
    if (activeTab === 'Orders') return <OrdersView />;
    if (activeTab === 'Shipments') return <ShipmentsView />;
    if (activeTab === 'Tracking Map') return <TrackingMapView />;
    if (activeTab === 'Inventory') return <InventoryView />;
    if (activeTab === 'Warehouses') return <WarehousesView />;
    if (activeTab === 'Suppliers') return <SuppliersView />;
    if (activeTab === 'Customers') return <CustomersView />;
    if (activeTab === 'Digital Twin')
      return (
        <DigitalTwinView
          onOpenSettingsSoc={() => {
            setSettingsInitialTab('soc');
            setActiveTab('Settings');
          }}
        />
      );
    if (activeTab === 'Cloud & AWS DevOps')
      return (
        <CloudAwsDevOpsView
          onOpenSocSettings={() => {
            setSettingsInitialTab('soc');
            setActiveTab('Settings');
          }}
        />
      );
    if (activeTab === 'Disruptions & Recovery') return <DisruptionsView />;
    if (activeTab === 'Backhaul Intelligence') return <BackhaulIntelligenceView onNavigateTab={setActiveTab} />;
    if (activeTab === 'Analytics') return <AnalyticsView />;
    if (activeTab === 'Reports') return <ReportsView />;
    if (activeTab === 'Notifications') return <NotificationsView />;
    if (activeTab === 'Settings') return <SettingsView initialTab={settingsInitialTab} />;

    return <AdminDashboard onNavigateTab={setActiveTab} />;
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-slate-900">
      {/* Left Navigation Sidebar */}
      <NavigationSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Right Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-white">
        {/* Top Header */}
        <Header onOpenCloudOps={() => setActiveTab('Cloud & AWS DevOps')} />

        {/* Scrollable Viewport */}
        <main className={`flex-1 ${activeTab === 'AI Copilot' || activeTab === 'Dashboard' ? 'p-3 overflow-hidden flex flex-col' : 'p-6 overflow-y-auto'} bg-white`}>
          {renderMainContent()}
        </main>
      </div>

      {/* Global Interactive Modals */}
      <PrePurchaseChatModal />
      <FeasibilityCheckModal />
      <VerifiableEvidenceModal />
      <DisruptionRecoveryModal />
      <LiveTrackingModal />
      <DriverTransferModal />
      <BarcodeScannerModal />
      <SearchModal />
      <RealtimeDataImportModal />

      {/* Toast Notification Container */}
      {renderToast()}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-white flex flex-col items-center justify-center p-6 text-slate-900 font-sans">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-50 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-bold text-base text-slate-900">Dashboard Initialization Handled</h2>
                <p className="text-xs text-slate-500">Stale cache or network glitch caught safely</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs text-rose-700 break-all">
              {this.state.error?.toString()}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  try {
                    localStorage.clear();
                    sessionStorage.clear();
                  } catch {}
                  window.location.reload();
                }}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer text-center"
              >
                Clear Stale Cache & Reload Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <SystemStateProvider>
          <DashboardContent />
        </SystemStateProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
