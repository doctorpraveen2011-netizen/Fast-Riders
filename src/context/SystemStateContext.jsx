import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { subscribeRealtimeEvent } from '../services/realtimeEventBus';
import {
  unlockAudioContext,
  subscribeAlarmState,
  toggleAlarmMuted,
  stopAllEmergencyAlarms,
  stopEmergencyAlarm,
  startEmergencyAlarmLoop,
  playCriticalAlarm,
  playWarningAlert,
  playAlertForSeverity,
} from '../services/alarmSoundService';
import {
  INITIAL_METRICS,
  INITIAL_SHIPMENT_DETAILS,
  INITIAL_PRIORITY_DISTRIBUTION,
  INITIAL_PERFORMANCE_TREND,
  INITIAL_DISRUPTIONS,
  INITIAL_INVENTORY_ALERTS,
  INITIAL_RECENT_ORDERS,
  INITIAL_WORKER_TASKS,
  FEATURED_PRODUCTS,
  PRAVEEN_ORDERS_SUMMARY,
  PRIYA_ORDERS_SUMMARY,
  SUPPLY_CHAIN_MAP_NODES,
  AVAILABLE_DRIVERS,
} from '../services/seedData';

const SystemStateContext = createContext(null);

export function SystemStateProvider({ children }) {
  // Authoritative Default Admin Persona for seamless immediate load
  const DEFAULT_ADMIN = {
    userId: 'admin',
    name: 'Admin Controller',
    role: 'admin',
    email: 'admin@distributivecovering.internal',
    badge: 'Super Admin',
  };

  // Authentication & Logged In User State
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('distributive_covering_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name === 'Priya Sharma' || parsed.userId === 'priya') {
          const upgraded = {
            ...parsed,
            userId: 'praveen',
            name: 'Praveen',
            email: 'praveen@email.com',
          };
          try {
            localStorage.setItem('distributive_covering_user', JSON.stringify(upgraded));
          } catch {}
          return upgraded;
        }
        return parsed;
      }
      return DEFAULT_ADMIN;
    } catch {
      return DEFAULT_ADMIN;
    }
  });

  // Current active persona view: 'admin' (Main Dashboard) | 'customer' (User Dashboard) | 'worker' (Distributive Covering Worker Dashboard)
  const [currentRole, setCurrentRole] = useState(() => {
    try {
      const saved = localStorage.getItem('distributive_covering_user');
      if (saved) {
        const u = JSON.parse(saved);
        if (u.role === 'customer') return 'customer';
        if (u.role === 'worker' || String(u.role || '').startsWith('warehouse_')) return 'worker';
        return 'admin';
      }
    } catch {}
    return 'admin';
  });

  // Cross-Dashboard Synced Activity Stream
  const [activityStream, setActivityStream] = useState([
    {
      id: 'ACT-001',
      source: 'Worker Dashboard (Warehouse Operations)',
      action: 'Task TK-001 Staged for Picking',
      details: 'Rohit Kumar checked Aisle A1 inventory bin for Order #ORD-7842 (Laptop 15" Pro).',
      timestamp: 'Just now',
      type: 'worker',
    },
    {
      id: 'ACT-002',
      source: 'User Dashboard (Customer Portal)',
      action: 'Delivery Feasibility Verified',
      details: 'Praveen verified express courier availability for Flat 402, Rohan Heights, Pune.',
      timestamp: '2 mins ago',
      type: 'user',
    },
    {
      id: 'ACT-003',
      source: 'Main Dashboard (Admin Platform)',
      action: 'Autonomous Reroute Simulation',
      details: 'FastLogix green corridor calculated to bypass Khopoli Ghat waterlogging.',
      timestamp: '5 mins ago',
      type: 'main',
    },
  ]);

  // Simulation mode toggle (Live vs Simulated)
  const [simulationMode, setSimulationMode] = useState(false);

  // System & API health status
  const [isSystemOnline, setIsSystemOnline] = useState(true);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  // Authoritative State Stores
  const [metrics, setMetrics] = useState(INITIAL_METRICS);
  const [shipmentDetails, setShipmentDetails] = useState(INITIAL_SHIPMENT_DETAILS);
  const [priorityDistribution, setPriorityDistribution] = useState(INITIAL_PRIORITY_DISTRIBUTION);
  const [performanceTrend, setPerformanceTrend] = useState(INITIAL_PERFORMANCE_TREND);
  const [disruptions, setDisruptions] = useState(INITIAL_DISRUPTIONS);
  const [inventoryAlerts, setInventoryAlerts] = useState(INITIAL_INVENTORY_ALERTS);
  const [recentOrders, setRecentOrders] = useState(INITIAL_RECENT_ORDERS);
  const [workerTasks, setWorkerTasks] = useState(INITIAL_WORKER_TASKS);
  const [mapNodes, setMapNodes] = useState(SUPPLY_CHAIN_MAP_NODES);

  // Customer Praveen's orders with localStorage persistence
  const [customerOrders, setCustomerOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('distributive_customer_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter(Boolean).map((o) => {
            const resolvedId = String(o?.id || o?.orderId || '#ORD-7842');
            return {
              ...o,
              id: resolvedId,
              orderId: resolvedId,
            };
          });
        }
      }
    } catch {}
    const safeFallback = (typeof PRAVEEN_ORDERS_SUMMARY !== 'undefined' && Array.isArray(PRAVEEN_ORDERS_SUMMARY))
      ? PRAVEEN_ORDERS_SUMMARY
      : (typeof PRIYA_ORDERS_SUMMARY !== 'undefined' && Array.isArray(PRIYA_ORDERS_SUMMARY) ? PRIYA_ORDERS_SUMMARY : []);
    return safeFallback;
  });

  useEffect(() => {
    try {
      localStorage.setItem('distributive_customer_orders', JSON.stringify(customerOrders));
    } catch {}
  }, [customerOrders]);

  const [products, setProducts] = useState(FEATURED_PRODUCTS);

  // Authoritative Customer Profile & Settings State
  const DEFAULT_CUSTOMER_PROFILE = {
    name: 'Praveen',
    userId: 'praveen',
    phone: '+91 99123 55678',
    email: 'praveen@email.com',
    tier: 'Premium customer',
    deliveryAddress: 'Flat 402, Rohan Heights, Viman Nagar, Pune, MH - 411014',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411014',
    preferredSLA: 'P1 Urgent',
    deliverySpeed: 'Express Same-Day',
    deliveryInstructions: 'Leave with building security reception if recipient unavailable.',
    coordinates: [18.5626, 73.9168],
    lifetimeOrders: 18,
    onTimeRate: '96.2%',
  };

  const [customerProfile, setCustomerProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('distributive_customer_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        const isLegacyPriya = 
          parsed.name === 'Priya Sharma' || 
          parsed.name === 'priya' || 
          parsed.userId === 'priya' || 
          parsed.email === 'p.sharma@email.com' ||
          parsed.name?.toLowerCase() === 'praveen';

        if (isLegacyPriya) {
          const upgraded = {
            ...DEFAULT_CUSTOMER_PROFILE,
            ...parsed,
            name: 'Praveen',
            userId: 'praveen',
            email: parsed.email === 'p.sharma@email.com' ? 'praveen@email.com' : (parsed.email || 'praveen@email.com'),
          };
          try {
            localStorage.setItem('distributive_customer_profile', JSON.stringify(upgraded));
          } catch {}
          return upgraded;
        }
        return { ...DEFAULT_CUSTOMER_PROFILE, ...parsed };
      }
      return DEFAULT_CUSTOMER_PROFILE;
    } catch {
      return DEFAULT_CUSTOMER_PROFILE;
    }
  });

  const [isUserSettingsOpen, setIsUserSettingsOpen] = useState(false);

  // Authoritative Customer Feedbacks
  const [userFeedbacks, setUserFeedbacks] = useState(() => {
    try {
      const saved = localStorage.getItem('distributive_customer_feedbacks');
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: 'FB-901',
              orderId: '#ORD-7621',
              rating: 5,
              category: 'Packaging Quality',
              comment: 'Fresh farm tomatoes delivered in cold-sealed insulated bin. Zero bruising, very impressed!',
              customerName: 'Praveen',
              timestamp: 'Apr 25, 2026',
              verified: true,
            },
            {
              id: 'FB-902',
              orderId: '#ORD-7405',
              rating: 5,
              category: 'Delivery Speed',
              comment: 'Wireless headphones arrived in 35 mins. Tamper seal QR verified instantly.',
              customerName: 'Praveen',
              timestamp: 'Apr 20, 2026',
              verified: true,
            },
          ];
    } catch {
      return [];
    }
  });

  // Notification Queue
  const [notifications, setNotifications] = useState([
    { id: 'NOTIF-1', title: 'Late Shipment Alert', message: 'Truck #TRK-4587 is delayed due to Khopoli Ghat monsoon flooding.', time: '2m ago', unread: true, type: 'warning' },
    { id: 'NOTIF-2', title: 'Order Packed', message: 'Order #ORD-7842 is packed and staged at Dock 1 for FastLogix dispatch.', time: '12m ago', unread: true, type: 'success' },
    { id: 'NOTIF-3', title: 'Inventory Warning', message: 'Fresh Tomatoes (SKU-004) has reached critical stockout threshold.', time: '25m ago', unread: true, type: 'danger' },
    { id: 'NOTIF-4', title: 'Supplier ASN Received', message: 'Gujarat Chemicals confirmed shipment dispatch for PO-9801.', time: '1h ago', unread: false, type: 'info' },
  ]);

  // Modal Dialog Controllers
  const [activeEvidenceOrder, setActiveEvidenceOrder] = useState(null);
  const [activeTrackingShipment, setActiveTrackingShipment] = useState(null);
  const [activeDisruption, setActiveDisruption] = useState(null);
  const [isDriverTransferOpen, setIsDriverTransferOpen] = useState(false);
  const [transferTargetShipment, setTransferTargetShipment] = useState(null);
  const [availableDrivers, setAvailableDrivers] = useState(AVAILABLE_DRIVERS);
  const [isTruckStopped, setIsTruckStopped] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isFeasibilityOpen, setIsFeasibilityOpen] = useState(false);
  const [selectedProductForFeasibility, setSelectedProductForFeasibility] = useState(FEATURED_PRODUCTS[0]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Alarm Sound State & Alert Deduplication Refs
  const [alarmState, setAlarmState] = useState({ muted: false, ringing: false, activeKeys: [] });
  const seenNotificationIdsRef = useRef(new Set());
  const seenDisruptionIdsRef = useRef(new Set());
  const hasBaselineSyncRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeAlarmState(setAlarmState);
    return unsubscribe;
  }, []);

  const toggleAlarmMute = useCallback(() => {
    const nextMuted = toggleAlarmMuted();
    setToastMessage({
      message: nextMuted ? 'Alert alarms muted' : 'Alert alarms enabled with sound',
      type: 'info',
      id: Date.now(),
    });
    setTimeout(() => setToastMessage(null), 3000);
    return nextMuted;
  }, []);

  const silenceEmergencyAlarm = useCallback(() => {
    stopAllEmergencyAlarms();
  }, []);

  const triggerTestAlarm = useCallback(() => {
    unlockAudioContext();
    playCriticalAlarm({ force: true });
    setToastMessage({ message: 'Test emergency alarm triggered', type: 'info', id: Date.now() });
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false, read: true })));
    stopAllEmergencyAlarms();
    fetch('/api/notifications/read-all', { method: 'POST' }).catch(() => {});
  }, []);

  const markNotificationRead = useCallback((id) => {
    if (!id) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false, read: true } : n)));
    fetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }).catch(() => {});
  }, []);

  // Toast Helper (+ automatic alarm chime on alert toasts)
  const showToast = (message, type = 'info', { silentAudio = false } = {}) => {
    setToastMessage({ message, type, id: Date.now() });
    setTimeout(() => setToastMessage(null), 4000);
    if (!silentAudio) {
      if (type === 'danger' || type === 'error' || type === 'critical') {
        playCriticalAlarm();
      } else if (type === 'warning') {
        playWarningAlert();
      }
    }
  };

  // Keyboard shortcut for Search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Authoritative Worker Dashboard & Admin Dispatch States
  const [workerDashboardData, setWorkerDashboardData] = useState(null);
  const [adminWorkersList, setAdminWorkersList] = useState([]);
  const [backhaulData, setBackhaulData] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // ==========================================
  // REAL BACKEND REST API DATA FETCHING
  // ==========================================
  const inFlightFetchRef = useRef(false);

  const fetchAllData = useCallback(async () => {
    if (inFlightFetchRef.current) return;
    inFlightFetchRef.current = true;
    try {
      setIsFetching(true);
      const [
        metricsRes,
        shipmentRes,
        ordersRes,
        inventoryRes,
        disruptionsRes,
        tasksRes,
        mapNodesRes,
        productsRes,
        notifsRes,
        activityRes,
        feedbackRes,
        workerDashRes,
        adminWorkersRes,
        backhaulRes,
      ] = await Promise.all([
        fetch('/api/metrics').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/shipments/TRK-4587').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/orders').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/inventory').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/disruptions').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/tasks').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/map-nodes').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/products').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/notifications').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/activity-stream').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/feedback').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/worker/dashboard').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/admin/workers').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/backhaul/overview').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);

      if (backhaulRes) setBackhaulData(backhaulRes);

      if (metricsRes) setMetrics(metricsRes);
      if (shipmentRes) setShipmentDetails(shipmentRes);
      if (productsRes) setProducts(productsRes);
      if (notifsRes && Array.isArray(notifsRes)) {
        const normalizedNotifs = notifsRes.map((n) => {
          const isUnread = n.unread !== undefined ? Boolean(n.unread) : n.read === false;
          return {
            ...n,
            unread: isUnread,
            read: !isUnread,
            time: n.time || n.timestamp || 'Just now',
            channel: n.channel || 'In-App & Real-Time SSE',
            recipient: n.recipient || 'Logistics Operations',
            type: n.type || 'info',
          };
        });
        setNotifications(normalizedNotifs);
        if (!hasBaselineSyncRef.current) {
          normalizedNotifs.forEach((n) => n?.id && seenNotificationIdsRef.current.add(n.id));
        } else {
          const newNotifs = normalizedNotifs.filter((n) => n?.id && !seenNotificationIdsRef.current.has(n.id));
          newNotifs.forEach((n) => seenNotificationIdsRef.current.add(n.id));
          if (newNotifs.length > 0) {
            const mostSevere =
              newNotifs.find((n) => ['critical', 'danger', 'emergency', 'error'].includes(String(n.type || '').toLowerCase())) ||
              newNotifs.find((n) => String(n.type || '').toLowerCase().includes('warn')) ||
              newNotifs[0];
            playAlertForSeverity(mostSevere.type || mostSevere.title);
          }
        }
      }
      if (activityRes && Array.isArray(activityRes)) setActivityStream(activityRes);
      if (feedbackRes && Array.isArray(feedbackRes) && feedbackRes.length > 0) setUserFeedbacks(feedbackRes);
      if (workerDashRes) {
        setWorkerDashboardData(workerDashRes);
        if (workerDashRes.activeTasks && Array.isArray(workerDashRes.activeTasks)) {
          setWorkerTasks(workerDashRes.activeTasks);
        }
      }
      if (adminWorkersRes && Array.isArray(adminWorkersRes)) setAdminWorkersList(adminWorkersRes);

      if (ordersRes) {
        setRecentOrders(ordersRes);
        // Sync Praveen's customer summary directly from live orders
        const praveenOrders = ordersRes.filter((o) => (o.customer || '').toLowerCase().includes('praveen') || (o.customer || '').toLowerCase().includes('priya'));
        const userOrders = praveenOrders.length > 0 ? praveenOrders : ordersRes.slice(0, 4);
        setCustomerOrders(
          userOrders.map((o) => ({
            orderId: o.id,
            product: o.product,
            status: o.status,
            eta: o.eta,
            date: o.date || 'Apr 26, 2026',
            trackingId: o.trackingId || 'TRK-4587',
            carrier: o.carrier || 'FastLogix',
            driver: 'Rajesh Kumar',
            hasEvidenceReport: true,
            value: o.value,
          }))
        );
      }
      if (inventoryRes) setInventoryAlerts(inventoryRes);
      if (disruptionsRes) {
        setDisruptions(disruptionsRes);
        if (Array.isArray(disruptionsRes)) {
          if (!hasBaselineSyncRef.current) {
            disruptionsRes.forEach((d) => d?.id && seenDisruptionIdsRef.current.add(d.id));
          } else {
            const newDis = disruptionsRes.filter((d) => d?.id && !seenDisruptionIdsRef.current.has(d.id));
            newDis.forEach((d) => seenDisruptionIdsRef.current.add(d.id));
            if (newDis.length > 0) {
              const highSev = newDis.find((d) => ['high', 'critical'].includes(String(d.severity || '').toLowerCase()));
              playAlertForSeverity(highSev ? highSev.severity : 'warning');
            }
          }
        }
      }
      if (!hasBaselineSyncRef.current) {
        hasBaselineSyncRef.current = true;
      }
      if (tasksRes && !workerDashRes) setWorkerTasks(tasksRes);
      if (mapNodesRes) setMapNodes(mapNodesRes);

      setIsBackendConnected(true);
      setIsSystemOnline(true);
    } catch (err) {
      console.warn('Backend fetch warning (using local sync fallback):', err);
      setIsBackendConnected(false);
    } finally {
      inFlightFetchRef.current = false;
      setIsFetching(false);
    }
  }, []);

  // Shared Singleton Server-Sent Events (SSE) Real-Time Synchronization Listener
  useEffect(() => {
    const handleServerEvent = () => {
      fetchAllData();
    };

    const unsubscribers = [
      subscribeRealtimeEvent(
        [
          'TASK_ASSIGNED',
          'TASK_STARTED',
          'PICK_COMPLETED',
          'PACK_COMPLETED',
          'PACKAGE_LOADED',
          'PRODUCT_SCANNED',
          'TASK_REASSIGNED',
          'ISSUE_RESOLVED',
          'BACKHAUL_ASSIGNED',
          'CUSTOMER_OTP_VERIFIED',
          'CUSTOMER_BARCODE_VERIFIED',
          'LIVE_METRICS_TICK',
          'TRUSTED_DATASETS_SYNCED',
          'REALTIME_DATA_IMPORTED',
        ],
        handleServerEvent
      ),
      subscribeRealtimeEvent('WORKER_ISSUE_REPORTED', () => {
        playWarningAlert();
        fetchAllData();
      }),
      subscribeRealtimeEvent('TRUCK_HALTED', () => {
        setIsTruckStopped(true);
        startEmergencyAlarmLoop('truck-halt');
        fetchAllData();
      }),
      subscribeRealtimeEvent('DRIVER_REPLACED', () => {
        setIsTruckStopped(false);
        stopEmergencyAlarm('truck-halt');
        fetchAllData();
      }),
      subscribeRealtimeEvent('DISRUPTION_INJECTED', () => {
        playCriticalAlarm();
        fetchAllData();
      }),
      subscribeRealtimeEvent('CLOUDWATCH_ALARM_TRIGGERED', () => {
        startEmergencyAlarmLoop('cloudwatch-alarm');
        fetchAllData();
      }),
      subscribeRealtimeEvent('CLOUDWATCH_ALARM_RESOLVED', () => {
        stopEmergencyAlarm('cloudwatch-alarm');
        fetchAllData();
      }),
      subscribeRealtimeEvent('GPS_LIVE_UPDATE', (payload) => {
        const shp = payload?.data?.shipment;
        if (shp && shp.id === 'TRK-4587') {
          setShipmentDetails((prev) => ({ ...prev, ...shp }));
        }
      }),
    ];

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [fetchAllData]);

  // Initial fetch and auto-polling every 12 seconds (SSE handles instant real-time pushes)
  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 12000);
    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Atomic Stock Reservation & Order Placement via Backend API (Real E-Commerce Integration)
  const placeOrder = async ({
    product,
    qty = 1,
    priority = 'P1 Urgent',
    deliverySpeed = 'Express Direct',
    customerName = 'Praveen',
    address = 'Flat 402, Rohan Heights, Viman Nagar, Pune, MH - 411014',
    paymentMethod = 'UPI AutoPay (Google Pay / PhonePe)',
  }) => {
    const orderNumber = `#ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const etaStr = `Apr 26, ${now.getHours() + 2}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const newOrderObj = {
      id: orderNumber,
      customer: customerName,
      customerPhone: '+91 98221 00412',
      deliveryAddress: address,
      priority,
      status: 'In Transit / Packed',
      eta: etaStr,
      product: product.name,
      sku: product.sku,
      value: `₹ ${((product.price || 53990) * qty).toLocaleString('en-IN')}`,
      warehouse: 'Pune Hub',
      trackingId: 'TRK-4587',
      packageId: `PKG-${Math.floor(1000 + Math.random() * 9000)}`,
      carrier: 'FastLogix Express',
      onTimeProbability: 96.5,
      date: dateStr,
      price: product.price,
      qty,
      paymentMethod,
    };

    const newSummaryObj = {
      orderId: orderNumber,
      product: product.name,
      sku: product.sku,
      category: product.category || 'Electronics & Computing',
      status: 'In Transit / Packed',
      eta: etaStr,
      date: dateStr,
      price: product.price || 53990,
      qty,
      paymentMethod,
      trackingId: 'TRK-4587',
      carrier: 'FastLogix Express',
      driver: 'Rajesh Kumar',
      hasEvidenceReport: true,
      image: product.image || 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=300&auto=format&fit=crop&q=60',
    };

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product, qty, priority, deliverySpeed, customerName, address, orderId: orderNumber }),
      }).catch(() => {});
    } catch {}

    setRecentOrders((prev) => [newOrderObj, ...prev]);
    setCustomerOrders((prev) => [newSummaryObj, ...prev]);

    setProducts((prev) =>
      prev.map((p) =>
        p.sku === product.sku
          ? { ...p, availableQty: Math.max(0, (p.availableQty || 20) - qty) }
          : p
      )
    );

    setCustomerProfile((prev) => ({
      ...prev,
      lifetimeOrders: (prev.lifetimeOrders || 18) + 1,
    }));

    // Direct Connection: Dispatch real Picking task to Worker Dashboard
    const newWorkerTask = {
      id: `TK-00${(workerTasks || []).length + 1}`,
      type: 'Picking',
      location: 'Aisle B3-12',
      priority: priority.includes('P0') || priority.includes('P1') ? 'High' : 'Medium',
      status: 'Pending',
      sku: product.sku || 'SKU-005',
      product: product.name,
      orderId: orderNumber,
      qty,
      batch: `BAT-2026-${Math.floor(100 + Math.random() * 900)}`,
      dock: 'Dock 1',
      barcode: `BC-89012345${Math.floor(100 + Math.random() * 900)}`,
    };
    setWorkerTasks((prev) => [newWorkerTask, ...prev]);

    // Broadcast sync event to Main Dashboard CrossDashboardSyncStream
    logCrossDashboardActivity({
      action: `Order Placed: ${orderNumber}`,
      details: `${customerName} ordered ${qty}x ${product.name}. Worker picking task ${newWorkerTask.id} queued at ${newWorkerTask.location}.`,
      source: 'User Dashboard (Customer Portal)',
      type: 'user',
    });

    showToast(`Order ${orderNumber} placed for ${product.name}! FastLogix dispatch locked.`, 'success');
    return newOrderObj;
  };

  // Worker Task Status Update via Backend API
  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${taskId} moved to ${newStatus}. Associated order moved to ${data.orderStatus}!`, 'info');
        fetchAllData();
        return;
      }
    } catch (err) {
      console.warn('API error during task update:', err);
    }

    // Optimistic fallback: update real workerTasks & associated orders
    setWorkerTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    const targetTask = (workerTasks || []).find((t) => t.id === taskId);
    if (targetTask?.orderId) {
      const newOrderStatus = newStatus === 'Completed' ? 'Packed' : 'In Progress';
      setRecentOrders((prev) =>
        prev.map((o) => (o.id === targetTask.orderId ? { ...o, status: newOrderStatus } : o))
      );
      setCustomerOrders((prev) =>
        prev.map((o) => ((o.id === targetTask.orderId || o.orderId === targetTask.orderId) ? { ...o, status: newOrderStatus } : o))
      );
    }

    logCrossDashboardActivity({
      action: `Worker Task ${newStatus}: ${taskId}`,
      details: `Worker Rohit Kumar moved task ${taskId} to ${newStatus}. Associated order updated in real-time on Main Dashboard.`,
      source: 'Worker Dashboard (Warehouse Operations)',
      type: 'worker',
    });

    showToast(`Task ${taskId} updated to ${newStatus}`, 'info');
  };

  // Helper to advance the next active task across the pipeline
  const advanceNextTask = async () => {
    const active = workerTasks.find((t) => t.status === 'Pending' || t.status === 'In Progress' || t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS');
    if (!active) {
      showToast('All current fulfillment tasks are completed!', 'info');
      return;
    }
    const nextStatus = (active.status === 'Pending' || active.status === 'ASSIGNED') ? 'IN_PROGRESS' : 'COMPLETED';
    await updateTaskStatus(active.id, nextStatus);
  };

  // Authoritative Worker Task Actions (State Machine & Single Source of Truth)
  const workerStartTask = async (taskId) => {
    try {
      const res = await fetch(`/api/worker/tasks/${taskId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${taskId} is now IN PROGRESS (Started). Order updated.`, 'success');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('workerStartTask error:', e);
    }
    // Fallback
    return updateTaskStatus(taskId, 'IN_PROGRESS');
  };

  const workerCompleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/worker/tasks/${taskId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${taskId} COMPLETED! Order moved to '${data.orderStatus}'.`, 'success');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('workerCompleteTask error:', e);
    }
    // Fallback
    return updateTaskStatus(taskId, 'COMPLETED');
  };

  const workerReportIssue = async (taskId, issueData) => {
    try {
      const res = await fetch(`/api/worker/tasks/${taskId}/report-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(issueData),
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Issue "${issueData.category}" reported to Supervisor. Task marked BLOCKED.`, 'warning');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('workerReportIssue error:', e);
    }
  };

  const workerScanBarcode = async (barcode) => {
    try {
      const res = await fetch('/api/worker/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode }),
      });
      const data = await res.json();
      if (data.status === 'VERIFIED') {
        showToast(`✓ ${data.message}`, 'success');
      } else if (data.status === 'ALREADY_PROCESSED') {
        showToast(`ℹ ${data.message}`, 'info');
      } else {
        showToast(`⚠ ${data.message}`, 'warning');
      }
      fetchAllData();
      return data;
    } catch (e) {
      console.warn('workerScanBarcode error:', e);
      return { status: 'ERROR', message: 'Failed to verify barcode with central server.' };
    }
  };

  const adminAssignTask = async (taskId, workerId) => {
    try {
      const res = await fetch(`/api/admin/tasks/${taskId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workerId }),
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${taskId} assigned to ${data.worker?.name || workerId}.`, 'success');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('adminAssignTask error:', e);
    }
  };

  const adminCreateTask = async (taskPayload) => {
    try {
      const res = await fetch('/api/admin/tasks/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskPayload),
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${data.task.id} created & assigned to ${data.worker?.name || 'Worker'}! Synced live.`, 'success');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('adminCreateTask error:', e);
    }
  };

  const adminReassignTask = async (taskId, workerId, reason) => {
    try {
      const res = await fetch(`/api/admin/tasks/${taskId}/reassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workerId, reason }),
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Task ${taskId} reassigned to ${data.worker?.name || workerId}.`, 'info');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('adminReassignTask error:', e);
    }
  };

  const adminResolveIssue = async (issueId) => {
    try {
      const res = await fetch(`/api/admin/issues/${issueId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Issue ${issueId} resolved. Task unblocked and active.`, 'success');
        fetchAllData();
        return data;
      }
    } catch (e) {
      console.warn('adminResolveIssue error:', e);
    }
  };

  // Disruption Recovery via Backend API
  const approveDisruptionRecovery = async (disruptionId, proposalId) => {
    try {
      const res = await fetch(`/api/disruptions/${disruptionId}/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId }),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(`Recovery proposal approved on server! Truck #${data.shipment.id} expedited.`, 'success');
        fetchAllData();
        return;
      }
    } catch (err) {
      console.warn('API error during recovery:', err);
    }

    // Optimistic fallback
    setDisruptions((prev) =>
      prev.map((d) => (d.id === disruptionId ? { ...d, status: 'Mitigated' } : d))
    );
    setShipmentDetails((prev) => ({
      ...prev,
      status: 'On Schedule (Recovery Active)',
      eta: '1h 15m (Expedited)',
      routeProgress: 65,
    }));
    showToast(`Recovery approved!`, 'success');
  };

  // User Order Approval via Backend API
  const approveOrder = async (orderId) => {
    const cleanId = orderId.replace('#', '');
    try {
      const res = await fetch(`/api/orders/${cleanId}/approve`, {
        method: 'POST',
      });
      if (res.ok) {
        showToast(`Order #${cleanId} marked as Delivered & Approved! Logged in Main Dashboard.`, 'success');
        fetchAllData();
        return { success: true };
      }
    } catch (err) {
      console.warn('Error approving order:', err);
    }
    // Optimistic update
    setRecentOrders((prev) =>
      prev.map((o) => (o.id === orderId || o.id === `#${cleanId}` ? { ...o, status: 'Delivered (Approved)' } : o))
    );
    showToast(`Order #${cleanId} approved!`, 'success');
    return { success: true };
  };

  // User Order Dispute via Backend API
  const disputeOrder = async (orderId, reason = 'Carton Damage / Weight Mismatch', note = '') => {
    const cleanId = orderId.replace('#', '');
    try {
      const res = await fetch(`/api/orders/${cleanId}/dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, note }),
      });
      if (res.ok) {
        showToast(`Dispute flagged for Order #${cleanId}. Escalated to Main Dashboard!`, 'warning');
        fetchAllData();
        return { success: true };
      }
    } catch (err) {
      console.warn('Error disputing order:', err);
    }
    setRecentOrders((prev) =>
      prev.map((o) => (o.id === orderId || o.id === `#${cleanId}` ? { ...o, status: 'Dispute Flagged' } : o))
    );
    showToast(`Dispute recorded for Order #${cleanId}`, 'warning');
    return { success: true };
  };

  // User Login Authentication
  const login = async (userId, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, password }),
      });

      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        const mappedRole =
          data.user.role === 'customer'
            ? 'customer'
            : data.user.role === 'worker' || String(data.user.role || '').startsWith('warehouse_')
            ? 'worker'
            : 'admin';
        setCurrentRole(mappedRole);
        try {
          localStorage.setItem('distributive_covering_user', JSON.stringify(data.user));
        } catch (e) {}
        showToast(data.message, 'success');
        fetchAllData();
        return { success: true, user: data.user };
      } else {
        const errData = await res.json().catch(() => ({}));
        return { success: false, error: errData.error || 'Authentication failed' };
      }
    } catch (err) {
      console.warn('API login failed, checking fallback presets:', err);
      const cleanId = String(userId).trim().toLowerCase();
      let fallbackUser = null;
      if (cleanId === 'admin') {
        fallbackUser = {
          userId: 'admin',
          name: 'Admin Controller',
          role: 'admin',
          dashboardType: 'Main Dashboard (Admin Platform)',
          email: 'admin@distributive.io',
          avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
          badge: 'Super Admin',
        };
      } else if (cleanId === 'praveen' || cleanId === 'priya' || cleanId === 'user') {
        fallbackUser = {
          userId: 'praveen',
          name: 'Praveen',
          role: 'customer',
          dashboardType: 'User Dashboard (Customer Portal)',
          email: 'praveen@email.com',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          badge: 'Premium Customer',
          customerId: 'CUST-4018',
        };
      } else if (cleanId === 'worker' || cleanId === 'rohit' || cleanId === 'supervisor' || cleanId === 'manager') {
        const whRole =
          cleanId === 'manager'
            ? 'warehouse_manager'
            : cleanId === 'supervisor'
            ? 'warehouse_supervisor'
            : 'warehouse_worker';
        fallbackUser = {
          userId: cleanId,
          name: cleanId === 'manager' ? 'Vikram Deshmukh' : cleanId === 'supervisor' ? 'Priya Nair' : 'Rohit Kumar',
          role: 'worker',
          warehouseRole: whRole,
          dashboardType: 'Distributive Covering — Worker Dashboard',
          email: `${cleanId}@distributive.io`,
          badge: whRole.replace('_', ' '),
          workerId: 'WRK-102',
        };
      }

      if (fallbackUser) {
        setCurrentUser(fallbackUser);
        setCurrentRole(fallbackUser.role);
        try {
          localStorage.setItem('distributive_covering_user', JSON.stringify(fallbackUser));
        } catch (e) {}
        showToast(`Signed in as ${fallbackUser.name}`, 'success');
        return { success: true, user: fallbackUser };
      }
      return { success: false, error: 'User ID not recognized. Use "admin", "praveen", "worker", "supervisor", or "manager".' };
      return { success: false, error: 'User ID not recognized. Use "admin", "priya", or "worker".' };
    }
  };

  // User Logout
  const logout = () => {
    setCurrentUser(null);
    setCurrentRole('admin');
    try {
      localStorage.removeItem('distributive_covering_user');
    } catch (e) {}
    showToast('Signed out of session', 'info');
  };

  // Explicit Cross-Dashboard Activity Logger
  const logCrossDashboardActivity = async ({ action, details, source, type = 'user' }) => {
    try {
      const res = await fetch('/api/activity-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, details, source, type }),
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (e) {
      console.warn('Could not post activity stream:', e);
    }
  };

  // Barcode / QR Scan Verification via Backend API
  const verifyBarcodeScan = async (scannedCode) => {
    try {
      const res = await fetch('/api/tasks/scan-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: scannedCode }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        fetchAllData();
        return {
          success: true,
          message: data.message,
          task: data.task,
        };
      } else {
        return {
          success: false,
          message: data.message || `Barcode ${scannedCode} not found in pending queue.`,
        };
      }
    } catch (err) {
      console.warn('API error during barcode scan:', err);
      // Fallback
      const matchedTask = workerTasks.find((t) => t.barcode === scannedCode || scannedCode.includes(t.sku) || scannedCode.includes(t.id));
      if (matchedTask) {
        updateTaskStatus(matchedTask.id, 'Completed');
        return {
          success: true,
          message: `Verified: ${matchedTask.product} (${matchedTask.sku}) at ${matchedTask.location}!`,
          task: matchedTask,
        };
      }
      return { success: false, message: `Barcode ${scannedCode} does not match any pending manifest.` };
    }
  };

  // Advance GPS Telemetry Tick via Backend API
  const simulateGpsTick = async () => {
    try {
      const res = await fetch('/api/shipments/TRK-4587/telemetry-tick', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setShipmentDetails(data);
        showToast(`GPS Telemetry updated: Truck TRK-4587 at ${data.currentLocation} (${data.routeProgress}%)`, 'info');
        fetchAllData();
        return;
      }
    } catch (err) {
      console.warn('API error during GPS tick:', err);
    }

    setShipmentDetails((prev) => ({
      ...prev,
      routeProgress: Math.min(100, prev.routeProgress + 10),
      lastUpdate: 'Just now (GPS Live)',
      coordinates: {
        lat: (Number.isFinite(Number(prev.coordinates?.lat)) && prev.coordinates?.lat != null ? Number(prev.coordinates.lat) : 18.7885) + 0.005,
        lng: (Number.isFinite(Number(prev.coordinates?.lng)) && prev.coordinates?.lng != null ? Number(prev.coordinates.lng) : 73.3426) + 0.003,
      },
    }));
    showToast('GPS Telemetry tick simulated', 'info');
  };

  // Inject Disruption via Backend API
  const triggerSimulatedDisruption = async () => {
    try {
      const res = await fetch('/api/disruptions/inject', { method: 'POST' });
      if (res.ok) {
        showToast('Simulation: Disruption injected on Pune Express Highway!', 'warning');
        fetchAllData();
        return;
      }
    } catch (err) {
      console.warn('API error during disruption injection:', err);
    }
  };

  // Update Customer Settings with Real-Time Persistence & Main Dashboard Broadcast
  const updateCustomerSettings = async (updatedData) => {
    const updated = { ...customerProfile, ...updatedData };
    setCustomerProfile(updated);
    try {
      localStorage.setItem('distributive_customer_profile', JSON.stringify(updated));
    } catch (e) {}

    // Update currentUser if logged in as customer
    if (currentUser?.role === 'customer') {
      const updatedUser = {
        ...currentUser,
        name: updated.name,
        email: updated.email,
        deliveryAddress: updated.deliveryAddress,
      };
      setCurrentUser(updatedUser);
      try {
        localStorage.setItem('distributive_covering_user', JSON.stringify(updatedUser));
      } catch (e) {}
    }

    // Update active orders & shipments in local state to immediately match user preference
    setRecentOrders((prev) =>
      prev.map((ord) => {
        if (
          ord.customerId === 'CUST-4018' ||
          (ord.customer && ord.customer.toLowerCase().includes('priya')) ||
          (ord.customer && ord.customer.toLowerCase().includes('praveen')) ||
          (ord.customer && ord.customer === customerProfile.name) ||
          ord.id === '#ORD-7842' ||
          ord.id === '#ORD-7621' ||
          ord.id === '#ORD-7405'
        ) {
          return {
            ...ord,
            customer: updated.name || ord.customer,
            deliveryAddress: updated.deliveryAddress || ord.deliveryAddress,
            priority: updated.preferredSLA || ord.priority,
          };
        }
        return ord;
      })
    );

    setShipmentDetails((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        destination: updated.deliveryAddress || prev.destination,
        destinationCustomer: updated.name || prev.destinationCustomer,
      };
    });

    // Sync to backend
    try {
      await fetch('/api/customers/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });

      await fetch('/api/activity-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'User Dashboard (Settings Panel)',
          action: `Customer Settings Updated: ${updated.name}`,
          details: `${updated.name} updated delivery address to ${updated.deliveryAddress} and SLA to ${updated.preferredSLA}. Connected to Main Platform router.`,
          type: 'user',
        }),
      });

      showToast('Customer settings accurately saved and synced to Main Dashboard!', 'success');
      fetchAllData();
    } catch {
      showToast('Saved locally and synced to application memory.', 'info');
    }
    return updated;
  };

  // Authoritative Customer Feedback Submission
  const submitCustomerFeedback = async ({ orderId, rating, category, comment }) => {
    const feedbackObj = {
      id: `FB-${Date.now().toString().slice(-4)}`,
      orderId: orderId || '#ORD-7842',
      rating: Number(rating) || 5,
      category: category || 'Overall Experience',
      comment: comment || 'Smooth delivery fulfillment.',
      customerName: customerProfile.name,
      timestamp: 'Just now',
      verified: true,
    };

    setUserFeedbacks((prev) => {
      const updated = [feedbackObj, ...prev];
      try {
        localStorage.setItem('distributive_customer_feedbacks', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackObj),
      });
      fetchAllData();
    } catch (e) {
      console.warn('Feedback fallback sync:', e);
    }

    showToast(`Feedback submitted for ${feedbackObj.orderId}! Thank you.`, 'success');
    return feedbackObj;
  };

  // Driver-to-Driver Handover / Custody Transfer
  const transferDriver = async ({
    shipmentId = 'TRK-4587',
    fromDriver,
    toDriver,
    reason = 'Shift Rotation & Hours of Service (HOS) limit',
    handoverLocation = 'Khopoli Ghat Waypoint (NH-48 KM 74)',
  }) => {
    try {
      await fetch(`/api/shipments/${shipmentId}/transfer-driver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newDriver: toDriver.name,
          newDriverPhone: toDriver.phone,
          newDriverLicense: toDriver.license,
          reason,
          handoverLocation,
        }),
      }).catch(() => {});
    } catch (e) {
      console.warn('Driver transfer API fallback:', e);
    }

    // Authoritative local state update
    setIsTruckStopped(false);
    stopEmergencyAlarm('truck-halt');
    setShipmentDetails((prev) => ({
      ...prev,
      driver: toDriver.name,
      driverPhone: toDriver.phone,
      driverLicense: toDriver.license,
      currentLocation: handoverLocation,
      status: 'In Transit',
      lastUpdate: 'Just now (Relief Driver Active • Resumed Transit)',
    }));

    // Update active recent orders
    setRecentOrders((prev) =>
      prev.map((o) =>
        o.carrier === 'FastLogix Express' || o.trackingId === shipmentId || o.trackingNumber === shipmentId
          ? { ...o, driver: toDriver.name }
          : o
      )
    );

    // Update customer orders
    setCustomerOrders((prev) =>
      prev.map((o) => ({
        ...o,
        driver: toDriver.name,
      }))
    );

    // Broadcast across all connected dashboards (Worker, Main, Customer)
    logCrossDashboardActivity({
      action: `Emergency Driver Replacement: Truck #${shipmentId}`,
      details: `Relief driver ${toDriver.name} (${toDriver.phone}) has taken custody from ${fromDriver || 'Rajesh Kumar'} at ${handoverLocation}. Reason: ${reason}. Vehicle resumed transit.`,
      source: 'Fleet Operations (Main Dashboard)',
      type: 'main',
    });

    showToast(`✓ Relief driver handover complete! ${toDriver.name} is now piloting Truck #${shipmentId}. Route resumed.`, 'success');
    fetchAllData();
    setIsDriverTransferOpen(false);
  };

  // Emergency Halt / Truck Stopped Trigger
  const emergencyHaltTruck = async (
    reason = 'Emergency Breakdown / Driver Fatigue (Vehicle Stopped)',
    location = 'Khopoli Ghat (NH-48 KM 74)'
  ) => {
    unlockAudioContext();
    startEmergencyAlarmLoop('truck-halt');

    try {
      await fetch('/api/shipments/TRK-4587/emergency-halt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, location }),
      }).catch(() => {});
    } catch (e) {
      console.warn('Emergency halt API fallback:', e);
    }

    setIsTruckStopped(true);
    setShipmentDetails((prev) => ({
      ...prev,
      status: 'Stopped / Emergency Breakdown',
      currentLocation: location,
      lastUpdate: 'Just now (Vehicle Stopped • 0 km/h)',
    }));

    logCrossDashboardActivity({
      action: '🚨 Critical Incident: Truck #TRK-4587 Stopped on GPS',
      details: `Vehicle halted at ${location}. Telemetry: Speed 0 km/h. Driver ${shipmentDetails?.driver || 'Rajesh Kumar'} inactive. Immediate relief driver replacement required!`,
      source: 'IoT GPS Telematics (Autonomous Incident Trigger)',
      type: 'emergency',
    });

    showToast('🚨 CRITICAL: Truck TRK-4587 is STOPPED on NH-48! Driver replacement required immediately.', 'warning', {
      silentAudio: true,
    });
    fetchAllData();
  };

  const value = {
    currentUser,
    login,
    logout,
    activityStream,
    logCrossDashboardActivity,
    customerProfile,
    setCustomerProfile,
    updateCustomerSettings,
    userFeedbacks,
    submitCustomerFeedback,
    isUserSettingsOpen,
    setIsUserSettingsOpen,
    approveOrder,
    disputeOrder,
    currentRole,
    setCurrentRole,
    simulationMode,
    setSimulationMode,
    isSystemOnline,
    isBackendConnected,
    isFetching,
    metrics,
    shipmentDetails,
    setShipmentDetails,
    priorityDistribution,
    performanceTrend,
    disruptions,
    inventoryAlerts,
    recentOrders,
    workerTasks,
    setWorkerTasks,
    workerDashboardData,
    adminWorkersList,
    workerStartTask,
    workerCompleteTask,
    workerReportIssue,
    workerScanBarcode,
    adminAssignTask,
    adminCreateTask,
    adminReassignTask,
    adminResolveIssue,
    mapNodes,
    customerOrders,
    products,
    notifications,
    activeEvidenceOrder,
    setActiveEvidenceOrder,
    activeTrackingShipment,
    setActiveTrackingShipment,
    activeDisruption,
    setActiveDisruption,
    isDriverTransferOpen,
    setIsDriverTransferOpen,
    transferTargetShipment,
    setTransferTargetShipment,
    availableDrivers,
    transferDriver,
    isTruckStopped,
    setIsTruckStopped,
    emergencyHaltTruck,
    isScannerOpen,
    setIsScannerOpen,
    isFeasibilityOpen,
    setIsFeasibilityOpen,
    selectedProductForFeasibility,
    setSelectedProductForFeasibility,
    isChatOpen,
    setIsChatOpen,
    isSearchOpen,
    setIsSearchOpen,
    toastMessage,
    showToast,
    alarmMuted: alarmState.muted,
    isAlarmRinging: alarmState.ringing,
    toggleAlarmMute,
    silenceEmergencyAlarm,
    triggerTestAlarm,
    markAllNotificationsRead,
    markNotificationRead,
    placeOrder,
    updateTaskStatus,
    advanceNextTask,
    approveDisruptionRecovery,
    verifyBarcodeScan,
    triggerSimulatedDisruption,
    simulateGpsTick,
    fetchAllData,
    backhaulData,
    isImportModalOpen,
    setIsImportModalOpen,
    assignBackhaulLoad: async (opportunityId) => {
      try {
        const res = await fetch('/api/backhaul/assign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ opportunityId, assignedBy: currentUser?.name || 'Admin Controller' }),
        });
        const d = await res.json();
        if (res.ok && d.success) {
          showToast(d.message, 'success');
          fetchAllData();
          return d;
        }
        showToast(d.error || 'Failed to assign backhaul load', 'warning');
        return d;
      } catch (e) {
        showToast('Network error assigning backhaul load', 'warning');
        return { success: false };
      }
    },
    importRealtimeData: async (payload) => {
      try {
        const res = await fetch('/api/realtime/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const d = await res.json();
        if (res.ok && d.success) {
          showToast(d.message, 'success');
          fetchAllData();
          return d;
        }
        showToast(d.error || 'Import failed', 'warning');
        return d;
      } catch (e) {
        showToast('Network error importing realtime dataset', 'warning');
        return { success: false };
      }
    },
  };

  return <SystemStateContext.Provider value={value}>{children}</SystemStateContext.Provider>;
}

export function useSystemState() {
  const ctx = useContext(SystemStateContext);
  if (!ctx) throw new Error('useSystemState must be used within SystemStateProvider');
  return ctx;
}
