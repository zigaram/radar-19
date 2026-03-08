"use client";

import { formatTime, formatDate } from "@/lib/utils";
import type { RadarFrame } from "@/lib/types";

const SLIDER_STEPS = 1000;

interface Props {
  frames: RadarFrame[];
  pos: number;
  playing: boolean;
  speed: number;
  preloaded: boolean;
  onTogglePlay: () => void;
  onStep: (delta: number) => void;
  onSlider: (val: number) => void;
  onSpeedChange: (val: number) => void;
}

export default function Player({
  frames, pos, playing, speed, preloaded,
  onTogglePlay, onStep, onSlider, onSpeedChange,
}: Props) {
  const currentFrame = frames[pos];
  const sliderVal = frames.length > 1 ? Math.round((pos / (frames.length - 1)) * SLIDER_STEPS) : 0;
  const sliderPct = (sliderVal / SLIDER_STEPS) * 100;
  const sliderToFrame = (val: number) => Math.round((val / SLIDER_STEPS) * (frames.length - 1));

  const nowcastStart = Math.max(0, frames.length - 3);
  let frameLabel = "";
  if (frames.length > 0) {
    if (pos >= nowcastStart && frames.length > 3) frameLabel = "NAPOVED";
    else if (pos === frames.length - 1) frameLabel = "ZDAJ";
    else frameLabel = "PRETEKLOST";
  }

  const labelColor = frameLabel === "NAPOVED"
    ? { bg: "#eff6ff", color: "#1d4ed8" }
    : frameLabel === "ZDAJ"
    ? { bg: "#f0fdf4", color: "#15803d" }
    : { bg: "#f8f9fb", color: "#64748b" };

  return (
    <div style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", padding: "10px 14px 12px", flexShrink: 0 }}>

      {/* ── ROW 1: timestamp + label + status ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ fontFamily: "'DM Mono', monospace" }}>
            {currentFrame ? (
              <>
                <span style={{ fontSize: 21, fontWeight: 500, letterSpacing: 1, color: "var(--text)" }}>{formatTime(currentFrame.time)}</span>
                <span style={{ fontSize: 11, color: "var(--muted)", marginLeft: 7 }}>{formatDate(currentFrame.time)}</span>
              </>
            ) : (
              <span style={{ fontSize: 13, color: "var(--muted)" }}>Čakam podatke…</span>
            )}
          </div>
          {frameLabel && (
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: 0.5, padding: "3px 7px", borderRadius: 5, background: labelColor.bg, color: labelColor.color }}>{frameLabel}</span>
          )}
          {!preloaded && frames.length > 0 && (
            <span style={{ fontSize: 10, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 10, height: 10, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />
              Prednalagam…
            </span>
          )}
        </div>

        {/* Speed selector — visible on desktop only via CSS */}
        <select value={speed} onChange={(e) => onSpeedChange(parseInt(e.target.value))}
          className="speed-select"
          style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)", padding: "5px 7px", borderRadius: 8, cursor: "pointer" }}>
          <option value={1200}>0.5×</option>
          <option value={600}>1×</option>
          <option value={300}>2×</option>
          <option value={150}>4×</option>
        </select>
      </div>

      {/* ── TIMELINE ── */}
      <div style={{ marginBottom: 6 }}>
        {frames.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            {Array.from({ length: 7 }, (_, i) => {
              const idx = Math.round((i / 6) * (frames.length - 1));
              const isNow = idx === frames.length - 1;
              return (
                <span key={i} style={{ fontSize: 9, color: isNow ? "var(--accent)" : "var(--muted)", fontFamily: "'DM Mono', monospace", fontWeight: isNow ? 700 : 400 }}>
                  {formatTime(frames[Math.min(idx, frames.length - 1)].time)}
                </span>
              );
            })}
          </div>
        )}
        <input type="range" min={0} max={SLIDER_STEPS} value={sliderVal}
          onChange={(e) => onSlider(sliderToFrame(parseInt(e.target.value)))}
          aria-label="Časovnica radarskih okvirjev"
          aria-valuemin={0}
          aria-valuemax={SLIDER_STEPS}
          aria-valuenow={sliderVal}
          aria-valuetext={currentFrame ? `${formatTime(currentFrame.time)} — ${frameLabel}` : "Ni podatkov"}
          style={{ background: `linear-gradient(90deg, var(--accent) ${sliderPct}%, var(--border) ${sliderPct}%)` }} />
      </div>

      {/* ── ROW 2: controls ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 9.5, color: "var(--muted)" }}>
          {frames.length > 0 && <span>{formatTime(frames[0].time)} – {formatTime(frames[frames.length - 1].time)}</span>}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <CtrlBtn onClick={() => onStep(-(frames.length))} title="Na začetek" ariaLabel="Na začetek">⏮</CtrlBtn>
          <CtrlBtn onClick={() => onStep(-5)} ariaLabel="5 okvirjev nazaj">«</CtrlBtn>
          <CtrlBtn onClick={() => onStep(-1)} ariaLabel="Prejšnji okvir">‹</CtrlBtn>
          <button
            onClick={onTogglePlay}
            disabled={!frames.length || !preloaded}
            aria-label={playing ? "Pavza" : "Predvajaj"}
            style={{
              width: 38, height: 38, borderRadius: 10,
              background: !frames.length || !preloaded ? "#d1d5db" : playing ? "#dc2626" : "var(--accent)",
              border: "none",
              cursor: (frames.length && preloaded) ? "pointer" : "default",
              color: "white", fontSize: 14,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: (frames.length && preloaded) ? "0 2px 10px rgba(26,107,255,0.35)" : "none",
              transition: "all 0.2s",
            }}
          >{playing ? "⏸" : "▶"}</button>
          <CtrlBtn onClick={() => onStep(1)} ariaLabel="Naslednji okvir">›</CtrlBtn>
          <CtrlBtn onClick={() => onStep(5)} ariaLabel="5 okvirjev naprej">»</CtrlBtn>
          <CtrlBtn onClick={() => onStep(frames.length)} title="Na konec" ariaLabel="Na konec">⏭</CtrlBtn>

          {/* Speed — mobile inline */}
          <select value={speed} onChange={(e) => onSpeedChange(parseInt(e.target.value))}
            className="speed-select-mobile"
            style={{ display: "none", fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)", padding: "5px 6px", borderRadius: 8, cursor: "pointer", marginLeft: 3 }}>
            <option value={1200}>0.5×</option>
            <option value={600}>1×</option>
            <option value={300}>2×</option>
            <option value={150}>4×</option>
          </select>
        </div>


      </div>
    </div>
  );
}

function CtrlBtn({ onClick, children, title, ariaLabel }: { onClick: () => void; children: React.ReactNode; title?: string; ariaLabel?: string }) {
  return (
    <button onClick={onClick} title={title} aria-label={ariaLabel} style={{
      width: 30, height: 30, borderRadius: 7,
      border: "1px solid var(--border)", background: "var(--surface)",
      cursor: "pointer", fontSize: 12, color: "var(--text-secondary)",
      display: "flex", alignItems: "center", justifyContent: "center",
      transition: "background 0.1s",
    }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface2)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
    >{children}</button>
  );
}
