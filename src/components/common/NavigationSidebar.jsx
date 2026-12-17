import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Boxes,
  Warehouse,
  Factory,
  Users,
  Radio,
  AlertOctagon,
  BarChart3,
  FileText,
  Bell,
  Settings,
  Sparkles,
  Box,
  Package,
  Navigation,
  Cloud,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

export function NavigationSidebar({ activeTab = 'Dashboard', onTabChange }) {
  const { currentRole, setCurrentRole, notifications, setIsImportModalOpen } = useSystemState();

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard },
    { label: 'AI Copilot', icon: Sparkles, badge: 'Intelligence', badgeColor: 'bg-indigo-100 text-indigo-700' },
    { label: 'Orders', icon: ShoppingCart, dot: true },
    { label: 'Shipments', icon: Truck },
    { label: 'Tracking Map', icon: Navigation, badge: 'Live GPS', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { label: 'Backhaul Intelligence', icon: RefreshCw, badge: 'AI', badgeColor: 'bg-blue-100 text-blue-700' },
    { label: 'Inventory', icon: Boxes },
    { label: 'Warehouses', icon: Warehouse },
    { label: 'Suppliers', icon: Factory },
    { label: 'Customers', icon: Users },
    { label: 'Digital Twin', icon: Radio, badge: 'New', badgeColor: 'bg-blue-100 text-blue-700' },
    { label: 'Cloud & AWS DevOps', icon: Cloud, badge: 'AWS', badgeColor: 'bg-sky-100 text-sky-700' },
    { label: 'Disruptions & Recovery', icon: AlertOctagon },
    { label: 'Analytics', icon: BarChart3 },
    { label: 'Reports', icon: FileText },
    { label: 'Notifications', icon: Bell, count: 3 },
    { label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between h-full select-none flex-shrink-0">
      {/* Brand Header */}
      <div className="flex-1 overflow-y-auto">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            {/* 3D Isometric Cube Brand Icon */}
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div className="font-bold text-slate-900 text-sm tracking-tight leading-tight">Distributive</div>
            <div className="font-bold text-blue-600 text-sm tracking-tight leading-tight">Covering</div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.label;

            return (
              <button
                key={item.label}
                onClick={() => onTabChange && onTabChange(item.label)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                {item.dot && (
                  <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-red-300' : 'bg-red-500'} animate-pulse`}></span>
                )}
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
                {item.count && (
                  <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer */}
      <div className="p-4 border-t border-slate-100 text-slate-400 text-[11px] flex items-center justify-between">
        <span>Distributive Covering</span>
        <span className="font-mono text-[10px]">v1.8.0</span>
      </div>
    </aside>
  );
}
