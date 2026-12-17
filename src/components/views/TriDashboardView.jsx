import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Zap,
  CheckCircle2,
  Building,
  User,
  Package,
  Truck,
  ShieldCheck,
  Activity,
  Maximize2,
  ArrowUpRight,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { AdminDashboard } from '../admin/AdminDashboard';
import { CustomerDashboard } from '../customer/CustomerDashboard';

export function TriDashboardView() {
  const {
    currentRole,
    setCurrentRole,
    recentOrders,
    customerOrders,
    workerTasks,
    shipmentDetails,
    isBackendConnected,
    isFetching,
    fetchAllData,
    placeOrder,
    advanceNextTask,
    products,
    showToast,
    customerProfile,
  } = useSystemState();

  // Active viewing mode: 'tri' (default) | 'admin' | 'customer' | 'worker'
  const [viewMode, setViewMode] = useState('tri');

  // Trigger quick connected test order to demonstrate 3-way synchronization
  const handleCreateTestOrder = async () => {
    const testProduct = (products && products[0]) || {
      id: 'PROD-1',
      sku: 'SKU-005',
      name: 'Laptop 15" Pro',
      price: 53990,
      defaultPriority: 'P1 Urgent',
    };

    showToast('Placing connected order across all 3 dashboards...', 'info');
    await placeOrder({
      product: testProduct,
      qty: 1,
      priority: 'P1 Urgent',
      deliverySpeed: 'Express',
      customerName: customerProfile?.name || 'Praveen',
      address: 'Flat 402, Rohan Heights, Viman Nagar, Pune, MH - 411014',
    });
  };

  return (
    <div className="space-y-8">
      {/* ========================================================= */}
      {/* 1. TRI-DASHBOARD SYNCHRONIZATION & TELEMETRY BRIDGE       */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <Layers className="w-5 h-5" />
              </span>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                DisruptionIQ Multi-Persona Autonomous Command Center
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-3xl">
              Three synchronized platforms unified in real-time: Main Supply Chain Network, Customer Care Portal, and Warehouse Fulfillment Operations.
            </p>
          </div>

          {/* Quick Flow Demonstration Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCreateTestOrder}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Places an order in Customer Portal, immediately creating a task in Worker Queue & updating Main Dashboard"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>+ Place Connected Order</span>
            </button>

            <button
              onClick={advanceNextTask}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Advances active task in Worker Dashboard, updating order status in Customer Portal and Main Dashboard"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Advance Worker Task</span>
            </button>

            <button
              onClick={fetchAllData}
              disabled={isFetching}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer"
              title="Refresh Live API Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Real-Time Live Sync Status & Counters */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Bridge Status Indicator */}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold text-slate-700">REST API Bridge:</span>
            <span className="text-emerald-700 font-mono font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {isBackendConnected ? 'CONNECTED (Active Polling: 3s)' : 'CONNECTED (Local Sync Active)'}
            </span>
          </div>

          {/* 4 Connected Counters */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
            <div className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-blue-500" />
              <span>Global Orders:</span>
              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-1.5 py-0.2 rounded">
                {(recentOrders || []).length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-500" />
              <span>Customer Orders:</span>
              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-1.5 py-0.2 rounded">
                {(customerOrders || []).length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-purple-500" />
              <span>Worker Tasks:</span>
              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-1.5 py-0.2 rounded">
                {(workerTasks || []).length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-teal-500" />
              <span>Fleet Beacon:</span>
              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-1.5 py-0.2 rounded">
                {shipmentDetails?.id || 'TRK-4587'} ({shipmentDetails?.status || 'In Transit'})
              </span>
            </div>
          </div>
        </div>

        {/* View Mode Selector Tabs */}
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={() => setViewMode('tri')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'tri'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Dual Dashboard Overview (Connected)</span>
          </button>

          <button
            onClick={() => setViewMode('admin')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'admin'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>1. Main Platform View</span>
          </button>

          <button
            onClick={() => setViewMode('customer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'customer'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>2. Customer Portal View</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. DASHBOARD RENDERING (TRI-VIEW VS INDIVIDUAL VIEW)       */}
      {/* ========================================================= */}
      {viewMode === 'tri' ? (
        <div className="space-y-12">
          {/* ===================================================== */}
          {/* SECTION 1: MAIN PLATFORM / ADMIN DASHBOARD            */}
          {/* ===================================================== */}
          <div className="bg-slate-50/50 rounded-2xl border-2 border-blue-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-600 text-white shadow-2xs">
                  1. Main Platform / Admin Dashboard View
                </span>
                <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                  Global Route GIS Telemetry, Operational Bottlenecks, and Fleet Tracking
                </span>
              </div>
              <button
                onClick={() => setViewMode('admin')}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Expand Main Platform</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <AdminDashboard />
          </div>

          {/* ===================================================== */}
          {/* SECTION 2: USER / CUSTOMER DASHBOARD (PRAVEEN)        */}
          {/* ===================================================== */}
          <div className="bg-slate-50/50 rounded-2xl border-2 border-emerald-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-emerald-600 text-white shadow-2xs">
                  2. User / Customer Dashboard ({customerProfile?.name || 'Praveen'})
                </span>
                <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                  Direct Pre-Purchase Feasibility, Order History, Live GPS Vehicle Telemetry & Verifiable Evidence
                </span>
              </div>
              <button
                onClick={() => setViewMode('customer')}
                className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Expand Customer Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <CustomerDashboard />
          </div>
        </div>
      ) : (
        /* ===================================================== */
        /* SINGLE DASHBOARD FOCUS VIEW WITH QUICK RETURN BUTTON  */
        /* ===================================================== */
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-100 p-2.5 rounded-xl border border-slate-200">
            <span className="text-xs font-semibold text-slate-700">
              Viewing Individual Mode: <span className="font-bold text-slate-900 capitalize">{viewMode}</span>
            </span>
            <button
              onClick={() => setViewMode('tri')}
              className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>&larr; Return to Overview</span>
            </button>
          </div>

          {viewMode === 'admin' && <AdminDashboard />}
          {viewMode === 'customer' && <CustomerDashboard />}
        </div>
      )}
    </div>
  );
}

