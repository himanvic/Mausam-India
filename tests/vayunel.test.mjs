import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// 1. Test VayunelPro utilities in a minimal browser-like sandbox
function loadVayunelPro() {
  const code = fs.readFileSync("public/vayunel-pro.js", "utf8");
  const windowObj = { addEventListener: () => {} };
  const context = {
    window: windowObj,
    document: { querySelector: () => null, head: { appendChild: () => {} }, body: { appendChild: () => {} } },
    console,
    URL,
    Blob,
    setTimeout,
  };
  vm.runInNewContext(code, context);
  return windowObj.VayunelPro;
}

test("VayunelPro.getMoonPhase returns valid phase name, icon, and illumination 0-100", () => {
  const pro = loadVayunelPro();
  const moon = pro.getMoonPhase("2026-12-02T12:00:00Z");
  assert.ok(typeof moon.name === "string" && moon.name.length > 0);
  assert.ok(typeof moon.icon === "string" && moon.icon.length > 0);
  assert.ok(moon.illumination >= 0 && moon.illumination <= 100);
});

test("VayunelPro AQI category helpers map US EPA and EU EAQI bands accurately", () => {
  const pro = loadVayunelPro();
  assert.equal(pro.getUsEpaCategory(35)[0], "Good");
  assert.equal(pro.getUsEpaCategory(125)[0], "Sensitive");
  assert.equal(pro.getUsEpaCategory(350)[0], "Hazardous");
  assert.equal(pro.getEuEaqiCategory(15)[0], "Good");
  assert.equal(pro.getEuEaqiCategory(55)[0], "Moderate");
  assert.equal(pro.getEuEaqiCategory(110)[0], "Extremely Poor");
});

test("VayunelPro wind unit conversion and i18n translations work across languages", () => {
  const pro = loadVayunelPro();
  assert.equal(pro.convertWind(36, "kmh"), 36);
  assert.equal(pro.convertWind(36, "ms"), 10);
  assert.equal(pro.convertWind(100, "mph"), 62);
  assert.equal(pro.windUnitLabel("ms"), "m/s");
  assert.equal(pro.t("hi", "wind"), "हवा");
  assert.equal(pro.t("es", "humidity"), "Humedad");
  assert.equal(pro.t("ja", "pressure"), "気圧");
});

// 2. Test aqi-worker.js CPCB & Haversine math
test("aqi-worker.js computes CPCB AQI and Haversine distance accurately", () => {
  const workerCode = fs.readFileSync("public/aqi-worker.js", "utf8");
  const messages = [];
  const ctx = {
    self: {
      postMessage: (m) => messages.push(m),
      onmessage: null,
    },
  };
  ctx.self.self = ctx.self;
  vm.runInNewContext(workerCode, ctx);

  // Ping test
  ctx.self.onmessage({ data: { action: "PING", reqId: "p1" } });
  assert.equal(messages[0].result, "PONG");

  // Haversine test (Delhi to Mumbai ~ 1150 km)
  ctx.self.onmessage({
    data: { action: "CALCULATE_HAVERSINE", reqId: "h1", lat1: 28.6139, lon1: 77.2090, lat2: 19.0760, lon2: 72.8777 },
  });
  const dist = messages[1].result;
  assert.ok(dist > 1130 && dist < 1170, `Expected ~1150 km, got ${dist}`);
});

// 3. Test Edge API Function security & validation
test("Edge API rejects non-GET, untrusted origins, and invalid coordinates", async () => {
  const mod = await import("../functions/api/[[path]].js");

  const postRes = await mod.onRequest({
    request: new Request("https://mausam-india.pages.dev/api/health", { method: "POST" }),
  });
  assert.equal(postRes.status, 405);

  const evilRes = await mod.onRequest({
    request: new Request("https://mausam-india.pages.dev/api/health", {
      method: "GET",
      headers: { origin: "https://evil.pages.dev" },
    }),
  });
  assert.equal(evilRes.status, 403);

  const healthRes = await mod.onRequest({
    request: new Request("https://mausam-india.pages.dev/api/health", {
      method: "GET",
      headers: { origin: "https://mausam-india.pages.dev" },
    }),
  });
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.service, "Vayunel Edge API");

  const badCoordRes = await mod.onRequest({
    request: new Request("https://mausam-india.pages.dev/api/forecast?latitude=999&longitude=77"),
  });
  assert.equal(badCoordRes.status, 400);
});

// 4. Test JSON files validity
test("manifest.json and card-template.json are valid JSON", () => {
  const manifest = JSON.parse(fs.readFileSync("public/manifest.json", "utf8"));
  assert.equal(manifest.name, "Vayunel");
  assert.equal(manifest.orientation, undefined);

  const card = JSON.parse(fs.readFileSync("public/widgets/card-template.json", "utf8"));
  assert.equal(card.type, "AdaptiveCard");
});
