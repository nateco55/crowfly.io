(() => {
  const MAX_GUESSES = 5;
  const WIN_MILES = 30;
  const GUESS_SECONDS = 25;
  const HINT_PAUSE_MS = 5000;
  const METERS_PER_MILE = 1609.344;
  const DAILY_KEY = "crowflies.daily.v1";
  const UNLIMITED_QUEUE_KEY = "crowflies.unlimited.queue.v2";
  const STREAK_KEY = "crowflies.streak.v1";
  const STATS_KEY = "crowflies.stats.v1";
  const UNLIMITED_STATS_KEY = "crowflies.unlimited.stats.v1";
  const ACCOUNT_KEY = "crowflies.account.v1";
  const REF_VISITS_KEY = "crowflies.refvisits.v1";
  const COACH_KEY = "crowflies.coach.v1";
  const BETA_UNLIMITED = true;
  const UNLIMITED_FREE_UNTIL = "2026-12-31";
  const BETA_DAILY_REPLAY = false;
  const BETA_DAILY_TOWN_ID = "";
  const CONTACT_EMAIL = "theaddictsdeed@gmail.com";
  const STATES_URL =
    "https://cdn.jsdelivr.net/gh/python-visualization/folium@master/examples/data/us-states.json";

  const els = {
    landing: document.getElementById("landing"),
    landingActions: document.getElementById("landingActions"),
    letsFlyBtn: document.getElementById("letsFlyBtn"),
    landingDaily: document.getElementById("landingDailyBtn"),
    landingUnlimited: document.getElementById("landingUnlimitedBtn"),
    landingHow: document.getElementById("landingHowBtn"),
    landingAbout: document.getElementById("landingAboutBtn"),
    landingStreak: document.getElementById("landingStreak"),
    unlimitedPage: document.getElementById("unlimitedPage"),
    unlimitedCopy: document.getElementById("unlimitedCopy"),
    unlimitedAverage: document.getElementById("unlimitedAverage"),
    unlimitedShareBtn: document.getElementById("unlimitedShareBtn"),
    aboutPage: document.getElementById("aboutPage"),
    aboutContact: document.getElementById("aboutContact"),
    closeAboutBtn: document.getElementById("closeAboutBtn"),
    hintPage: document.getElementById("hintPage"),
    hintPageLabel: document.getElementById("hintPageLabel"),
    hintPageText: document.getElementById("hintPageText"),
    hintDistanceBlock: document.getElementById("hintDistanceBlock"),
    hintDistanceMiles: document.getElementById("hintDistanceMiles"),
    app: document.getElementById("app"),
    modeChip: document.getElementById("modeChip"),
    hintStack: document.getElementById("hintStack"),
    guessList: document.getElementById("guessList"),
    statusLine: document.getElementById("statusLine"),
    mapShell: document.getElementById("mapShell"),
    mapFadeMask: document.getElementById("mapFadeMask"),
    mapCoach: document.getElementById("mapCoach"),
    pinCallout: document.getElementById("pinCallout"),
    submitBtn: document.getElementById("submitBtn"),
    timerChip: document.getElementById("timerChip"),
    timerFill: document.getElementById("timerFill"),
    resultOverlay: document.getElementById("resultOverlay"),
    resultTitle: document.getElementById("resultTitle"),
    resultBody: document.getElementById("resultBody"),
    percentileLine: document.getElementById("percentileLine"),
    averageLine: document.getElementById("averageLine"),
    averageGuessBox: document.getElementById("averageGuessBox"),
    streakLine: document.getElementById("streakLine"),
    shareText: document.getElementById("shareText"),
    copyShare: document.getElementById("copyShareBtn"),
    shareLinkBtn: document.getElementById("shareLinkBtn"),
    restartBtn: document.getElementById("restartBtn"),
    dailyBtn: document.getElementById("dailyBtn"),
    headerQuitBtn: document.getElementById("headerQuitBtn"),
    howBtn: document.getElementById("howBtn"),
    howOverlay: document.getElementById("howOverlay"),
    closeHow: document.getElementById("closeHowBtn"),
    quoteStage: document.getElementById("quoteStage"),
    quoteText: document.getElementById("quoteText"),
    quoteFilm: document.getElementById("quoteFilm"),
    celebrate: document.getElementById("celebrate"),
    cityRevealStage: document.getElementById("cityRevealStage"),
    cityRevealBox: document.getElementById("cityRevealBox"),
    cityRevealName: document.getElementById("cityRevealName"),
    toast: document.getElementById("toast"),
  };

  const state = {
    mode: "daily",
    town: null,
    puzzleNumber: 1,
    hintScript: [],
    guesses: [],
    pendingLatLng: null,
    pendingMarker: null,
    answerMarker: null,
    answerDot: null,
    cityAreaLayer: null,
    cityRevealBox: null,
    revealLine: null,
    guessMarkers: [],
    timerId: null,
    timerEndsAt: 0,
    hintPauseId: null,
    landingIntroId: null,
    quoteTimer: null,
    active: false,
    finished: false,
    started: false,
  };

  const US_VIEW = L.latLngBounds([
    [24.2, -125.4],
    [49.6, -66.4],
  ]);

  const map = L.map("map", {
    center: [37.4, -95.9],
    zoom: 3,
    minZoom: 2,
    maxZoom: 11,
    zoomSnap: 1,
    zoomControl: true,
    attributionControl: true,
    preferCanvas: true,
  });

  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Tiles &copy; Esri",
      maxNativeZoom: 8,
      maxZoom: 11,
    }
  ).addTo(map);

  map.attributionControl.setPrefix("");

  const labelLayer = L.layerGroup().addTo(map);
  let labelRefreshTimer = null;
  map.createPane("cityBoxPane");
  map.getPane("cityBoxPane").style.zIndex = 690;
  map.createPane("pinPane");
  map.getPane("pinPane").style.zIndex = 1000;

  let homeZoom = 4;
  function mercatorY(lat) {
    const sin = Math.sin((lat * Math.PI) / 180);
    return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  }
  function resetMapView() {
    map.invalidateSize();
    const size = map.getSize();
    if (!size.x || !size.y) return;
    const pad = 38;
    const west = -124.85;
    const east = -66.9;
    const north = 49.4;
    const south = 24.45;
    const lngSpan = (east - west) / 360;
    const latSpan = Math.abs(mercatorY(north) - mercatorY(south));
    const zoomX = Math.log2((size.x - pad * 2) / (lngSpan * 256));
    const zoomY = Math.log2((size.y - pad * 2) / (latSpan * 256));
    const zoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), Math.min(zoomX, zoomY)));
    const snap = map.options.zoomSnap;
    map.options.zoomSnap = 0;
    map.setView([(north + south) / 2, (west + east) / 2], zoom, { animate: false });
    map.options.zoomSnap = snap;
    homeZoom = map.getZoom();
  }

  fetch(STATES_URL)
    .then((r) => r.json())
    .then((geo) => {
      L.geoJSON(geo, {
        style: {
          color: "rgba(20, 40, 30, 0.55)",
          weight: 1,
          fillColor: "rgba(180, 190, 140, 0.08)",
          fillOpacity: 0.25,
        },
        interactive: false,
      }).addTo(map);
    })
    .catch(() => {});

  function haversineMiles(a, b) {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 3958.7613;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function distanceToTown(latlng, town) {
    const centerDist = haversineMiles(
      { lat: latlng.lat, lng: latlng.lng },
      { lat: town.lat, lng: town.lng }
    );
    return Math.max(0, centerDist - (town.radiusMiles || 0));
  }

  function michiganDate(date = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Detroit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }

  function dayKey() {
    return michiganDate();
  }

  function puzzleNumberForDate(key = dayKey()) {
    const [y, m, d] = key.split("-").map(Number);
    const start = Date.UTC(2026, 11, 8);
    const now = Date.UTC(y, m - 1, d);
    return Math.floor((now - start) / 86400000) + 1;
  }

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seedFrom(text) {
    return [...String(text)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota */
    }
  }

  function buildHintScript(town) {
    return (town.hints || []).slice(0, MAX_GUESSES);
  }

  function pickDailyTown() {
    const key = dayKey();
    const towns = window.CROW_TOWNS || [];
    if (BETA_DAILY_TOWN_ID) {
      const forced = towns.find((t) => t.id === BETA_DAILY_TOWN_ID);
      if (forced) {
        return { town: forced, puzzleNumber: puzzleNumberForDate(key), seedKey: key };
      }
    }
    const scheduled = towns.find((t) => t.dailyDate === key);
    if (scheduled) {
      return { town: scheduled, puzzleNumber: puzzleNumberForDate(key), seedKey: key };
    }
    const pool = towns.filter((t) => !t.dailyDate);
    const rand = mulberry32(seedFrom(key) * 9973);
    const index = Math.floor(rand() * Math.max(pool.length, 1));
    return {
      town: pool[index] || towns[0],
      puzzleNumber: puzzleNumberForDate(key),
      seedKey: key,
    };
  }

  function shuffledIds() {
    const towns = window.CROW_TOWNS || [];
    const ids = towns.map((t) => t.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }

  function pickUnlimitedTown() {
    const towns = window.CROW_TOWNS || [];
    let queue = readJson(UNLIMITED_QUEUE_KEY, null);
    if (!queue || !Array.isArray(queue.ids) || queue.ids.length !== towns.length) {
      queue = { ids: shuffledIds(), cursor: 0 };
    }
    const id = queue.ids[queue.cursor % queue.ids.length];
    queue.cursor += 1;
    if (queue.cursor >= queue.ids.length) {
      queue = { ids: shuffledIds(), cursor: 0 };
    }
    writeJson(UNLIMITED_QUEUE_KEY, queue);
    const town = towns.find((t) => t.id === id) || towns[0];
    return {
      town,
      puzzleNumber: puzzleNumberForDate(),
      seedKey: `unlimited-${queue.cursor}-${town.id}-${Date.now()}`,
    };
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 1800);
  }

  const HOME_CITIES = [
    ["Seattle", "WA"],
    ["Great Falls", "MT"],
    ["Fargo", "ND"],
    ["Minneapolis", "MN"],
    ["Chicago", "IL"],
    ["New York", "NY"],
    ["Manchester", "NH"],
    ["Indianapolis", "IN"],
    ["Charlotte", "NC"],
    ["Jacksonville", "FL"],
    ["Nashville", "TN"],
    ["Dallas", "TX"],
    ["Houston", "TX"],
    ["Los Angeles", "CA"],
    ["San Jose", "CA"],
    ["Denver", "CO"],
    ["Salt Lake City", "UT"],
    ["Medford", "OR"],
    ["Portland", "OR"],
    ["Buffalo", "NY"],
    ["Cleveland", "OH"],
    ["Omaha", "NE"],
    ["Sioux Falls", "SD"],
    ["Rapid City", "SD"],
    ["Billings", "MT"],
    ["Boise", "ID"],
    ["Casper", "WY"],
    ["Las Vegas", "NV"],
    ["Mobile", "AL"],
    ["Jackson", "MS"],
    ["Wichita", "KS"],
    ["Atlanta", "GA"],
  ];
  const MID_CITIES = [
    ["Albuquerque", "NM"],
    ["Atlanta", "GA"],
    ["Bakersfield", "CA"],
    ["Bellingham", "WA"],
    ["Billings", "MT"],
    ["Bismarck", "ND"],
    ["Boise", "ID"],
    ["Brownsville", "TX"],
    ["Buffalo", "NY"],
    ["Cedar City", "UT"],
    ["Charlotte", "NC"],
    ["Chicago", "IL"],
    ["Columbus", "OH"],
    ["Corpus Christi", "TX"],
    ["Dallas", "TX"],
    ["Denver", "CO"],
    ["El Paso", "TX"],
    ["Eugene", "OR"],
    ["Fargo", "ND"],
    ["Grand Forks", "ND"],
    ["Houston", "TX"],
    ["Indianapolis", "IN"],
    ["Jackson", "MS"],
    ["Jacksonville", "FL"],
    ["Kalispell", "MT"],
    ["Laredo", "TX"],
    ["Las Vegas", "NV"],
    ["Los Angeles", "CA"],
    ["Lubbock", "TX"],
    ["Medford", "OR"],
    ["Miami", "FL"],
    ["Milwaukee", "WI"],
    ["Minneapolis", "MN"],
    ["Missoula", "MT"],
    ["Mobile", "AL"],
    ["Nashville", "TN"],
    ["New York", "NY"],
    ["Omaha", "NE"],
    ["Oklahoma City", "OK"],
    ["Philadelphia", "PA"],
    ["Portland", "OR"],
    ["Rapid City", "SD"],
    ["Sacramento", "CA"],
    ["Salt Lake City", "UT"],
    ["San Antonio", "TX"],
    ["San Diego", "CA"],
    ["San Jose", "CA"],
    ["Seattle", "WA"],
    ["Sioux Falls", "SD"],
    ["Tampa", "FL"],
    ["Virginia Beach", "VA"],
    ["Wichita", "KS"],
  ];
  const HOME_CITY_KEYS = new Set(HOME_CITIES.map(([name, stateCode]) => `${name}|${stateCode}`));
  const MID_CITY_KEYS = new Set(MID_CITIES.map(([name, stateCode]) => `${name}|${stateCode}`));
  const FAVORED_CITIES = new Set([...HOME_CITY_KEYS, ...MID_CITY_KEYS]);
  const OPENING_MUST_SHOW = new Set(["Salt Lake City|UT", "Medford|OR"]);
  const MOBILE_EARLY_SHOW = new Set(["Indianapolis|IN"]);

  function cityKey(city) {
    return `${city.name}|${city.state}`;
  }

  function displayCityName(city) {
    if (city.name === "New York" && city.state === "NY") return "New York City";
    return city.name;
  }

  function labelRank(city) {
    const pop = Math.max(0, city.pop || 0);
    return FAVORED_CITIES.has(cityKey(city)) ? pop * 1.35 : pop;
  }

  function labelFontPx(city, zoom) {
    const pop = Math.max(city.pop || 0, 8000);
    let px = 12 + Math.log10(pop / 10000) * 4.6;
    if (FAVORED_CITIES.has(cityKey(city))) px += 2.4;
    const depth = (zoom == null ? homeZoom : zoom) - homeZoom;
    if (depth < 0.45) {
      const key = cityKey(city);
      if (key === "Los Angeles|CA") px -= 3.2;
      if (key === "Las Vegas|NV") px = Math.min(px, 15.2);
      if (key === "Casper|WY") px = 11.2;
      if (key === "Salt Lake City|UT") px = Math.min(px, 14.2);
      if (key === "Medford|OR") px = Math.min(px, 13.4);
    }
    if (isMobileLayout() && cityKey(city) === "Indianapolis|IN" && depth < 2.4) {
      px = Math.min(px, 12.5);
    }
    const floor = cityKey(city) === "Casper|WY" && depth < 0.45 ? 11 : 13;
    const indyFloor = isMobileLayout() && cityKey(city) === "Indianapolis|IN" ? 11 : floor;
    return Math.max(indyFloor, Math.min(28, Math.round(px * 10) / 10));
  }

  function minPopForZoom(zoom) {
    const depth = zoom - homeZoom;
    if (depth < 0.45) return 180000;
    if (depth < 1.4) return 70000;
    if (depth < 2.4) return 25000;
    return 0;
  }

  function boxesOverlap(a, b) {
    return !(a.right + 2 < b.left || a.left > b.right + 2 || a.bottom + 2 < b.top || a.top > b.bottom + 2);
  }

  function pointInBox(point, box) {
    return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
  }

  function refreshLabels() {
    const size = map.getSize();
    if (!size.x || !size.y) return;
    let bounds;
    try {
      bounds = map.getBounds();
      if (!bounds || !bounds.isValid()) return;
      bounds = bounds.pad(0.08);
    } catch {
      return;
    }

    labelLayer.clearLayers();
    const labels = window.CROW_LABELS || [];
    const zoom = map.getZoom();
    const byKey = {};
    labels.forEach((city) => {
      if (!Number.isFinite(city.lat) || !Number.isFinite(city.lng)) return;
      byKey[cityKey(city)] = city;
    });

    const depth = zoom - homeZoom;
    const floor = minPopForZoom(zoom);
    const candidates = labels
      .filter((city) => {
        if (!Number.isFinite(city.lat) || !Number.isFinite(city.lng)) return false;
        if (!bounds.contains([city.lat, city.lng])) return false;
        if (
          state.finished &&
          state.town &&
          (city.name === state.town.name || displayCityName(city) === state.town.name) &&
          city.state === state.town.state
        ) {
          return false;
        }
        const key = cityKey(city);
        if (isMobileLayout() && depth >= 0.45 && MOBILE_EARLY_SHOW.has(key)) return true;
        if (depth < 0.45) return HOME_CITY_KEYS.has(key) || (city.pop || 0) >= 600000;
        if (depth < 1.4) return MID_CITY_KEYS.has(key) || HOME_CITY_KEYS.has(key) || (city.pop || 0) >= floor;
        return (city.pop || 0) >= floor || FAVORED_CITIES.has(key);
      })
      .sort((a, b) => {
        const aEarly = isMobileLayout() && depth >= 0.45 && MOBILE_EARLY_SHOW.has(cityKey(a)) ? 1 : 0;
        const bEarly = isMobileLayout() && depth >= 0.45 && MOBILE_EARLY_SHOW.has(cityKey(b)) ? 1 : 0;
        if (aEarly !== bEarly) return bEarly - aEarly;
        const aMust = OPENING_MUST_SHOW.has(cityKey(a)) ? 1 : 0;
        const bMust = OPENING_MUST_SHOW.has(cityKey(b)) ? 1 : 0;
        if (depth < 0.45 && aMust !== bMust) return bMust - aMust;
        const aHome = HOME_CITY_KEYS.has(cityKey(a)) ? 1 : 0;
        const bHome = HOME_CITY_KEYS.has(cityKey(b)) ? 1 : 0;
        if (depth < 0.45 && aHome !== bHome) return bHome - aHome;
        const aFav = FAVORED_CITIES.has(cityKey(a)) ? 1 : 0;
        const bFav = FAVORED_CITIES.has(cityKey(b)) ? 1 : 0;
        if (aFav !== bFav) return bFav - aFav;
        return labelRank(b) - labelRank(a);
      });

    const placed = [];
    candidates.forEach((city) => {
      const name = displayCityName(city);
      const fontPx = labelFontPx(city, zoom);
      const point = map.latLngToContainerPoint([city.lat, city.lng]);
      const width = Math.max(28, name.length * fontPx * 0.56 + 6);
      const height = fontPx + 3;
      const box = {
        left: point.x,
        right: point.x + width,
        top: point.y - height,
        bottom: point.y + 2,
      };
      const covered = placed.some(
        (other) => boxesOverlap(box, other) || pointInBox(point, other)
      );
      const forceMobileIndy =
        isMobileLayout() && depth >= 0.45 && MOBILE_EARLY_SHOW.has(cityKey(city));
      if (covered && !forceMobileIndy) return;
      placed.push(box);

      const iconW = width + 10;
      const iconH = height + 10;
      try {
        L.marker([city.lat, city.lng], {
          icon: L.divIcon({
            className: "",
            html: `<div class="city-mark"><span class="city-dot"></span><span class="city-label" style="font-size:${fontPx}px">${name}</span></div>`,
            iconSize: [iconW, iconH],
            iconAnchor: [4, iconH - 4],
          }),
          interactive: false,
          keyboard: false,
          zIndexOffset: Math.round(labelRank(city) / 1000),
        }).addTo(labelLayer);
      } catch {
        /* skip a bad marker rather than leaving a lone dot */
      }
    });
  }

  function refreshMap() {
    try {
      map.invalidateSize();
    } catch {
      return;
    }
    refreshLabels();
  }

  function scheduleLabelRefresh() {
    clearTimeout(labelRefreshTimer);
    labelRefreshTimer = setTimeout(refreshLabels, 40);
  }

  map.on("zoomend moveend", () => {
    scheduleLabelRefresh();
    if (els.cityRevealStage && !els.cityRevealStage.hidden) positionRevealStage();
  });
  map.on("zoomend", () => {
    if (!els.app.hidden) showCoach();
  });

  function clearPendingPin() {
    if (state.pendingMarker) {
      map.removeLayer(state.pendingMarker);
      state.pendingMarker = null;
    }
    state.pendingLatLng = null;
    els.submitBtn.disabled = true;
    els.pinCallout.hidden = true;
  }

  function clearRoundLayers() {
    clearPendingPin();
    state.guessMarkers.forEach((m) => map.removeLayer(m));
    state.guessMarkers = [];
    if (state.answerMarker) {
      map.removeLayer(state.answerMarker);
      state.answerMarker = null;
    }
    if (state.answerDot) {
      map.removeLayer(state.answerDot);
      state.answerDot = null;
    }
    if (state.cityAreaLayer) {
      map.removeLayer(state.cityAreaLayer);
      state.cityAreaLayer = null;
    }
    hideCityRevealBox();
    if (state.revealLine) {
      map.removeLayer(state.revealLine);
      state.revealLine = null;
    }
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function clearHintPause() {
    if (state.hintPauseId) {
      clearTimeout(state.hintPauseId);
      state.hintPauseId = null;
    }
  }

  function clearQuoteTimer() {
    if (state.quoteTimer) {
      clearTimeout(state.quoteTimer);
      state.quoteTimer = null;
    }
  }

  function updateTimerUi() {
    const remainingMs = Math.max(0, state.timerEndsAt - Date.now());
    const remaining = remainingMs / 1000;
    els.timerChip.textContent = `${Math.ceil(remaining)}`;
    els.timerFill.style.transform = `scaleX(${remaining / GUESS_SECONDS})`;
    els.timerChip.classList.toggle("danger", remaining <= 5);
  }

  function startTimer() {
    stopTimer();
    state.timerEndsAt = Date.now() + GUESS_SECONDS * 1000;
    updateTimerUi();
    state.timerId = setInterval(() => {
      updateTimerUi();
      if (Date.now() >= state.timerEndsAt) {
        stopTimer();
        onTimerExpired();
      }
    }, 100);
  }

  function currentHintIndex() {
    return Math.min(state.guesses.length, MAX_GUESSES - 1);
  }

  function hintTextAt(index) {
    return state.hintScript[index] || "";
  }

  function renderHintStack() {
    els.hintStack.innerHTML = "";
    const unlocked = state.finished
      ? Math.min(state.guesses.length, MAX_GUESSES)
      : Math.min(state.guesses.length + 1, MAX_GUESSES);
    for (let i = 0; i < unlocked; i += 1) {
      const chip = document.createElement("div");
      chip.className = "hint-chip";
      chip.innerHTML = `<div class="label">Hint #${i + 1}</div><div class="text"></div>`;
      chip.querySelector(".text").textContent = hintTextAt(i);
      els.hintStack.appendChild(chip);
    }
  }

  function renderGuesses() {
    els.guessList.innerHTML = "";
    state.guesses.forEach((g, i) => {
      const li = document.createElement("li");
      if (g.hit) li.classList.add("hit");
      const left = document.createElement("span");
      left.textContent = g.timeout ? `Guess ${i + 1}: timed out` : `Guess ${i + 1}`;
      const right = document.createElement("span");
      right.textContent = g.timeout ? "—" : `${g.miles} mi`;
      li.append(left, right);
      els.guessList.appendChild(li);
    });
  }

  function milesBucketEmoji(miles, hit) {
    if (hit) return "🟩";
    if (miles <= 75) return "🟨";
    if (miles <= 250) return "🟧";
    return "⬛";
  }

  function getAccount() {
    return readJson(ACCOUNT_KEY, { email: "", refCode: "", createdAt: "" });
  }

  function ensureRefCode() {
    const account = getAccount();
    if (!account.refCode) {
      account.refCode = Math.random().toString(36).slice(2, 8).toUpperCase();
      writeJson(ACCOUNT_KEY, account);
    }
    return account.refCode;
  }

  function publicSiteUrl() {
    const host = window.location.hostname;
    if (host === "crowfly.io" || host === "www.crowfly.io") return "https://crowfly.io/";
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return `${window.location.origin}/`;
    }
    return "https://crowfly.io/";
  }

  function shareUrl() {
    const code = ensureRefCode();
    const url = new URL(publicSiteUrl());
    url.searchParams.set("ref", code);
    return url.toString();
  }

  function buildShareText(won) {
    const grid = state.guesses
      .map((g) => milesBucketEmoji(g.miles ?? 9999, g.hit))
      .join("");
    const header = state.mode === "unlimited" ? "crowfly.io 🐦‍⬛ unlimited" : "crowfly.io 🐦‍⬛";
    const score = won ? `${state.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
    return `${header}\n\n${grid}\n\n${score}`;
  }

  function renderShareCard(won) {
    els.shareText.value = buildShareText(won);
  }

  function placeAnswerReveal() {
    if (!state.town) return;
    if (state.answerMarker) {
      map.removeLayer(state.answerMarker);
      state.answerMarker = null;
    }
    if (state.answerDot) {
      map.removeLayer(state.answerDot);
      state.answerDot = null;
    }
    state.answerDot = L.marker([state.town.lat, state.town.lng], {
      icon: L.divIcon({
        className: "",
        html: '<div class="city-mark"><span class="city-dot"></span></div>',
        iconSize: [8, 8],
        iconAnchor: [4, 4],
      }),
      interactive: false,
      keyboard: false,
    }).addTo(map);
  }

  function revealAnswer(won) {
    const color = won ? "#4acb23" : "#cb2323";
    const radiusMeters = Math.max(1, state.town.radiusMiles || 1) * METERS_PER_MILE;

    state.cityAreaLayer = L.circle([state.town.lat, state.town.lng], {
      radius: radiusMeters,
      color,
      weight: 3,
      fillColor: color,
      fillOpacity: 0.35,
    }).addTo(map);

    const lastPin = [...state.guesses].reverse().find((g) => !g.timeout && g.lat != null);
    if (lastPin) {
      state.revealLine = L.polyline(
        [
          [lastPin.lat, lastPin.lng],
          [state.town.lat, state.town.lng],
        ],
        {
          color,
          weight: 3,
          opacity: 0.9,
          dashArray: "8 10",
        }
      ).addTo(map);
    }

    map.flyTo([state.town.lat, state.town.lng], Math.min(map.getMaxZoom(), 9), { duration: 1.2 });
    map.once("moveend", () => {
      placeAnswerReveal();
      refreshLabels();
      if (els.cityRevealStage && !els.cityRevealStage.hidden) {
        positionRevealStage();
      }
    });
  }

  function hideCityRevealBox() {
    if (state.cityRevealBox) {
      map.removeLayer(state.cityRevealBox);
      state.cityRevealBox = null;
    }
    if (els.cityRevealStage) {
      els.cityRevealStage.hidden = true;
      els.cityRevealBox.classList.remove("show");
      els.cityRevealBox.classList.remove("miss");
    }
  }

  function positionRevealStage() {
    if (!state.town || !els.cityRevealStage || !els.cityRevealBox) return;
    const mapRect = map.getContainer().getBoundingClientRect();
    const point = map.latLngToContainerPoint([state.town.lat, state.town.lng]);
    const clearPx = revealClearancePx();
    const boxW = els.cityRevealBox.offsetWidth || 160;
    const boxH = els.cityRevealBox.offsetHeight || 42;
    const pad = 8;
    const miss = els.cityRevealBox.classList.contains("miss");
    const forceRight = miss || isMobileLayout();
    let left = mapRect.left + point.x + clearPx;
    if (!forceRight && left + boxW > mapRect.right - pad) {
      left = mapRect.left + point.x - clearPx - boxW;
    }
    if (forceRight) {
      left = mapRect.left + point.x + Math.max(22, clearPx);
    }
    left = Math.max(mapRect.left + pad, Math.min(left, mapRect.right - boxW - pad));
    let top = mapRect.top + point.y - boxH / 2;
    top = Math.max(mapRect.top + pad, Math.min(top, mapRect.bottom - boxH - pad));
    els.cityRevealStage.style.left = `${left}px`;
    els.cityRevealStage.style.top = `${top}px`;
  }

  function revealClearancePx() {
    const townPoint = map.latLngToContainerPoint([state.town.lat, state.town.lng]);
    const east = map.latLngToContainerPoint([
      state.town.lat,
      state.town.lng + 0.2,
    ]);
    const metersPerPx =
      (0.2 * 111320 * Math.cos((state.town.lat * Math.PI) / 180)) /
      Math.max(1, Math.abs(east.x - townPoint.x));
    const circlePx = ((state.town.radiusMiles || 1) * METERS_PER_MILE) / metersPerPx;
    let pinPx = 0;
    const lastPin = [...state.guesses].reverse().find((g) => !g.timeout && g.lat != null);
    if (lastPin) {
      const pinPoint = map.latLngToContainerPoint([lastPin.lat, lastPin.lng]);
      pinPx = Math.hypot(pinPoint.x - townPoint.x, pinPoint.y - townPoint.y);
    }
    return Math.max(36, circlePx + 18, pinPx + 28);
  }

  function showCityRevealBox(won) {
    hideCityRevealBox();
    if (!state.town) return;
    if (els.mapShell) {
      els.mapShell.scrollIntoView({ block: "center", inline: "nearest" });
    }
    placeAnswerReveal();
    els.cityRevealName.textContent = displayCityName(state.town);
    els.cityRevealBox.classList.toggle("miss", !won);
    positionRevealStage();
    els.cityRevealStage.hidden = false;
    positionRevealStage();
    requestAnimationFrame(() => {
      positionRevealStage();
      els.cityRevealBox.classList.add("show");
    });
  }

  function pickQuote(won) {
    const key = won ? String(state.guesses.length) : "miss";
    const bank = (window.CROW_QUOTES && window.CROW_QUOTES[key]) || [];
    if (!bank.length) return ["The crow flew on.", "crowfly.io", ""];
    const rand = mulberry32(seedFrom(`${dayKey()}-${state.town.id}-${key}-${state.guesses.length}`));
    return bank[Math.floor(rand() * bank.length)];
  }

  function quotedLine(line) {
    const trimmed = String(line || "").trim();
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) return trimmed;
    return `"${trimmed}"`;
  }

  function filmLine(film, year) {
    return year ? `${film} (${year})` : film;
  }

  function cityBurstOrigin() {
    if (els.cityRevealBox && !els.cityRevealStage.hidden) {
      const box = els.cityRevealBox.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }
    const point = map.latLngToContainerPoint([state.town.lat, state.town.lng]);
    const rect = map.getContainer().getBoundingClientRect();
    return {
      x: rect.left + point.x,
      y: rect.top + point.y,
    };
  }

  function celebrationPlan(won) {
    if (!won) return null;
    const n = state.guesses.length;
    if (n === 1) {
      return {
        count: 168,
        sparks: 72,
        shine: "gold",
        flash: true,
        colors: ["#fff7c2", "#ffe27a", "#ffd24a", "#f0b429", "#ffffff", "#ffef9a"],
        duration: 1500,
        spread: 310,
      };
    }
    if (n === 2) {
      return {
        count: 96,
        sparks: 40,
        shine: "silver",
        flash: true,
        colors: ["#ffffff", "#f4fbff", "#d7ecff", "#c5d8ea", "#eef6ff", "#b9d4ea"],
        duration: 1500,
        spread: 250,
      };
    }
    if (n === 3) return { count: 36, colors: ["#c9d0d6", "#aeb6be", "#dfe4e8"], duration: 1500, spread: 220 };
    if (n === 4) return { count: 22, colors: ["#8d8d8d", "#6f6f6f", "#b0b0b0"], duration: 1500, spread: 220 };
    return { count: 12, colors: ["#8a5a32", "#6b4423", "#a56b3c"], duration: 1500, spread: 220 };
  }

  function burstBits(origin, plan, spark) {
    const total = spark ? plan.sparks : plan.count;
    for (let i = 0; i < total; i += 1) {
      const bit = document.createElement("span");
      const angle = (Math.PI * 2 * i) / total + Math.random() * 0.45;
      const distance = (spark ? 40 : 70) + Math.random() * (plan.spread || 220);
      bit.className = spark ? `pixel-bit spark ${plan.shine || ""}`.trim() : `pixel-bit ${plan.shine || ""}`.trim();
      bit.style.left = `${origin.x}px`;
      bit.style.top = `${origin.y}px`;
      if (!spark && !plan.shine) bit.style.background = plan.colors[i % plan.colors.length];
      bit.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      bit.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
      bit.style.animationDuration = `${1.05 + Math.random() * 0.4}s`;
      bit.style.animationDelay = `${Math.random() * (spark ? 0.18 : 0.08)}s`;
      els.celebrate.appendChild(bit);
    }
  }

  function playCelebration(won) {
    const plan = celebrationPlan(won);
    els.celebrate.innerHTML = "";
    if (!plan) {
      els.celebrate.hidden = true;
      return;
    }
    const origin = cityBurstOrigin();
    els.celebrate.hidden = false;
    if (plan.flash) {
      const flash = document.createElement("div");
      flash.className = `celebrate-flash ${plan.shine || ""}`.trim();
      flash.style.setProperty("--ox", `${origin.x}px`);
      flash.style.setProperty("--oy", `${origin.y}px`);
      els.celebrate.appendChild(flash);
    }
    burstBits(origin, plan, false);
    if (plan.sparks) burstBits(origin, plan, true);
    setTimeout(() => {
      els.celebrate.hidden = true;
      els.celebrate.innerHTML = "";
    }, plan.duration);
  }

  function estimatedPercentile(won) {
    if (!won) return 12;
    const table = { 1: 94, 2: 81, 3: 64, 4: 41, 5: 23 };
    return table[state.guesses.length] || 23;
  }

  function loadStats() {
    return readJson(STATS_KEY, {
      dailyPlays: 0,
      guessTotal: 0,
      bestStreak: 0,
    });
  }

  function loadUnlimitedStats() {
    return readJson(UNLIMITED_STATS_KEY, {
      plays: 0,
      guessTotal: 0,
    });
  }

  function loadStreak() {
    return readJson(STREAK_KEY, { current: 0, lastDay: "" });
  }

  function yesterdayKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() - 1);
    return dt.toISOString().slice(0, 10);
  }

  function recordDailyFinish(won) {
    if (state.mode !== "daily") return;
    const today = dayKey();
    const streak = loadStreak();
    if (streak.lastDay === today) {
      refreshStreakUi();
      return;
    }
    streak.current = streak.lastDay === yesterdayKey(today) ? streak.current + 1 : 1;
    streak.lastDay = today;
    writeJson(STREAK_KEY, streak);

    const stats = loadStats();
    stats.dailyPlays += 1;
    stats.guessTotal += won ? state.guesses.length : MAX_GUESSES + 1;
    stats.bestStreak = Math.max(stats.bestStreak || 0, streak.current);
    writeJson(STATS_KEY, stats);
    refreshStreakUi();
  }

  function recordUnlimitedFinish(won) {
    if (state.mode !== "unlimited") return;
    const stats = loadUnlimitedStats();
    stats.plays += 1;
    stats.guessTotal += won ? state.guesses.length : MAX_GUESSES + 1;
    writeJson(UNLIMITED_STATS_KEY, stats);
    refreshUnlimitedAverage();
  }

  function averageGuesses() {
    const stats = loadStats();
    if (!stats.dailyPlays) return null;
    return stats.guessTotal / stats.dailyPlays;
  }

  function averageUnlimitedGuesses() {
    const stats = loadUnlimitedStats();
    if (!stats.plays) return null;
    return stats.guessTotal / stats.plays;
  }

  function formatAverage(avg) {
    return avg == null ? "—" : avg.toFixed(1);
  }

  function refreshUnlimitedAverage() {
    if (!els.unlimitedAverage) return;
    els.unlimitedAverage.textContent = `Your Average Flight: ${formatAverage(averageUnlimitedGuesses())} Guesses`;
  }

  function refreshStreakUi() {
    const streak = loadStreak();
    const avg = averageGuesses();
    const avgText = avg == null ? "no dailies yet" : `${avg.toFixed(1)} avg guesses`;
    els.landingStreak.textContent = `Streak ${streak.current} · Best ${loadStats().bestStreak || 0} · ${avgText}`;
    refreshUnlimitedAverage();
  }

  function showEndPanel(won) {
    const place = `${state.town.name}, ${state.town.state}`;
    els.resultTitle.textContent = won ? "The Crow has Landed" : "The Crow Flew";
    els.resultBody.textContent = won
      ? `You found ${place} in ${state.guesses.length} guess${state.guesses.length === 1 ? "" : "es"}.`
      : `It was ${place}. Scroll the map if you want, then keep flying.`;

    const avg = state.mode === "unlimited" ? averageUnlimitedGuesses() : averageGuesses();
    if (els.averageGuessBox) {
      els.averageGuessBox.textContent = formatAverage(avg);
    } else {
      els.averageLine.textContent = `Your Average Flight: ${formatAverage(avg)} Guesses`;
    }

    const streak = loadStreak();
    els.streakLine.textContent = `Daily streak: ${streak.current}`;

    if (state.mode === "daily") {
      els.percentileLine.hidden = false;
      els.percentileLine.textContent = `Estimated: you flew better than ${estimatedPercentile(won)}% of people who played today.`;
    } else {
      els.percentileLine.hidden = true;
    }

    renderShareCard(won);
    els.restartBtn.hidden = false;
    els.restartBtn.textContent = state.mode === "daily" ? "Unlimited" : "Fly again";
    if (els.dailyBtn) els.dailyBtn.hidden = state.mode !== "unlimited" && !BETA_DAILY_REPLAY;
    els.resultOverlay.hidden = false;
    els.app.classList.add("results-open");
    els.resultOverlay.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function showQuoteBox(won) {
    const [line, film, year] = pickQuote(won);
    els.quoteText.textContent = quotedLine(line);
    els.quoteFilm.textContent = filmLine(film, year);
    els.quoteStage.classList.remove("blown");
    els.quoteStage.hidden = false;
    els.resultOverlay.hidden = true;
    clearQuoteTimer();
    state.quoteTimer = setTimeout(() => {
      els.quoteStage.hidden = true;
      els.quoteStage.classList.remove("blown");
      showEndPanel(won);
    }, 3400);
  }

  function playQuoteThenScore(won) {
    els.resultOverlay.hidden = true;
    els.quoteStage.hidden = true;
    clearQuoteTimer();
    refreshMap();
    state.quoteTimer = setTimeout(() => {
      refreshMap();
      showCityRevealBox(won);
      state.quoteTimer = setTimeout(() => {
        if (won) playCelebration(won);
        state.quoteTimer = setTimeout(() => {
          hideCityRevealBox();
          showQuoteBox(won);
        }, 1500);
      }, 1600);
    }, 1300);
  }

  function restartGame() {
    stopTimer();
    clearHintPause();
    clearQuoteTimer();
    clearPendingPin();
    els.resultOverlay.hidden = true;
    els.app.classList.remove("results-open");
    els.hintPage.hidden = true;
    els.howOverlay.hidden = true;
    els.quoteStage.hidden = true;
    els.celebrate.hidden = true;
    hideCityRevealBox();
    enterGame("unlimited");
    showToast("Restarted — Unlimited");
  }

  function saveDailyProgress(won = null) {
    if (state.mode !== "daily" || !state.town) return;
    const payload = {
      day: dayKey(),
      townId: state.town.id,
      guesses: state.guesses,
      hintScript: state.hintScript,
      finished: state.finished,
      won: state.finished ? !!won || !!state.guesses.some((g) => g.hit) : null,
    };
    if (state.finished && won != null) payload.won = !!won;
    writeJson(DAILY_KEY, payload);
  }

  function finishRound(won) {
    state.active = false;
    state.finished = true;
    stopTimer();
    clearHintPause();
    clearPendingPin();
    els.hintPage.hidden = true;
    els.app.hidden = false;
    try {
      revealAnswer(won);
    } catch {
      /* score flow should still continue */
    }
    renderHintStack();
    renderGuesses();
    saveDailyProgress(won);
    recordDailyFinish(won);
    recordUnlimitedFinish(won);
    hideCoach();

    const place = `${state.town.name}, ${state.town.state}`;
    els.statusLine.textContent = won
      ? `Within ${WIN_MILES} miles of ${place}.`
      : `Round over — answer was ${place}.`;
    playQuoteThenScore(won);
    setTimeout(refreshMap, 60);
    setTimeout(refreshMap, 280);
  }

  function addGuessVisual(latlng, miles) {
    const label = miles == null ? "—" : `${miles} mi`;
    const icon = L.divIcon({
      className: "",
      html: `<div class="pin-with-label"><div class="pin-marker"></div><div class="pin-miles">${label}</div></div>`,
      iconSize: [72, 44],
      iconAnchor: [36, 22],
    });
    const marker = L.marker(latlng, { icon, pane: "pinPane", zIndexOffset: 2000 }).addTo(map);
    state.guessMarkers.push(marker);
  }

  function showHintInterstitial(thenContinue) {
    const idx = currentHintIndex();
    els.hintPageLabel.textContent = `Hint #${idx + 1}`;
    els.hintPageText.textContent = hintTextAt(idx);

    const last = state.guesses[state.guesses.length - 1];
    if (last && !last.timeout && last.miles != null) {
      els.hintDistanceBlock.hidden = false;
      els.hintDistanceMiles.textContent = String(last.miles);
    } else if (last && last.timeout) {
      els.hintDistanceBlock.hidden = false;
      els.hintDistanceMiles.textContent = "—";
    } else {
      els.hintDistanceBlock.hidden = true;
    }

    els.app.hidden = true;
    els.hintPage.hidden = false;
    clearHintPause();
    state.hintPauseId = setTimeout(() => {
      els.hintPage.hidden = true;
      els.app.hidden = false;
      thenContinue();
    }, HINT_PAUSE_MS);
  }

  function playMapFadeIn() {
    els.mapFadeMask.classList.remove("hide");
    els.mapFadeMask.classList.add("show");
    setTimeout(() => {
      els.mapFadeMask.classList.add("hide");
      els.mapFadeMask.classList.remove("show");
    }, 450);
  }

  function coachDone() {
    return Boolean(readJson(COACH_KEY, { done: false }).done);
  }

  function hideCoach() {
    if (els.mapCoach) els.mapCoach.hidden = true;
  }

  function showCoach() {
    if (!els.mapCoach || coachDone() || state.finished) {
      hideCoach();
      return;
    }
    els.mapCoach.hidden = false;
    els.mapCoach.textContent =
      map.getZoom() > homeZoom + 0.1
        ? "Pick a city! You have 5 guesses."
        : "Zoom in to identify cities";
  }

  function markCoachDone() {
    writeJson(COACH_KEY, { done: true });
    hideCoach();
  }

  function beginLiveGuess() {
    state.active = true;
    renderHintStack();
    renderGuesses();
    els.statusLine.textContent = "Drop a pin, then press DROP.";
    playMapFadeIn();
    startTimer();
    resetMapView();
    refreshLabels();
    showCoach();
    requestAnimationFrame(() => {
      resetMapView();
      refreshLabels();
      showCoach();
    });
    setTimeout(() => {
      resetMapView();
      refreshLabels();
      showCoach();
    }, 80);
  }

  function submitGuess(latlng, timeout = false) {
    if (!state.active || state.finished) return;

    if (timeout && !latlng) {
      markCoachDone();
      state.guesses.push({ timeout: true, hit: false, miles: null });
      renderGuesses();
      clearPendingPin();
      saveDailyProgress();
      if (state.guesses.length >= MAX_GUESSES) {
        finishRound(false);
        return;
      }
      state.active = false;
      stopTimer();
      showHintInterstitial(() => beginLiveGuess());
      return;
    }

    const borderMiles = distanceToTown(latlng, state.town);
    const rounded = Math.round(borderMiles);
    const hit = borderMiles <= WIN_MILES;
    state.guesses.push({
      lat: latlng.lat,
      lng: latlng.lng,
      miles: rounded,
      hit,
      timeout: false,
    });
    addGuessVisual(latlng, rounded);
    clearPendingPin();
    renderGuesses();
    saveDailyProgress();
    markCoachDone();

    if (hit) {
      finishRound(true);
      return;
    }

    if (state.guesses.length >= MAX_GUESSES) {
      finishRound(false);
      return;
    }

    state.active = false;
    stopTimer();
    showHintInterstitial(() => beginLiveGuess());
  }

  function onTimerExpired() {
    if (!state.active || state.finished) return;
    if (state.pendingLatLng) {
      submitGuess(state.pendingLatLng, false);
    } else {
      submitGuess(null, true);
    }
  }

  function placePin(latlng) {
    if (!state.active || state.finished) return;
    if (state.pendingMarker) map.removeLayer(state.pendingMarker);
    const icon = L.divIcon({
      className: "",
      html: '<div class="pin-with-label"><div class="pin-marker"></div></div>',
      iconSize: [72, 44],
      iconAnchor: [36, 22],
    });
    state.pendingLatLng = latlng;
    state.pendingMarker = L.marker(latlng, {
      icon,
      draggable: true,
      pane: "pinPane",
      zIndexOffset: 3000,
    }).addTo(map);
    state.pendingMarker.on("dragend", (e) => {
      state.pendingLatLng = e.target.getLatLng();
    });
    els.submitBtn.disabled = false;
    els.pinCallout.hidden = false;
    els.pinCallout.textContent = "Pin ready — hit DROP";
  }

  function restoreGuessMarkers() {
    state.guesses.forEach((g) => {
      if (!g.timeout && g.lat != null && g.lng != null) {
        addGuessVisual({ lat: g.lat, lng: g.lng }, g.miles);
      }
    });
  }

  function hidePages() {
    els.landing.hidden = true;
    els.unlimitedPage.hidden = true;
    els.aboutPage.hidden = true;
    els.hintPage.hidden = true;
    els.app.hidden = true;
    els.resultOverlay.hidden = true;
    els.app.classList.remove("results-open");
    els.howOverlay.hidden = true;
    els.quoteStage.hidden = true;
  }

  function enterGame(mode) {
    state.mode = mode;
    state.finished = false;
    state.active = false;
    state.guesses = [];
    clearRoundLayers();
    stopTimer();
    clearHintPause();
    clearQuoteTimer();

    const picked = mode === "daily" ? pickDailyTown() : pickUnlimitedTown();
    state.town = picked.town;
    state.puzzleNumber = picked.puzzleNumber;
    state.hintScript = buildHintScript(picked.town);

    els.modeChip.textContent = mode === "daily" ? "Daily" : "Unlimited";
    els.resultOverlay.hidden = true;
    els.app.classList.remove("results-open");
    els.guessList.innerHTML = "";
    els.statusLine.textContent = "Drop a pin, then press DROP.";
    hidePages();

    if (mode === "daily") saveDailyProgress();
    showHintInterstitial(() => beginLiveGuess());
  }

  function resumeDaily(saved) {
    state.mode = "daily";
    state.town =
      window.CROW_TOWNS.find((t) => t.id === saved.townId) || pickDailyTown().town;
    state.puzzleNumber = puzzleNumberForDate();
    state.guesses = saved.guesses || [];
    state.hintScript = saved.hintScript || buildHintScript(state.town);
    state.finished = !!saved.finished;
    state.active = false;

    clearRoundLayers();
    stopTimer();
    clearHintPause();
    clearQuoteTimer();
    els.modeChip.textContent = "Daily";
    hidePages();
    els.app.hidden = false;
    resetMapView();
    restoreGuessMarkers();
    renderHintStack();
    renderGuesses();

    if (state.finished) {
      try {
        revealAnswer(!!saved.won);
      } catch {
        /* keep the score panel even if the map reveal fails */
      }
      showEndPanel(!!saved.won);
      setTimeout(refreshMap, 60);
      setTimeout(refreshMap, 280);
      return;
    }

    els.statusLine.textContent = "Drop a pin, then press DROP.";
    showHintInterstitial(() => beginLiveGuess());
  }

  function goHome() {
    if (state.mode === "daily" && state.town) {
      saveDailyProgress(state.finished ? state.guesses.some((g) => g.hit) : null);
    }

    stopTimer();
    clearHintPause();
    clearQuoteTimer();
    clearPendingPin();
    state.active = false;

    hideCoach();
    hidePages();
    els.landing.hidden = false;
    els.landing.classList.remove("fade-out");
    els.landing.style.opacity = "";
    els.landing.style.visibility = "";
    els.landingActions.classList.remove("flying-off");
    playMobileLandingIntro();
    refreshStreakUi();
  }

  function isMobileLayout() {
    return window.matchMedia("(max-width: 760px)").matches;
  }

  function playMobileLandingIntro() {
    if (!els.landing) return;
    if (state.landingIntroId) {
      clearTimeout(state.landingIntroId);
      state.landingIntroId = null;
    }
    els.landing.classList.remove("mobile-revealed");
    if (!isMobileLayout()) {
      els.landing.classList.remove("mobile-intro");
      return;
    }
    els.landing.classList.add("mobile-intro");
    state.landingIntroId = setTimeout(() => {
      els.landing.classList.add("mobile-revealed");
      state.landingIntroId = null;
    }, 1500);
  }

  function unlimitedIsFree() {
    return BETA_UNLIMITED || dayKey() <= UNLIMITED_FREE_UNTIL;
  }

  function referralCount() {
    const visits = readJson(REF_VISITS_KEY, {});
    const code = getAccount().refCode;
    return code && visits[code] ? visits[code].length : 0;
  }

  function canPlayUnlimited() {
    if (unlimitedIsFree()) return true;
    const account = getAccount();
    return Boolean(account.email) && referralCount() >= 3;
  }

  function refreshUnlimitedPage() {
    els.unlimitedCopy.textContent = BETA_UNLIMITED
      ? "Unlimited is open. Play as many towns as you want."
      : "Send this to three friends with your link, and you will get unlimited!";
    refreshUnlimitedAverage();
  }

  async function shareCustomLink() {
    const url = shareUrl();
    const payload = {
      title: "crowfly.io",
      text: "Play crowfly.io with me.",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied");
    } catch {
      showToast(url);
    }
  }

  function openUnlimitedPage() {
    hidePages();
    els.unlimitedPage.hidden = false;
    refreshUnlimitedPage();
  }

  function openAboutPage() {
    hidePages();
    els.aboutPage.hidden = false;
    if (CONTACT_EMAIL) {
      els.aboutContact.hidden = false;
      els.aboutContact.innerHTML = `Questions, clue fixes, or just a hello: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;
    } else {
      els.aboutContact.hidden = false;
      els.aboutContact.textContent =
        "This is a beta. If something breaks or a clue looks wrong, tell the person who sent you the link.";
    }
  }

  function startDailyGame() {
    const saved = maybeResumeDaily();
    flyAwayChrome(() => {
      if (saved) resumeDaily(saved);
      else enterGame("daily");
    });
  }

  function startFromLanding(mode) {
    if (mode === "daily") {
      startDailyGame();
      return;
    }
    if (mode === "unlimited" && !canPlayUnlimited()) {
      flyAwayChrome(() => openUnlimitedPage());
      return;
    }
    flyAwayChrome(() => enterGame(mode));
  }

  function startFreshDaily() {
    startDailyGame();
  }

  function flyAwayChrome(done) {
    if (state.started && els.landing.hidden) {
      done();
      return;
    }
    if (state.started) {
      els.landing.hidden = true;
      done();
      return;
    }
    state.started = true;
    els.landingActions.classList.add("flying-off");
    els.landing.classList.add("fade-out");
    setTimeout(() => {
      els.landing.hidden = true;
      done();
    }, 750);
  }

  function maybeResumeDaily() {
    if (BETA_DAILY_REPLAY) return false;
    const saved = readJson(DAILY_KEY, null);
    if (!saved || saved.day !== dayKey()) return false;
    const today = pickDailyTown().town;
    if (today && saved.townId && saved.townId !== today.id) return false;
    return saved;
  }

  function captureReferral() {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get("ref") || "").trim().toUpperCase();
    if (!ref) return;
    const visits = readJson(REF_VISITS_KEY, {});
    const list = visits[ref] || [];
    const stamp = `${dayKey()}-${navigator.userAgent.slice(0, 24)}`;
    if (!list.includes(stamp)) list.push(stamp);
    visits[ref] = list.slice(-20);
    writeJson(REF_VISITS_KEY, visits);
  }

  els.mapShell.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest(".map-shell")) e.preventDefault();
  });

  map.on("click", (e) => placePin(e.latlng));

  els.submitBtn.addEventListener("click", () => {
    if (state.pendingLatLng) submitGuess(state.pendingLatLng);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== "NumpadEnter") return;
    if (e.repeat) return;
    const target = e.target;
    if (target && (target.closest("textarea, input, select") || target.isContentEditable)) return;
    if (!state.active || state.finished || !state.pendingLatLng) return;
    if (els.app.hidden || !els.howOverlay.hidden) return;
    e.preventDefault();
    submitGuess(state.pendingLatLng);
  });

  els.letsFlyBtn.addEventListener("click", () => startFreshDaily());
  els.landingDaily.addEventListener("click", () => startFromLanding("daily"));
  els.landingUnlimited.addEventListener("click", () => startFromLanding("unlimited"));
  els.landingHow.addEventListener("click", () => {
    els.howOverlay.hidden = false;
  });
  els.landingAbout.addEventListener("click", () => {
    flyAwayChrome(() => openAboutPage());
  });
  els.closeAboutBtn.addEventListener("click", () => goHome());
  if (els.unlimitedShareBtn) {
    els.unlimitedShareBtn.addEventListener("click", () => {
      shareCustomLink();
    });
  }
  els.howBtn.addEventListener("click", () => {
    els.howOverlay.hidden = false;
  });
  els.closeHow.addEventListener("click", () => {
    els.howOverlay.hidden = true;
  });

  document.querySelectorAll("[data-home]").forEach((btn) => {
    btn.addEventListener("click", () => goHome());
  });

  els.copyShare.addEventListener("click", async () => {
    const text = els.shareText.value;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Score copied");
    } catch {
      els.shareText.select();
      document.execCommand("copy");
      showToast("Score copied");
    }
  });

  els.shareLinkBtn.addEventListener("click", () => {
    shareCustomLink();
  });

  els.restartBtn.addEventListener("click", () => {
    if (state.mode === "daily") {
      enterGame("unlimited");
      return;
    }
    restartGame();
  });
  if (els.dailyBtn) {
    els.dailyBtn.addEventListener("click", () => {
      stopTimer();
      clearHintPause();
      clearQuoteTimer();
      clearPendingPin();
      els.resultOverlay.hidden = true;
      els.app.classList.remove("results-open");
      els.hintPage.hidden = true;
      els.howOverlay.hidden = true;
      els.quoteStage.hidden = true;
      els.celebrate.hidden = true;
      hideCityRevealBox();
      const saved = maybeResumeDaily();
      if (saved) resumeDaily(saved);
      else enterGame("daily");
    });
  }
  els.headerQuitBtn.addEventListener("click", () => goHome());

  window.addEventListener("resize", () => {
    refreshMap();
  });

  captureReferral();
  refreshStreakUi();
  playMobileLandingIntro();
  setTimeout(refreshLabels, 200);

  window.CrowGame = {
    placeAt(lat, lng) {
      placePin(L.latLng(lat, lng));
    },
    lock() {
      if (state.pendingLatLng) submitGuess(state.pendingLatLng);
    },
    getState() {
      return {
        mode: state.mode,
        town: state.town && `${state.town.name}, ${state.town.state}`,
        guesses: state.guesses,
        finished: state.finished,
        active: state.active,
        hints: state.hintScript,
        day: dayKey(),
        zoom: map.getZoom(),
        center: map.getCenter(),
        size: map.getSize(),
      };
    },
    setView(lat, lng, zoom) {
      map.setView([lat, lng], zoom);
      refreshMap();
    },
    visibleLabels() {
      return [...document.querySelectorAll(".city-label")].map((n) => n.textContent);
    },
  };
})();
