import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Truck,
  ShieldCheck,
  Download,
  ExternalLink,
  AlertTriangle,
  FileText,
  Settings,
  X,
  RefreshCw,
  Upload,
  Check,
  Copy,
  User,
  Phone,
  Mail,
  Award,
  Navigation,
  ChevronRight,
  HelpCircle,
  Receipt,
  ArrowRight,
  Sparkles,
  Lock,
  Layers,
  Search,
  LayoutGrid,
  Zap,
  Bot,
  MessageSquare,
  ShoppingBag,
  ShoppingCart,
  Star,
  RotateCcw,
  Package,
  Calendar,
  CreditCard,
  Plus,
  Minus,
  QrCode,
  KeyRound,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSystemState } from '../../context/SystemStateContext';
import { UserSettingsModal } from './UserSettingsModal';
import { CustomerOrdersView } from './CustomerOrdersView';
import { CustomerTrackingView } from './CustomerTrackingView';
import { CustomerHistoryView } from './CustomerHistoryView';
import { CustomerBillingView } from './CustomerBillingView';
import { CustomerSupportView } from './CustomerSupportView';
import { CustomerAIChatWidget } from './CustomerAIChatWidget';
import { CustomerStoreView } from './CustomerStoreView';
import { CustomerOtpBarcodeView } from './CustomerOtpBarcodeView';
import { PlaceOrderModal } from './PlaceOrderModal';
import { OrderDetailsModal } from './OrderDetailsModal';
import L from 'leaflet';

