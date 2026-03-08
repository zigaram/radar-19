"use client";

import { wmoToDesc, CITIES, DAYS } from "@/lib/utils";
import type { WeatherCurrent, ForecastDaily } from "@/lib/types";

interface Props {
  weather: WeatherCurrent | null;
  forecast: ForecastDaily | null;
  weatherError: boolean;
  onRetryWeather: () => void;
  locationName: string;
  showCities: boolean;
  onToggleCities: () => void;
  onFlyTo: (lat: number, lng: number, zoom: number) => void;
  onClose?: () => void;
}

export default function Sidebar({
  weather,
  forecast,
  weatherError,
  onRetryWeather,
  locationName,
  showCities,
  onToggleCities,
  onFlyTo,
  onClose,
}: Props) {
  return (
    <div
      style={{
        background: "var(--surface)",
        borderLeft: "1px solid var(--border)",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Close button — only visible on mobile */}
      {onClose && (
        <div className="sidebar-close-btn" style={{
          display: "none", // shown via CSS on mobile
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px 8px",
          borderBottom: "1px solid var(--border)",
        }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Podatki & nastavitve</span>
          <button onClick={onClose} style={{
            width: 28, height: 28, borderRadius: 7,
            border: "1px solid var(--border)",
            background: "var(--surface2)",
            cursor: "pointer", fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "var(--text-secondary)",
          }}>✕</button>
        </div>
      )}
      {/* Current weather */}
      <Section title={`Trenutno · ${locationName}`}>
        {weather ? (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 12,
              }}
            >
              <span style={{ fontSize: 40 }}>
                {wmoToDesc(weather.weather_code).icon}
              </span>
              <div>
                <div
                  style={{ fontSize: 32, fontWeight: 300, lineHeight: 1 }}
                >
                  {Math.round(weather.temperature_2m)}°C
                </div>
                <div
                  style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}
                >
                  {wmoToDesc(weather.weather_code).desc}
                </div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 6,
              }}
            >
              {[
                ["Vlaga", `${weather.relative_humidity_2m}%`],
                ["Veter", `${Math.round(weather.wind_speed_10m)} km/h`],
                ["Padavine", `${weather.precipitation} mm`],
                ["Pritisk", `${Math.round(weather.surface_pressure)} hPa`],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    background: "var(--surface2)",
                    borderRadius: 8,
                    padding: "8px 10px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 9.5,
                      color: "var(--muted)",
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{ fontSize: 15, fontWeight: 500, marginTop: 2 }}
                  >
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : weatherError ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "8px 0" }}>
            <div style={{ fontSize: 12, color: "#dc2626", fontWeight: 500 }}>
              Vremenskih podatkov ni mogoče naložiti.
            </div>
            <button onClick={onRetryWeather} style={{
              fontSize: 11, fontWeight: 600, color: "var(--accent)",
              background: "var(--accent-light)", border: "1px solid var(--accent)",
              borderRadius: 6, padding: "4px 10px", cursor: "pointer",
            }}>Poskusi znova</button>
          </div>
        ) : (
          <Loader />
        )}
      </Section>

      {/* Warnings */}
      <Section title="Opozorila ARSO">
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <span
            style={{
              background: "#f5f3ff",
              color: "#6d28d9",
              padding: "3px 8px",
              borderRadius: 5,
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: 0.4,
              flexShrink: 0,
            }}
          >
            Kmalu
          </span>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            Integracija ARSO opozoril je v pripravi. Trenutno preverite{" "}
            <a href="https://meteo.arso.gov.si/met/sl/warning/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", textDecoration: "none" }}>
              ARSO Meteo
            </a>.
          </div>
        </div>
      </Section>

      {/* Legend */}
      <Section title="Legenda intenzivnosti">
        <div
          style={{
            height: 10,
            borderRadius: 4,
            background:
              "linear-gradient(90deg,#c8f0ff,#00bcd4,#4caf50,#ffeb3b,#ff9800,#f44336,#9c27b0)",
            marginBottom: 7,
          }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 9.5,
            color: "var(--muted)",
            fontFamily: "'DM Mono', monospace",
          }}
        >
          {["0", "Blag", "Zmeren", "Močan", "Nevihta"].map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      </Section>


      {/* City jump */}
      <Section title="Hitri skok na mesto">
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}
        >
          {CITIES.map((c) => (
            <button
              key={c.name}
              onClick={() => onFlyTo(c.lat, c.lng, 10)}
              style={{
                padding: "6px 9px",
                borderRadius: 7,
                border: "1px solid var(--border)",
                fontSize: 11.5,
                fontWeight: 500,
                cursor: "pointer",
                background: "var(--surface)",
                color: "var(--text-secondary)",
                textAlign: "left",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) =>
                Object.assign(e.currentTarget.style, {
                  background: "var(--accent-light)",
                  borderColor: "var(--accent)",
                  color: "var(--accent)",
                })
              }
              onMouseLeave={(e) =>
                Object.assign(e.currentTarget.style, {
                  background: "var(--surface)",
                  borderColor: "var(--border)",
                  color: "var(--text-secondary)",
                })
              }
            >
              📍 {c.name}
            </button>
          ))}
        </div>
      </Section>

      <div
        style={{
          padding: "10px 14px 16px",
          fontSize: 10.5,
          color: "var(--muted)",
          textAlign: "center",
        }}
      >
        Vir:{" "}
        <a
          href="https://www.rainviewer.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "var(--accent)", textDecoration: "none" }}
        >
          RainViewer
        </a>{" "}
        ·{" "}
        <a
          href="https://open-meteo.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "var(--accent)", textDecoration: "none" }}
        >
          Open-Meteo
        </a>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ borderBottom: "1px solid var(--border)" }}>
      <div
        style={{
          padding: "10px 14px 8px",
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: 0.7,
          textTransform: "uppercase",
          color: "var(--muted)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {title}
      </div>
      <div style={{ padding: "12px 14px" }}>{children}</div>
    </div>
  );
}

function Loader() {
  return (
    <div
      style={{
        color: "var(--muted)",
        fontSize: 13,
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      <div
        style={{
          width: 13,
          height: 13,
          border: "2px solid var(--border)",
          borderTopColor: "var(--accent)",
          borderRadius: "50%",
          animation: "spin 0.7s linear infinite",
          flexShrink: 0,
        }}
      />
      Nalaganje…
    </div>
  );
}
