/**
 * Corridor Trauma Hospitals & Emergency Medical Services (EMS) Dispatch Registry
 * Covers Mumbai -> Navi Mumbai -> Khopoli Ghat -> Lonavala -> Talegaon -> Pune (NH-48 Corridor)
 */

export const CORRIDOR_HOSPITALS = [
  {
    id: 'HOSP-KHP-01',
    name: 'Khopoli Sub-District Trauma & Highway Hospital',
    city: 'Khopoli, NH-48 KM 72',
    traumaLevel: 'Level-2 Highway Trauma',
    phone: '+91 2192 262 108',
    emergencyDesk: '108 / +91 2192 262 911',
    ambulancesAvailable: 3,
    icuBedsFree: 6,
    lat: 18.7852,
    lng: 73.3468,
  },
  {
    id: 'HOSP-LON-02',
    name: 'Sanjeevan Highway Trauma & Critical Care Center',
    city: 'Lonavala, NH-48',
    traumaLevel: 'Level-2 Emergency Care',
    phone: '+91 2114 273 400',
    emergencyDesk: '108 / +91 2114 273 108',
    ambulancesAvailable: 2,
    icuBedsFree: 4,
    lat: 18.7546,
    lng: 73.4062,
  },
  {
    id: 'HOSP-TAL-03',
    name: 'Pioneer Multi-Specialty & Crash Rescue Hospital',
    city: 'Talegaon Dabhade',
    traumaLevel: 'Level-2 Trauma & Orthopedic',
    phone: '+91 2114 228 555',
    emergencyDesk: '108 / +91 2114 228 108',
    ambulancesAvailable: 3,
    icuBedsFree: 8,
    lat: 18.7320,
    lng: 73.6752,
  },
  {
    id: 'HOSP-MGM-04',
    name: 'MGM Medical Centre & Highway Trauma Unit',
    city: 'Kamothe, Navi Mumbai',
    traumaLevel: 'Level-1 Regional Trauma',
    phone: '+91 22 2743 7900',
    emergencyDesk: '108 / +91 22 2743 7911',
    ambulancesAvailable: 5,
    icuBedsFree: 14,
    lat: 19.0195,
    lng: 73.0912,
  },
  {
    id: 'HOSP-APL-05',
    name: 'Apollo Hospitals Emergency & Trauma',
    city: 'CBD Belapur, Navi Mumbai',
    traumaLevel: 'Level-1 Tertiary Trauma',
    phone: '+91 22 3350 3350',
    emergencyDesk: '1066 / +91 22 3350 3000',
    ambulancesAvailable: 4,
    icuBedsFree: 12,
    lat: 19.0218,
    lng: 73.0298,
  },
  {
    id: 'HOSP-ABM-06',
    name: 'Aditya Birla Memorial Emergency Hospital',
    city: 'Chinchwad / Hinjewadi, Pune',
    traumaLevel: 'Level-1 Tertiary Trauma',
    phone: '+91 20 3071 7500',
    emergencyDesk: '1066 / +91 20 3071 7777',
    ambulancesAvailable: 6,
    icuBedsFree: 15,
    lat: 18.6248,
    lng: 73.7755,
  },
  {
    id: 'HOSP-RHC-07',
    name: 'Ruby Hall Clinic Critical Care & Air Ambulance',
    city: 'Pune Central',
    traumaLevel: 'Level-1 Apex Trauma Center',
    phone: '+91 20 2616 3391',
    emergencyDesk: '+91 20 6645 5100',
    ambulancesAvailable: 7,
    icuBedsFree: 19,
    lat: 18.5335,
    lng: 73.8768,
  },
];

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestHospitals(lat, lng, limit = 3) {
  const validLat = Number.isFinite(Number(lat)) ? Number(lat) : 18.7885;
  const validLng = Number.isFinite(Number(lng)) ? Number(lng) : 73.3426;

  return CORRIDOR_HOSPITALS.map((h) => {
    const distanceKm = Number(haversineKm(validLat, validLng, h.lat, h.lng).toFixed(2));
    // Ambulance response assumes ~48 km/h average highway emergency transit + 2 min triage scramble
    const ambulanceEtaMins = Math.max(3, Math.round((distanceKm / 48) * 60 + 2));
    return {
      ...h,
      distanceKm,
      ambulanceEtaMins,
    };
  })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}
