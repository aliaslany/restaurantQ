import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useLanguage } from '../i18n/LanguageContext';
import type { VenueSummary } from '../types';

interface VenueMapProps {
  venues: VenueSummary[];
  userLocation?: { lat: number; lng: number } | null;
  heightClass?: string;
}

function gradeColor(grade?: string): string {
  if (!grade) return '#475569';
  if (grade.startsWith('A')) return '#059669';
  if (grade.startsWith('B')) return '#0284c7';
  if (grade === 'C') return '#d97706';
  return '#e11d48';
}

export default function VenueMap({
  venues,
  userLocation,
  heightClass = 'h-[420px]',
}: VenueMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const { pick, lang } = useLanguage();

  useEffect(() => {
    if (!containerRef.current) return;

    const centerLat = venues.length === 1 ? venues[0].latitude : userLocation?.lat ?? 35.7037;
    const centerLng = venues.length === 1 ? venues[0].longitude : userLocation?.lng ?? 51.4122;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: venues.length === 1 ? 15 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#0f172a',
        fillColor: '#3b82f6',
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(lang === 'fa' ? 'مبدا جستجوی شما' : 'Search Origin')
        .addTo(map);
    }

    const bounds: Array<[number, number]> = [];
    for (const v of venues) {
      if (!Number.isFinite(v.latitude) || !Number.isFinite(v.longitude)) continue;
      bounds.push([v.latitude, v.longitude]);
      const grade = v.snapshot?.grade || 'B';
      const score = v.snapshot?.overallScore?.toFixed(1) || '—';
      const color = gradeColor(grade);

      const marker = L.circleMarker([v.latitude, v.longitude], {
        radius: 10,
        color: '#ffffff',
        fillColor: color,
        fillOpacity: 0.95,
        weight: 2.5,
      }).addTo(map);

      const popupHtml = `
        <div style="min-width:170px; font-family: Vazirmatn, sans-serif; direction: ${lang === 'fa' ? 'rtl' : 'ltr'}">
          <div style="font-weight:800; font-size:13px; color:#0f172a">${pick(v.nameFa, v.nameEn)}</div>
          <div style="font-size:11px; color:#475569; margin-top:2px">${pick(v.category.nameFa, v.category.nameEn)}</div>
          <div style="margin-top:6px; display:flex; align-items:center; gap:6px;">
            <span style="background:${color}; color:white; padding:2px 7px; border-radius:6px; font-size:11px; font-weight:700">${grade} (${score})</span>
            ${v.suggestion?.distanceKm != null ? `<span style="font-size:11px; color:#334155">${v.suggestion.distanceKm} km</span>` : ''}
          </div>
          <a href="#/venues/${v.slug}" style="display:inline-block; margin-top:8px; color:#059669; font-weight:700; font-size:11px; text-decoration:none">
            ${lang === 'fa' ? 'مشاهده تحلیل کامل ←' : 'Open Quality Dossier →'}
          </a>
        </div>
      `;
      marker.bindPopup(popupHtml);
    }

    if (venues.length > 1 && bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36] });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [venues, userLocation, lang]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm ${heightClass}`}
    />
  );
}
