"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import type { RadarFrame } from "@/lib/types";
import { CITIES, SMALL_CITIES } from "@/lib/utils";

export interface RadarMapHandle {
  showFrame: (idx: number, frames: RadarFrame[], host: string) => void;
  flyTo: (lat: number, lng: number, zoom: number) => void;
  toggleCities: (show: boolean) => void;
  setRadarOpacity: (val: number) => void;
  preloadFrames: (frames: RadarFrame[], host: string) => void;
}

interface Props { opacity: number; }

// We keep N tile layers (one per frame), all added to map, only opacity toggled
// This avoids add/remove flicker completely

const RadarMap = forwardRef<RadarMapHandle, Props>(function RadarMap({ opacity }, ref) {
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const frameLayersRef = useRef<any[]>([]); // one tileLayer per frame
  const currentIdxRef = useRef<number>(-1);
  const opacityRef = useRef(opacity);
  const cityMarkersRef = useRef<any[]>([]);
  const smallCityMarkersRef = useRef<any[]>([]);
  const animFrameRef = useRef<number>(0);

  opacityRef.current = opacity;

  useEffect(() => {
    if (mapRef.current || !mapDivRef.current) return;

    import("leaflet").then((L) => {
      const map = L.map(mapDivRef.current!, {
        zoomControl: false,
        attributionControl: true,
        maxZoom: 12,
        minZoom: 4,
      }).setView([46.1, 14.8], 7);

      L.control.zoom({ position: "topright" }).addTo(map);

      // Base map without labels
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png", {
        attribution: "© OpenStreetMap © CartoDB",
        subdomains: "abcd",
        maxZoom: 18,
        zIndex: 1,
      }).addTo(map);

      // Labels on top (zIndex above radar)
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd",
        maxZoom: 18,
        zIndex: 30,
      }).addTo(map);

      mapRef.current = map;

      // City dots
      const bigDot = L.divIcon({
        html: `<div style="width:7px;height:7px;background:#1a6bff;border:2px solid white;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>`,
        className: "", iconAnchor: [3, 3],
      });
      cityMarkersRef.current = CITIES.map((c) =>
        L.marker([c.lat, c.lng], { icon: bigDot, zIndexOffset: 200 }).addTo(map)
      );

      const smallDot = L.divIcon({
        html: `<div style="width:5px;height:5px;background:#60a5fa;border:1.5px solid white;border-radius:50%;box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>`,
        className: "", iconAnchor: [2, 2],
      });
      smallCityMarkersRef.current = SMALL_CITIES.map((c) =>
        L.marker([c.lat, c.lng], { icon: smallDot, zIndexOffset: 100 })
      );

      map.on("zoomend", () => {
        const zoom = map.getZoom();
        smallCityMarkersRef.current.forEach((m) => {
          if (zoom >= 9) { if (!map.hasLayer(m)) m.addTo(map); }
          else { if (map.hasLayer(m)) map.removeLayer(m); }
        });
      });
    });

    return () => {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, []);

  useImperativeHandle(ref, () => ({
    preloadFrames(frames: RadarFrame[], host: string) {
      if (!mapRef.current) return;
      import("leaflet").then((L) => {
        // Remove old frame layers
        frameLayersRef.current.forEach((l) => {
          if (mapRef.current?.hasLayer(l)) mapRef.current.removeLayer(l);
        });
        frameLayersRef.current = [];

        // Create one tile layer per frame, all invisible initially
        frames.forEach((frame, i) => {
          const url = `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.webp`;
          const layer = L.tileLayer(url, {
            tileSize: 256,
            opacity: 0,
            zIndex: 10,
            maxNativeZoom: 6,
            maxZoom: 12,
          });
          layer.addTo(mapRef.current);
          frameLayersRef.current[i] = layer;
        });

        // Preload by showing first frame briefly
        if (frameLayersRef.current[frames.length - 1]) {
          frameLayersRef.current[frames.length - 1].setOpacity(opacityRef.current);
          currentIdxRef.current = frames.length - 1;
        }
      });
    },

    showFrame(idx: number, frames: RadarFrame[], host: string) {
      if (!mapRef.current) return;
      const layers = frameLayersRef.current;
      if (!layers[idx]) return;

      const prevIdx = currentIdxRef.current;

      if (prevIdx === idx) return;

      // Cancel any ongoing animation
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

      const targetOpacity = opacityRef.current;
      const FADE_DURATION = 120; // ms — short crossfade
      const startTime = performance.now();

      const prevLayer = prevIdx >= 0 ? layers[prevIdx] : null;
      const nextLayer = layers[idx];

      // Instantly show new frame, fade out old
      nextLayer.setOpacity(targetOpacity);
      currentIdxRef.current = idx;

      if (prevLayer) {
        const fadeOut = (now: number) => {
          const elapsed = now - startTime;
          const t = Math.min(elapsed / FADE_DURATION, 1);
          const op = targetOpacity * (1 - t);
          prevLayer.setOpacity(op);
          if (t < 1) {
            animFrameRef.current = requestAnimationFrame(fadeOut);
          } else {
            prevLayer.setOpacity(0);
          }
        };
        animFrameRef.current = requestAnimationFrame(fadeOut);
      }
    },

    flyTo(lat: number, lng: number, zoom: number) {
      mapRef.current?.flyTo([lat, lng], zoom, { duration: 1.2 });
    },

    toggleCities(show: boolean) {
      if (!mapRef.current) return;
      cityMarkersRef.current.forEach((m) => {
        if (show) m.addTo(mapRef.current);
        else mapRef.current.removeLayer(m);
      });
    },

    setRadarOpacity(val: number) {
      opacityRef.current = val;
      const layers = frameLayersRef.current;
      layers.forEach((l, i) => {
        l.setOpacity(i === currentIdxRef.current ? val : 0);
      });
    },
  }));

  return (
    <div ref={mapDivRef} style={{ width: "100%", height: "100%" }} />
  );
});

export default RadarMap;
