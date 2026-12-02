/**
 * Vayunel — Desktop & Embeddable Widget Controller
 * Pure vanilla JavaScript, strict CSP compliant (script-src 'self'), zero dependencies.
 */
(function () {
  "use strict";

  const CITIES = {
    "new delhi": [28.6139, 77.2090, "New Delhi"],
    "delhi": [28.6139, 77.2090, "New Delhi"],
    "mumbai": [19.0760, 72.8777, "Mumbai"],
    "bengaluru": [12.9716, 77.5946, "Bengaluru"],
    "bangalore": [12.9716, 77.5946, "Bengaluru"],
    "kolkata": [22.5726, 88.3639, "Kolkata"],
    "chennai": [13.0827, 80.2707, "Chennai"],
    "hyderabad": [17.3850, 78.4867, "Hyderabad"],
    "ahmedabad": [23.0225, 72.5714, "Ahmedabad"],
    "pune": [18.5204, 73.8567, "Pune"],
    "jaipur": [26.9124, 75.7873, "Jaipur"],
    "lucknow": [26.8467, 80.9462, "Lucknow"],
    "chandigarh": [30.7333, 76.7794, "Chandigarh"],
    "patna": [25.5941, 85.1376, "Patna"],
    "bhopal": [23.2599, 77.4126, "Bhopal"],
    "kochi": [9.9312, 76.2673, "Kochi"],
    "dehradun": [30.3165, 78.0322, "Dehradun"],
    "srinagar": [34.0837, 74.7973, "Srinagar"],
    "shimla": [31.1048, 77.1734, "Shimla"],
    "guwahati": [26.1445, 91.7362, "Guwahati"],
    "london": [51.5072, -0.1276, "London"],
    "new york": [40.7128, -74.0060, "New York"],
    "tokyo": [35.6762, 139.6503, "Tokyo"],
    "dubai": [25.2048, 55.2708, "Dubai"],
    "singapore": [1.3521, 103.8198, "Singapore"],
    "paris": [48.8566, 2.3522, "Paris"],
    "sydney": [-33.8688, 151.2093, "Sydney"]
  };

  const WMO_MAP = {
    0: ["Clear sky", "☀️", "🌙"],
    1: ["Mainly clear", "🌤️", "🌤️"],
    2: ["Partly cloudy", "⛅", "⛅"],
    3: ["Overcast", "☁️", "☁️"],
    45: ["Fog", "🌫️", "🌫️"],
    48: ["Depositing rime fog", "🌫️", "🌫️"],
    51: ["Light drizzle", "🌦️", "🌦️"],
    53: ["Moderate drizzle", "🌦️", "🌦️"],
    55: ["Dense drizzle", "🌧️", "🌧️"],
    61: ["Slight rain", "🌦️", "🌦️"],
    63: ["Moderate rain", "🌧️", "🌧️"],
    65: ["Heavy rain", "🌧️", "🌧️"],
    71: ["Slight snow", "🌨️", "🌨️"],
    73: ["Moderate snow", "🌨️", "🌨️"],
    75: ["Heavy snow", "❄️", "❄️"],
    80: ["Rain showers", "🌦️", "🌦️"],
    81: ["Moderate showers", "🌧️", "🌧️"],
    82: ["Violent showers", "⛈️", "⛈️"],
    95: ["Thunderstorm", "⛈️", "⛈️"],
    96: ["Thunderstorm with hail", "⛈️", "⛈️"],
    99: ["Severe thunderstorm", "⛈️", "⛈️"]
  };

  function esc(str) {
    return String(str).replace(/[&<>'"`]/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
      "`": "&#96;"
    }[c]));
  }

  function getAqiCategory(v) {
    if (v == null || v < 0) return { label: "No Data", color: "#94a3b8", bg: "rgba(148,163,184,0.15)" };
    if (v <= 50) return { label: "Good", color: "#10b981", bg: "rgba(16,185,129,0.15)" };
    if (v <= 100) return { label: "Satisfactory", color: "#84cc16", bg: "rgba(132,204,22,0.15)" };
    if (v <= 200) return { label: "Moderate", color: "#eab308", bg: "rgba(234,179,8,0.15)" };
    if (v <= 300) return { label: "Poor", color: "#f97316", bg: "rgba(249,115,22,0.15)" };
    if (v <= 400) return { label: "Very Poor", color: "#ef4444", bg: "rgba(239,68,68,0.15)" };
    return { label: "Severe", color: "#b91c1c", bg: "rgba(185,28,28,0.2)" };
  }

  function calculateAqi(p25, p10) {
    if (p25 != null && p25 >= 0) {
      if (p25 <= 30) return Math.round((50 / 30) * p25);
      if (p25 <= 60) return Math.round(51 + (49 / 30) * (p25 - 31));
      if (p25 <= 90) return Math.round(101 + (99 / 30) * (p25 - 61));
      if (p25 <= 120) return Math.round(201 + (99 / 30) * (p25 - 91));
      if (p25 <= 250) return Math.round(301 + (99 / 130) * (p25 - 121));
      return 401;
    }
    if (p10 != null && p10 >= 0) {
      if (p10 <= 50) return Math.round(p10);
      if (p10 <= 100) return Math.round(51 + (49 / 50) * (p10 - 51));
      if (p10 <= 250) return Math.round(101 + (99 / 150) * (p10 - 101));
      if (p10 <= 350) return Math.round(201 + (99 / 100) * (p10 - 251));
      if (p10 <= 430) return Math.round(301 + (99 / 80) * (p10 - 351));
      return 401;
    }
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const rawCity = (params.get("city") || "New Delhi").trim().slice(0, 80);
  const cityKey = rawCity.toLowerCase();
  const theme = params.get("theme") || "dark";
  const showAqi = params.get("aqi") !== "false";

  if (theme === "light" || (theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches)) {
    document.documentElement.classList.add("light");
  }

  let lat = parseFloat(params.get("lat"));
  let lon = parseFloat(params.get("lon"));
  let cityName = params.get("name") || rawCity;
  let needsGeocode = false;

  if (isNaN(lat) || isNaN(lon)) {
    const found = CITIES[cityKey];
    if (found) {
      lat = found[0];
      lon = found[1];
      cityName = found[2];
    } else {
      needsGeocode = true;
      lat = 28.6139;
      lon = 77.2090;
    }
  }

  const card = document.getElementById("widgetCard");
  const cacheKey = `vayunel_widget_cache_${cityKey}`;

  function renderCard(data, isOfflineFallback = false) {
    if (!card) return;
    const safeCity = esc(cityName);
    const aqiMeta = getAqiCategory(data.aqi);
    const offlineBadge = isOfflineFallback
      ? `<span class="badge-pill" style="background:rgba(234,179,8,0.15);color:#eab308;border:1px solid rgba(234,179,8,0.3)" title="Displaying cached or offline estimate">⚠️ Cached</span>`
      : "";

    card.innerHTML = `
      <div class="widget-header">
        <div class="location-wrap" title="${safeCity}">
          <span class="loc-icon">📍</span>
          <span>${safeCity}</span>
        </div>
        <a href="https://mausam-india.pages.dev/" target="_blank" rel="noopener noreferrer" class="widget-brand" title="Open Vayunel Live Portal">
          <span>🌐 Vayunel</span>
        </a>
      </div>

      <div class="main-metrics">
        <div class="temp-group">
          <span class="temp-val">${data.temp}</span>
          <span class="temp-unit">°C</span>
        </div>
        <span class="weather-glyph">${data.glyph}</span>
      </div>

      <div class="condition-text">
        <span>${esc(data.condText)}</span>
        <span>·</span>
        <span>Feels <span class="feels-text">${data.feels}°</span></span>
        ${offlineBadge}
      </div>

      <div class="widget-footer">
        <span class="badge-pill rain-pill">
          <span>☔</span>
          <span>${data.rainProb}% rain</span>
        </span>
        ${
          showAqi && data.aqi !== null
            ? `<span class="badge-pill aqi-pill" style="background:${aqiMeta.bg};color:${aqiMeta.color};border-color:color-mix(in srgb, ${aqiMeta.color} 40%, transparent)">
                <span>🍃</span>
                <span>AQI ${data.aqi} · ${aqiMeta.label}</span>
              </span>`
            : `<span class="badge-pill aqi-pill"><span>🍃</span><span>Air Quality</span></span>`
        }
      </div>
    `;
  }

  function renderError(message) {
    if (!card) return;
    card.innerHTML = `
      <div class="error-state">
        <span>⚠️ ${esc(message || "Unable to load live weather")}</span>
        <div style="display:flex;gap:8px;align-items:center;margin-top:4px">
          <button id="retryBtn" style="background:var(--ac);color:#fff;border:none;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;font-weight:600">Retry</button>
          <a href="https://mausam-india.pages.dev/" target="_blank" rel="noopener noreferrer" style="color:var(--ac);text-decoration:underline;font-size:11px">Open Vayunel</a>
        </div>
      </div>
    `;
    const retryBtn = document.getElementById("retryBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        card.innerHTML = `
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Syncing Vayunel...</span>
          </div>
        `;
        fetchWidgetData();
      });
    }
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed.temp === "number") {
        if (parsed.cityName) cityName = parsed.cityName;
        renderCard(parsed, false);
      }
    }
  } catch (_) {}

  async function fetchWithTimeout(url, timeoutMs = 6000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(id);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (_) {
      clearTimeout(id);
      return null;
    }
  }

  async function resolveUnknownCity() {
    if (!needsGeocode) return true;
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(rawCity)}&count=1&language=en&format=json`;
    const geo = await fetchWithTimeout(geoUrl, 5000);
    if (geo && Array.isArray(geo.results) && geo.results.length > 0) {
      lat = geo.results[0].latitude;
      lon = geo.results[0].longitude;
      cityName = geo.results[0].name || rawCity;
      needsGeocode = false;
      return true;
    }
    return false;
  }

  async function fetchWidgetData() {
    try {
      await resolveUnknownCity();

      const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,is_day,precipitation,weather_code&hourly=precipitation_probability&timezone=auto&forecast_days=1`;
      const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5,pm10&timezone=auto`;

      const [wRes, aRes] = await Promise.all([
        fetchWithTimeout(wUrl, 6000),
        showAqi ? fetchWithTimeout(aUrl, 6000) : Promise.resolve(null)
      ]);

      if (!wRes || !wRes.current) {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed.temp === "number") {
              renderCard(parsed, true);
              return;
            }
          }
        } catch (_) {}

        renderError("Connection paused");
        return;
      }

      const cur = wRes.current;
      const temp = Math.round(cur.temperature_2m);
      const feels = Math.round(cur.apparent_temperature);
      const isDay = cur.is_day !== 0;
      const wmo = WMO_MAP[cur.weather_code] || ["Fair", "⛅", "⛅"];
      const glyph = isDay ? wmo[1] : wmo[2];
      const condText = wmo[0];

      let rainProb = 0;
      if (wRes.hourly && Array.isArray(wRes.hourly.precipitation_probability)) {
        rainProb = Math.max(0, ...wRes.hourly.precipitation_probability.slice(0, 6));
      }

      let aqiVal = null;
      if (aRes && aRes.current) {
        aqiVal = calculateAqi(aRes.current.pm2_5, aRes.current.pm10);
      }

      const dataToSave = { temp, feels, glyph, condText, rainProb, aqi: aqiVal, cityName };
      renderCard(dataToSave, false);

      try {
        localStorage.setItem(cacheKey, JSON.stringify(dataToSave));
      } catch (_) {}
    } catch (_) {
      renderError("Network timeout");
    }
  }

  fetchWidgetData();
  setInterval(() => {
    if (!document.hidden) fetchWidgetData();
  }, 15 * 60 * 1000);
})();
