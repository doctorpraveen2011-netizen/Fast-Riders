/**
 * Non-Blocking Cross-Tab Real-Time Event Bus (`/api/events/recent` + `BroadcastChannel`)
 *
 * Browsers enforce a strict 6-connection-per-origin limit over HTTP/1.1.
 * Opening long-lived `EventSource('/api/events')` sockets across tabs exhausts
 * Chrome/Brave's 6 sockets and stalls UI API calls (`fetch`).
 * This bus uses short-lived ~1ms `/api/events/recent` incremental sync coordinated
 * across all open browser tabs via `BroadcastChannel` leader election so 6/6
 * HTTP/1.1 sockets stay free for dashboards, Digital Twin, and Cloud AWS calls.
 */

const listenersByEvent = new Map(); // eventName -> Set<Function>
const TAB_ID = `tab_${Math.random().toString(36).slice(2, 10)}`;
const LEADER_KEY = 'dc_realtime_leader_lease_v2';
const CHANNEL_NAME = 'dc_realtime_events_bus_v2';

let subscriberCount = 0;
let pollTimer = null;
let lastSeq = 0;
let inFlightPoll = false;
let broadcastChan = null;

function getChannel() {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel === 'undefined') {
    return null;
  }
  if (!broadcastChan) {
    try {
      broadcastChan = new window.BroadcastChannel(CHANNEL_NAME);
      broadcastChan.onmessage = (evt) => {
        const msg = evt?.data;
        if (!msg || !msg.type) return;
        if (typeof msg.seq === 'number' && msg.seq > lastSeq) {
          lastSeq = msg.seq;
        }
        dispatchLocalEvent(msg.type, msg);
      };
    } catch {
      broadcastChan = null;
    }
  }
  return broadcastChan;
}

function dispatchLocalEvent(eventName, packet) {
  const callbacks = listenersByEvent.get(eventName);
  if (callbacks && callbacks.size > 0) {
    callbacks.forEach((cb) => {
      try {
        cb(packet, { data: JSON.stringify(packet) }, eventName);
      } catch (err) {
        console.warn('[realtimeEventBus] Listener error:', err);
      }
    });
  }

  const msgCallbacks = listenersByEvent.get('message');
  if (eventName !== 'message' && msgCallbacks && msgCallbacks.size > 0) {
    msgCallbacks.forEach((cb) => {
      try {
        cb(packet, { data: JSON.stringify(packet) }, eventName);
      } catch (err) {
        console.warn('[realtimeEventBus] Message listener error:', err);
      }
    });
  }
}

function tryAcquireLeaderLease() {
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(LEADER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.tabId !== TAB_ID && now - Number(parsed.ts || 0) < 5500) {
        return false;
      }
    }
    window.localStorage.setItem(LEADER_KEY, JSON.stringify({ tabId: TAB_ID, ts: now }));
    return true;
  } catch {
    return true;
  }
}

function releaseLeaderLeaseIfOwner() {
  try {
    const raw = window.localStorage.getItem(LEADER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.tabId === TAB_ID) {
        window.localStorage.removeItem(LEADER_KEY);
      }
    }
  } catch {}
}

async function pollRecentEvents() {
  if (subscriberCount <= 0 || inFlightPoll || typeof fetch === 'undefined') return;
  if (!tryAcquireLeaderLease()) return;

  inFlightPoll = true;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tId = controller ? setTimeout(() => controller.abort(), 3000) : null;
  try {
    const res = await fetch(`/api/events/recent?since=${lastSeq}`, {
      signal: controller?.signal,
    });
    if (!res.ok) return;
    const payload = await res.json();
    if (typeof payload?.latestSeq === 'number' && lastSeq === 0) {
      lastSeq = payload.latestSeq;
      return;
    }
    const events = Array.isArray(payload?.events) ? payload.events : [];
    const chan = getChannel();
    for (const ev of events) {
      if (typeof ev?.seq === 'number' && ev.seq > lastSeq) {
        lastSeq = ev.seq;
      }
      const packet = {
        type: ev.type,
        data: ev.data,
        timestamp: ev.timestamp,
        seq: ev.seq,
      };
      dispatchLocalEvent(ev.type, packet);
      try {
        chan?.postMessage(packet);
      } catch {}
    }
    if (typeof payload?.latestSeq === 'number' && payload.latestSeq > lastSeq) {
      lastSeq = payload.latestSeq;
    }
  } catch {
    // Non-fatal network interruption
  } finally {
    if (tId) clearTimeout(tId);
    inFlightPoll = false;
  }
}

function ensurePollerStarted() {
  if (typeof window === 'undefined') return;
  getChannel();
  if (!pollTimer) {
    pollRecentEvents();
    pollTimer = window.setInterval(pollRecentEvents, 2200);
  }
}

function cleanupIfUnused() {
  if (subscriberCount <= 0) {
    subscriberCount = 0;
    if (pollTimer && typeof window !== 'undefined') {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    releaseLeaderLeaseIfOwner();
  }
}

/**
 * Subscribe to one or more real-time backend event names without holding open
 * persistent HTTP/1.1 sockets.
 *
 * @param {string|string[]} eventTypes
 * @param {(parsedData: any, rawEvent: { data: string }, eventName: string) => void} callback
 * @returns {() => void} unsubscribe function
 */
export function subscribeRealtimeEvent(eventTypes, callback) {
  if (typeof callback !== 'function') return () => {};
  const types = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
  if (types.length === 0) return () => {};

  subscriberCount += 1;
  ensurePollerStarted();

  for (const rawType of types) {
    const eventName = String(rawType || 'message');
    if (!listenersByEvent.has(eventName)) {
      listenersByEvent.set(eventName, new Set());
    }
    listenersByEvent.get(eventName).add(callback);
  }

  let unsubscribed = false;
  return () => {
    if (unsubscribed) return;
    unsubscribed = true;
    for (const rawType of types) {
      const eventName = String(rawType || 'message');
      const set = listenersByEvent.get(eventName);
      if (set) {
        set.delete(callback);
        if (set.size === 0) {
          listenersByEvent.delete(eventName);
        }
      }
    }
    subscriberCount = Math.max(0, subscriberCount - 1);
    cleanupIfUnused();
  };
}

export function getRealtimeSubscriberCount() {
  return subscriberCount;
}
