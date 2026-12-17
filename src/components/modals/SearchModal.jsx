import React, { useState } from 'react';
import { Search, X, ShoppingCart, Truck, AlertOctagon, Boxes, User, ArrowRight } from 'lucide-react';
import { useSystemState } from '../../context/SystemStateContext';

export function SearchModal() {
  const {
    isSearchOpen,
    setIsSearchOpen,
    recentOrders,
    inventoryAlerts,
    disruptions,
    setActiveEvidenceOrder,
    setActiveTrackingShipment,
    setActiveDisruption,
    setCurrentRole,
    shipmentDetails,
    customerProfile,
  } = useSystemState();

  const [query, setQuery] = useState('');

  if (!isSearchOpen) return null;

  const q = query.toLowerCase().trim();

  const matchedOrders = q
    ? recentOrders.filter((o) => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.product.toLowerCase().includes(q))
    : recentOrders.slice(0, 3);

  const matchedInventory = q
    ? inventoryAlerts.filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
    : inventoryAlerts.slice(0, 2);

  const matchedDisruptions = q
    ? disruptions.filter((d) => d.id.toLowerCase().includes(q) || d.type.toLowerCase().includes(q) || d.location.toLowerCase().includes(q))
    : disruptions.slice(0, 2);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Type an order ID, customer name, truck, SKU, or role..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="px-2 py-0.5 text-[11px] font-mono text-slate-400 bg-slate-100 rounded border border-slate-200">
            ESC
          </kbd>
          <button
            onClick={() => setIsSearchOpen(false)}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="p-4 max-h-96 overflow-y-auto space-y-4 text-xs">
          {/* Quick Switch Roles */}
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Switch Views</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { setCurrentRole('admin'); setIsSearchOpen(false); }}
                className="p-2 text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-800 hover:text-blue-700 font-semibold transition-colors"
              >
                Main Platform (Admin)
              </button>
              <button
                onClick={() => { setCurrentRole('customer'); setIsSearchOpen(false); }}
                className="p-2 text-left bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-lg text-slate-800 hover:text-emerald-700 font-semibold transition-colors"
              >
                Customer Portal ({customerProfile?.name || 'Praveen'})
              </button>
            </div>
          </div>

          {/* Orders */}
          {matchedOrders.length > 0 && (
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Orders</div>
              <div className="space-y-1.5">
                {matchedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    onClick={() => {
                      setActiveEvidenceOrder(ord);
                      setIsSearchOpen(false);
                    }}
                    className="p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingCart className="w-4 h-4 text-blue-600" />
                      <div>
                        <span className="font-bold text-slate-900 font-mono">{ord.id}</span>
                        <span className="text-slate-500 ml-2">{ord.customer} • {ord.product}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-600">View Evidence &rarr;</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Telemetry Truck */}
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Fleet Telemetry</div>
            <div
              onClick={() => {
                setActiveTrackingShipment(shipmentDetails);
                setIsSearchOpen(false);
              }}
              className="p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-amber-500" />
                <div>
                  <span className="font-bold text-slate-900 font-mono">Truck #TRK-4587</span>
                  <span className="text-slate-500 ml-2">Rajesh Kumar (FastLogix) • Pune, MH</span>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-amber-600">Live GPS &rarr;</span>
            </div>
          </div>

          {/* Disruptions */}
          {matchedDisruptions.length > 0 && (
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Active Disruptions</div>
              <div className="space-y-1.5">
                {matchedDisruptions.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => {
                      setActiveDisruption(d);
                      setIsSearchOpen(false);
                    }}
                    className="p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <AlertOctagon className="w-4 h-4 text-red-500" />
                      <div>
                        <span className="font-bold text-slate-900 font-mono">{d.id}</span>
                        <span className="text-slate-500 ml-2">{d.type} ({d.location})</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-red-600">Recover &rarr;</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

