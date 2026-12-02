/**
 * Vayunel Pro Utilities — Pure Vanilla JS Module
 * Global AQI scales, Moon phase math, Wind conversions, i18n,
 * Lazy Leaflet loader, Command Palette, Marine/Space/Events feeds, IDB sync, Export.
 */
(function (global) {
  "use strict";

  // 1. Astronomical Moon Phase Calculation (Zero API required)
  function getMoonPhase(dateInput) {
    const date = dateInput ? new Date(dateInput) : new Date();
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
    const synodicMonth = 29.53058867;
    const daysSince = (date.getTime() - knownNewMoon) / 86400000;
    const cycle = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
    const phaseRatio = cycle / synodicMonth;
    const illumination = Math.round(((1 - Math.cos(phaseRatio * 2 * Math.PI)) / 2) * 100);

    let name = "New Moon";
    let icon = "🌑";
    if (phaseRatio < 0.03 || phaseRatio > 0.97) { name = "New Moon"; icon = "🌑"; }
    else if (phaseRatio < 0.22) { name = "Waxing Crescent"; icon = "🌒"; }
    else if (phaseRatio < 0.28) { name = "First Quarter"; icon = "🌓"; }
    else if (phaseRatio < 0.47) { name = "Waxing Gibbous"; icon = "🌔"; }
    else if (phaseRatio < 0.53) { name = "Full Moon"; icon = "🌕"; }
    else if (phaseRatio < 0.72) { name = "Waning Gibbous"; icon = "🌖"; }
    else if (phaseRatio < 0.78) { name = "Last Quarter"; icon = "🌗"; }
    else { name = "Waning Crescent"; icon = "🌘"; }

    return { name, icon, illumination, dayOfCycle: Math.round(cycle * 10) / 10 };
  }

  // 2. International AQI Band Helpers (US EPA & European EAQI)
  function getUsEpaCategory(v) {
    if (v == null || !Number.isFinite(Number(v))) return ["No Data", "#94a3b8"];
    const n = Number(v);
    if (n <= 50) return ["Good", "#10b981"];
    if (n <= 100) return ["Moderate", "#eab308"];
    if (n <= 150) return ["Sensitive", "#f97316"];
    if (n <= 200) return ["Unhealthy", "#ef4444"];
    if (n <= 300) return ["Very Unhealthy", "#a855f7"];
    return ["Hazardous", "#7f1d1d"];
  }

  function getEuEaqiCategory(v) {
    if (v == null || !Number.isFinite(Number(v))) return ["No Data", "#94a3b8"];
    const n = Number(v);
    if (n <= 20) return ["Good", "#10b981"];
    if (n <= 40) return ["Fair", "#84cc16"];
    if (n <= 60) return ["Moderate", "#eab308"];
    if (n <= 80) return ["Poor", "#f97316"];
    if (n <= 100) return ["Very Poor", "#ef4444"];
    return ["Extremely Poor", "#7f1d1d"];
  }

  // 3. Global Wind Speed Unit Conversion
  function convertWind(kmh, unit) {
    const val = Number(kmh);
    if (!Number.isFinite(val)) return 0;
    if (unit === "mph") return Math.round(val * 0.621371);
    if (unit === "ms") return Math.round((val / 3.6) * 10) / 10;
    return Math.round(val);
  }

  function windUnitLabel(unit) {
    if (unit === "mph") return "mph";
    if (unit === "ms") return "m/s";
    return "km/h";
  }

  // 4. Lightweight Multi-Language Dictionary (en, hi, es, fr, ja)
  const I18N = {
    en: {
      airQuality: "Air Quality",
      next24h: "Next 24 hours",
      week7d: "7-day forecast",
      wind: "Wind",
      humidity: "Humidity",
      uv: "UV index",
      pressure: "Pressure",
      visibility: "Visibility",
      cloud: "Cloud cover",
      sunMoon: "Sun & Moon",
      rainToday: "Rain today",
      quickCities: "Quick cities · search above for any place worldwide",
    },
    hi: {
      airQuality: "वायु गुणवत्ता (AQI)",
      next24h: "अगले 24 घंटे",
      week7d: "7-दिन का पूर्वानुमान",
      wind: "हवा",
      humidity: "नमी",
      uv: "यूवी इंडेक्स",
      pressure: "वायुदाब",
      visibility: "दृश्यता",
      cloud: "बादल",
      sunMoon: "सूर्य और चंद्रमा",
      rainToday: "आज की बारिश",
      quickCities: "प्रमुख शहर · दुनिया भर में कहीं भी खोजें",
    },
    es: {
      airQuality: "Calidad del aire",
      next24h: "Próximas 24 horas",
      week7d: "Pronóstico de 7 días",
      wind: "Viento",
      humidity: "Humedad",
      uv: "Índice UV",
      pressure: "Presión",
      visibility: "Visibilidad",
      cloud: "Nubosidad",
      sunMoon: "Sol y Luna",
      rainToday: "Lluvia hoy",
      quickCities: "Ciudades rápidas · busca cualquier lugar del mundo",
    },
    fr: {
      airQuality: "Qualité de l'air",
      next24h: "Prochaines 24 heures",
      week7d: "Prévisions sur 7 jours",
      wind: "Vent",
      humidity: "Humidité",
      uv: "Indice UV",
      pressure: "Pression",
      visibility: "Visibilité",
      cloud: "Nuages",
      sunMoon: "Soleil et Lune",
      rainToday: "Pluie aujourd'hui",
      quickCities: "Villes rapides · recherchez partout dans le monde",
    },
    ja: {
      airQuality: "空気質 (AQI)",
      next24h: "今後24時間",
      week7d: "7日間の予報",
      wind: "風",
      humidity: "湿度",
      uv: "UV指数",
      pressure: "気圧",
      visibility: "視程",
      cloud: "雲量",
      sunMoon: "太陽と月",
      rainToday: "今日の降水",
      quickCities: "主要都市 · 世界中の都市を検索できます",
    },
  };

  function t(lang, key) {
    const dict = I18N[lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  // 5. Lazy-Loader for Leaflet CSS + JS
  let leafletPromise = null;
  function loadLeafletLazy() {
    if (typeof global.L !== "undefined") return Promise.resolve(global.L);
    if (leafletPromise) return leafletPromise;

    leafletPromise = new Promise((resolve, reject) => {
      if (!document.querySelector('link[href*="leaflet.css"]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "./vendor/leaflet/leaflet.css";
        document.head.appendChild(link);
      }
      const script = document.createElement("script");
      script.src = "./vendor/leaflet/leaflet.js";
      script.async = true;
      script.onload = () => resolve(global.L);
      script.onerror = () => reject(new Error("Failed to load Leaflet"));
      document.body.appendChild(script);
    });
    return leafletPromise;
  }

  // 6. Reverse Geocoding Helper
  async function reverseGeocodeCity(lat, lon, isLocalPreview) {
    const url = isLocalPreview
      ? `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`
      : `/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      const data = await res.json();
      if (isLocalPreview) {
        return data.city || data.locality || data.principalSubdivision || null;
      }
      const addr = data.address || {};
      return addr.city || addr.town || addr.village || addr.suburb || addr.state_district || data.name || null;
    } catch {
      return null;
    }
  }

  // 7. Free Global Telemetry Feeds (Space Weather, Marine, NASA EONET, NWS)
  async function fetchSpaceWeatherKp(isLocalPreview) {
    const url = isLocalPreview
      ? "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json"
      : "/api/space-weather";
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length < 2) return null;
      const latest = rows[rows.length - 1];
      const kp = Number(latest[1]);
      if (!Number.isFinite(kp)) return null;
      return {
        kp,
        status: kp >= 5 ? "Geomagnetic Storm · Aurora Possible" : kp >= 4 ? "Active Solar Wind" : "Quiet",
        timestamp: latest[0]
      };
    } catch {
      return null;
    }
  }

  async function fetchMarineData(lat, lon, isLocalPreview) {
    const base = isLocalPreview ? "https://marine-api.open-meteo.com/v1/marine?" : "/api/marine?";
    const url = `${base}latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=wave_height,wave_period,sea_surface_temperature&timezone=auto`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.current || data.current.wave_height == null) return null;
      return data.current;
    } catch {
      return null;
    }
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const rad = (v) => (v * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function fetchNearbyEvents(lat, lon, isLocalPreview) {
    const url = isLocalPreview
      ? "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25&days=10"
      : "/api/events?status=open&limit=25&days=10";
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return [];
      const data = await res.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const nearby = [];
      for (const ev of events) {
        const geom = Array.isArray(ev.geometry) ? ev.geometry[ev.geometry.length - 1] : null;
        if (!geom || !Array.isArray(geom.coordinates) || geom.coordinates.length < 2) continue;
        const [eLon, eLat] = geom.coordinates;
        if (!Number.isFinite(eLat) || !Number.isFinite(eLon)) continue;
        const dist = haversineKm(lat, lon, eLat, eLon);
        if (dist <= 650) {
          nearby.push({ title: ev.title, category: ev.categories?.[0]?.title || "Hazard", distanceKm: Math.round(dist) });
        }
      }
      return nearby.slice(0, 3);
    } catch {
      return [];
    }
  }

  async function fetchNwsAlerts(lat, lon, isLocalPreview) {
    // NWS only covers US territories (~lat 18..72, lon -180..-64)
    if (lat < 17 || lat > 72 || lon < -180 || lon > -64) return [];
    const url = isLocalPreview
      ? `https://api.weather.gov/alerts/active?point=${lat.toFixed(3)},${lon.toFixed(3)}`
      : `/api/nws-alerts?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return [];
      const data = await res.json();
      const features = Array.isArray(data.features) ? data.features : [];
      return features.slice(0, 2).map((f) => ({
        event: f.properties?.event || "Weather Advisory",
        headline: f.properties?.headline || "",
        severity: f.properties?.severity || "Moderate",
      }));
    } catch {
      return [];
    }
  }

  // 8. IndexedDB Helper for Service Worker Adaptive Card Sync
  function saveWidgetLocationIdb(loc) {
    if (typeof indexedDB === "undefined" || !loc) return;
    try {
      const req = indexedDB.open("vayunel_db", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("prefs")) db.createObjectStore("prefs");
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction("prefs", "readwrite");
          tx.objectStore("prefs").put(loc, "active_loc");
        } catch (_) {}
      };
    } catch (_) {}
  }

  // 9. Export Forecast & AQI Data as CSV or JSON
  function exportForecast(format, cityName, weatherData, aqiData) {
    if (!weatherData || !weatherData.hourly) return false;
    const h = weatherData.hourly;
    const safeName = String(cityName || "vayunel").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    let content = "";
    let mime = "application/json";
    let ext = "json";

    if (format === "csv") {
      mime = "text/csv;charset=utf-8";
      ext = "csv";
      const rows = ["time,temperature_c,precip_prob_pct,weather_code"];
      const len = Math.min(h.time.length, 48);
      for (let i = 0; i < len; i++) {
        rows.push(`${h.time[i]},${h.temperature_2m[i] ?? ""},${h.precipitation_probability[i] ?? ""},${h.weather_code[i] ?? ""}`);
      }
      content = rows.join("\n");
    } else {
      content = JSON.stringify({ exportedAt: new Date().toISOString(), city: cityName, weather: weatherData, airQuality: aqiData }, null, 2);
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vayunel-${safeName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  // 10. Additional Free Global APIs (Flood, Elevation, Earthquakes, Climate Norm)
  async function fetchFloodRisk(lat, lon, isLocalPreview) {
    const base = isLocalPreview ? "https://flood-api.open-meteo.com/v1/flood?" : "/api/flood?";
    const url = `${base}latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=river_discharge,river_discharge_mean&forecast_days=3`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      const data = await res.json();
      const q = data?.daily?.river_discharge?.[0];
      const mean = data?.daily?.river_discharge_mean?.[0];
      if (!Number.isFinite(q) || !Number.isFinite(mean) || mean <= 0) return null;
      return { discharge: Math.round(q * 10) / 10, ratio: Math.round((q / mean) * 10) / 10 };
    } catch { return null; }
  }

  async function fetchElevation(lat, lon, isLocalPreview) {
    const base = isLocalPreview ? "https://api.open-meteo.com/v1/elevation?" : "/api/elevation?";
    const url = `${base}latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      const data = await res.json();
      const el = data?.elevation?.[0];
      return Number.isFinite(el) ? Math.round(el) : null;
    } catch { return null; }
  }

  async function fetchEarthquakes(lat, lon, isLocalPreview) {
    const url = isLocalPreview
      ? `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&maxradiuskm=500&minmagnitude=4.0&limit=3`
      : `/api/earthquakes?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`;
    try {
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined;
      const res = await fetch(url, { signal });
      if (!res.ok) return [];
      const data = await res.json();
      return (data?.features || []).slice(0, 3).map((f) => ({
        mag: f.properties?.mag,
        place: f.properties?.place || "Nearby region",
      })).filter((x) => Number.isFinite(x.mag));
    } catch { return []; }
  }

  // 11. Cross-Device Zero-Server Settings Sync Hash
  function encodeSyncHash(prefs) {
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(prefs));
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return `#sync=${btoa(bin)}`;
    } catch { return ""; }
  }

  function decodeSyncHash(hashStr) {
    if (!hashStr || !hashStr.startsWith("#sync=")) return null;
    try {
      const bin = atob(hashStr.slice(6));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      return obj && typeof obj === "object" ? obj : null;
    } catch { return null; }
  }

  // 12. Crisp Vector Weather SVG Helper
  function wiSvg(kind, isNight) {
    if (kind === "clear") {
      return isNight
        ? '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M40 14a18 18 0 1 0 14 28 15 15 0 1 1-14-28z" fill="#e0e7ff"/></svg>'
        : '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="14" fill="#fbbf24"/><g stroke="#f59e0b" stroke-width="3" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/><line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/><line x1="14" y1="14" x2="18" y2="18"/><line x1="46" y1="46" x2="50" y2="50"/><line x1="50" y1="14" x2="46" y2="18"/><line x1="18" y1="46" x2="14" y2="50"/></g></svg>';
    }
    if (kind === "storm") {
      return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M18 42h28a10 10 0 0 0 2-19.8A13 13 0 0 0 23 19a10 10 0 0 0-5 23z" fill="#94a3b8"/><path d="M33 38l-6 11h6l-3 10 10-13h-6l3-8z" fill="#facc15"/></svg>';
    }
    if (kind === "rain") {
      return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M18 38h28a10 10 0 0 0 2-19.8A13 13 0 0 0 23 15a10 10 0 0 0-5 23z" fill="#cbd5e1"/><g stroke="#38bdf8" stroke-width="3" stroke-linecap="round"><line x1="22" y1="44" x2="19" y2="54"/><line x1="33" y1="44" x2="30" y2="54"/><line x1="44" y1="44" x2="41" y2="54"/></g></svg>';
    }
    if (kind === "snow") {
      return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M18 38h28a10 10 0 0 0 2-19.8A13 13 0 0 0 23 15a10 10 0 0 0-5 23z" fill="#e2e8f0"/><circle cx="22" cy="48" r="2.5" fill="#fff"/><circle cx="33" cy="52" r="2.5" fill="#fff"/><circle cx="43" cy="47" r="2.5" fill="#fff"/></svg>';
    }
    return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M18 44h28a10 10 0 0 0 2-19.8A13 13 0 0 0 23 21a10 10 0 0 0-5 23z" fill="#e2e8f0"/></svg>';
  }

  // 13. Global Unhandled Error Boundary
  if (typeof window !== "undefined") {
    window.addEventListener("unhandledrejection", (e) => {
      console.warn("Vayunel recovered from async rejection:", e.reason);
    });
  }

  global.VayunelPro = {
    getMoonPhase,
    getUsEpaCategory,
    getEuEaqiCategory,
    convertWind,
    windUnitLabel,
    t,
    I18N,
    loadLeafletLazy,
    reverseGeocodeCity,
    fetchSpaceWeatherKp,
    fetchMarineData,
    fetchNearbyEvents,
    fetchNwsAlerts,
    fetchFloodRisk,
    fetchElevation,
    fetchEarthquakes,
    encodeSyncHash,
    decodeSyncHash,
    wiSvg,
    saveWidgetLocationIdb,
    exportForecast,
  };
})(typeof window !== "undefined" ? window : globalThis);
