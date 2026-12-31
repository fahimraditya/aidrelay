"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { BAND_STYLES, formatWib } from "@/lib/format";
import type { ClusterCase } from "@/lib/types";

const TANGERANG_CENTER: [number, number] = [-6.21, 106.62];

function MapController({ cases, selectedId }: { cases: ClusterCase[]; selectedId: string | null }) {
  const map = useMap();
  const idsKey = cases.map((c) => c.id).join("|");

  useEffect(() => {
    const points = cases
      .filter((c) => c.locationNormalized)
      .map((c) => [c.locationNormalized!.lat, c.locationNormalized!.lng] as [number, number]);
    if (!points.length) {
      map.setView(TANGERANG_CENTER, 11);
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    map.fitBounds(L.latLngBounds(points).pad(0.28), { animate: false });
    // Only refit when the set of cases changes, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, map]);

  useEffect(() => {
    if (!selectedId) return;
    const c = cases.find((x) => x.id === selectedId);
    if (c?.locationNormalized) {
      map.flyTo([c.locationNormalized.lat, c.locationNormalized.lng], Math.max(map.getZoom(), 13), { duration: 0.6 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, map]);

  return null;
}

export interface TriageMapProps {
  cases: ClusterCase[];
  selectedId: string | null;
  onSelect: (caseId: string) => void;
}

export default function TriageMap({ cases, selectedId, onSelect }: TriageMapProps) {
  const mapped = useMemo(() => {
    const groups = new Map<string, ClusterCase[]>();
    for (const c of cases) {
      if (!c.locationNormalized) continue;
      const key = `${c.locationNormalized.lat},${c.locationNormalized.lng}`;
      groups.set(key, [...(groups.get(key) ?? []), c]);
    }
    const out: Array<{ c: ClusterCase; lat: number; lng: number }> = [];
    groups.forEach((group) => {
      group.forEach((c, i) => {
        const angle = i * 2.3;
        const radius = i === 0 ? 0 : 0.0065;
        out.push({
          c,
          lat: c.locationNormalized!.lat + Math.sin(angle) * radius,
          lng: c.locationNormalized!.lng + Math.cos(angle) * radius,
        });
      });
    });
    return out;
  }, [cases]);

  const unmapped = cases.filter((c) => !c.locationNormalized).length;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[22px] border border-line bg-[#e9e4d8]">
      <MapContainer center={TANGERANG_CENTER} zoom={11} scrollWheelZoom={false} className="h-full w-full" zoomControl>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController cases={cases} selectedId={selectedId} />
        {mapped.map(({ c, lat, lng }) => {
          const style = BAND_STYLES[c.priority.band];
          const selected = c.id === selectedId;
          const icon = L.divIcon({
            className: "aid-marker",
            html: `<div class="aid-pin ${selected ? "selected" : ""}" style="background:${style.hex}"><span>${c.priority.band}</span></div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 30],
            popupAnchor: [0, -28],
          });
          return (
            <Marker
              key={c.id}
              position={[lat, lng]}
              icon={icon}
              eventHandlers={{ click: () => onSelect(c.id) }}
              zIndexOffset={selected ? 1000 : 0}
            >
              <Popup>
                <div className="w-56 space-y-1.5 font-sans">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold" style={{ background: style.bg, color: style.hex }}>
                      {c.priority.band} · {c.priority.score}
                    </span>
                    <span className="text-[10px] text-muted">{formatWib(c.earliestTimestamp)} WIB</span>
                  </div>
                  <p className="text-xs leading-snug font-semibold text-ink">{c.summary}</p>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    className="w-full rounded-lg bg-forest px-2 py-1.5 text-[11px] font-bold text-white hover:bg-forest-deep"
                  >
                    Open case
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {unmapped > 0 && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-full border border-line bg-paper/95 px-3 py-1.5 text-[11px] font-semibold text-muted shadow-sm">
          {unmapped} case{unmapped > 1 ? "s" : ""} need a pin
        </div>
      )}
    </div>
  );
}