export function CustomerDashboard() {
  const {
    customerOrders,
    recentOrders,
    shipmentDetails,
    notifications,
    setActiveTrackingShipment,
    setActiveEvidenceOrder,
    showToast,
    fetchAllData,
    customerProfile,
    updateCustomerSettings,
    isUserSettingsOpen,
    setIsUserSettingsOpen,
    products,
    placeOrder,
    backhaulData,
    setCurrentRole,
  } = useSystemState();

  // Active sub-navigation item: 'dashboard' | 'orders' | 'store' | 'history' | 'tracking' | 'billing' | 'support'
  const [activeNav, setActiveNav] = useState('dashboard');

  // Active order displayed in middle panel (defaults to #ORD-7842 Laptop 15" Pro)
  const activeOrder =
    recentOrders.find((o) => o.id === '#ORD-7842') ||
    customerOrders[0] ||
    recentOrders[0] || {
      id: '#ORD-7842',
      product: 'Laptop 15" Pro Workstation',
      customer: 'Praveen',
      status: 'In-Transit / Packed',
      eta: '4h 10m - on schedule',
      trackingId: 'TRK-4587',
      carrier: 'FastLogix Express',
    };

  // Safe customer profile
  const customerProfileSafe = {
    name: customerProfile?.name || 'Praveen',
    phone: customerProfile?.phone || '+91 99123 55678',
    email: customerProfile?.email || 'praveen@email.com',
    tier: customerProfile?.tier || 'Premium customer',
    deliveryAddress:
      customerProfile?.deliveryAddress ||
      'Flat 402, Rohan Heights, Viman Nagar, Pune, MH - 411014',
    city: customerProfile?.city || 'Pune',
    preferredSLA: customerProfile?.preferredSLA || 'P1 Urgent',
    coordinates: Array.isArray(customerProfile?.coordinates)
      ? customerProfile.coordinates
      : [18.5626, 73.9168],
    lifetimeOrders: customerProfile?.lifetimeOrders || 18,
    onTimeRate: customerProfile?.onTimeRate || '96.2%',
  };

  // Combine and deduplicate customer orders for complete Order History
  const custNameLower = (customerProfileSafe.name || 'praveen').toLowerCase();
  
  // Real combined order history for Praveen
  const allOrdersCombined = [
    ...(customerOrders || []).map((co) => ({
      id: co.orderId || co.id,
      product: co.product,
      sku: co.sku || 'SKU-005',
      category: co.category || 'Electronics & Computing',
      status: co.status || 'Delivered',
      eta: co.eta || 'Delivered',
      date: co.date || 'Apr 26, 2026',
      price: co.price || 53990,
      qty: co.qty || 1,
      paymentMethod: co.paymentMethod || 'UPI AutoPay (Axis Bank)',
      trackingId: co.trackingId || 'TRK-4587',
      carrier: co.carrier || 'FastLogix Express',
      driver: co.driver || 'Rajesh Kumar',
      hasEvidenceReport: true,
      image: co.image || 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=300&auto=format&fit=crop&q=60',
    })),
    ...recentOrders
      .filter((o) => {
        const c = (o.customer || '').toLowerCase();
        return c.includes(custNameLower) || c.includes('praveen') || c.includes('priya');
      })
      .map((ro) => ({
        id: ro.id,
        product: ro.product,
        sku: ro.sku || 'SKU-005',
        category: 'Electronics & Computing',
        status: ro.status || 'Confirmed',
        eta: ro.eta || 'Apr 26, 12:30',
        date: ro.date || 'Apr 26, 2026',
        price: ro.price || 53990,
        qty: ro.qty || 1,
        paymentMethod: ro.paymentMethod || 'UPI AutoPay (Axis Bank)',
        trackingId: ro.trackingId || 'TRK-4587',
        carrier: ro.carrier || 'FastLogix Express',
        driver: 'Rajesh Kumar',
        hasEvidenceReport: true,
        image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=300&auto=format&fit=crop&q=60',
      })),
  ];

  // Deduplicate by ID
  const uniqueOrderHistory = Array.from(
    new Map(allOrdersCombined.map((item) => [item.id, item])).values()
  );

  const activeOrdersCount = uniqueOrderHistory.filter(
    (o) => !o.status.includes('Delivered')
  ).length;

  const completedHistoryOrders = uniqueOrderHistory.filter(
    (o) => o.status.includes('Delivered') || o.status.includes('Approved')
  );

  // Modals & Cart States
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('Carton Damaged / Seal Broken');
  const [disputeNote, setDisputeNote] = useState('');
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [isPlaceOrderOpen, setIsPlaceOrderOpen] = useState(false);
  const [selectedDossierOrder, setSelectedDossierOrder] = useState(null);

  // Quick Cart State
  const [cart, setCart] = useState([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Quick Buy Modal State
  const [quickBuyProduct, setQuickBuyProduct] = useState(null);
  const [quickBuyQty, setQuickBuyQty] = useState(1);
  const [quickBuyPayment, setQuickBuyPayment] = useState('UPI AutoPay (Google Pay / PhonePe)');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Order History Filter in Dashboard Section
  const [historyFilter, setHistoryFilter] = useState('all'); // 'all' | 'delivered' | 'active'
  const [historySearch, setHistorySearch] = useState('');

  // Map Refs
  const deliveryMiniMapRef = useRef(null);
  const deliveryMiniMapInstance = useRef(null);
  const deliveryMarkerRef = useRef(null);
  const gpsTrackerMapRef = useRef(null);
  const gpsTrackerMapInstance = useRef(null);

  // Initialize Delivery Address Mini Map
  useEffect(() => {
    if (!deliveryMiniMapRef.current || activeNav !== 'dashboard') return;
    const coords =
      Array.isArray(customerProfileSafe.coordinates) &&
      customerProfileSafe.coordinates.length === 2 &&
      !isNaN(customerProfileSafe.coordinates[0]) &&
      !isNaN(customerProfileSafe.coordinates[1])
        ? customerProfileSafe.coordinates
        : [18.5626, 73.9168];

    if (deliveryMiniMapRef.current._leaflet_id && !deliveryMiniMapInstance.current) {
      delete deliveryMiniMapRef.current._leaflet_id;
    }

    if (!deliveryMiniMapInstance.current) {
      try {
        const map = L.map(deliveryMiniMapRef.current, {
          center: coords,
          zoom: 15,
          zoomControl: false,
          attributionControl: false,
          dragging: false,
          scrollWheelZoom: false,
        });

        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          maxZoom: 19,
          subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        }).addTo(map);

        const redPinIcon = L.divIcon({
          className: 'custom-red-pin',
          html: `
            <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
              <div style="width: 24px; height: 24px; background: #EF4444; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); box-shadow: 0 4px 8px rgba(0,0,0,0.3); border: 2.5px solid #FFFFFF; display: flex; align-items: center; justify-content: center;">
                <div style="width: 7px; height: 7px; background: #FFFFFF; border-radius: 50%; transform: rotate(45deg);"></div>
              </div>
              <div style="width: 10px; height: 3px; background: rgba(0,0,0,0.25); border-radius: 50%; margin-top: 2px;"></div>
            </div>
          `,
          iconSize: [26, 32],
          iconAnchor: [13, 30],
        });

        const marker = L.marker(coords, { icon: redPinIcon }).addTo(map);
        deliveryMarkerRef.current = marker;
        deliveryMiniMapInstance.current = map;
      } catch (err) {
        console.warn('MiniMap init warning:', err);
      }
    } else {
      try {
        deliveryMiniMapInstance.current.setView(coords, 15);
        if (deliveryMarkerRef.current) {
          deliveryMarkerRef.current.setLatLng(coords);
        }
      } catch (err) {
        console.warn('MiniMap setView warning:', err);
      }
    }

    return () => {
      if (deliveryMiniMapInstance.current) {
        try {
          deliveryMiniMapInstance.current.remove();
        } catch {}
        deliveryMiniMapInstance.current = null;
      }
    };
  }, [customerProfile?.coordinates, activeNav]);

  // Initialize Quick Live GPS Tracker Map
  useEffect(() => {
    if (!gpsTrackerMapRef.current || activeNav !== 'dashboard') return;

    if (gpsTrackerMapRef.current._leaflet_id && !gpsTrackerMapInstance.current) {
      delete gpsTrackerMapRef.current._leaflet_id;
    }

    if (!gpsTrackerMapInstance.current) {
      try {
        const corridorCenter = [18.7904, 73.4002];
        const map = L.map(gpsTrackerMapRef.current, {
          center: corridorCenter,
          zoom: 11,
          zoomControl: false,
          attributionControl: false,
        });

        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          maxZoom: 19,
          subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        }).addTo(map);

        const nh48Route = [
          [19.076, 72.8777],
          [19.033, 73.0297],
          [18.9894, 73.1175],
          [18.7904, 73.3283],
          [18.7516, 73.4002],
          [18.6521, 73.6508],
          [18.5626, 73.9168],
        ];

        L.polyline(nh48Route, {
          color: '#2563EB',
          weight: 5,
          opacity: 0.85,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(map);

        const truckCoords = [18.7904, 73.3283];
        const truckIcon = L.divIcon({
          className: 'gps-truck-marker',
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; width: 34px; height: 34px; background: rgba(37,99,235,0.25); border-radius: 50%; animation: ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
              <div style="width: 24px; height: 24px; background: #2563EB; border-radius: 50%; border: 2.5px solid #FFFFFF; box-shadow: 0 2px 6px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: white;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-5.2a1 1 0 0 0-.29-.71l-3.5-3.5A1 1 0 0 0 17.5 7H14v11z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
              </div>
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });

        L.marker(truckCoords, { icon: truckIcon }).addTo(map);
        gpsTrackerMapInstance.current = map;
      } catch (err) {
        console.warn('GPS map init warning:', err);
      }
    }

    return () => {
      if (gpsTrackerMapInstance.current) {
        try {
          gpsTrackerMapInstance.current.remove();
        } catch {}
        gpsTrackerMapInstance.current = null;
      }
    };
  }, [activeNav]);

  // Approve Order
  const handleApproveOrder = async () => {
    try {
      await fetch(`/api/orders/${activeOrder.id.replace('#', '')}/approve`, {
        method: 'POST',
      }).catch(() => {});
      showToast(`Order ${activeOrder.id} marked as Received & Approved! Cryptographic receipt signed.`, 'success');
      fetchAllData();
    } catch {
      showToast(`Order ${activeOrder.id} marked as Received & Approved!`, 'success');
    }
  };

  // Flag Dispute
  const handleFlagDispute = async () => {
    try {
      await fetch(`/api/orders/${activeOrder.id.replace('#', '')}/dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: disputeReason, note: disputeNote }),
      }).catch(() => {});
      showToast(`Dispute flagged for ${activeOrder.id}: ${disputeReason}. Escalated to Customer Care.`, 'error');
      fetchAllData();
    } catch {
      showToast(`Dispute logged for ${activeOrder.id}: ${disputeReason}.`, 'error');
    }
    setIsDisputeModalOpen(false);
  };

  // Download Packaging Receipt
  const handleDownloadReceipt = () => {
    const receiptContent = `
======================================================================
DISTRIBUTIVE COVERING AUTONOMOUS SUPPLY CHAIN PACKAGING RECEIPT
======================================================================
Order Reference: ${activeOrder.id}
Customer: ${customerProfileSafe.name}
Contact: ${customerProfileSafe.phone} | ${customerProfileSafe.email}
Delivery Destination: ${customerProfileSafe.deliveryAddress}
Product: ${activeOrder.product}
Carrier: ${activeOrder.carrier || 'FastLogix Express'} (Vehicle: MH-12-AB-4587)
Driver Escort: Rajesh Kumar (Licensed CDL)
Status: Verified & Tamper-Proof Cryptographic Lock
Tare Weight: 3.45 kg (Verified Live Scale #04)
SHA-256 Signature: 8f4a19c0b11234567890abcdef1234567890abcdef1234567890abcdef39b1a
Timestamp: ${new Date().toUTCString()}
ISO Certification: ISO-28000 Tamper-Evident Packaging Standard
======================================================================
`;
    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${activeOrder.id.replace('#', '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Packaging Receipt for ${activeOrder.id} downloaded!`, 'success');
  };

  // Download Official Tax Invoice
  const handleDownloadTaxInvoice = (order) => {
    const invoiceNum = `INV-2026-${(order.id || 'ORD-0000').replace('#', '').replace('ORD-', '')}`;
    const amount = order.price ? order.price * (order.qty || 1) : 53990;
    const gst = Math.round(amount * 0.18);
    const total = amount + gst;

    const invoiceText = `
======================================================================
                   TAX INVOICE / CASH MEMO
               DISTRIBUTIVE COVERING LOGISTICS PVT LTD
         MIDC Industrial Area, Phase II, Chakan, Pune, MH - 410501
   GSTIN: 27AABCT2345Z1Z6 | CIN: U74999MH2026PTC192840 | ISO-28000
======================================================================
Invoice Number: ${invoiceNum}          Invoice Date: ${order.date || 'Apr 26, 2026'}
Order Reference: ${order.id}                 Payment Mode: ${order.paymentMethod || 'UPI / Prepaid'}
----------------------------------------------------------------------
BILL TO / SHIP TO:
Customer Name : ${customerProfileSafe.name} (Member ID: #CUST-4018)
Contact       : ${customerProfileSafe.phone} | ${customerProfileSafe.email}
Address       : ${customerProfileSafe.deliveryAddress}
State & Code  : Maharashtra (State Code: 27)
----------------------------------------------------------------------
ITEM DETAILS:
----------------------------------------------------------------------
Description: ${order.product}
HSN Code   : 8471.30.10
Qty        : ${order.qty || 1}
Unit Price : Rs. ${amount.toLocaleString('en-IN')}
Taxable Amt: Rs. ${amount.toLocaleString('en-IN')}
CGST (9%)  : Rs. ${(gst / 2).toLocaleString('en-IN')}
SGST (9%)  : Rs. ${(gst / 2).toLocaleString('en-IN')}
----------------------------------------------------------------------
TOTAL AMOUNT PAYABLE (INCL. GST): Rs. ${total.toLocaleString('en-IN')}
----------------------------------------------------------------------
Carrier Assigned: ${order.carrier || 'FastLogix Express'} (Driver: ${order.driver || 'Rajesh Kumar'})
Cryptographic Hash: 8f4a19c0b11234567890abcdef1234567890abcdef1234567890abcdef39b1a
Packaging Check   : Tare Weight Verified & Sealed (ISO-28000)

This is an authentic computer-generated e-commerce tax invoice.
======================================================================
`;
    const blob = new Blob([invoiceText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tax-Invoice-${(order.id || 'ORDER').replace('#', '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Official Tax Invoice for ${order.id} downloaded!`, 'success');
  };

  // 1-Click Reorder
  const handleReorder = async (order) => {
    const matchedProduct = products.find(
      (p) => p.name.toLowerCase() === (order.product || '').toLowerCase()
    ) || {
      name: order.product,
      sku: order.sku || 'SKU-005',
      price: order.price || 53990,
      image: order.image,
    };

    await placeOrder({
      product: matchedProduct,
      qty: 1,
      priority: 'P1 Urgent',
      deliverySpeed: 'Express Direct (Same-Day Green Corridor)',
      customerName: customerProfileSafe.name,
      address: customerProfileSafe.deliveryAddress,
      paymentMethod: order.paymentMethod || 'UPI AutoPay (Google Pay)',
    });

    try {
      confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 } });
    } catch {}

    showToast(`Reordered ${order.product}! FastLogix dispatch locked.`, 'success');
  };

  // Add to Cart
  const handleAddToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.sku === product.sku);
      if (existing) {
        return prev.map((item) =>
          item.product.sku === product.sku ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    showToast(`Added ${product.name} to Cart!`, 'success');
  };

  // Execute Quick Buy
  const handleExecuteQuickBuy = async () => {
    if (!quickBuyProduct) return;
    setIsPlacingOrder(true);
    try {
      await placeOrder({
        product: quickBuyProduct,
        qty: quickBuyQty,
        priority: 'P1 Urgent',
        deliverySpeed: 'Express Direct (Same-Day Green Corridor)',
        customerName: customerProfileSafe.name,
        address: customerProfileSafe.deliveryAddress,
        paymentMethod: quickBuyPayment,
      });

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch {}

      showToast(`Purchase Confirmed! ${quickBuyProduct.name} ordered.`, 'success');
      setQuickBuyProduct(null);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // Filtered order history for Dashboard section
  const filteredDashboardHistory = uniqueOrderHistory.filter((order) => {
    const matchesSearch =
      (order.id || '').toLowerCase().includes(historySearch.toLowerCase()) ||
      (order.product || '').toLowerCase().includes(historySearch.toLowerCase()) ||
      (order.carrier || '').toLowerCase().includes(historySearch.toLowerCase());

    if (!matchesSearch) return false;
    if (historyFilter === 'delivered') return (order.status || '').includes('Delivered');
    if (historyFilter === 'active') return !(order.status || '').includes('Delivered');
    return true;
  });

  const cartTotalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product.price || 0) * item.qty, 0);

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start font-sans">
      {/* ========================================================= */}
      {/* 1. LEFT PORTAL SUB-SIDEBAR (Matches Screenshot)           */}
      {/* ========================================================= */}
      <div className="w-full lg:w-56 bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-1.5 flex-shrink-0">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Client Portal
        </div>

        <button
          onClick={() => setActiveNav('dashboard')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'dashboard'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <LayoutGrid className="w-4 h-4 text-blue-600" />
          <span>My Dashboard</span>
        </button>

        <button
          onClick={() => setActiveNav('orders')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'orders'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Order Status</span>
          </div>
          {activeOrdersCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
          )}
        </button>

        {/* E-Commerce Store Navigation Button */}
        <button
          onClick={() => setActiveNav('store')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'store'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-blue-600" />
            <span>Buy Products (Store)</span>
          </div>
          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-amber-100 text-amber-800">
            Shop
          </span>
        </button>

        {/* Order History Navigation Button */}
        <button
          onClick={() => setActiveNav('history')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'history'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-slate-500" />
            <span>Order History</span>
          </div>
          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono text-slate-500 bg-slate-100 font-bold">
            {uniqueOrderHistory.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveNav('tracking');
            if (shipmentDetails) setActiveTrackingShipment(shipmentDetails);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'tracking'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Navigation className="w-4 h-4 text-slate-500" />
          <span>Tracking & Live GPS</span>
        </button>

        <button
          onClick={() => setActiveNav('verify')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'verify'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <QrCode className="w-4 h-4 text-blue-600" />
            <span>OTP &amp; Barcode Verify</span>
          </div>
          <span className="px-1.5 py-0.2 rounded-md bg-blue-100 text-blue-700 font-bold text-[9px]">
            API
          </span>
        </button>

        <button
          onClick={() => setActiveNav('billing')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'billing'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Receipt className="w-4 h-4 text-slate-500" />
          <span>Billing & Invoices</span>
        </button>

        <button
          onClick={() => setActiveNav('support')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeNav === 'support'
              ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Bot className="w-4 h-4 text-blue-600" />
            <span>LLM AI Chatbot</span>
          </div>
          <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[9px] flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" /> LIVE
          </span>
        </button>

        <div className="pt-3 border-t border-slate-100">
          <button
            onClick={() => setIsUserSettingsOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-xs cursor-pointer"
            title="Configure User Profile & Main Dashboard Connection"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-3.5 h-3.5" />
              <span>User Settings</span>
            </div>
            <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.2 rounded font-mono">
              SYNC
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. MAIN USER DASHBOARD WORKSPACE                          */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-5">
        {/* Live Admin <-> Customer Synchronization Strip */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="font-bold text-slate-900">Admin &harr; Customer Real-Time Sync</span>
            <span className="text-slate-500">
              {shipmentDetails?.id || 'TRK-4587'} &bull; {shipmentDetails?.currentWaypoint || 'Lonavala Corridor'} ({shipmentDetails?.speedKmH ?? 54} km/h)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveNav('verify')}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>OTP &amp; Barcode Verify</span>
            </button>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
              {backhaulData?.savingsSummary?.co2ReducedKg || 742} kg CO&#8322; Network Offset
            </span>
            <button
              onClick={() => setCurrentRole('admin')}
              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-[11px] cursor-pointer"
            >
              Switch to Admin Control &rarr;
            </button>
          </div>
        </div>
        {activeNav === 'dashboard' && (
          <>
            {/* Top Header Bar Matching Screenshot */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Your Active Shipments & Fulfillment Timeline
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tracking your incoming shipments, orders, and photographic evidence for secure delivery
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Cart Quick Button */}
                <button
                  onClick={() => setIsCartDrawerOpen(true)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="View Shopping Cart"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-blue-400" />
                  <span>Cart</span>
                  {cartTotalItems > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-600 text-[10px] font-mono">
                      {cartTotalItems}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setIsPlaceOrderOpen(true)}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-blue-200" />
                  <span>+ Place New Order</span>
                </button>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live Synced to Main Dashboard
                </span>

                <button
                  onClick={() => setIsUserSettingsOpen(true)}
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                  title="Open Settings & Sync"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 3-Column Grid Layout Matching Reference Screenshot Exactly */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* ===================================================== */}
              {/* LEFT PANEL: Customer Profile & Summary (cols: 4)      */}
              {/* ===================================================== */}
              <div className="md:col-span-4 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  LEFT PANEL (CUSTOMER PROFILE & SUMMARY)
                </div>

                {/* Profile Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs text-slate-500 font-medium">Welcome back,</div>
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                        {customerProfileSafe.name}!
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      <Award className="w-3 h-3 text-blue-600" />
                      {customerProfileSafe.tier}
                    </span>
                  </div>

                  {/* Contact Information */}
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Contact
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{customerProfileSafe.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{customerProfileSafe.email}</span>
                    </div>
                  </div>

                  {/* Delivery Address */}
                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Delivery Address
                    </div>
                    <div className="flex items-start gap-1.5 text-slate-700 leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 mt-0.5 flex-shrink-0" />
                      <span>{customerProfileSafe.deliveryAddress}</span>
                    </div>
                  </div>

                  {/* Mini Map Snapshot */}
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 h-36 bg-slate-100 shadow-inner">
                    <div ref={deliveryMiniMapRef} className="w-full h-full z-0" />
                    <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-xs p-1.5 rounded-lg border border-slate-200 text-[10px] text-slate-700 font-medium shadow-xs truncate z-10">
                      <span className="font-bold text-slate-900 block truncate">
                        {(customerProfileSafe.deliveryAddress || 'Flat 402, Rohan Heights').split(',')[0]}
                      </span>
                      <span className="text-slate-500 truncate block">
                        {(customerProfileSafe.deliveryAddress || '').split(',').slice(1).join(',').trim() || 'Pune, Maharashtra'}
                      </span>
                    </div>
                    <div className="absolute bottom-1 left-2 text-[9px] font-bold text-slate-500/80 pointer-events-none z-10">
                      Google
                    </div>
                  </div>
                </div>

                {/* Quick Order Statistics Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
                  <div className="font-bold text-xs text-slate-800">Quick Order Statistics</div>

                  <div className="space-y-2 text-xs divide-y divide-slate-100">
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500">Active Orders:</span>
                      <span className="font-bold text-slate-900 font-mono">
                        {activeOrdersCount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-slate-500">Total Orders:</span>
                      <span className="font-bold text-slate-900 font-mono">
                        {customerProfileSafe.lifetimeOrders}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-slate-500">Delivered On-Time:</span>
                      <span className="font-bold text-emerald-600 font-mono">
                        {customerProfileSafe.onTimeRate}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-slate-500">Preferred SLA:</span>
                      <span className="font-bold text-blue-600">
                        {customerProfileSafe.preferredSLA}
                      </span>
                    </div>
                  </div>
                </div>

                {/* LLM Chatbot Copilot Interactive Card */}
                <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-4 shadow-md border border-slate-800 space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>AI Support Copilot</span>
                          <Sparkles className="w-3 h-3 text-amber-300" />
                        </div>
                        <span className="text-[10px] text-blue-200">Multilingual LLM + Main Desk</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-[9px] font-bold">
                      99.8% Ground Truth
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Need real-time ETA, route status, cryptographic proof verification, or want to speak with Customer Care Executive Ajay Malhotra?
                  </p>

                  <div className="pt-1 flex items-center gap-2">
                    <button
                      onClick={() => setActiveNav('support')}
                      className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Launch AI Care Console</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* ===================================================== */}
              {/* MIDDLE PANEL: Order Tracking & Photographical Evidence */}
              {/* ===================================================== */}
              <div className="md:col-span-5 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  MIDDLE PANEL (ORDER TRACKING & PHOTOGRAPHICAL EVIDENCE)
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                  {/* Order Header */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {activeOrder.id.replace('#', '')} ({activeOrder.product})
                      </h3>
                      <button
                        onClick={() => setSelectedDossierOrder(activeOrder)}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 mt-0.5 flex items-center gap-1 cursor-pointer"
                      >
                        <span>View Real-Time Order Dossier & Timeline →</span>
                      </button>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {activeOrder.status || 'In-Transit / Packed'}
                    </span>
                  </div>

                  {/* 4-Stage Horizontal Stepper */}
                  <div className="pt-1 pb-2">
                    <div className="relative flex items-center justify-between">
                      <div className="absolute top-3.5 left-4 right-4 h-0.5 bg-slate-200 z-0">
                        <div className="h-full bg-blue-600 w-2/3 transition-all duration-500"></div>
                      </div>

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-800 mt-1.5 leading-tight">
                          Order Confirmed
                        </span>
                        <span className="text-[9px] text-slate-400">(Apr 26, 12:30)</span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-800 mt-1.5 leading-tight">
                          Packed & verified
                        </span>
                        <span className="text-[9px] text-slate-400">(12:45)</span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-7 h-7 rounded-full bg-white border-2 border-blue-600 flex items-center justify-center shadow-xs">
                          <span className="w-3 h-3 rounded-full bg-blue-600 animate-pulse"></span>
                        </div>
                        <span className="text-[10px] font-bold text-blue-700 mt-1.5 leading-tight">
                          Dispatched via FastLogix
                        </span>
                        <span className="text-[9px] text-slate-400">(13:10)</span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-7 h-7 rounded-full bg-slate-100 border-2 border-slate-300 text-slate-400 flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                        </div>
                        <span className="text-[10px] font-medium text-slate-400 mt-1.5 leading-tight">
                          Out for Delivery
                        </span>
                        <span className="text-[9px] text-slate-400">(ETA: 4h 10m)</span>
                      </div>
                    </div>
                  </div>

                  {/* Your Shipment Photo Capture */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800">
                      Your Shipment Photo Capture
                    </div>

                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-16/9 shadow-inner">
                      <img
                        src="/inspection_camera_laptop.jpg"
                        alt={activeOrder.product}
                        className="w-full h-full object-cover"
                      />

                      <div className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                        <span>Live Camera</span>
                      </div>

                      <div className="absolute bottom-2.5 left-2.5 bg-emerald-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Sealed</span>
                      </div>

                      <div className="absolute bottom-2.5 right-2.5 bg-slate-950/85 backdrop-blur-xs text-slate-200 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border border-slate-700 shadow-sm flex items-center gap-1">
                        <Lock className="w-3 h-3 text-emerald-400" />
                        <span>SHA-256 Verified Signature</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Live GPS Tracker Map */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800">
                      Quick Live GPS Tracker Map
                    </div>

                    <div className="relative rounded-xl overflow-hidden border border-slate-200 h-36 bg-slate-100 shadow-inner">
                      <div ref={gpsTrackerMapRef} className="w-full h-full z-0" />

                      <div className="absolute top-2 right-2 bg-white/95 backdrop-blur-xs p-2 rounded-lg border border-slate-200 text-xs shadow-md z-10 min-w-[130px]">
                        <div className="font-bold text-slate-900 text-[11px]">NH-48 Corridor</div>
                        <div className="text-blue-600 font-bold text-xs mt-0.5">
                          Arrival: 35 min
                        </div>
                        <div className="text-[9px] text-slate-400">Estimated arrival stats</div>
                      </div>

                      <div className="absolute bottom-1 left-2 text-[9px] font-bold text-slate-500/80 pointer-events-none z-10">
                        Google • Map data ©2026
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ===================================================== */}
              {/* RIGHT PANEL: Verification, Live Actions & History      */}
              {/* ===================================================== */}
              <div className="md:col-span-3 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 truncate">
                  RIGHT PANEL (VERIFICATION, LIVE ACTIONS & HIST...)
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                  {/* Evidence & Self-Service Checklist */}
                  <div className="space-y-2">
                    <div className="font-bold text-xs text-slate-800">Evidence & Self-Service</div>

                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Item verified, photographic check</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Container weight, cryptographics</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Image Captured, check list</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Signed & Sealed, check list</span>
                      </div>
                    </div>

                    {/* Download Packaging Receipt Link */}
                    <button
                      onClick={handleDownloadReceipt}
                      className="w-full text-left text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1.5 pt-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Packaging Receipt</span>
                    </button>

                    {/* Verify Certificate Utility Card */}
                    <div
                      onClick={() => setIsCertificateModalOpen(true)}
                      className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 hover:bg-blue-100/70 transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          Verify Certificate (SHA-256)
                        </div>
                        <div className="text-[10px] text-blue-600 font-medium">Utility link</div>
                      </div>
                      <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Recent History in Right Panel */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs text-slate-800">Recent History</div>
                      <button
                        onClick={() => setActiveNav('history')}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        View All →
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      {completedHistoryOrders.length > 0 ? (
                        completedHistoryOrders.slice(0, 3).map((ord) => (
                          <div
                            key={ord.id}
                            className="flex items-start justify-between pt-1 border-t border-slate-50 first:border-0 first:pt-0"
                          >
                            <div>
                              <div className="font-bold text-slate-900 font-mono">{ord.id}</div>
                              <div className="text-slate-600 line-clamp-1">{ord.product}</div>
                              <div className="text-[11px] font-semibold text-emerald-600">
                                {ord.status || 'Delivered'}
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {ord.date || 'Today'}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-[11px] text-slate-400 italic py-1">
                          No fulfilled orders yet. Approve incoming shipments to log history.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: F8 and F5 */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={handleApproveOrder}
                      className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-between cursor-pointer"
                    >
                      <span>Mark as Received & Approve</span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-700 text-[10px] font-mono">
                        F8
                      </span>
                    </button>

                    <button
                      onClick={() => setIsDisputeModalOpen(true)}
                      className="w-full py-2.5 px-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-between cursor-pointer"
                    >
                      <span>Flag Dispute / Issue</span>
                      <span className="px-1.5 py-0.2 rounded bg-rose-700 text-[10px] font-mono">
                        F5
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* 3. POPULAR PRODUCTS (REAL E-COMMERCE PRODUCTS SHELF)       */}
            {/* ========================================================= */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                    <ShoppingBag className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-extrabold text-base text-slate-900 tracking-tight">
                      Products You Can Buy Right Now • Live Member Catalog
                    </h2>
                    <p className="text-xs text-slate-500">
                      Real stock ready for immediate picking at Pune Central Hub with Same-Day Courier Escort
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveNav('store')}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-blue-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span>Explore All Products ({products.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Products Shelf (4 Items Grid) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {products.slice(0, 4).map((prod) => (
                  <div
                    key={prod.sku}
                    className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200 hover:border-blue-300 hover:bg-white transition-all flex flex-col justify-between group shadow-2xs"
                  >
                    <div>
                      <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {prod.tag && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-600 text-white">
                            {prod.tag}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span>{prod.sku}</span>
                        <div className="flex items-center gap-0.5 text-amber-500 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{prod.rating || 4.8}</span>
                        </div>
                      </div>

                      <h3 className="font-bold text-xs text-slate-900 mt-1 line-clamp-1 group-hover:text-blue-600 transition-colors">
                        {prod.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {prod.subtitle}
                      </p>
                    </div>

                    <div className="pt-2 mt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="font-extrabold text-sm font-mono text-slate-900">
                          ₹{(prod.price || 0).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-600">
                          In Stock ({prod.availableQty || 20})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleAddToCart(prod)}
                          className="flex-1 py-1.5 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-800 text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-center gap-1"
                        >
                          <ShoppingCart className="w-3 h-3 text-slate-600" />
                          <span>Cart</span>
                        </button>
                        <button
                          onClick={() => {
                            setQuickBuyProduct(prod);
                            setQuickBuyQty(1);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Buy Now</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ========================================================= */}
            {/* 4. COMPLETE ORDER HISTORY SECTION (REAL PURCHASES AUDIT)  */}
            {/* ========================================================= */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-extrabold text-base text-slate-900 tracking-tight">
                      Your Order History & Cryptographic Purchase Ledger
                    </h2>
                    <p className="text-xs text-slate-500">
                      Authentic historical purchase logs with 1-click Reorder, official Tax Invoices, and tare weight verification
                    </p>
                  </div>
                </div>

                {/* Status Filter & Search */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                    <button
                      onClick={() => setHistoryFilter('all')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        historyFilter === 'all' ? 'bg-white text-blue-700 font-bold shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      All ({uniqueOrderHistory.length})
                    </button>
                    <button
                      onClick={() => setHistoryFilter('delivered')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        historyFilter === 'delivered' ? 'bg-white text-blue-700 font-bold shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Delivered ({completedHistoryOrders.length})
                    </button>
                    <button
                      onClick={() => setHistoryFilter('active')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        historyFilter === 'active' ? 'bg-white text-blue-700 font-bold shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      In Transit ({activeOrdersCount})
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search order ID or item..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="pl-8 pr-3 py-1 text-xs bg-slate-50 border border-slate-200 rounded-xl w-44 font-medium text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Orders List */}
              <div className="space-y-3">
                {filteredDashboardHistory.map((order) => {
                  const isDelivered = (order.status || '').includes('Delivered');
                  const totalFormatted = (order.price ? order.price * (order.qty || 1) : 53990).toLocaleString('en-IN');

                  return (
                    <div
                      key={order.id}
                      className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white transition-all space-y-3 shadow-2xs"
                    >
                      {/* Order Card Top Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 text-xs">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-black text-sm text-slate-900">
                            {order.id}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {order.date || 'Apr 26, 2026'}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono font-bold text-slate-800">
                            ₹{totalFormatted}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                              isDelivered
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isDelivered ? 'bg-emerald-500' : 'bg-blue-500 animate-pulse'
                              }`}
                            ></span>
                            {order.status || 'Confirmed'}
                          </span>
                        </div>
                      </div>

                      {/* Order Card Item Body */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-3">
                          <img
                            src={order.image}
                            alt={order.product}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                          />

                          <div>
                            <h4 className="font-bold text-sm text-slate-900 leading-snug">
                              {order.product}
                            </h4>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Carrier: <strong className="text-slate-700">{order.carrier || 'FastLogix Express'}</strong> • Driver: {order.driver || 'Rajesh Kumar'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Payment: <span className="font-medium text-slate-700">{order.paymentMethod || 'UPI AutoPay'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Order Action Buttons */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Live Track Button */}
                          <button
                            onClick={() => {
                              setActiveNav('tracking');
                              if (shipmentDetails) setActiveTrackingShipment(shipmentDetails);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Navigation className="w-3.5 h-3.5 text-blue-600" />
                            <span>Track Live GPS</span>
                          </button>

                          {/* Reorder / Buy Again Button */}
                          <button
                            onClick={() => handleReorder(order)}
                            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Buy Again</span>
                          </button>

                          {/* Download Tax Invoice Button */}
                          <button
                            onClick={() => handleDownloadTaxInvoice(order)}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                            <span>Invoice</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* E-Commerce Store Full View */}
        {activeNav === 'store' && (
          <CustomerStoreView
            onGoToOrders={() => setActiveNav('history')}
            onOrderSuccess={() => fetchAllData()}
          />
        )}

        {/* Order Status View */}
        {activeNav === 'orders' && (
          <CustomerOrdersView
            onTrackOrder={() => setActiveNav('tracking')}
            onDownloadReceipt={handleDownloadReceipt}
            onFlagDispute={() => setIsDisputeModalOpen(true)}
            onViewOrderDetails={(ord) => setSelectedDossierOrder(ord)}
            onOpenPlaceOrder={() => setIsPlaceOrderOpen(true)}
          />
        )}

        {/* Order History View */}
        {activeNav === 'history' && (
          <CustomerHistoryView onOpenFeedback={() => setActiveNav('support')} />
        )}

        {/* Tracking Map View */}
        {activeNav === 'tracking' && <CustomerTrackingView />}

        {/* Customer OTP & Barcode Scan Verification View */}
        {activeNav === 'verify' && (
          <CustomerOtpBarcodeView
            orders={uniqueOrderHistory}
            customerProfile={customerProfileSafe}
            preselectedOrderId={activeOrder?.id}
            showToast={showToast}
            onSyncRefresh={fetchAllData}
          />
        )}

        {/* Billing & Invoices View */}
        {activeNav === 'billing' && <CustomerBillingView />}

        {/* AI Support View */}
        {activeNav === 'support' && (
          <CustomerSupportView preselectedOrderId={selectedDossierOrder?.id} />
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: ACCURATE USER SETTINGS & MAIN DASHBOARD SYNC      */}
      {/* ========================================================= */}
      <UserSettingsModal
        isOpen={isSettingsModalOpen || isUserSettingsOpen}
        onClose={() => {
          setIsSettingsModalOpen(false);
          if (setIsUserSettingsOpen) setIsUserSettingsOpen(false);
        }}
        customerProfile={customerProfile}
        onSave={async (updated) => {
          await updateCustomerSettings(updated);
          setIsSettingsModalOpen(false);
          if (setIsUserSettingsOpen) setIsUserSettingsOpen(false);
        }}
        showToast={showToast}
      />

      {/* ========================================================= */}
      {/* MODAL 2: FLAG DISPUTE / ISSUE MODAL (F5)                  */}
      {/* ========================================================= */}
      {isDisputeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Flag Delivery Dispute: {activeOrder.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Product: {activeOrder.product} • Escalated to Dispatcher
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDisputeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Dispute Category
                </label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-rose-500 cursor-pointer"
                >
                  <option value="Carton Damaged / Seal Broken">
                    Carton Damaged / Anti-Tamper Hologram Broken
                  </option>
                  <option value="Wrong Item Received">
                    Wrong Item Received / SKU Discrepancy
                  </option>
                  <option value="Severe Delivery Delay">
                    Severe Delivery Delay (&gt; 2 Hours past promised SLA)
                  </option>
                  <option value="Missing Item Accessories">
                    Missing Package Contents or Accessories
                  </option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Client Observation Note
                </label>
                <textarea
                  rows={3}
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  placeholder="Describe the issue observed upon receipt or during transit tracking..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px]">
                Upon confirming, an audit hold will be placed in the Main Dashboard and the carrier supervisor will contact you via {customerProfileSafe.phone}.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsDisputeModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleFlagDispute}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Confirm Dispute Flag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: CRYPTOGRAPHIC CERTIFICATE VERIFICATION (SHA-256) */}
      {/* ========================================================= */}
      {isCertificateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Cryptographic Certificate Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    SHA-256 Blockchain Ledger Proof for {activeOrder.id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCertificateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Certificate Status</span>
                  <span className="font-mono text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                    VERIFIED & SEALED
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-800 break-all bg-white p-2 rounded border border-slate-200 select-all">
                  8f4a19c0b11234567890abcdef1234567890abcdef1234567890abcdef39b1a
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <span className="text-slate-500 block">Recipient:</span>
                  <span className="font-bold text-slate-800">{customerProfileSafe.name}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded border border-slate-200">
                  <span className="text-slate-500 block">Tare Weight:</span>
                  <span className="font-bold text-slate-800">3.45 kg (Scale #04)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsCertificateModalOpen(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: PLACE NEW AUTONOMOUS ORDER                       */}
      {/* ========================================================= */}
      <PlaceOrderModal
        isOpen={isPlaceOrderOpen}
        onClose={() => setIsPlaceOrderOpen(false)}
        onOrderPlaced={() => fetchAllData()}
      />

      {/* ========================================================= */}
      {/* MODAL 5: REAL-TIME ONLINE PLATFORM ORDER DOSSIER & DETAILS */}
      {/* ========================================================= */}
      <OrderDetailsModal
        isOpen={!!selectedDossierOrder}
        order={selectedDossierOrder}
        onClose={() => setSelectedDossierOrder(null)}
        onChatWithExecutive={() => {
          setSelectedDossierOrder(null);
          setActiveNav('support');
        }}
        onApproveOrder={handleApproveOrder}
        onFlagDispute={() => setIsDisputeModalOpen(true)}
        onDownloadReceipt={handleDownloadReceipt}
      />

      {/* ========================================================= */}
      {/* MODAL 6: 1-CLICK INSTANT BUY CHECKOUT                     */}
      {/* ========================================================= */}
      {quickBuyProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Instant 1-Click Purchase
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    FastLogix express dispatch to your registered address
                  </p>
                </div>
              </div>
              <button
                onClick={() => setQuickBuyProduct(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs">
              <img
                src={quickBuyProduct.image}
                alt={quickBuyProduct.name}
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="font-bold text-slate-900 truncate">
                  {quickBuyProduct.name}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {quickBuyProduct.sku} • ₹{(quickBuyProduct.price || 0).toLocaleString('en-IN')}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="inline-flex items-center bg-white rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setQuickBuyQty((q) => Math.max(1, q - 1))}
                      className="w-6 h-6 flex items-center justify-center text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold font-mono text-xs">
                      {quickBuyQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickBuyQty((q) => q + 1)}
                      className="w-6 h-6 flex items-center justify-center text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <span className="font-black font-mono text-slate-900 text-sm">
                    ₹{((quickBuyProduct.price || 0) * quickBuyQty).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Destination */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                Delivery Address
              </label>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
                <span className="leading-snug">
                  {customerProfileSafe.deliveryAddress}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                Payment Method
              </label>
              <select
                value={quickBuyPayment}
                onChange={(e) => setQuickBuyPayment(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="UPI AutoPay (Google Pay / PhonePe)">UPI AutoPay (Google Pay / PhonePe)</option>
                <option value="Credit / Debit Card (Visa / Mastercard / RuPay)">Credit / Debit Card (Visa / Mastercard / RuPay)</option>
                <option value="Net Banking (HDFC / ICICI / SBI / Axis)">Net Banking (HDFC / ICICI / SBI / Axis)</option>
                <option value="Cash on Delivery (Pay upon Verified Delivery)">Cash on Delivery (Pay upon Verified Delivery)</option>
              </select>
            </div>

            {/* Total & Action */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Payable</span>
                <span className="text-xl font-black text-blue-700 font-mono">
                  ₹{((quickBuyProduct.price || 0) * quickBuyQty).toLocaleString('en-IN')}
                </span>
              </div>

              <button
                onClick={handleExecuteQuickBuy}
                disabled={isPlacingOrder}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>{isPlacingOrder ? 'Processing...' : 'Confirm & Place Order'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 7: SLIDE-OVER QUICK SHOPPING CART                   */}
      {/* ========================================================= */}
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                <h2 className="font-bold text-base text-slate-900">
                  Your Cart ({cartTotalItems})
                </h2>
              </div>
              <button
                onClick={() => setIsCartDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div
                    key={item.product.sku}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-xs"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        {item.product.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {item.product.sku} • ₹{(item.product.price || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-slate-700">Qty: {item.qty}</span>
                        <span className="font-mono font-bold text-slate-900">
                          ₹{((item.product.price || 0) * item.qty).toLocaleString('en-IN')}
                        </span>
                        <button
                          onClick={() => setCart((prev) => prev.filter((i) => i.product.sku !== item.product.sku))}
                          className="text-rose-600 font-semibold text-[11px] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16 space-y-2">
                  <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto" />
                  <div className="font-bold text-sm text-slate-700">Your cart is empty</div>
                  <p className="text-xs text-slate-500">
                    Add products from the store or dashboard shelf to order.
                  </p>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div className="flex justify-between text-sm font-black text-slate-900">
                  <span>Total Payable:</span>
                  <span className="font-mono text-blue-700">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                </div>

                <button
                  onClick={async () => {
                    for (const it of cart) {
                      await placeOrder({
                        product: it.product,
                        qty: it.qty,
                        priority: 'P2 High-Value',
                        deliverySpeed: 'Express Direct',
                        customerName: customerProfileSafe.name,
                        address: customerProfileSafe.deliveryAddress,
                      });
                    }
                    try {
                      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
                    } catch {}
                    setCart([]);
                    setIsCartDrawerOpen(false);
                    showToast('Orders placed successfully from cart!', 'success');
                  }}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>Checkout All Items • ₹{cartSubtotal.toLocaleString('en-IN')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FLOATING LLM CHATBOT & MULTILINGUAL CARE ASSISTANT WIDGET */}
      {/* ========================================================= */}
      <CustomerAIChatWidget onNavigateTab={(tab) => setActiveNav(tab)} />
    </div>
  );
}
