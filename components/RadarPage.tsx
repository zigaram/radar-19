"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import Player from "./Player";
import Sidebar from "./Sidebar";
import type { RadarFrame, RainViewerData, WeatherCurrent, ForecastDaily } from "@/lib/types";
import type { RadarMapHandle } from "./RadarMap";
import { CITIES, formatTime } from "@/lib/utils";

const RadarMap = dynamic(() => import("./RadarMap"), { ssr: false });

const NAV_ITEMS = [
  { label: "Radar", key: "radar", active: true },
  { label: "Opozorila", key: "opozorila", active: false },
  { label: "Napoved", key: "napoved", active: false },
  { label: "Nevihte", key: "nevihte", active: false },
  { label: "Mesta", key: "mesta", active: false },
];

export default function RadarPage() {
  const mapRef = useRef<RadarMapHandle>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const framesRef = useRef<RadarFrame[]>([]);
  const posRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef(500);
  const apiHostRef = useRef("");

  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const [opacity, setOpacity] = useState(75);
  const [loading, setLoading] = useState(true);
  const [preloaded, setPreloaded] = useState(false);
  const [activeNav, setActiveNav] = useState("radar");
  const [showCities, setShowCities] = useState(true);
  const [weather, setWeather] = useState<WeatherCurrent | null>(null);
  const [forecast, setForecast] = useState<ForecastDaily | null>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [radarError, setRadarError] = useState(false);
  const [weatherError, setWeatherError] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number; name: string }>({ lat: 46.05, lon: 14.51, name: "Ljubljana" });

  framesRef.current = frames;
  posRef.current = pos;
  playingRef.current = playing;
  speedRef.current = speed;

  const fetchRadarData = useCallback((silent = false) => {
    if (!silent) {
      setLoading(true);
      setPreloaded(false);
    }
    setRadarError(false);
    fetch(`https://api.rainviewer.com/public/weather-maps.json?_=${Date.now()}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("API error");
        return r.json();
      })
      .then((data: RainViewerData) => {
        const newFrames = [
          ...(data.radar?.past ?? []),
          ...(data.radar?.nowcast ?? []),
        ];
        // Debug: log frame times to verify freshness
        if (newFrames.length > 0) {
          const first = new Date(newFrames[0].time * 1000).toISOString();
          const last = new Date(newFrames[newFrames.length - 1].time * 1000).toISOString();
          console.log(`[RadarskaSlika] Fetched ${newFrames.length} frames: ${first} → ${last} (now: ${new Date().toISOString()})`);
        }
        if (newFrames.length === 0) throw new Error("No frames");

        // For silent refresh: check if data actually changed
        const oldFrames = framesRef.current;
        const lastOldTime = oldFrames.length > 0 ? oldFrames[oldFrames.length - 1].time : 0;
        const lastNewTime = newFrames[newFrames.length - 1].time;

        if (silent && lastOldTime === lastNewTime) {
          // Data hasn't changed, skip update
          return;
        }

        apiHostRef.current = data.host;
        framesRef.current = newFrames;
        setFrames(newFrames);
        setLoading(false);

        // For silent refresh: maintain relative position if playing, else go to last
        const last = newFrames.length - 1;
        if (!silent || !playingRef.current) {
          posRef.current = last;
          setPos(last);
        }

        // Preload and show
        setTimeout(() => {
          mapRef.current?.preloadFrames(newFrames, data.host);
          setTimeout(() => {
            if (!playingRef.current) {
              mapRef.current?.showFrame(posRef.current, newFrames, data.host);
            }
            setPreloaded(true);
          }, 1500);
        }, 800);
      })
      .catch(() => {
        if (!silent) setLoading(false);
        setRadarError(true);
      });
  }, []);

  // Initial fetch
  useEffect(() => { fetchRadarData(false); }, [fetchRadarData]);

  // Periodic refresh every 5 minutes (silent)
  useEffect(() => {
    const interval = setInterval(() => fetchRadarData(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchRadarData]);

  const fetchWeatherData = useCallback((lat: number, lon: number) => {
    setWeatherError(false);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,weather_code&wind_speed_unit=kmh`, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => setWeather(d.current))
      .catch(() => setWeatherError(true));
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FLjubljana`, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => setForecast(d.daily))
      .catch(() => setWeatherError(true));
  }, []);

  useEffect(() => { fetchWeatherData(userLocation.lat, userLocation.lon); }, [fetchWeatherData, userLocation]);

  // Refresh weather every 15 minutes
  useEffect(() => {
    const interval = setInterval(() => fetchWeatherData(userLocation.lat, userLocation.lon), 15 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchWeatherData, userLocation]);

  // Try geolocation on mount
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // Find nearest city from CITIES list for display name
        let nearest = "Moja lokacija";
        let minDist = Infinity;
        for (const c of CITIES) {
          const d = Math.hypot(c.lat - latitude, c.lng - longitude);
          if (d < minDist) { minDist = d; nearest = c.name; }
        }
        // Only use if reasonably close to Slovenia (within ~2 degrees)
        if (latitude > 44.5 && latitude < 47.5 && longitude > 13 && longitude < 17) {
          setUserLocation({ lat: latitude, lon: longitude, name: minDist < 0.15 ? nearest : "Moja lokacija" });
        }
      },
      () => { /* silently keep default Ljubljana */ },
      { timeout: 5000, maximumAge: 300000 }
    );
  }, []);

  useEffect(() => { mapRef.current?.setRadarOpacity(opacity / 100); }, [opacity]);
  useEffect(() => { mapRef.current?.toggleCities(showCities); }, [showCities]);

  const doAnimate = useCallback(() => {
    if (!playingRef.current) return;
    const frs = framesRef.current;
    if (!frs.length) return;
    const next = (posRef.current + 1) % frs.length;
    posRef.current = next;
    setPos(next);
    mapRef.current?.showFrame(next, frs, apiHostRef.current);
    const delay = next === 0 ? speedRef.current * 2 : speedRef.current;
    animTimerRef.current = setTimeout(doAnimate, delay);
  }, []);

  function togglePlay() {
    const nowPlaying = !playingRef.current;
    playingRef.current = nowPlaying;
    setPlaying(nowPlaying);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    if (nowPlaying && framesRef.current.length > 0)
      animTimerRef.current = setTimeout(doAnimate, speedRef.current);
  }

  function step(delta: number) {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    playingRef.current = false;
    setPlaying(false);
    const frs = framesRef.current;
    if (!frs.length) return;
    const next = Math.max(0, Math.min(posRef.current + delta, frs.length - 1));
    posRef.current = next;
    setPos(next);
    mapRef.current?.showFrame(next, frs, apiHostRef.current);
  }

  function onSlider(val: number) {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    playingRef.current = false;
    setPlaying(false);
    posRef.current = val;
    setPos(val);
    mapRef.current?.showFrame(val, framesRef.current, apiHostRef.current);
  }

  function handleSpeedChange(val: number) {
    setSpeed(val);
    speedRef.current = val;
  }

  function flyTo(lat: number, lng: number, zoom: number) {
    mapRef.current?.flyTo(lat, lng, zoom);
    setShowSidebar(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>

      {/* ── HEADER ── */}
      <header style={{
        background: "var(--surface)", borderBottom: "1px solid var(--border)",
        height: 52, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 14px", flexShrink: 0, zIndex: 200,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Hamburger — mobile only */}
          <button
            className="hamburger-btn"
            onClick={() => setShowMobileMenu(true)}
            style={{
              display: "none", flexDirection: "column", justifyContent: "center",
              gap: 5, width: 32, height: 32, background: "none", border: "none",
              cursor: "pointer", padding: 4, borderRadius: 6,
            }}
            aria-label="Meni"
          >
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
            <span style={{ display: "block", height: 2, width: 20, background: "var(--text)", borderRadius: 2 }} />
          </button>

          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 14.5, letterSpacing: "-0.4px" }}>
            <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#1a6bff,#0040cc)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, boxShadow: "0 2px 8px rgba(26,107,255,0.35)" }}>🌧</div>
            RadarskaSlika.com
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="desktop-nav" style={{ display: "flex", gap: 2 }}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => item.active && setActiveNav(item.key)}
              disabled={!item.active}
              style={{
                padding: "5px 10px", borderRadius: 7, fontSize: 12.5, fontWeight: 500,
                border: "none", cursor: item.active ? "pointer" : "default",
                transition: "all 0.15s", whiteSpace: "nowrap",
                background: activeNav === item.key ? "var(--accent-light)" : "transparent",
                color: !item.active ? "var(--muted)" : activeNav === item.key ? "var(--accent)" : "var(--text-secondary)",
                opacity: item.active ? 1 : 0.6,
                position: "relative",
                display: "flex", alignItems: "center", gap: 4,
              }}
            >
              {item.label}
              {!item.active && (
                <span style={{
                  fontSize: 8, fontWeight: 700, letterSpacing: 0.3,
                  background: "var(--border)", color: "var(--muted)",
                  padding: "1px 4px", borderRadius: 3,
                  textTransform: "uppercase", lineHeight: "14px",
                }}>Kmalu</span>
              )}
            </button>
          ))}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Mobile sidebar toggle */}
          <button className="mobile-info-btn" onClick={() => setShowSidebar(v => !v)} style={{
            display: "none", width: 32, height: 32, borderRadius: 8,
            border: "1px solid var(--border)",
            background: showSidebar ? "var(--accent-light)" : "var(--surface2)",
            color: showSidebar ? "var(--accent)" : "var(--text-secondary)",
            cursor: "pointer", fontSize: 13, fontWeight: 700,
            alignItems: "center", justifyContent: "center",
          }}>☁</button>

          {/* Status badge */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: radarError ? "#fef2f2" : "#f0fdf4", color: radarError ? "#dc2626" : "#15803d", borderRadius: 20, padding: "4px 10px", fontSize: 11, fontWeight: 700, letterSpacing: 0.4, flexShrink: 0 }}>
            <div style={{ width: 6, height: 6, background: radarError ? "#dc2626" : "#15803d", borderRadius: "50%" }} />
            {radarError ? "NEDOSTOPNO" : frames.length > 0 ? `RADAR · ${formatTime(frames[frames.length - 1].time)}` : "NALAGANJE"}
          </div>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, position: "relative" }}>

        {/* MAP + TOOLBAR + PLAYER */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>

          {/* Toolbar — desktop only */}
          <div className="desktop-toolbar" style={{
            background: "var(--surface)", borderBottom: "1px solid var(--border)",
            padding: "8px 16px", display: "flex", alignItems: "center",
            justifyContent: "space-between", flexShrink: 0,
          }}>
            <div>
              <div style={{ fontSize: 10.5, color: "var(--muted)", fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.5 }}>Padavine · Slovenija & Balkan</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 1 }}>Radarska Animacija</div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
                  <span style={{ width: 13, height: 13, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />Nalaganje…
                </span>
              ) : radarError ? (
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  <span style={{ color: "#dc2626", fontWeight: 600 }}>✕ Napaka pri nalaganju</span>
                  <button onClick={() => fetchRadarData(false)} style={{
                    fontSize: 11, fontWeight: 600, color: "var(--accent)",
                    background: "var(--accent-light)", border: "1px solid var(--accent)",
                    borderRadius: 6, padding: "3px 8px", cursor: "pointer",
                  }}>Poskusi znova</button>
                </span>
              ) : (
                <span style={{ fontSize: 11, color: "#10b981", fontWeight: 600 }}>✓ {frames.length} okvirjev naloženih</span>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--text-secondary)" }}>
                <span style={{ fontWeight: 500 }}>Prosojnost</span>
                <input type="range" min={20} max={100} value={opacity}
                  onChange={(e) => setOpacity(parseInt(e.target.value))}
                  style={{ width: 72, background: `linear-gradient(90deg, var(--accent) ${opacity}%, var(--border) ${opacity}%)` }} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, width: 28, color: "var(--muted)" }}>{opacity}%</span>
              </div>
            </div>
          </div>

          {/* MAP */}
          <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
            <RadarMap ref={mapRef} opacity={opacity / 100} />
            {/* Error overlay */}
            {radarError && !loading && (
              <div className="radar-error-overlay" style={{
                position: "absolute", inset: 0, zIndex: 100,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                backdropFilter: "blur(4px)",
                gap: 12, padding: 24,
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 22,
                }}>⚠️</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text)", textAlign: "center" }}>
                  Radarski podatki trenutno niso dostopni
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", textAlign: "center", maxWidth: 320 }}>
                  Prišlo je do napake pri povezavi z RainViewer. Preverite internetno povezavo in poskusite znova.
                </div>
                <button onClick={() => fetchRadarData(false)} style={{
                  marginTop: 4, fontSize: 13, fontWeight: 600,
                  color: "white", background: "var(--accent)",
                  border: "none", borderRadius: 8,
                  padding: "10px 20px", cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(26,107,255,0.3)",
                  transition: "opacity 0.15s",
                }}>Poskusi znova</button>
              </div>
            )}
          </div>

          {/* PLAYER */}
          <Player
            frames={frames} pos={pos} playing={playing} speed={speed} preloaded={preloaded}
            onTogglePlay={togglePlay} onStep={step} onSlider={onSlider} onSpeedChange={handleSpeedChange}
          />
        </div>

        {/* SIDEBAR — desktop right, mobile bottom sheet */}
        <div className={`sidebar-wrap${showSidebar ? " sidebar-open" : ""}`}>
          <Sidebar
            weather={weather} forecast={forecast}
            weatherError={weatherError}
            onRetryWeather={() => fetchWeatherData(userLocation.lat, userLocation.lon)}
            locationName={userLocation.name}
            showCities={showCities}
            onToggleCities={() => setShowCities(v => !v)}
            onFlyTo={flyTo}
            onClose={() => setShowSidebar(false)}
          />
        </div>

        {/* Mobile sidebar backdrop */}
        {showSidebar && (
          <div onClick={() => setShowSidebar(false)} style={{
            display: "none",
            position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 149,
          }} className="mobile-backdrop" />
        )}
      </div>

      {/* ── MOBILE FULLSCREEN MENU ── */}
      {showMobileMenu && (
        <div style={{
          position: "fixed", inset: 0, background: "var(--surface)", zIndex: 500,
          display: "flex", flexDirection: "column",
        }}>
          {/* Menu header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 18px", height: 60,
            borderBottom: "1px solid var(--border)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15 }}>
              <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#1a6bff,#0040cc)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>🌧</div>
              RadarskaSlika.com
            </div>
            <button onClick={() => setShowMobileMenu(false)} style={{
              width: 36, height: 36, borderRadius: 10, border: "1px solid var(--border)",
              background: "var(--surface2)", cursor: "pointer", fontSize: 18,
              display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text)",
            }}>✕</button>
          </div>

          {/* Menu items */}
          <div style={{ flex: 1, padding: "12px 0", overflowY: "auto" }}>
            {NAV_ITEMS.map((item) => (
              <button key={item.key} onClick={() => {
                if (item.active) {
                  setActiveNav(item.key);
                  setShowMobileMenu(false);
                }
              }} disabled={!item.active} style={{
                width: "100%", padding: "16px 22px", textAlign: "left",
                border: "none",
                background: activeNav === item.key ? "var(--accent-light)" : "transparent",
                color: !item.active ? "var(--muted)" : activeNav === item.key ? "var(--accent)" : "var(--text)",
                fontSize: 17, fontWeight: activeNav === item.key ? 600 : 400,
                cursor: item.active ? "pointer" : "default",
                borderRadius: 0,
                borderLeft: `3px solid ${activeNav === item.key ? "var(--accent)" : "transparent"}`,
                opacity: item.active ? 1 : 0.6,
                display: "flex", alignItems: "center", gap: 8,
              }}>
                {item.label}
                {!item.active && (
                  <span style={{
                    fontSize: 9, fontWeight: 700, letterSpacing: 0.3,
                    background: "var(--border)", color: "var(--muted)",
                    padding: "2px 6px", borderRadius: 4,
                    textTransform: "uppercase",
                  }}>Kmalu</span>
                )}
              </button>
            ))}
          </div>

          {/* Footer */}
          <div style={{ padding: "16px 22px", borderTop: "1px solid var(--border)", fontSize: 11, color: "var(--muted)" }}>
            Vir: RainViewer · Open-Meteo
          </div>
        </div>
      )}
    </div>
  );
}
