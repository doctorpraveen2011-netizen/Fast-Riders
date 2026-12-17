import React, { useState } from 'react';
import {
  ShieldCheck,
  Building,
  User,
  Package,
  Lock,
  ArrowRight,
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Radio,
  Layers,
} from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';
import { LanguageSelector } from '../common/LanguageSelector';

export function LoginView() {
  const { login } = useSystemState();

  const [userId, setUserId] = useState('admin');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('admin');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const personas = [
    {
      id: 'admin',
      userId: 'admin',
      name: 'Admin Controller',
      role: 'Super Admin',
      dashboardName: '1. MAIN PLATFORM / ADMIN DASHBOARD',
      description: 'Global supply chain network, real-time highway telematics, disruption recovery & fleet rerouting',
      icon: Building,
      color: 'blue',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      id: 'praveen',
      userId: 'praveen',
      name: 'Praveen',
      role: 'Customer (User)',
      dashboardName: '2. USER / CUSTOMER DASHBOARD',
      description: 'Active shipment tracking, photo evidence capture, packaging receipts, and delivery SLA preferences',
      icon: User,
      color: 'emerald',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 'worker',
      userId: 'worker',
      name: 'Rohit Kumar',
      role: 'Worker / Supervisor / Manager',
      dashboardName: '3. DISTRIBUTIVE COVERING (WORKER)',
      description: 'Independent Warehouse Worker Dashboard: Smart Tasks, FEFO Inventory, QR Scan, Cold-Chain, Digital Twin & Backhaul',
      icon: Package,
      color: 'blue',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    },
  ];

  const handleSelectPreset = (p) => {
    setSelectedPreset(p.id);
    setUserId(p.userId);
    setPassword('password123');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!userId.trim()) {
      setErrorMsg('Please enter a valid User ID.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    const res = await login(userId.trim(), password);
    setIsLoading(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Invalid credentials. Try using one of the preset accounts.');
    }
  };

  const handleQuickLogin = (p) => {
    handleSelectPreset(p);
    login(p.userId, 'password123');
  };

  return (
    <div className="min-h-screen w-screen bg-white flex flex-col justify-center items-center p-6 select-none relative font-sans text-slate-900">
      <div className="max-w-4xl w-full z-10 space-y-7 animate-in fade-in zoom-in-95 duration-200 py-6">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Autonomous Supply Chain Telematics v1.8.0</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Multi-Persona Secure Login Gateway
          </h1>
          <p className="text-slate-600 text-sm max-w-xl mx-auto leading-relaxed">
            Choose your persona below or sign in with your credentials. All three dashboards share live synchronized logistics records.
          </p>
          <div className="pt-1 flex justify-center">
            <LanguageSelector />
          </div>
        </div>

        {/* 3 Persona Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {personas.map((p) => {
            const Icon = p.icon;
            const isSelected = selectedPreset === p.id;

            return (
              <div
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-blue-50/40 border-blue-500 shadow-md ring-2 ring-blue-500/20'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        p.color === 'blue'
                          ? 'bg-blue-50 text-blue-600 border-blue-200'
                          : p.color === 'emerald'
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-purple-50 text-purple-600 border-purple-200'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${p.badgeClass}`}>
                      {p.role}
                    </span>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {p.dashboardName}
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{p.name}</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">
                      {p.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
                  <div className="text-xs font-mono text-slate-500">
                    ID: <span className="text-slate-800 font-bold">{p.userId}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickLogin(p);
                    }}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-xs cursor-pointer ${
                      p.color === 'blue'
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : p.color === 'emerald'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    <span>Instant Login</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Credentials Form Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-lg mx-auto space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <KeyRound className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">Manual Sign-In Credentials</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-medium">
              Node Port 5000 Active
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* User ID field */}
            <div>
              <label className="text-slate-700 font-semibold block mb-1">User ID or Role</label>
              <div className="relative">
                <input
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="admin | praveen | worker"
                  className="w-full py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                />
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Type <span className="font-mono font-semibold text-slate-700">"admin"</span>, <span className="font-mono font-semibold text-slate-700">"praveen"</span>, or <span className="font-mono font-semibold text-slate-700">"worker"</span> to access corresponding dashboard.
              </span>
            </div>

            {/* Password field */}
            <div>
              <label className="text-slate-700 font-semibold block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full py-2.5 px-3.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Default password for all accounts: <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">password123</span>
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Authenticate & Connect Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Live Synchronized Architecture Footer Note */}
        <div className="text-center text-xs text-slate-500">
          <span>
            Connected to Live Autonomous Ledger. All actions performed in User or Worker portals will immediately mirror to the Main Platform.
          </span>
        </div>
      </div>
    </div>
  );
}
