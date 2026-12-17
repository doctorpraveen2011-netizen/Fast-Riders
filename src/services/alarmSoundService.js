/**
 * Web Audio API Emergency Alarm & Operational Alert Sound Engine
 * Zero external audio-asset dependencies; unlocks cleanly on first user gesture.
 */

const STORAGE_KEY_MUTED = 'distributive_alarm_muted';

let audioCtx = null;
let isMuted = false;
const activeLoops = new Map();
const listeners = new Set();
let autoUnlockBound = false;

try {
  isMuted = localStorage.getItem(STORAGE_KEY_MUTED) === 'true';
} catch {
  isMuted = false;
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

export function unlockAudioContext() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    try {
      ctx.resume().catch(() => {});
    } catch {
      // Ignore autoplay errors in restricted contexts
    }
  }
  return ctx;
}

function ensureAutoUnlock() {
  if (autoUnlockBound || typeof window === 'undefined') return;
  autoUnlockBound = true;
  const unlock = () => {
    unlockAudioContext();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}
ensureAutoUnlock();

function notifyListeners() {
  const snapshot = {
    muted: isMuted,
    ringing: activeLoops.size > 0,
    activeKeys: Array.from(activeLoops.keys()),
  };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeAlarmState(callback) {
  listeners.add(callback);
  callback({
    muted: isMuted,
    ringing: activeLoops.size > 0,
    activeKeys: Array.from(activeLoops.keys()),
  });
  return () => listeners.delete(callback);
}

export function isAlarmMuted() {
  return isMuted;
}

export function getIsAlarmRinging() {
  return activeLoops.size > 0;
}

export function setAlarmMuted(muted) {
  isMuted = Boolean(muted);
  try {
    localStorage.setItem(STORAGE_KEY_MUTED, String(isMuted));
  } catch {
    // Ignore storage errors
  }
  if (isMuted) {
    stopAllEmergencyAlarms();
  } else {
    unlockAudioContext();
    notifyListeners();
  }
  return isMuted;
}

export function toggleAlarmMuted() {
  return setAlarmMuted(!isMuted);
}

function scheduleTone(ctx, { freq, startOffset, duration, gainPeak = 0.22, type = 'sine' }) {
  const startTime = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.015);
  gain.gain.setValueAtTime(gainPeak, Math.max(startTime + 0.02, startTime + duration - 0.03));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

/**
 * Urgent industrial/fleet emergency alarm burst (Hi-Lo siren pulse).
 * Used for Halt Vehicle, Critical Incidents, and High-Severity SOC/GPS anomalies.
 */
export function playCriticalAlarm({ force = false } = {}) {
  if (isMuted && !force) return false;
  const ctx = unlockAudioContext();
  if (!ctx) return false;

  try {
    const pulses = [
      { freq: 920, offset: 0.0, dur: 0.16 },
      { freq: 640, offset: 0.17, dur: 0.16 },
      { freq: 920, offset: 0.36, dur: 0.16 },
      { freq: 640, offset: 0.53, dur: 0.16 },
      { freq: 920, offset: 0.72, dur: 0.2 },
      { freq: 640, offset: 0.93, dur: 0.22 },
    ];
    pulses.forEach((p) => {
      scheduleTone(ctx, {
        freq: p.freq,
        startOffset: p.offset,
        duration: p.dur,
        gainPeak: 0.24,
        type: 'sawtooth',
      });
      scheduleTone(ctx, {
        freq: p.freq * 0.5,
        startOffset: p.offset,
        duration: p.dur,
        gainPeak: 0.14,
        type: 'triangle',
      });
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Warning chime (2-note amber alert).
 * Used for route deviations, braking warnings, delay injections, worker issue alerts.
 */
export function playWarningAlert({ force = false } = {}) {
  if (isMuted && !force) return false;
  const ctx = unlockAudioContext();
  if (!ctx) return false;

  try {
    scheduleTone(ctx, { freq: 784, startOffset: 0.0, duration: 0.14, gainPeak: 0.18, type: 'triangle' });
    scheduleTone(ctx, { freq: 587.33, startOffset: 0.16, duration: 0.2, gainPeak: 0.2, type: 'triangle' });
    scheduleTone(ctx, { freq: 784, startOffset: 0.4, duration: 0.16, gainPeak: 0.16, type: 'sine' });
    return true;
  } catch {
    return false;
  }
}

/**
 * General operational notification chime (clean 2-note chime).
 */
export function playNotificationChime({ force = false } = {}) {
  if (isMuted && !force) return false;
  const ctx = unlockAudioContext();
  if (!ctx) return false;

  try {
    scheduleTone(ctx, { freq: 880, startOffset: 0.0, duration: 0.11, gainPeak: 0.14, type: 'sine' });
    scheduleTone(ctx, { freq: 1174.66, startOffset: 0.11, duration: 0.18, gainPeak: 0.14, type: 'sine' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Starts a repeating critical emergency alarm every 4s (max 12 cycles = 48s)
 * until silenced, muted, or the underlying incident is resolved.
 */
export function startEmergencyAlarmLoop(key = 'global') {
  if (isMuted) return false;
  stopEmergencyAlarm(key, { silentNotify: true });

  playCriticalAlarm();

  let cycles = 1;
  const maxCycles = 12;
  const timerId = window.setInterval(() => {
    if (isMuted || cycles >= maxCycles) {
      stopEmergencyAlarm(key);
      return;
    }
    cycles += 1;
    playCriticalAlarm();
  }, 4000);

  activeLoops.set(key, timerId);
  notifyListeners();
  return true;
}

export function stopEmergencyAlarm(key = 'global', { silentNotify = false } = {}) {
  if (activeLoops.has(key)) {
    window.clearInterval(activeLoops.get(key));
    activeLoops.delete(key);
  }
  if (!silentNotify) {
    notifyListeners();
  }
}

export function stopAllEmergencyAlarms() {
  activeLoops.forEach((timerId) => window.clearInterval(timerId));
  activeLoops.clear();
  notifyListeners();
}

/**
 * Dispatches the appropriate alarm/chime based on notification or alert severity/type.
 */
export function playAlertForSeverity(severityOrType) {
  const norm = String(severityOrType || '').toLowerCase();
  if (
    norm.includes('critical') ||
    norm.includes('danger') ||
    norm.includes('emergency') ||
    norm.includes('halt') ||
    norm === 'high' ||
    norm === 'error'
  ) {
    return playCriticalAlarm();
  }
  if (norm.includes('warn') || norm === 'medium' || norm.includes('delay') || norm.includes('deviation')) {
    return playWarningAlert();
  }
  return playNotificationChime();
}
