import { useEffect, useRef } from 'react';
import L from 'leaflet';

function createPinIcon(isSelected) {
  return L.divIcon({
    className: 'eth-map-pin',
    html: `<div class="eth-pin-dot${isSelected ? ' eth-pin-dot--selected' : ''}"></div>`,
    iconSize: isSelected ? [24, 24] : [18, 18],
    iconAnchor: isSelected ? [12, 12] : [9, 9],
  });
}

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Interactive Leaflet map rendering business markers, popups linking to Business Details,
 * and bi-directional selection synced with the listings grid.
 */
export function MapView({
  businesses = [],
  selectedId = null,
  center = [9.0192, 38.7525],
  zoom = 12,
  compact = false,
  onSelectBusiness,
  onNavigateDetails,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) {
      return undefined;
    }

    const map = L.map(el, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layerGroup;

    return () => {
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerRef.current;
    if (!map || !layerGroup) {
      return;
    }

    layerGroup.clearLayers();
    markersRef.current.clear();

    const validBusinesses = businesses.filter(
      (b) => Number.isFinite(Number(b.lat)) && Number.isFinite(Number(b.lng))
    );

    validBusinesses.forEach((business) => {
      const isSelected = String(business.id) === String(selectedId);
      const marker = L.marker([Number(business.lat), Number(business.lng)], {
        icon: createPinIcon(isSelected),
        title: business.name,
      });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '180px';
      popupEl.innerHTML = `
        <div style="font-weight:700;font-size:14px;color:#030712;margin-bottom:2px;">${escapeHtml(business.name)}</div>
        <div style="font-size:12px;color:#4b5563;margin-bottom:6px;">${escapeHtml(business.category)} · ${escapeHtml(business.sub_city || business.city || '')}</div>
        <div style="font-size:12px;color:#374151;margin-bottom:8px;">${escapeHtml(business.address)}</div>
        <a href="/business/${encodeURIComponent(business.id)}" data-business-link="${escapeHtml(business.id)}" style="display:inline-block;padding:4px 10px;border-radius:6px;background:#078930;color:#fff;font-size:12px;font-weight:600;text-decoration:none;">View Details</a>
      `;

      const linkEl = popupEl.querySelector('a[data-business-link]');
      if (linkEl && onNavigateDetails) {
        linkEl.addEventListener('click', (event) => {
          event.preventDefault();
          onNavigateDetails(business.id);
        });
      }

      marker.bindPopup(popupEl);
      marker.on('click', () => {
        onSelectBusiness?.(business.id);
      });

      marker.addTo(layerGroup);
      markersRef.current.set(String(business.id), marker);
    });

    const selected = validBusinesses.find(
      (b) => String(b.id) === String(selectedId)
    );
    if (selected) {
      map.setView([Number(selected.lat), Number(selected.lng)], Math.max(zoom, 13));
      const marker = markersRef.current.get(String(selected.id));
      marker?.openPopup?.();
    } else if (validBusinesses.length > 0 && !compact) {
      const first = validBusinesses[0];
      map.setView([Number(first.lat), Number(first.lng)], zoom);
    } else {
      map.setView(center, zoom);
    }
  }, [businesses, selectedId, center, zoom, compact, onSelectBusiness, onNavigateDetails]);

  return (
    <div
      ref={containerRef}
      className={`map-frame${compact ? ' map-frame--compact' : ''}`}
      data-testid="leaflet-map"
      aria-label="Business locations map"
    />
  );
}

export default MapView;
