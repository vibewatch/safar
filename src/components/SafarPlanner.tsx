"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CARTO_API_KEY, FARE_API, SITE_URL, withBasePath } from "@/lib/config";
import { PreferenceControls, usePreferences } from "@/components/Preferences";
import {
  MONTH_NAMES_ZH,
  destinationDescription,
  destinationItems,
  destinationName,
  durationLabel,
  flagText,
  localizeMoneyText,
  originName,
  stateName,
  transportName,
  vibeName,
  weatherLabel,
} from "@/lib/i18n";
import {
  DESTINATIONS,
  GroupType,
  IATA,
  MONTHS,
  ORIGINS,
  ScopeType,
  SHORT_MONTHS,
  SortType,
  StayTier,
  TransportFilter,
  TransportModeId,
  VIBES,
  WeatherFilter,
} from "@/lib/data";
import {
  agoLabel,
  bearing,
  budgetPP,
  buildHash,
  computeResults,
  createDefaults,
  evaluate,
  EvaluatedTrip,
  extrasLinks,
  fareKey,
  fareMonth,
  fmt as formatInrMoney,
  fmtK as formatInrCompactMoney,
  fromSlider,
  greatCircle,
  hav,
  itinerary,
  LiveFareData,
  LiveFareEntry,
  liveLinks,
  PlannerState,
  planText,
  readHash,
  stayLinks,
  toSlider,
  waUrl,
} from "@/lib/engine";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const BUDGET_PRESETS = [5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
const HERO_BUDGET_OPTIONS = [5000, 10000, 15000, 25000, 50000, 100000, 200000, 500000, 1000000].map(
  (value): [number, string] => [value, ""]
);
const HERO_DAY_OPTIONS = [2, 3, 4, 5, 7, 10];

function tileUrls(theme: "light" | "dark"): string[] {
  const set = theme === "light" ? "light_all" : "dark_all";
  const query = CARTO_API_KEY ? `?api_key=${encodeURIComponent(CARTO_API_KEY)}` : "";
  return ["a", "b", "c", "d"].map(
    (s) => `https://${s}.basemaps.cartocdn.com/${set}/{z}/{x}/{y}@2x.png${query}`
  );
}

function skySpec(theme: "light" | "dark"): maplibregl.SkySpecification {
  return theme === "light"
    ? {
        "sky-color": "#dbeafe",
        "horizon-color": "#ffffff",
        "fog-color": "#eef2ff",
        "sky-horizon-blend": 0.6,
        "horizon-fog-blend": 0.6,
        "fog-ground-blend": 0.3,
        "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.85, 6, 0],
      }
    : {
        "sky-color": "#05070c",
        "horizon-color": "#1a2438",
        "fog-color": "#07090e",
        "sky-horizon-blend": 0.5,
        "horizon-fog-blend": 0.8,
        "fog-ground-blend": 0.5,
        "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 6, 0],
      };
}

function WhatsAppIcon() {
  return (
    <svg className="wa-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.2c-.2.6-1.3 1.2-1.8 1.3-.5.1-1.1.1-1.8-.1a16 16 0 0 1-6.2-4.2c-1.4-1.8-1.9-3.2-1.9-4.3 0-1.1.6-1.7.8-1.9.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.4.2.5.7 1.8.8 1.9.1.2.1.3 0 .5-.1.2-.2.3-.3.5l-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.7.8 2 1 .3.1.5.2.6.4.1.1.1.8-.1 1.4z" />
    </svg>
  );
}

export function SafarPlanner() {
  const { language, currency, t } = usePreferences();
  const fmt = useCallback(
    (value: number) => formatInrMoney(value, currency, language),
    [currency, language]
  );
  const fmtK = useCallback(
    (value: number) => formatInrCompactMoney(value, currency, language),
    [currency, language]
  );
  const defaultsRef = useRef<PlannerState>(createDefaults());
  const [baseDate, setBaseDate] = useState<Date>(() => new Date());
  const [state, setState] = useState<PlannerState>(() => createDefaults());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modeOverride, setModeOverride] = useState<Record<string, TransportModeId>>({});
  const [intro, setIntro] = useState<boolean>(true);
  const [heroLeaving, setHeroLeaving] = useState<boolean>(false);
  const [heroHidden, setHeroHidden] = useState<boolean>(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileTab, setMobileTab] = useState<"map" | "filters" | "trips">("trips");
  const [sheetMin, setSheetMin] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Live flight fares state
  const [liveFares, setLiveFares] = useState<Record<string, LiveFareEntry>>({});
  const [cacheReady, setCacheReady] = useState<boolean>(false);
  const liveFaresRef = useRef<Record<string, LiveFareEntry>>({});
  const staticCacheRef = useRef<Record<string, LiveFareData>>({});

  // PWA install UI state
  const deferredInstallRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [inApk, setInApk] = useState<boolean>(false);
  const [showInstallHero, setShowInstallHero] = useState<boolean>(false);
  const [showInstallChip, setShowInstallChip] = useState<boolean>(false);
  const [showIosSheet, setShowIosSheet] = useState<boolean>(false);

  // Map refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapReadyRef = useRef<boolean>(false);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const resultsRef = useRef<EvaluatedTrip[]>([]);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const planeMarkerRef = useRef<maplibregl.Marker | null>(null);
  const planeRafRef = useRef<number>(0);
  const spinningRef = useRef<boolean>(false);
  const introRef = useRef<boolean>(true);
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heroTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const homeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);

  // Keep body overflow locked while planner is mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Toast helper
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  // Initialize theme, device flags, and URL hash on mount
  useEffect(() => {
    const ua = navigator.userAgent || "";
    const iosDetected =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const androidDetected = /android/i.test(navigator.userAgent);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const inApkDetected =
      standalone ||
      /[?&]source=(android|homescreen)/i.test(window.location.search);
    const mobile = window.matchMedia("(max-width: 860px)").matches;
    const isDismissed = () => {
      try {
        return (
          localStorage.getItem("safar-a2hs-dismissed") === "1" ||
          localStorage.getItem("safar-install-dismissed") === "1"
        );
      } catch {
        return false;
      }
    };
    const win = window as Window & {
      __safarDeferredPrompt?: BeforeInstallPromptEvent | null;
    };
    let androidChipTimer: ReturnType<typeof setTimeout> | null = null;
    if (androidDetected && !inApkDetected && mobile) {
      androidChipTimer = setTimeout(() => {
        if (!isDismissed()) setShowInstallChip(true);
      }, 6000);
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setBaseDate(new Date());
      try {
        const saved = localStorage.getItem("safar-theme");
        const initialTheme = saved === "dark" ? "dark" : "light";
        setTheme(initialTheme);
        if (initialTheme === "light") {
          document.documentElement.setAttribute("data-theme", "light");
        } else {
          document.documentElement.removeAttribute("data-theme");
        }
      } catch {
        setTheme("light");
      }

      if (iosDetected) setIsIOS(true);
      if (inApkDetected) setInApk(true);
      if (win.__safarDeferredPrompt) {
        deferredInstallRef.current = win.__safarDeferredPrompt;
      }
      if (!standalone && mobile && (iosDetected || deferredInstallRef.current)) {
        setShowInstallHero(true);
        if (!isDismissed()) setShowInstallChip(true);
      }

      // Parse initial URL hash (#trip=goa or #from=delhi&budget=10000&days=4)
      const parsed = readHash(window.location.hash, defaultsRef.current);
      if (parsed) {
        let nextPatch = { ...parsed.patch };
        if (parsed.trip && !parsed.patch.scope) {
          const target = DESTINATIONS.find((d) => d.id === parsed.trip);
          if (target?.intl) nextPatch = { ...nextPatch, scope: "all" };
        }
        setState((prev) => ({ ...prev, ...nextPatch }));
        if (parsed.trip) setSelectedId(parsed.trip);
        setIntro(false);
        setHeroHidden(true);
      }
    });

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const bip = e as BeforeInstallPromptEvent;
      win.__safarDeferredPrompt = bip;
      deferredInstallRef.current = bip;
      if (!standalone && mobile) {
        setShowInstallHero(true);
        if (!isDismissed()) setShowInstallChip(true);
      }
    };
    const onInstalled = () => {
      win.__safarDeferredPrompt = null;
      deferredInstallRef.current = null;
      setShowInstallChip(false);
      setShowInstallHero(false);
      showToast(document.documentElement.dataset.language === "zh-CN" ? "Safar 已添加到主屏幕 🎉" : "Safar added to your home screen 🎉");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    const onHashChange = (e: HashChangeEvent) => {
      let rawHash = window.location.hash;
      if (e?.newURL) {
        try {
          rawHash = new URL(e.newURL).hash;
        } catch {}
      }
      if (window.location.hash !== rawHash) {
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname + window.location.search + rawHash
        );
      }
      const nextParsed = readHash(rawHash, defaultsRef.current);
      if (nextParsed) {
        let nextPatch = { ...nextParsed.patch };
        if (nextParsed.trip && !nextParsed.patch.scope) {
          const target = DESTINATIONS.find((d) => d.id === nextParsed.trip);
          if (target?.intl) nextPatch = { ...nextPatch, scope: "all" };
        }
        setModeOverride({});
        setState({ ...defaultsRef.current, ...nextPatch });
        setSelectedId(nextParsed.trip ?? null);
        setIntro(false);
        setHeroHidden(true);
      } else if (!introRef.current) {
        setModeOverride({});
        setState({ ...defaultsRef.current });
        setSelectedId(null);
      }
    };
    window.addEventListener("hashchange", onHashChange);

    return () => {
      cancelled = true;
      if (androidChipTimer) clearTimeout(androidChipTimer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [showToast]);

  // Load build-time fares-cache.json once so static deployments have real flight prices even without CORS
  useEffect(() => {
    let cancelled = false;
    fetch(withBasePath("/fares-cache.json"))
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.fares) return;
        staticCacheRef.current = payload.fares;
        // Trigger re-evaluation for any routes currently waiting or missing
        setLiveFares((prev) => {
          const updated = { ...prev };
          let changed = false;
          for (const [k, fareData] of Object.entries(
            payload.fares as Record<string, LiveFareData>
          )) {
            if (!updated[k] || updated[k].status === "none" || updated[k].status === "error") {
              updated[k] = fareData?.found
                ? { status: "ok", data: fareData }
                : { status: "none" };
              changed = true;
            }
          }
          if (changed) {
            liveFaresRef.current = updated;
            return updated;
          }
          return prev;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCacheReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync URL hash when planner is active (past intro)
  useEffect(() => {
    if (intro) return;
    const hash = buildHash(state, defaultsRef.current, selectedId);
    if (window.location.hash === hash) return;
    const targetUrl = window.location.pathname + window.location.search + hash;
    window.history.replaceState(window.history.state, "", targetUrl);
  }, [state, selectedId, intro]);

  // Fetch live flight fares for current (from, month)
  useEffect(() => {
    const isLocalDev = process.env.NODE_ENV === "development";
    const hasLiveEndpoint = isLocalDev || Boolean(FARE_API);
    if (!hasLiveEndpoint && !cacheReady) return;

    const o = ORIGINS.find((x) => x.id === state.from) || ORIGINS[0];
    const fromCode = IATA[state.from];
    if (!fromCode) return;
    const monthStr = fareMonth(state.month);

    const targets: { key: string; toCode: string }[] = [];
    for (const d of DESTINATIONS) {
      const toCode = IATA[d.id];
      if (!toCode || toCode === fromCode) continue;
      if (hav(o, d) < 250) continue;
      const key = fareKey(state.from, d.id, state.month);
      if (!key || liveFaresRef.current[key]) continue;
      targets.push({ key, toCode });
    }

    if (!targets.length) return;

    const resolveFromStaticCache = (key: string, toCode: string): LiveFareEntry => {
      const exact = staticCacheRef.current[key];
      const routePrefix = `${fromCode}-${toCode}-`;
      const routeMatch =
        exact ||
        Object.entries(staticCacheRef.current).find(([k]) =>
          k.startsWith(routePrefix)
        )?.[1];
      return routeMatch && routeMatch.found
        ? { status: "ok", data: routeMatch }
        : { status: "none" };
    };

    if (!hasLiveEndpoint) {
      const resolvedBatch: Record<string, LiveFareEntry> = {};
      for (const { key, toCode } of targets) {
        resolvedBatch[key] = resolveFromStaticCache(key, toCode);
      }
      liveFaresRef.current = { ...liveFaresRef.current, ...resolvedBatch };
      queueMicrotask(() => {
        setLiveFares((prev) => ({ ...prev, ...resolvedBatch }));
      });
      return;
    }

    for (const t of targets) {
      liveFaresRef.current[t.key] = { status: "loading" };
    }

    for (const { key, toCode } of targets) {
      const endpoint = isLocalDev
        ? `${withBasePath("/api/fare")}?from=${fromCode}&to=${toCode}&month=${monthStr}`
        : `${FARE_API}/api/fare?from=${fromCode}&to=${toCode}&month=${monthStr}`;

      fetch(endpoint)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data: LiveFareData) => {
          const entry: LiveFareEntry =
            data && data.found ? { status: "ok", data } : { status: "none" };
          liveFaresRef.current = { ...liveFaresRef.current, [key]: entry };
          setLiveFares((prev) => ({ ...prev, [key]: entry }));
        })
        .catch(() => {
          const entry = resolveFromStaticCache(key, toCode);
          liveFaresRef.current = { ...liveFaresRef.current, [key]: entry };
          setLiveFares((prev) => ({ ...prev, [key]: entry }));
        });
    }
  }, [state.from, state.month, cacheReady]);

  // Compute evaluated results & selected trip
  const { results, stats } = useMemo(
    () => computeResults(state, liveFares, modeOverride),
    [state, liveFares, modeOverride]
  );

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    introRef.current = intro;
  }, [intro]);

  const selectedTrip: EvaluatedTrip | null = useMemo(() => {
    if (!selectedId) return null;
    const found = results.find((r) => r.d.id === selectedId);
    if (found) return found;
    const rawDest = DESTINATIONS.find((d) => d.id === selectedId);
    return rawDest ? evaluate(rawDest, state, liveFares, modeOverride) : null;
  }, [selectedId, results, state, liveFares, modeOverride]);

  const currentOrigin = useMemo(
    () => ORIGINS.find((o) => o.id === state.from) || ORIGINS[0],
    [state.from]
  );

  // ---------------- Map helpers ----------------
  const stopSpin = useCallback(() => {
    spinningRef.current = false;
    if (spinTimerRef.current) {
      clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }
  }, []);

  const startSpin = useCallback(() => {
    if (!introRef.current || !mapRef.current || spinningRef.current) return;
    spinningRef.current = true;
    const tick = () => {
      if (!spinningRef.current || !introRef.current || !mapRef.current) {
        spinningRef.current = false;
        return;
      }
      const c = mapRef.current.getCenter();
      mapRef.current.easeTo({
        center: [c.lng + 3, c.lat],
        duration: 1000,
        easing: (t) => t,
      });
      spinTimerRef.current = setTimeout(tick, 1000);
    };
    tick();
  }, []);

  const frameIntro = useCallback((duration = 0) => {
    const map = mapRef.current;
    if (!map) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const wide = w >= 1000;
    const padding = wide
      ? { left: Math.round(w * 0.44), right: 20, top: 20, bottom: 20 }
      : { top: 50, bottom: Math.round(h * 0.5), left: 0, right: 0 };
    const zoom = wide ? 1.85 : w < 500 ? 1.05 : 1.35;
    map.easeTo({ center: [78, 18], zoom, pitch: 0, bearing: 0, padding, duration });
  }, []);

  const clearPlane = useCallback(() => {
    cancelAnimationFrame(planeRafRef.current);
    if (planeMarkerRef.current) {
      planeMarkerRef.current.remove();
      planeMarkerRef.current = null;
    }
    const map = mapRef.current;
    if (map && mapReadyRef.current) {
      const src = map.getSource("active") as maplibregl.GeoJSONSource | undefined;
      src?.setData({ type: "FeatureCollection", features: [] });
    }
  }, []);

  const fitAll = useCallback(
    (list: EvaluatedTrip[], orig: { lat: number; lng: number }) => {
      const map = mapRef.current;
      if (!map || !mapReadyRef.current) return;
      const pts: [number, number][] = [
        [orig.lng, orig.lat],
        ...list.slice(0, 12).map((r): [number, number] => [r.d.lng, r.d.lat]),
      ];
      if (pts.length < 2) {
        map.flyTo({ center: [orig.lng, orig.lat], zoom: 5 });
        return;
      }
      const b = pts.reduce(
        (acc, p) => acc.extend(p),
        new maplibregl.LngLatBounds(pts[0], pts[0])
      );
      const mob = window.innerWidth <= 860;
      map.fitBounds(b, {
        padding: mob
          ? 50
          : { top: 90, bottom: 50, left: 370, right: 440 },
        maxZoom: 6,
        duration: 1400,
      });
    },
    []
  );

  const flyRoute = useCallback(
    (orig: { lat: number; lng: number }, dest: { lat: number; lng: number }) => {
      const map = mapRef.current;
      if (!map || !mapReadyRef.current) return;
      const b = new maplibregl.LngLatBounds(
        [orig.lng, orig.lat],
        [orig.lng, orig.lat]
      ).extend([dest.lng, dest.lat]);
      const mob = window.innerWidth <= 860;
      map.fitBounds(b, {
        padding: mob
          ? 60
          : { top: 110, bottom: 90, left: 390, right: 450 },
        maxZoom: 6.5,
        pitch: 28,
        duration: 1300,
      });
    },
    []
  );

  const animateArc = useCallback(
    (orig: { lat: number; lng: number }, dest: { lat: number; lng: number }) => {
      clearPlane();
      const map = mapRef.current;
      if (!map || !mapReadyRef.current) return;
      const pts = greatCircle([orig.lng, orig.lat], [dest.lng, dest.lat], 110);
      const el = document.createElement("div");
      el.className = "plane";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "#ffffff");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute(
        "d",
        "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
      );
      svg.appendChild(path);
      el.appendChild(svg);

      const marker = new maplibregl.Marker({
        element: el,
        rotationAlignment: "map",
      })
        .setLngLat(pts[0])
        .addTo(map);
      planeMarkerRef.current = marker;

      const t0 = performance.now();
      const dur = 1100;
      const step = (now: number) => {
        if (!mapRef.current) return;
        const t = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - t, 3);
        const idx = Math.max(1, Math.round(e * (pts.length - 1)));
        const src = mapRef.current.getSource("active") as
          | maplibregl.GeoJSONSource
          | undefined;
        src?.setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: pts.slice(0, idx + 1) },
            },
          ],
        });
        const a = pts[Math.max(0, idx - 1)];
        const b = pts[idx];
        marker.setLngLat(b);
        svg.style.transform = `rotate(${bearing(a, b)}deg)`;
        if (t < 1) {
          planeRafRef.current = requestAnimationFrame(step);
        }
      };
      planeRafRef.current = requestAnimationFrame(step);
    },
    [clearPlane]
  );

  // Initialize MapLibre 3D globe once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialTheme =
      document.documentElement.getAttribute("data-theme") === "light"
        ? "light"
        : "dark";

    let map: maplibregl.Map;
    try {
      maplibregl.setWorkerUrl(withBasePath("/maplibre-gl-worker.js"));
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: {
          version: 8,
          projection: { type: "globe" },
          sources: {
            carto: {
              type: "raster",
              tiles: tileUrls(initialTheme),
              tileSize: 256,
              attribution: "© OpenStreetMap · © CARTO",
            },
          },
          layers: [{ id: "basemap", type: "raster", source: "carto" }],
        },
        center: [78, 21],
        zoom: 1.7,
        pitch: 0,
        attributionControl: false,
      });
    } catch {
      // Graceful fallback when WebGL is unavailable in headless/old environments
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }),
      "bottom-left"
    );

    map.on("load", () => {
      mapReadyRef.current = true;
      const curTheme =
        document.documentElement.getAttribute("data-theme") === "light"
          ? "light"
          : "dark";
      try {
        map.setSky(skySpec(curTheme));
      } catch {}

      map.addSource("borders", {
        type: "geojson",
        data: withBasePath("/borders.geojson"),
      });
      map.addLayer({
        id: "borders-casing",
        type: "line",
        source: "borders",
        paint: {
          "line-color": curTheme === "light" ? "#eef1f5" : "#0b0e16",
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 2.5, 5, 5],
        },
      });
      map.addLayer({
        id: "borders-line",
        type: "line",
        source: "borders",
        paint: {
          "line-color": [
            "case",
            ["==", ["get", "ADM0_A3"], "IND"],
            curTheme === "light" ? "#f97316" : "#ff9d4d",
            curTheme === "light" ? "#cbd5e1" : "#525b6e",
          ],
          "line-width": [
            "case",
            ["==", ["get", "ADM0_A3"], "IND"],
            1.4,
            0.8,
          ],
          "line-opacity": curTheme === "light" ? 0.65 : 0.75,
        },
      });

      map.addSource("arcs", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addSource("active", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "arcs-glow",
        type: "line",
        source: "arcs",
        paint: {
          "line-color": "#ff7a1a",
          "line-width": 5,
          "line-opacity": 0.14,
          "line-blur": 4,
        },
      });
      map.addLayer({
        id: "arcs-line",
        type: "line",
        source: "arcs",
        paint: {
          "line-color": ["case", ["get", "within"], "#ff9d4d", "#fbbf24"],
          "line-width": 1.4,
          "line-opacity": 0.55,
        },
      });
      map.addLayer({
        id: "active-glow",
        type: "line",
        source: "active",
        paint: {
          "line-color": "#ff7a1a",
          "line-width": 10,
          "line-opacity": 0.35,
          "line-blur": 6,
        },
      });
      map.addLayer({
        id: "active-line",
        type: "line",
        source: "active",
        paint: {
          "line-color": "#ff7a1a",
          "line-width": 2.8,
          "line-dasharray": [2, 1.5],
        },
      });

      setMapLoaded(true);
      if (introRef.current && (!window.location.hash || window.location.hash.length < 2)) {
        frameIntro(0);
        startSpin();
      }
    });

    const onUserInteract = () => stopSpin();
    map.on("mousedown", onUserInteract);
    map.on("touchstart", onUserInteract);
    map.on("wheel", onUserInteract);

    // On touch screens, CSS sets pointer-events: none on .pin so pinch/drag gestures pass through;
    // tapping the map selects the nearest projected pin within 34px.
    const touchOnly = window.matchMedia("(hover: none)").matches;
    map.on("click", (e) => {
      if (!touchOnly || !resultsRef.current.length) return;
      let best: EvaluatedTrip | null = null;
      let bestD = 34;
      for (const r of resultsRef.current.slice(0, 24)) {
        const p = map.project([r.d.lng, r.d.lat]);
        const dist = Math.hypot(p.x - e.point.x, p.y - 14 - e.point.y);
        if (dist < bestD) {
          bestD = dist;
          best = r;
        }
      }
      if (best) {
        setSelectedId(best.d.id);
        setMobileTab("trips");
        setSheetMin(false);
      }
    });

    const ro = new ResizeObserver(() => {
      map.resize();
      if (introRef.current) frameIntro(0);
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      stopSpin();
      cancelAnimationFrame(planeRafRef.current);
      mapReadyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, [frameIntro, startSpin, stopSpin]);

  // Resize & re-fit map smoothly when mobile tab or sheet state changes
  useEffect(() => {
    if (intro) return;
    const t = setTimeout(() => {
      mapRef.current?.resize();
      if (mobileTab === "map" && !selectedId) {
        fitAll(resultsRef.current, currentOrigin);
      }
    }, 50);
    return () => clearTimeout(t);
  }, [mobileTab, sheetMin, intro, selectedId, currentOrigin, fitAll]);
  useEffect(() => {
    const onResize = () => {
      if (intro) frameIntro(0);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [intro, frameIntro]);

  // Sync map raster tiles + sky + border colors when theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    try {
      const firstLayer = map.getStyle().layers?.find((l) => l.id !== "basemap")?.id;
      if (map.getLayer("basemap")) map.removeLayer("basemap");
      if (map.getSource("carto")) map.removeSource("carto");
      map.addSource("carto", {
        type: "raster",
        tiles: tileUrls(theme),
        tileSize: 256,
        attribution: "© OpenStreetMap · © CARTO",
      });
      map.addLayer({ id: "basemap", type: "raster", source: "carto" }, firstLayer);
      map.setSky(skySpec(theme));
      if (map.getLayer("borders-casing")) {
        map.setPaintProperty(
          "borders-casing",
          "line-color",
          theme === "light" ? "#eef1f5" : "#0b0e16"
        );
      }
      if (map.getLayer("borders-line")) {
        map.setPaintProperty("borders-line", "line-color", [
          "case",
          ["==", ["get", "ADM0_A3"], "IND"],
          theme === "light" ? "#f97316" : "#ff9d4d",
          theme === "light" ? "#cbd5e1" : "#525b6e",
        ]);
        map.setPaintProperty(
          "borders-line",
          "line-opacity",
          theme === "light" ? 0.65 : 0.75
        );
      }
    } catch {}
  }, [theme, mapLoaded]);

  // Sync map arcs, pins, origin marker, and route camera whenever results / selection / intro changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;

    // Clear old markers
    for (const m of markersRef.current) m.remove();
    markersRef.current = [];
    if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }

    if (intro) {
      const arcsSrc = map.getSource("arcs") as maplibregl.GeoJSONSource | undefined;
      arcsSrc?.setData({ type: "FeatureCollection", features: [] });
      clearPlane();
      return;
    }

    // Origin pin
    const oe = document.createElement("div");
    oe.className = "origin-pin";
    const ol = document.createElement("span");
    ol.className = "origin-label";
    ol.textContent = originName(currentOrigin.id, currentOrigin.name, language);
    oe.appendChild(ol);
    originMarkerRef.current = new maplibregl.Marker({ element: oe, anchor: "center" })
      .setLngLat([currentOrigin.lng, currentOrigin.lat])
      .addTo(map);

    const topResults = results.slice(0, 24);

    // Arcs GeoJSON
    const features = topResults.map((r) => ({
      type: "Feature" as const,
      properties: { id: r.d.id, within: r.within },
      geometry: {
        type: "LineString" as const,
        coordinates: greatCircle(
          [currentOrigin.lng, currentOrigin.lat],
          [r.d.lng, r.d.lat],
          72
        ),
      },
    }));
    const arcsSrc = map.getSource("arcs") as maplibregl.GeoJSONSource | undefined;
    arcsSrc?.setData({ type: "FeatureCollection", features });

    // Destination pins (inner .pin child keeps CSS keyframe/hover transforms off MapLibre's outer marker wrapper)
    topResults.forEach((r, i) => {
      const el = document.createElement("div");
      el.dataset.destId = r.d.id;
      const pin = document.createElement("div");
      pin.className = `pin ${r.within ? "within" : "over"}${selectedId === r.d.id ? " active" : ""}`;
      pin.style.animationDelay = `${Math.min(i * 35, 500)}ms`;
      const em = document.createElement("span");
      em.className = "e";
      em.textContent = r.d.emoji;
      const nm = document.createElement("span");
      nm.textContent = destinationName(r.d.id, r.d.name, language).split(" ")[0];
      const pr = document.createElement("span");
      pr.textContent = `· ${fmtK(r.cost.total)}`;
      pin.append(em, nm, pr);
      el.appendChild(pin);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelectedId(r.d.id);
        setMobileTab("trips");
        setSheetMin(false);
      });
      const mk = new maplibregl.Marker({
        element: el,
        anchor: "bottom",
        offset: [0, -4],
      })
        .setLngLat([r.d.lng, r.d.lat])
        .addTo(map);
      markersRef.current.push(mk);
    });

    if (selectedTrip) {
      flyRoute(currentOrigin, selectedTrip.d);
      animateArc(currentOrigin, selectedTrip.d);
    } else {
      clearPlane();
      fitAll(results, currentOrigin);
    }
  }, [
    mapLoaded,
    intro,
    results,
    selectedId,
    selectedTrip,
    currentOrigin,
    clearPlane,
    fitAll,
    flyRoute,
    animateArc,
    language,
    fmtK,
  ]);

  // Resize map when mobile tab or sheet state changes
  useEffect(() => {
    const t = setTimeout(() => {
      mapRef.current?.resize();
    }, 60);
    return () => clearTimeout(t);
  }, [mobileTab, sheetMin, intro]);

  // Scroll detail panel to top when selecting a new destination
  useEffect(() => {
    if (selectedId && detailScrollRef.current) {
      detailScrollRef.current.scrollTop = 0;
    }
  }, [selectedId]);

  // ---------------- Interactive handlers ----------------
  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem("safar-theme", next);
    } catch {}
  };

  const handleStart = () => {
    if (heroTimerRef.current) clearTimeout(heroTimerRef.current);
    if (homeTimerRef.current) clearTimeout(homeTimerRef.current);
    stopSpin();
    mapRef.current?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    setHeroLeaving(true);
    setIntro(false);
    setMobileTab("trips");
    setSheetMin(false);
    heroTimerRef.current = setTimeout(() => {
      setHeroHidden(true);
      setHeroLeaving(false);
    }, 550);
  };

  const handleGoHome = (e: React.MouseEvent) => {
    e.preventDefault();
    if (intro) return;
    if (heroTimerRef.current) clearTimeout(heroTimerRef.current);
    if (homeTimerRef.current) clearTimeout(homeTimerRef.current);
    clearPlane();
    setSelectedId(null);
    setSheetMin(false);
    setMobileTab("trips");
    setHeroHidden(false);
    setHeroLeaving(false);
    setIntro(true);
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search
    );
    homeTimerRef.current = setTimeout(() => {
      mapRef.current?.resize();
      frameIntro(900);
      homeTimerRef.current = setTimeout(startSpin, 950);
    }, 20);
  };

  const handleReset = () => {
    const fresh = createDefaults();
    defaultsRef.current = fresh;
    setState(fresh);
    setModeOverride({});
    setSelectedId(null);
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search
    );
  };

  const adjustDays = (delta: number) => {
    setState((prev) => ({
      ...prev,
      days: Math.max(1, Math.min(15, prev.days + delta)),
    }));
  };

  const adjustTravelers = (delta: number) => {
    setState((prev) => {
      const v = Math.max(1, Math.min(20, prev.travelers + delta));
      let group = prev.group;
      if (v === 1) group = "solo";
      else if (group === "solo") group = v === 2 ? "couple" : "friends";
      return { ...prev, travelers: v, group };
    });
  };

  const handleGroupChange = (g: GroupType) => {
    setState((prev) => {
      let travelers = prev.travelers;
      if (g === "solo") travelers = 1;
      else if (g === "couple") travelers = 2;
      else if ((g === "friends" || g === "family") && travelers < 3) travelers = 4;
      return { ...prev, group: g, travelers };
    });
  };

  const toggleVibe = (id: string) => {
    setState((prev) => ({
      ...prev,
      vibes: prev.vibes.includes(id)
        ? prev.vibes.filter((v) => v !== id)
        : [...prev.vibes, id],
    }));
  };

  const highlightPin = useCallback(
    (hoverId: string | null) => {
      for (const mk of markersRef.current) {
        const el = mk.getElement();
        const id = el.dataset.destId;
        const pin = el.querySelector(".pin");
        pin?.classList.toggle("active", id === hoverId || id === selectedId);
      }
    },
    [selectedId]
  );

  const handleSurprise = () => {
    if (!results.length) {
      showToast(t("No trips match. Loosen a filter first 🙂", "暂无匹配行程，请先放宽筛选条件 🙂"));
      return;
    }
    const pool = results.slice(0, Math.min(8, results.length));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(pick.d.id);
    setMobileTab("trips");
    setSheetMin(false);
  };

  const handleInstallPrompt = async () => {
    const win = window as Window & {
      __safarDeferredPrompt?: BeforeInstallPromptEvent | null;
    };
    if (deferredInstallRef.current) {
      await deferredInstallRef.current.prompt();
      const { outcome } = await deferredInstallRef.current.userChoice;
      win.__safarDeferredPrompt = null;
      deferredInstallRef.current = null;
      if (outcome === "accepted") {
        setShowInstallChip(false);
        setShowInstallHero(false);
      }
    } else if (isIOS) {
      setShowIosSheet(true);
    } else {
      window.location.href = withBasePath("/app/");
    }
  };

  const dismissInstallChip = () => {
    setShowInstallChip(false);
    try {
      localStorage.setItem("safar-a2hs-dismissed", "1");
      localStorage.setItem("safar-install-dismissed", "1");
    } catch {}
  };

  const copyShare = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast(t("Copy link from your address bar", "请从地址栏复制链接"));
    }
  };

  // Share URLs
  const appBaseUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${withBasePath("/")}`
      : `${SITE_URL}${withBasePath("/")}`;

  const currentShareUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${SITE_URL}${withBasePath("/")}`;

  const heroWaHref = useMemo(
    () =>
      waUrl(
        language === "zh-CN"
          ? `试试 *Safar*：设定预算、天数和出发城市，即可查看印度及海外真正符合预算的旅程（机票、火车、住宿、美食和逐日行程）。\n\n免费使用：${appBaseUrl}`
          : `Check out *Safar*: set your budget, days and starting city, and it shows every trip you can actually afford in India & abroad (flights, trains, stay, food and a day-by-day plan).\n\nTry it free: ${appBaseUrl}`
      ),
    [appBaseUrl, language]
  );

  const listWaHref = useMemo(() => {
    const top = results
      .slice(0, 5)
      .map((r) => `• ${destinationName(r.d.id, r.d.name, language)}: ${fmt(r.cost.total)}${language === "zh-CN" ? "/人" : "/person"}`)
      .join("\n");
    const msg = results.length
      ? language === "zh-CN"
        ? `从${originName(currentOrigin.id, currentOrigin.name, language)}出发的 ${results.length} 个旅程，每人预算低于 ${fmt(budgetPP(state))}（${MONTH_NAMES_ZH[state.month - 1]}，${state.days}天）：\n\n${top}\n\n查看全部并定制 ⬇\n${currentShareUrl}`
        : `${results.length} trips from ${currentOrigin.name} under ${fmt(budgetPP(state))}/person (${state.days} days in ${MONTHS[state.month - 1]}):\n\n${top}\n\nSee all & customise ⬇\n${currentShareUrl}`
      : language === "zh-CN" ? `在 *Safar* 规划符合预算的旅程：\n${appBaseUrl}` : `Plan a trip in your budget on *Safar*:\n${appBaseUrl}`;
    return waUrl(msg);
  }, [results, currentOrigin, state, currentShareUrl, appBaseUrl, language, fmt]);

  const bpp = budgetPP(state);
  const bumpTarget =
    stats.budget > 0 && Number.isFinite(stats.cheapestHidden)
      ? Math.ceil((stats.cheapestHidden * (state.budgetMode === "total" ? state.travelers : 1)) / 500) * 500
      : null;

  const plannerClass = [
    "safar-planner",
    intro ? "intro" : "",
    !intro && mobileTab === "map" ? "map-full" : "",
    !intro && sheetMin ? "sheet-min" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={plannerClass}>
      <div id="map" ref={mapContainerRef} aria-label="Interactive destination globe" />

      {/* Top Brand */}
      <a
        className="brand glass"
        id="homeBtn"
        href={withBasePath("/")}
        onClick={handleGoHome}
        title="Back to home"
      >
        <div className="logo">✈︎</div>
        <div>
          <div className="brand-name">Safar</div>
          <div className="brand-tag">{t("Smart Trip Planner", "智能旅行规划器")}</div>
        </div>
      </a>

      <div className="planner-top-actions">
        <Link
          className="guides-btn glass"
          href="/guides/"
          title="Destination guides & itineraries"
        >
          <span className="ico">📖</span>
          <span className="lbl">{t("Travel guides", "旅行攻略")}</span>
        </Link>
        <PreferenceControls />
        <button
          className="theme-btn glass"
          id="themeBtn"
          type="button"
          onClick={toggleTheme}
          title={theme === "light" ? "Switch to night mode" : "Switch to day mode"}
          aria-label={theme === "light" ? "Switch to night mode" : "Switch to day mode"}
        >
          {theme === "light" ? "🌙" : "☀️"}
        </button>
      </div>

      {/* Intro Hero */}
      {!heroHidden && (
        <section
          id="hero"
          className={`hero${heroLeaving ? " leaving" : ""}`}
        >
          <p className="eyebrow">✨ {t("Tell us your budget. We’ll plan the rest", "告诉我们预算，剩下交给我们")}</p>
          <h1>
            {t("Where can you", "你的预算能")} <span className="grad">{t("actually", "真正")}</span> {t("go?", "去哪里？")}
          </h1>
          <p className="sub">
            {t("Real transport + stay + food + local travel costs for 40+ places in India & abroad, tailored to your city, group and dates.", "依据你的出发城市、人数与日期，比较印度及周边 40 多个目的地的交通、住宿、餐饮与当地交通成本。")}
          </p>
          <div className="hero-quick">
            <label>
              <span>{t("Starting from", "出发城市")}</span>
              <select
                id="heroFrom"
                value={state.from}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, from: e.target.value }))
                }
              >
                {ORIGINS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {originName(o.id, o.name, language)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("Budget / person", "每人预算")}</span>
              <select
                id="heroBudget"
                value={
                  HERO_BUDGET_OPTIONS.some(([v]) => v === state.budget)
                    ? state.budget
                    : 15000
                }
                onChange={(e) =>
                  setState((prev) => ({ ...prev, budget: Number(e.target.value) }))
                }
              >
                {HERO_BUDGET_OPTIONS.map(([val]) => (
                  <option key={val} value={val}>
                    {fmt(val)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("Days", "天数")}</span>
              <select
                id="heroDays"
                value={
                  HERO_DAY_OPTIONS.includes(state.days) ? state.days : 4
                }
                onChange={(e) =>
                  setState((prev) => ({ ...prev, days: Number(e.target.value) }))
                }
              >
                {HERO_DAY_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d} {t("days", "天")}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className={`hero-actions${isIOS || inApk ? " three" : ""}`}>
            <button
              id="startBtn"
              type="button"
              className="btn-primary big"
              onClick={handleStart}
            >
              {t("Find my trips", "发现我的旅程")} ✨
            </button>
            <a
              id="waHero"
              className="wa-btn"
              href={heroWaHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />
              <span>{t("Share on WhatsApp", "WhatsApp分享")}</span>
            </a>
            {!isIOS && !inApk && (
              <Link id="apkHero" className="btn-app" href="/app/">
                <span className="ico">🤖</span>
                <span>{t("Get Android app", "获取安卓应用")}</span>
              </Link>
            )}
            <Link id="ideasHero" className="btn-app" href="/guides/">
              <span className="ico">🧭</span>
              <span>{t("Explore trip ideas", "探索旅行灵感")}</span>
            </Link>
          </div>
          {showInstallHero && (
            <button
              id="installHero"
              type="button"
              className="install-link"
              onClick={handleInstallPrompt}
            >
              📲 Add Safar to your home screen
            </button>
          )}
        </section>
      )}

      {/* Left Panel: Filters */}
      <aside
        id="filtersPanel"
        className={`panel panel-left glass${mobileTab === "filters" ? " show" : ""}`}
        aria-label="Trip filters"
      >
        <button
          className="sheet-toggle"
          type="button"
          aria-label="Minimise panel to see map"
          onClick={() => setSheetMin((v) => !v)}
        >
          <i />
          <span className="st-hide">{t("Map", "地图")} ▲</span>
          <span className="st-show">▲ {t("Show filters & trips", "显示筛选与行程")}</span>
        </button>
        <div className="panel-head">
          <h2>{t("Your trip", "你的旅行")}</h2>
          <button id="resetBtn" type="button" className="link" onClick={handleReset}>
            {t("Reset", "重置")}
          </button>
        </div>
        <div className="panel-body">
          <div className="field">
            <label htmlFor="fromSelect">{t("Starting city", "出发城市")}</label>
            <select
              id="fromSelect"
              value={state.from}
              onChange={(e) => {
                setModeOverride({});
                setState((prev) => ({ ...prev, from: e.target.value }));
              }}
            >
              {ORIGINS.map((o) => (
                <option key={o.id} value={o.id}>
                  {originName(o.id, o.name, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <div className="row-between">
              <label htmlFor="budgetRange">{t("Budget", "预算")}</label>
              <div className="seg seg-sm" role="tablist">
                <button
                  type="button"
                  className={state.budgetMode === "pp" ? "on" : ""}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      budget:
                        prev.budgetMode === "total"
                          ? Math.round(prev.budget / prev.travelers / 500) * 500
                          : prev.budget,
                      budgetMode: "pp",
                    }))
                  }
                >
                  {t("Per person", "每人")}
                </button>
                <button
                  type="button"
                  className={state.budgetMode === "total" ? "on" : ""}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      budget:
                        prev.budgetMode === "pp"
                          ? prev.budget * prev.travelers
                          : prev.budget,
                      budgetMode: "total",
                    }))
                  }
                >
                  {t("Total group", "全团总计")}
                </button>
              </div>
            </div>
            <div className="big-value" id="budgetLabel">
              {fmt(state.budget)}
            </div>
            <input
              id="budgetRange"
              type="range"
              min={0}
              max={100}
              step={1}
              value={toSlider(state.budget)}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  budget: fromSlider(Number(e.target.value)),
                }))
              }
            />
            <div className="muted small" id="budgetSub">
              {state.budgetMode === "pp"
                ? t(`${fmt(state.budget * state.travelers)} total for ${state.travelers} ${state.travelers === 1 ? "traveller" : "travellers"}`, `${state.travelers}人总计 ${fmt(state.budget * state.travelers)}`)
                : t(`${fmt(bpp)} per person`, `每人 ${fmt(bpp)}`)}
            </div>
            <div className="chips tiny" id="budgetPresets">
              {BUDGET_PRESETS.map((v) => {
                const target =
                  state.budgetMode === "total" ? v * state.travelers : v;
                const active = Math.abs(bpp - v) < 400;
                return (
                  <button
                    key={v}
                    type="button"
                    className={`chip${active ? " on" : ""}`}
                    onClick={() =>
                      setState((prev) => ({ ...prev, budget: target }))
                    }
                  >
                    {fmtK(v)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid2">
            <div className="field">
              <label>{t("Days", "天数")}</label>
              <div className="stepper">
                <button
                  type="button"
                  aria-label="Fewer days"
                  onClick={() => adjustDays(-1)}
                >
                  −
                </button>
                <span id="daysVal">{state.days}</span>
                <button
                  type="button"
                  aria-label="More days"
                  onClick={() => adjustDays(1)}
                >
                  +
                </button>
              </div>
            </div>
            <div className="field">
              <label>{t("Travellers", "旅行人数")}</label>
              <div className="stepper">
                <button
                  type="button"
                  aria-label="Fewer travellers"
                  onClick={() => adjustTravelers(-1)}
                >
                  −
                </button>
                <span id="travVal">{state.travelers}</span>
                <button
                  type="button"
                  aria-label="More travellers"
                  onClick={() => adjustTravelers(1)}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="monthSelect">{t("When are you going?", "何时出行？")}</label>
            <select
              id="monthSelect"
              value={state.month}
              onChange={(e) =>
                setState((prev) => ({ ...prev, month: Number(e.target.value) }))
              }
            >
              {Array.from({ length: 12 }, (_, i) => {
                const m = ((baseDate.getMonth() + i) % 12) + 1;
                const y =
                  baseDate.getFullYear() +
                  (baseDate.getMonth() + i >= 12 ? 1 : 0);
                const suffix =
                  i === 0 ? " (this month)" : i === 1 ? " (next month)" : "";
                return (
                  <option key={m} value={m}>
                    {`${language === "zh-CN" ? MONTH_NAMES_ZH[m - 1] : MONTHS[m - 1]} ${y}${language === "zh-CN" ? (i === 0 ? "（本月）" : i === 1 ? "（下月）" : "") : suffix}`}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="field">
            <label>{t("Travelling as", "出行类型")}</label>
            <div className="seg" id="groupSeg">
              {(
                [
                  ["solo", "Solo"],
                  ["couple", "Couple"],
                  ["friends", "Friends"],
                  ["family", "Family"],
                ] as [GroupType, string][]
              ).map(([g, label]) => (
                <button
                  key={g}
                  type="button"
                  className={state.group === g ? "on" : ""}
                  onClick={() => handleGroupChange(g)}
                >
                  {t(label, { Solo: "独自", Couple: "情侣", Friends: "朋友", Family: "家庭" }[label] || label)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>
              {t("What’s your vibe?", "想要什么体验？")} <span className="muted">{t("(any)", "（不限）")}</span>
            </label>
            <div className="chips" id="vibeChips">
              {VIBES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`chip${state.vibes.includes(v.id) ? " on" : ""}`}
                  onClick={() => toggleVibe(v.id)}
                >
                  {v.icon} {vibeName(v.id, v.label, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>{t("Where", "目的地范围")}</label>
            <div className="seg" id="scopeSeg">
              {(
                [
                  ["india", "🇮🇳 India"],
                  ["all", "🇮🇳 + 🌏 Both"],
                  ["intl", "🌏 Abroad"],
                ] as [ScopeType, string][]
              ).map(([sc, label]) => (
                <button
                  key={sc}
                  type="button"
                  className={state.scope === sc ? "on" : ""}
                  onClick={() => setState((prev) => ({ ...prev, scope: sc }))}
                >
                  {t(label, { "🇮🇳 India": "🇮🇳 印度", "🇮🇳 + 🌏 Both": "🇮🇳 + 🌏 全部", "🌏 Abroad": "🌏 国际" }[label] || label)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>{t("Stay comfort", "住宿档次")}</label>
            <div className="seg" id="staySeg">
              {(
                [
                  ["hostel", "Hostel"],
                  ["budget", "Budget"],
                  ["mid", "3★–4★"],
                  ["luxury", "Luxury"],
                ] as [StayTier, string][]
              ).map(([st, label]) => (
                <button
                  key={st}
                  type="button"
                  className={state.stay === st ? "on" : ""}
                  onClick={() => setState((prev) => ({ ...prev, stay: st }))}
                >
                  {t(label, { Hostel: "青旅", Budget: "经济", Luxury: "豪华", "3★–4★": "三星至四星" }[label] || label)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>{t("Preferred transport", "偏好交通")}</label>
            <div className="seg" id="transSeg">
              {(
                [
                  ["any", "Best"],
                  ["flight", "✈️ Fly"],
                  ["train", "🚆 Train"],
                  ["bus", "🚌 Bus"],
                  ["car", "🚗 Drive"],
                ] as [TransportFilter, string][]
              ).map(([tr, label]) => (
                <button
                  key={tr}
                  type="button"
                  className={state.transport === tr ? "on" : ""}
                  onClick={() => {
                    setModeOverride({});
                    setState((prev) => ({ ...prev, transport: tr }));
                  }}
                >
                  {t(label, { Best: "最佳", "✈️ Fly": "✈️ 飞机", "🚆 Train": "🚆 火车", "🚌 Bus": "🚌 巴士", "🚗 Drive": "🚗 自驾" }[label] || label)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid2">
            <div className="field">
              <label htmlFor="maxHrs">{t("Max travel time (one way)", "单程最长用时")}</label>
              <select
                id="maxHrs"
                value={state.maxTravel}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    maxTravel: Number(e.target.value),
                  }))
                }
              >
                <option value={4}>{t("Up to 4 hrs", "最多4小时")}</option>
                <option value={8}>{t("Up to 8 hrs", "最多8小时")}</option>
                <option value={12}>{t("Up to 12 hrs", "最多12小时")}</option>
                <option value={24}>{t("Up to 24 hrs", "最多24小时")}</option>
                <option value={99}>{t("Any", "不限")}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="weatherSel">{t("Weather", "天气")}</label>
              <select
                id="weatherSel"
                value={state.weather}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    weather: e.target.value as WeatherFilter,
                  }))
                }
              >
                <option value="any">{t("Any", "不限")}</option>
                <option value="cold">{t("❄️ Cool / cold", "❄️ 清凉/寒冷")}</option>
                <option value="pleasant">{t("🌤️ Mild & pleasant", "🌤️ 温和舒适")}</option>
                <option value="warm">{t("☀️ Warm / beach", "☀️ 温暖/海滩")}</option>
              </select>
            </div>
          </div>

          <div className="field toggles">
            <label className="toggle">
              <input
                type="checkbox"
                id="togSeason"
                checked={state.hideOff}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, hideOff: e.target.checked }))
                }
              />
              <span />
              {t("Hide off-season places", "隐藏淡季目的地")}
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                id="togStretch"
                checked={state.stretch}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, stretch: e.target.checked }))
                }
              />
              <span />
              {t("Show slightly over budget (+20%)", "显示略超预算（+20%）")}
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                id="togOffbeat"
                checked={state.offbeat}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, offbeat: e.target.checked }))
                }
              />
              <span />
              {t("Offbeat / less crowded", "小众 / 人少")}
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                id="togKids"
                checked={state.kids}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, kids: e.target.checked }))
                }
              />
              <span />
              {t("Good with kids", "适合儿童")}
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                id="togSeniors"
                checked={state.seniors}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, seniors: e.target.checked }))
                }
              />
              <span />
              {t("Easy for elders (less walking)", "适合长者（少步行）")}
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                id="togNoPass"
                checked={state.nopass}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, nopass: e.target.checked }))
                }
              />
              <span />
              {t("Easy visa / no passport needed", "签证简便 / 无需护照")}
            </label>
          </div>
        </div>
      </aside>

      {/* Right Panel: Results & Detail */}
      <aside
        id="resultsPanel"
        className={`panel panel-right glass${mobileTab === "trips" ? " show" : ""}`}
        aria-label="Recommended destinations"
      >
        <button
          className="sheet-toggle"
          type="button"
          aria-label="Minimise panel to see map"
          onClick={() => setSheetMin((v) => !v)}
        >
          <i />
          <span className="st-hide">{t("Map", "地图")} ▲</span>
          <span className="st-show">▲ {t("Show filters & trips", "显示筛选与行程")}</span>
        </button>

        {!selectedTrip ? (
          <div id="listView">
            <div className="panel-head">
              <div>
                <h2 id="resultsTitle">
                  {results.length === 0
                    ? t("No matches yet", "暂无匹配行程")
                    : t(`${results.length} trips fit`, `${results.length} 个行程符合预算`)}
                </h2>
                <p className="muted small" id="resultsSub">
                  {t("from", "从")} {originName(currentOrigin.id, currentOrigin.name, language)} · {state.days}{t("d", "天")} ·{" "}
                  {language === "zh-CN" ? MONTH_NAMES_ZH[state.month - 1] : MONTHS[state.month - 1]}
                </p>
              </div>
              <div className="head-actions">
                <a
                  id="shareListWa"
                  className="btn-ghost wa"
                  href={listWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Share these trips on WhatsApp"
                >
                  💬 {t("Share", "分享")}
                </a>
                <button
                  id="surpriseBtn"
                  type="button"
                  className="btn-ghost"
                  title="Pick a random great trip"
                  onClick={handleSurprise}
                >
                  🎲 {t("Surprise me", "随机推荐")}
                </button>
              </div>
            </div>

            <div className="sortbar">
              <span className="muted small">{t("Sort", "排序")}</span>
              <div className="seg seg-sm" id="sortSeg">
                {(
                  [
                    ["match", "Best match"],
                    ["cheap", "Cheapest"],
                    ["near", "Closest"],
                    ["rating", "Top rated"],
                  ] as [SortType, string][]
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    className={state.sort === s ? "on" : ""}
                    onClick={() => setState((prev) => ({ ...prev, sort: s }))}
                  >
                    {t(label, { "Best match": "最佳匹配", Cheapest: "最便宜", Closest: "最近", "Top rated": "评分最高" }[label] || label)}
                  </button>
                ))}
              </div>
            </div>

            <div id="resultsList" className="panel-body">
              {results.length === 0 ? (
                <div className="empty">
                  <b>{t("Nothing matches all of that", "暂时没有完全匹配的目的地")}</b>
                  {stats.budget > 0 && bumpTarget ? (
                    <>
                      {t(
                        `${stats.budget} destinations need a slightly bigger budget (the cheapest starts around ${fmt(stats.cheapestHidden)} per person).`,
                        `${stats.budget} 个目的地需要略高预算（最低约每人 ${fmt(stats.cheapestHidden)}）。`
                      )}
                      <div style={{ marginTop: 12 }}>
                        <button
                          className="btn-primary"
                          type="button"
                          onClick={() =>
                            setState((prev) => ({ ...prev, budget: bumpTarget }))
                          }
                        >
                          {t("Set budget to", "将预算设为")} {fmt(bumpTarget)}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {t("Try allowing longer travel time, switching transport to", "可尝试延长交通时间、将交通方式切换为")}{" "}
                      <i>{t("Best", "最佳")}</i>{t(", or turning off off-season hiding.", "，或关闭淡季隐藏。")}
                    </>
                  )}
                </div>
              ) : (
                results.map((r, i) => {
                  const over = Math.round((r.ratio - 1) * 100);
                  const fk = fareKey(state.from, r.d.id, state.month);
                  const farePending = Boolean(
                    fk && r.opts.some((o) => o.mode === "flight") && !liveFares[fk]
                  );
                  return (
                    <div
                      key={r.d.id}
                      className={`card${selectedId === r.d.id ? " active" : ""}`}
                      style={{ animationDelay: `${Math.min(i * 30, 360)}ms` }}
                      onClick={() => setSelectedId(r.d.id)}
                      onMouseEnter={() => highlightPin(r.d.id)}
                      onMouseLeave={() => highlightPin(null)}
                    >
                      <div className="card-emoji">{r.d.emoji}</div>
                      <div className="card-main">
                        <div className="card-top">
                          <div className="card-name">{destinationName(r.d.id, r.d.name, language)}</div>
                          <div className="card-price">{fmt(r.cost.total)}</div>
                        </div>
                        <div className="card-sub">
                          <span>
                            {stateName(r.d.state, language)}
                            {r.mode
                              ? ` · ~${durationLabel(r.mode.hrs, language)} ${t("by", "乘坐")} ${transportName(r.mode.mode, r.mode.name, language)}`
                              : ""}
                          </span>
                          <span>{t("per person", "每人")}</span>
                        </div>
                        <div className="card-tags">
                          <span className="tag match">{r.score}% {t("match", "匹配")}</span>
                          <span className={`tag ${r.within ? "good" : "warn"}`}>
                            {r.within ? t("In budget", "预算内") : t(`+${over}% over`, `超出${over}%`)}
                          </span>
                          {r.season === "peak" && (
                            <span className="tag good">{t("Peak season", "旺季")}</span>
                          )}
                          {r.season === "off" && (
                            <span className="tag bad">{t("Off-season", "淡季")}</span>
                          )}
                          <span className="tag">
                            {r.wx.icon} {weatherLabel(r.wx.label, language)}
                          </span>
                          {r.mode?.live ? (
                            <span className="tag good">📡 {t("Live flight fare", "实时机票价格")}</span>
                          ) : farePending ? (
                            <span className="tag">{t("Checking live fares…", "正在查询实时票价…")}</span>
                          ) : null}
                          {r.d.intl && r.d.visaEasy && (
                            <span className="tag">🛂 {t("Visa-free / VOA", "免签 / 落地签")}</span>
                          )}
                          {r.d.offbeat && <span className="tag">{t("Offbeat", "小众")}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div id="detailView">
            <DetailView
              r={selectedTrip}
              state={state}
              resultsCount={results.length}
              liveFares={liveFares}
              scrollRef={detailScrollRef}
              shareHref={currentShareUrl}
              onBack={() => setSelectedId(null)}
              onPickMode={(m) =>
                setModeOverride((prev) => ({ ...prev, [selectedTrip.d.id]: m }))
              }
              onAdjustTravelers={adjustTravelers}
              onCopyPlan={(txt) => copyShare(txt, t("Trip plan copied to clipboard", "旅行计划已复制"))}
            />
          </div>
        )}
      </aside>

      {/* Mobile Bottom Tabbar */}
      <nav id="tabbar" className="tabbar glass" aria-label="View switcher">
        <button
          type="button"
          className={mobileTab === "map" ? "active" : ""}
          onClick={() => {
            setMobileTab("map");
            setSheetMin(false);
          }}
        >
          🗺️ {t("Map", "地图")}
        </button>
        <button
          type="button"
          className={mobileTab === "filters" ? "active" : ""}
          onClick={() => {
            setMobileTab("filters");
            setSheetMin(false);
          }}
        >
          🎛️ {t("Filters", "筛选")}
        </button>
        <button
          type="button"
          className={mobileTab === "trips" ? "active" : ""}
          onClick={() => {
            setMobileTab("trips");
            setSheetMin(false);
          }}
        >
          ✨ {t("Trips", "行程")} (<span id="tabCount">{results.length}</span>)
        </button>
      </nav>

      {/* Add-to-home-screen Banner */}
      {showInstallChip && (
        <div id="installChip" className="install-chip glass">
          <div className="logo sm">✈︎</div>
          <div className="ic-text">
            <b>{t("Get the Safar app", "获取 Safar 应用")}</b>
            <small id="installSub">
              {isIOS
                ? t("Add to your iPhone home screen", "添加到 iPhone 主屏幕")
                : t("One-tap access from your home screen", "从主屏幕一键打开")}
            </small>
          </div>
          {!isIOS && !inApk && (
            <Link id="installApk" className="apk-mini" href="/app/">
              APK
            </Link>
          )}
          <button
            id="installBtn"
            type="button"
            className="btn-primary sm"
            onClick={handleInstallPrompt}
          >
            {isIOS ? t("How", "方法") : t("Install", "安装")}
          </button>
          <button
            id="installClose"
            type="button"
            className="ic-close"
            aria-label="Dismiss"
            onClick={dismissInstallChip}
          >
            ✕
          </button>
        </div>
      )}

      {/* iOS Add to Home Screen Instructions */}
      {showIosSheet && (
        <div
          id="iosSheet"
          className="ios-sheet"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIosSheet(false);
          }}
        >
          <div className="ios-card glass">
            <b>{t("Add Safar to your Home Screen", "将 Safar 添加到主屏幕")}</b>
            <ol>
              <li>
                {t("Tap the", "在 Safari 中点击")} <span className="kbd">{t("Share", "分享")}</span> {t("button", "按钮")}{" "}
                <span className="share-ico">⬆︎</span>
              </li>
              <li>
                {t("Scroll down and tap", "向下滚动并点击")}{" "}
                <span className="kbd">{t("Add to Home Screen", "添加到主屏幕")}</span>
              </li>
              <li>
                {t("Tap", "点击")} <span className="kbd">{t("Add", "添加")}</span>
              </li>
            </ol>
            <button
              id="iosGot"
              type="button"
              className="btn-primary"
              onClick={() => setShowIosSheet(false)}
            >
              {t("Got it", "知道了")}
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div id="toast" className="toast">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

interface DetailViewProps {
  r: EvaluatedTrip;
  state: PlannerState;
  resultsCount: number;
  liveFares: Record<string, LiveFareEntry>;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  shareHref: string;
  onBack: () => void;
  onPickMode: (m: TransportModeId) => void;
  onAdjustTravelers: (delta: number) => void;
  onCopyPlan: (txt: string) => void;
}

function DetailView({
  r,
  state,
  resultsCount,
  liveFares,
  scrollRef,
  shareHref,
  onBack,
  onPickMode,
  onAdjustTravelers,
  onCopyPlan,
}: DetailViewProps) {
  const { language, currency, t } = usePreferences();
  const fmt = (value: number) => formatInrMoney(value, currency, language);
  const { d, cost } = r;
  const n = state.travelers;
  const parts: [string, number, string][] = [
    [t("Travel", "交通"), cost.travel, "#ff7a1a"],
    [t(`Stay (${cost.nights}n)`, `住宿（${cost.nights}晚）`), cost.stay, "#60a5fa"],
    [t("Food", "餐饮"), cost.food, "#34d399"],
    [t("Local travel", "当地交通"), cost.local, "#a78bfa"],
    [t("Activities", "活动"), cost.act, "#f472b6"],
    [t("Buffer & visa", "备用金与签证"), cost.misc, "#94a3b8"],
  ];

  const fk = fareKey(state.from, d.id, state.month);
  const lf = fk ? liveFares[fk] : undefined;
  const liveFlight = r.opts.find((o) => o.mode === "flight" && o.live)?.live;

  const daysPlan = useMemo(() => itinerary(r, state, language), [r, state, language]);
  const bookingLinks = useMemo(() => liveLinks(d, state), [d, state]);
  const stays = useMemo(() => stayLinks(d, state), [d, state]);
  const extras = useMemo(() => extrasLinks(d), [d]);
  const fullPlanText = useMemo(
    () => planText(r, state, shareHref, currency, language),
    [r, state, shareHref, currency, language]
  );

  return (
    <>
      <div className="detail-hero">
        <button className="back" type="button" id="backBtn" onClick={onBack}>
          ← {t(`All ${resultsCount} destinations`, `全部 ${resultsCount} 个目的地`)}
        </button>
        <div className="detail-title">
          <div className="card-emoji">{d.emoji}</div>
          <div>
            <h2>{destinationName(d.id, d.name, language)}</h2>
            <p>
              {stateName(d.state, language)} · ⭐ {d.rating} · {r.wx.icon} {weatherLabel(r.wx.label, language)} {t("in", "·")}{" "}
              {MONTHS[state.month - 1]} · {r.score}% match
            </p>
          </div>
        </div>
        <p className="desc">{destinationDescription(d.id, d.desc, language)}</p>
        <div className="price-row">
          <div className="price-box hl">
            <div className="lbl">{t("Per person", "每人")}</div>
            <div className="val">{fmt(cost.total)}</div>
          </div>
          <div className="price-box">
            <div className="lbl">{t(`Group of ${n}`, `${n}人总计`)}</div>
            <div className="val">{fmt(cost.total * n)}</div>
          </div>
          <div className="price-box">
            <div className="lbl">
              {cost.total - budgetPP(state) <= 0 ? t("You save", "节省") : t("Over budget", "超出预算")}
            </div>
            <div
              className="val"
              style={{
                color:
                  cost.total - budgetPP(state) <= 0
                    ? "var(--green)"
                    : "var(--amber)",
              }}
            >
              {fmt(Math.abs(cost.total - budgetPP(state)))}
            </div>
          </div>
        </div>
      </div>

      <div className="panel-body" ref={scrollRef}>
        {r.flags.map((f, idx) => (
          <div key={idx} className={`flag ${f.t}`}>
            {flagText(f.m, language)}
          </div>
        ))}

        <div className="section">
          <h3>{t("Cost breakdown (per person)", "费用明细（每人）")}</h3>
          <div className="stack">
            {parts.map(([lbl, val, col]) => (
              <div
                key={lbl}
                style={{
                  flex: Math.max(0.02, val / cost.total),
                  background: col,
                }}
                title={`${lbl}: ${fmt(val)}`}
              />
            ))}
          </div>
          <div className="legend">
            {parts.map(([lbl, val, col]) => (
              <div key={lbl}>
                <i style={{ background: col }} />
                <span>{lbl}</span>
                <b>{fmt(val)}</b>
              </div>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t("How to get there (round trip / person)", "交通方式（每人往返）")}</h3>
          <div className="opts">
            {r.opts.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Too close to need long-distance travel.
              </p>
            ) : (
              r.opts.map((o) => {
                const badge = o.live ? (
                  <small style={{ color: "var(--green)" }}>
                    📡 {t("Live", "实时")}{o.live.airline ? ` · ${o.live.airline}` : ""} ·{" "}
                    {language === "zh-CN" ? "近期更新" : agoLabel(o.live.fetched_at)}
                  </small>
                ) : o.mode === "flight" && fk && !lf ? (
                  <small>{t("Checking…", "查询中…")}</small>
                ) : (
                  <small>{t("est.", "预估")}</small>
                );

                return (
                  <div
                    key={o.mode}
                    className={`opt${r.mode && r.mode.mode === o.mode ? " on" : ""}`}
                    onClick={() => onPickMode(o.mode)}
                  >
                    <span className="ico">{o.icon}</span>
                    <div>
                      <div className="nm">{transportName(o.mode, o.name, language)}</div>
                      <div className="meta">
                        ~{durationLabel(o.hrs, language)} {t("each way", "单程")} · {language === "zh-CN" ? "参考票价" : o.note}
                      </div>
                    </div>
                    <div className="pr">
                      {fmt(o.cost)}
                      {badge}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="section">
          <h3>{t("Check live prices & book", "查看实时价格并预订")}</h3>
          {liveFlight?.link && (
            <>
              <a
                className="btn-primary book"
                target="_blank"
                rel="noopener noreferrer"
                href={liveFlight.link}
              >
                ✈️ {t("Book this", "预订这趟")} {fmt(liveFlight.price)} {t("flight", "航班")} ({liveFlight.from} →{" "}
                {liveFlight.to}) →
              </a>
              <p className="muted small" style={{ margin: "6px 0 10px" }}>
                {t(
                  `Cheapest return fare found recently for ${MONTHS[state.month - 1]} · opens Aviasales to pick exact dates`,
                  `${MONTH_NAMES_ZH[state.month - 1]}最近查询到的最低往返票价；打开 Aviasales 选择具体日期`
                )}
              </p>
            </>
          )}
          <div className="live-links">
            {bookingLinks.map(([lbl, url]) => (
              <a
                key={lbl}
                className="btn-ghost"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
              >
                {language === "zh-CN" ? lbl.replace("Flights", "机票").replace("Trains", "火车").replace("Buses", "巴士").replace("Hotels", "酒店") : lbl} ↗
              </a>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t("Where to stay", "住宿推荐")}</h3>
          <div className="opts">
            {stays.map(([title, provider, url]) => (
              <a
                key={`${title}-${provider}`}
                className="opt stay"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
              >
                <div>
                  <div className="nm">{language === "zh-CN" ? title.replace("Hotels & homestays", "酒店与民宿").replace("Backpacker hostels", "背包客青旅").replace("Homestays & villas", "民宿与别墅").replace("Luxury stays", "豪华住宿").replace("Hostels", "青旅").replace("Hotels", "酒店") : title}</div>
                  <div className="meta">{provider}</div>
                </div>
                <div className="pr">↗</div>
              </a>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t("Tours, tickets & travel SIM", "行程、门票与旅行SIM卡")}</h3>
          <div className="opts">
            {extras.map(([title, sub, url]) => (
              <a
                key={title}
                className="opt stay"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
              >
                <div>
                  <div className="nm">{language === "zh-CN" ? title.replace("Tours & activities in", "当地行程与活动：").replace("eSIM", "旅行SIM卡") : title}</div>
                  <div className="meta">{language === "zh-CN" ? "门票、体验及即时旅行网络服务" : sub}</div>
                </div>
                <div className="pr">↗</div>
              </a>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t(`${state.days}-day itinerary`, `${state.days}天行程`)}</h3>
          <div className="timeline">
            {daysPlan.map((day) => (
              <div key={day.day} className="day">
                <h4>
                  <span>{t(`Day ${day.day}`, `第${day.day}天`)}</span> · {day.title}
                </h4>
                <ul>
                  {day.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t("Must try food", "必尝美食")}</h3>
          <div className="chips food-chips">
            {destinationItems(d.id, d.eat, "food", language).map((x) => (
              <span key={x} className="chip">
                🍲 {x}
              </span>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>{t("Best time", "最佳季节")}</h3>
          <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
            <b style={{ color: "var(--green)" }}>{t("Peak:", "最佳：")}</b>{" "}
            {d.best.map((m) => language === "zh-CN" ? MONTH_NAMES_ZH[m - 1] : SHORT_MONTHS[m - 1]).join(language === "zh-CN" ? "、" : ", ")}
            {d.avoid.length > 0 && (
              <>
                {" "}
                · <b style={{ color: "var(--red)" }}>{t("Avoid:", "不建议：")}</b>{" "}
                {d.avoid.map((m) => language === "zh-CN" ? MONTH_NAMES_ZH[m - 1] : SHORT_MONTHS[m - 1]).join(language === "zh-CN" ? "、" : ", ")}
              </>
            )}
          </p>
        </div>

        <div className="section">
          <h3>{t("Good to know", "实用提示")}</h3>
          <ul className="list">
            {destinationItems(d.id, d.tips, "tips", language).map((x) => (
              <li key={x}>{localizeMoneyText(x, currency, language)}</li>
            ))}
            {destinationItems(d.id, d.skip, "skip", language).map((x) => (
              <li key={x} style={{ color: "var(--amber)" }}>
                {t("Skip:", "避免：")} {localizeMoneyText(x, currency, language)}
              </li>
            ))}
          </ul>
          <p className="muted small" style={{ marginTop: 8 }}>
            {t("Full static guide:", "完整攻略：")}{" "}
            <Link href={`/guides/${d.id}/`} style={{ color: "var(--accent-2)" }}>
              {destinationName(d.id, d.name, language)} {t("budget & itinerary guide", "预算与行程攻略")} →
            </Link>
          </p>
        </div>

        <div className="section">
          <h3>{t("Split with your group", "同行分账")}</h3>
          <div className="split">
            <div className="split-row">
              <span>{t("Travellers sharing", "同行人数")}</span>
              <div className="stepper">
                <button
                  type="button"
                  id="splitMinus"
                  onClick={() => onAdjustTravelers(-1)}
                >
                  −
                </button>
                <span>{n}</span>
                <button
                  type="button"
                  id="splitPlus"
                  onClick={() => onAdjustTravelers(1)}
                >
                  +
                </button>
              </div>
            </div>
            <div className="split-total">
              <span>{t("Each person pays", "每人支付")}</span>
              <b>{fmt(cost.total)}</b>
            </div>
            <div
              className="split-total"
              style={{ border: "none", paddingTop: 4, marginTop: 0 }}
            >
              <span className="muted">{t("Group total", "全团总计")}</span>
              <span>{fmt(cost.total * n)}</span>
            </div>
          </div>
          <div className="actions">
            <a
              className="btn-wa"
              id="waPlanBtn"
              href={waUrl(fullPlanText)}
              target="_blank"
              rel="noopener noreferrer"
            >
              📲 {t("Share on WhatsApp", "WhatsApp分享")}
            </a>
            <button
              className="btn-ghost"
              type="button"
              id="copyBtn"
              onClick={() => onCopyPlan(fullPlanText)}
            >
              📋 {t("Copy trip plan", "复制旅行计划")}
            </button>
          </div>
        </div>

        <p className="note">
          {t(
            `Flight fares marked 📡 Live come from recent searches via Travelpayouts / Aviasales; all other costs (trains, buses, stays, food, activities) are estimates for ${n} ${n === 1 ? "person" : "people"} on a ${state.stay} budget. Click through to confirm exact dates before booking. Some links are affiliate links, so we may earn a small commission at no extra cost to you.`,
            `标有 📡 实时 的机票来自 Travelpayouts / Aviasales 最近查询；火车、巴士、住宿、餐饮与活动均为 ${n} 人的 ${state.stay === "budget" ? "经济" : state.stay === "hostel" ? "青旅" : state.stay === "mid" ? "中高档" : "豪华"}旅行估算。预订前请点击核实具体日期。部分链接为联盟链接，不增加你的费用。`
          )}
        </p>
      </div>
    </>
  );
}
