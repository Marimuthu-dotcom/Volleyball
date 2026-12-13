import { useEffect, useRef } from 'react';
import L from 'leaflet';

export function GroundMap({
  groundLat,
  groundLng,
  radiusMeters = 50,
  groundName = 'Volleyball Ground',
  playerCoords = null,
  editable = false,
  onSelectLocation,
  heightClass = 'h-72',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const groundMarkerRef = useRef(null);
  const radiusCircleRef = useRef(null);
  const playerMarkerRef = useRef(null);
  const playerAccuracyRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = Number(groundLat) || 13.0827;
    const initialLng = Number(groundLng) || 80.2707;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 17,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const groundIcon = L.divIcon({
      className: 'courtpulse-ground-pin',
      html: `<div style="width:28px;height:28px;border-radius:9999px;background:#F97316;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([initialLat, initialLng], {
      icon: groundIcon,
      draggable: editable,
    }).addTo(map);

    marker.bindPopup(`<strong>${groundName}</strong><br/>Radius: ${radiusMeters}m`);

    const circle = L.circle([initialLat, initialLng], {
      radius: Number(radiusMeters) || 50,
      color: '#F97316',
      weight: 2,
      fillColor: '#F97316',
      fillOpacity: 0.14,
    }).addTo(map);

    if (editable && onSelectLocation) {
      map.on('click', (e) => {
        onSelectLocation({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
        });
      });
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelectLocation({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      });
    }

    mapRef.current = map;
    groundMarkerRef.current = marker;
    radiusCircleRef.current = circle;

    return () => {
      map.remove();
      mapRef.current = null;
      groundMarkerRef.current = null;
      radiusCircleRef.current = null;
      playerMarkerRef.current = null;
      playerAccuracyRef.current = null;
    };
  }, [editable]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = groundMarkerRef.current;
    const circle = radiusCircleRef.current;
    if (!map || !marker || !circle) return;

    const lat = Number(groundLat);
    const lng = Number(groundLng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    marker.setLatLng([lat, lng]);
    marker.setPopupContent(`<strong>${groundName}</strong><br/>Permitted Radius: ${radiusMeters}m`);
    circle.setLatLng([lat, lng]);
    circle.setRadius(Number(radiusMeters) || 50);

    if (!playerCoords) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [groundLat, groundLng, radiusMeters, groundName, playerCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (playerMarkerRef.current) {
      playerMarkerRef.current.remove();
      playerMarkerRef.current = null;
    }
    if (playerAccuracyRef.current) {
      playerAccuracyRef.current.remove();
      playerAccuracyRef.current = null;
    }

    if (playerCoords && !Number.isNaN(Number(playerCoords.latitude))) {
      const pLat = Number(playerCoords.latitude);
      const pLng = Number(playerCoords.longitude);
      const pAcc = Number(playerCoords.accuracy || 20);

      const playerIcon = L.divIcon({
        className: 'courtpulse-player-pin',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#16A34A;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.25);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      playerMarkerRef.current = L.marker([pLat, pLng], { icon: playerIcon })
        .addTo(map)
        .bindPopup(`<strong>Your GPS Position</strong><br/>Accuracy: ±${Math.round(pAcc)}m`);

      playerAccuracyRef.current = L.circle([pLat, pLng], {
        radius: pAcc,
        color: '#16A34A',
        weight: 1,
        dashArray: '4 4',
        fillColor: '#16A34A',
        fillOpacity: 0.08,
      }).addTo(map);

      const bounds = L.latLngBounds([
        [Number(groundLat), Number(groundLng)],
        [pLat, pLng],
      ]);
      map.fitBounds(bounds.pad(0.35), { maxZoom: 18 });
    }
  }, [playerCoords, groundLat, groundLng]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC]`}
      aria-label="Volleyball ground interactive map"
    />
  );
}
