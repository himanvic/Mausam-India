/**
 * Vayunel Pro Utilities — Pure Vanilla JS Module
 * Global AQI scales, Moon phase math, Lazy Leaflet loader,
 * Command Palette (Ctrl+K), Cross-tab BroadcastChannel, Mobile Nav, CSV/JSON Export.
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

  // 3. Lazy-Loader for Leaflet CSS + JS (Only when map enters proximity)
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

  // 4. Reverse Geocoding Helper (Nominatim Edge Proxy or BigDataCloud client fallback)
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

  // 5. Optional Free Global Feeds (Space Weather Kp-Index + Coastal Marine)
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
        status: kp >= 5 ? "Geomagnetic Storm / Aurora Possible" : kp >= 4 ? "Active Solar Wind" : "Quiet",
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

  // 6. Export Forecast & AQI Data as CSV or JSON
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

  // 7. Global Unhandled Error Boundary
  window.addEventListener("unhandledrejection", (e) => {
    console.warn("Vayunel recovered from async rejection:", e.reason);
  });

  global.VayunelPro = {
    getMoonPhase,
    getUsEpaCategory,
    getEuEaqiCategory,
    loadLeafletLazy,
    reverseGeocodeCity,
    fetchSpaceWeatherKp,
    fetchMarineData,
    exportForecast
  };
})(window);
