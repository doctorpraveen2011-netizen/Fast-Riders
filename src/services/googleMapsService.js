/**
 * DISTRIBUTIVE COVERING — GOOGLE MAPS JAVASCRIPT API LOADER SERVICE
 * Manages Google Maps JS API script injection, referrer verification, and authentication failure traps.
 */

let googleMapsPromise = null;
let googleMapsStatus = 'UNINITIALIZED'; // 'UNINITIALIZED' | 'LOADING' | 'READY' | 'CONFIG_REQUIRED' | 'AUTH_FAILED'
let authErrorMessage = '';

export function getConfiguredBrowserKey(providedKey = '') {
  const savedKey =
    typeof window !== 'undefined' ? window.localStorage?.getItem('disruptioniq_google_maps_api_key') || '' : '';
  const envVite =
    typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || import.meta.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
  const candidate =
    providedKey ||
    envVite ||
    (typeof window !== 'undefined' && window.__GOOGLE_MAPS_API_KEY__) ||
    savedKey ||
    '';
  const trimmed = String(candidate || '').trim();
  if (!trimmed || trimmed.includes('your_google_maps')) return '';
  return trimmed;
}

export async function fetchServerMapsConfig() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { browserKeyAvailable: false, serverKeyAvailable: false };
  }
  try {
    const res = await fetch('/api/maps/config');
    if (res.ok) {
      const cfg = await res.json();
      if (cfg.browserKey && !window.__GOOGLE_MAPS_API_KEY__) {
        window.__GOOGLE_MAPS_API_KEY__ = cfg.browserKey;
      }
      return cfg;
    }
  } catch {
    // Graceful fallback if offline
  }
  return { browserKeyAvailable: false, serverKeyAvailable: false };
}

export function getGoogleMapsStatus() {
  const browserKey = getConfiguredBrowserKey();

  if (!browserKey) {
    return {
      status: 'CONFIG_REQUIRED',
      apiKey: '',
      message:
        'Google Maps API Key is not configured. Add VITE_GOOGLE_MAPS_API_KEY to your .env file and restart the dev server.',
    };
  }

  if (googleMapsStatus === 'AUTH_FAILED') {
    return {
      status: 'AUTH_FAILED',
      apiKey: browserKey,
      message: authErrorMessage || 'Google Maps API Key was rejected (Invalid Key, Referrer Mismatch, or Missing Maps JS API activation).',
    };
  }

  return {
    status: googleMapsStatus,
    apiKey: browserKey,
    message: googleMapsStatus === 'READY' ? 'Google Maps JavaScript API is active and loaded.' : 'Ready to initialize.',
  };
}

export function loadGoogleMapsAPI(providedKey = '') {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window not available'));

  // If already loaded on window
  if (window.google && window.google.maps) {
    googleMapsStatus = 'READY';
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) return googleMapsPromise;

  const key = getConfiguredBrowserKey(providedKey);

  if (!key) {
    googleMapsStatus = 'CONFIG_REQUIRED';
    return Promise.reject(new Error('GOOGLE_MAPS_CONFIG_REQUIRED'));
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    googleMapsStatus = 'LOADING';

    // Hook Google Maps authentication failure handler
    window.gm_authFailure = () => {
      googleMapsStatus = 'AUTH_FAILED';
      authErrorMessage =
        'Google Maps API authentication failed. Verify that Maps JavaScript API is enabled in your Google Cloud Console and that HTTP referrer http://localhost:3000/* is allowed.';
      reject(new Error(authErrorMessage));
    };

    const callbackName = `__googleMapsCallback_${Date.now()}`;
    window[callbackName] = () => {
      googleMapsStatus = 'READY';
      delete window[callbackName];
      resolve(window.google.maps);
    };

    const script = document.createElement('script');
    script.id = 'google-maps-api-script';
    script.type = 'text/javascript';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      key.trim()
    )}&libraries=places,geometry&callback=${callbackName}`;
    script.async = true;
    script.defer = true;

    script.onerror = (err) => {
      googleMapsStatus = 'AUTH_FAILED';
      authErrorMessage = 'Failed to load Google Maps script from Google Cloud servers.';
      delete window[callbackName];
      reject(err);
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

