import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { arDabarMokama, money, spalvaPagalRakta, zonosSpalvaIrPavadinimas } from '../utils.js';

const KAUNAS_CENTRAS = [54.8985, 23.9036];

function round6(v) {
  return Math.round(v * 1e6) / 1e6;
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Interaktyvus parkavimo zonų žemėlapis (Leaflet + OpenStreetMap)
export default function ZonuZemelapis({
  zonos = [],
  muted = false,
  editable = false,
  editColor = 'zalia',
  excludeId = null,
  taskai = [],
  onAddPoint,
  onMovePoint,
  onRemovePoint,
  linkFn,
  onSelectZone,
  focusZona = null,
  resetSignal = 0,
  userLocation = null,
  onLocate = null,
  locating = false,
  serverioDate = null,
  height = 520,
  borderless = false,
  hasOverlay = false,
  ariaLabel = 'Parkavimo zonų žemėlapis'
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const zonesLayerRef = useRef(null);
  const editLayerRef = useRef(null);
  const gpsLayerRef = useRef(null);
  const fittedZonesRef = useRef(false);
  const fittedEditIdRef = useRef(null);
  const polysByIdRef = useRef(new Map());
  const allLatLngsRef = useRef([]);

  const serverioDateRef = useRef(serverioDate);
  serverioDateRef.current = serverioDate;
  const hasOverlayRef = useRef(hasOverlay);
  hasOverlayRef.current = hasOverlay;

  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const editableRef = useRef(editable);
  editableRef.current = editable;
  const onAddPointRef = useRef(onAddPoint);
  onAddPointRef.current = onAddPoint;
  const onMovePointRef = useRef(onMovePoint);
  onMovePointRef.current = onMovePoint;
  const onRemovePointRef = useRef(onRemovePoint);
  onRemovePointRef.current = onRemovePoint;
  const linkFnRef = useRef(linkFn);
  linkFnRef.current = linkFn;
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;

  // Žemėlapio inicializavimas vieną kartą
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: KAUNAS_CENTRAS,
      zoom: 13,
      scrollWheelZoom: true
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
    }).addTo(map);

    zonesLayerRef.current = L.layerGroup().addTo(map);
    editLayerRef.current = L.layerGroup().addTo(map);
    gpsLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (!editableRef.current || !onAddPointRef.current) return;
      onAddPointRef.current({ Platuma: round6(e.latlng.lat), Ilguma: round6(e.latlng.lng) });
    });

    mapRef.current = map;
    if (editableRef.current) map.getContainer().style.cursor = 'crosshair';

    // Automatinis dydžio perskaičiavimas keičiantis lango ar konteinerio dydžiui
    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.invalidateSize())
      : null;
    ro?.observe(containerRef.current);
    const t = setTimeout(() => map.invalidateSize(), 100);

    return () => {
      clearTimeout(t);
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      zonesLayerRef.current = null;
      editLayerRef.current = null;
      gpsLayerRef.current = null;
      polysByIdRef.current.clear();
      allLatLngsRef.current = [];
      fittedZonesRef.current = false;
      fittedEditIdRef.current = null;
    };
  }, []);

  // Žymeklio stilius keičiant peržiūros / redagavimo režimą tame pačiame žemėlapyje
  useEffect(() => {
    if (mapRef.current) mapRef.current.getContainer().style.cursor = editable ? 'crosshair' : '';
    if (!editable) fittedEditIdRef.current = null;
  }, [editable]);

  // Esamų parkavimo zonų poligonų atvaizdavimas
  useEffect(() => {
    const map = mapRef.current;
    const layer = zonesLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    polysByIdRef.current.clear();
    const allLatLngs = [];

    for (const { Zona: z, Koordinates: koords, Apmokestinimo_laikai: zLaikai } of zonos) {
      if (excludeId && z.id_Parkavimo_zona === excludeId) continue;
      if (!koords || koords.length < 3) continue;

      const latlngs = koords.map((k) => [k.Platuma, k.Ilguma]);
      allLatLngs.push(...latlngs);

      const { spalva, pavadinimas } = zonosSpalvaIrPavadinimas(z);

      const baseStyle = muted
        ? { color: spalva.stroke, fillColor: spalva.fill, weight: 1.8, dashArray: '5 4', fillOpacity: 0.16, interactive: false }
        : z.Ar_aktyvi
          ? { color: spalva.stroke, fillColor: spalva.fill, weight: 2.5, fillOpacity: 0.45 }
          : { color: spalva.stroke, fillColor: spalva.fill, weight: 2, dashArray: '6 5', fillOpacity: 0.18 };

      const poly = L.polygon(latlngs, baseStyle).addTo(layer);
      polysByIdRef.current.set(z.id_Parkavimo_zona, { poly, latlngs });

      if (muted) {
        poly.bindTooltip(escHtml(pavadinimas), { permanent: true, direction: 'center', interactive: false });
      } else {
        const tooltipHtml = () => {
          const busena = z.Ar_aktyvi ? 'Aktyvi' : 'Neaktyvi';
          const mok = z.Ar_aktyvi && serverioDateRef.current ? arDabarMokama(zLaikai, serverioDateRef.current) : null;
          return `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${spalva.fill};border:1px solid ${spalva.stroke};margin-right:6px;vertical-align:middle;"></span>`
            + `<strong>${escHtml(pavadinimas)}</strong>`
            + (z.Adresas ? `<br/>${escHtml(z.Adresas)}` : '')
            + `<br/>${escHtml(money(z.Tarifas_val))}/val. · ${busena}`
            + (mok ? `<br/><strong style="color:${mok.mokama ? '#B8432F' : '#04785A'}">${escHtml(mok.tekstas)}</strong>` : '')
            + ((linkFnRef.current || onSelectZoneRef.current) ? '<br/><small>Spauskite norėdami atidaryti</small>' : '');
        };

        poly.bindTooltip(tooltipHtml, { sticky: true });
        poly.on('tooltipopen', () => poly.setTooltipContent(tooltipHtml()));

        if ((linkFnRef.current || onSelectZoneRef.current) && !editable) {
          poly.on('mouseover', () => poly.setStyle({ fillOpacity: z.Ar_aktyvi ? 0.7 : 0.35, weight: 3 }));
          poly.on('mouseout', () => poly.setStyle({ fillOpacity: baseStyle.fillOpacity, weight: baseStyle.weight }));
          poly.on('click', () => {
            if (onSelectZoneRef.current) {
              onSelectZoneRef.current(z);
              return;
            }
            const href = linkFnRef.current?.(z);
            if (href) navigateRef.current(href);
          });
        }
      }
    }

    allLatLngsRef.current = allLatLngs;

    const fitOpts = (maxZoom) => {
      const padRight = hasOverlayRef.current && (containerRef.current?.clientWidth || 0) > 760 ? 380 : 40;
      return { paddingTopLeft: [40, 40], paddingBottomRight: [padRight, 50], maxZoom };
    };

    if (!fittedZonesRef.current && !fittedEditIdRef.current && allLatLngs.length > 0 && !(editable && excludeId)) {
      map.fitBounds(allLatLngs, fitOpts(15));
      fittedZonesRef.current = true;
    }
  }, [zonos, muted, editable, excludeId, linkFn, onSelectZone]);

  // Priartinimas prie konkrečios zonos iš sąrašo
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusZona?.id) return;
    const item = polysByIdRef.current.get(focusZona.id);
    if (!item) return;
    const padRight = hasOverlayRef.current && (containerRef.current?.clientWidth || 0) > 760 ? 380 : 60;
    map.flyToBounds(item.latlngs, { paddingTopLeft: [60, 60], paddingBottomRight: [padRight, 60], maxZoom: 16, duration: 0.6 });
  }, [focusZona]);

  // Grįžimas į visų zonų apžvalgą
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !resetSignal || allLatLngsRef.current.length === 0) return;
    const padRight = hasOverlayRef.current && (containerRef.current?.clientWidth || 0) > 760 ? 380 : 40;
    map.flyToBounds(allLatLngsRef.current, { paddingTopLeft: [40, 40], paddingBottomRight: [padRight, 50], maxZoom: 15, duration: 0.6 });
  }, [resetSignal]);

  // Naudotojo GPS lokacijos taškas ir tikslumo apskritimas
  useEffect(() => {
    const map = mapRef.current;
    const layer = gpsLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!userLocation) return;

    const { lat, lng, accuracy } = userLocation;
    if (accuracy && accuracy > 0) {
      L.circle([lat, lng], {
        radius: Math.min(accuracy, 400),
        color: '#1976D2',
        fillColor: '#42A5F5',
        fillOpacity: 0.16,
        weight: 1.5,
        interactive: false
      }).addTo(layer);
    }

    const gpsIcon = L.divIcon({
      className: '',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      html: '<div style="width:18px;height:18px;border-radius:50%;background:#1976D2;border:3px solid #fff;box-shadow:0 0 0 4px rgba(25,118,210,.28),0 2px 6px rgba(0,0,0,.35);"></div>'
    });

    L.marker([lat, lng], { icon: gpsIcon, interactive: true })
      .bindTooltip(`Jūsų GPS vieta<br/><small>${lat.toFixed(5)}, ${lng.toFixed(5)}</small>`)
      .addTo(layer);

    map.flyTo([lat, lng], 15, { duration: 0.7 });
  }, [userLocation]);

  // Kuriamos / redaguojamos zonos poligonas ir tempiami ribos taškai
  useEffect(() => {
    const map = mapRef.current;
    const layer = editLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!editable) return;

    const editSpalva = spalvaPagalRakta(editColor);
    const latlngs = taskai.map((t) => [t.Platuma, t.Ilguma]);
    let shape = null;

    if (latlngs.length >= 3) {
      shape = L.polygon(latlngs, {
        color: editSpalva.stroke,
        fillColor: editSpalva.fill,
        weight: 3,
        fillOpacity: 0.35,
        interactive: false
      }).addTo(layer);
    } else if (latlngs.length === 2) {
      shape = L.polyline(latlngs, {
        color: editSpalva.stroke,
        weight: 3,
        dashArray: '6 4',
        interactive: false
      }).addTo(layer);
    }

    const liveLatLngs = latlngs.map((p) => [...p]);

    taskai.forEach((t, i) => {
      const icon = L.divIcon({
        className: '',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        html: `<div style="width:22px;height:22px;border-radius:50%;background:${editSpalva.stroke};color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;cursor:grab;">${i + 1}</div>`
      });

      const marker = L.marker([t.Platuma, t.Ilguma], {
        icon,
        draggable: Boolean(onMovePointRef.current)
      }).addTo(layer);

      const patarimas = onRemovePointRef.current
        ? 'Tempkite norėdami perkelti · dešinysis klavišas – pašalinti'
        : 'Tempkite norėdami perkelti';
      marker.bindTooltip(`Taškas ${i + 1}: ${t.Platuma.toFixed(5)}, ${t.Ilguma.toFixed(5)}<br/><small>${patarimas}</small>`);

      marker.on('drag', (ev) => {
        const p = ev.target.getLatLng();
        liveLatLngs[i] = [p.lat, p.lng];
        if (shape) shape.setLatLngs(liveLatLngs);
      });

      marker.on('dragend', (ev) => {
        const p = ev.target.getLatLng();
        onMovePointRef.current?.(i, { Platuma: round6(p.lat), Ilguma: round6(p.lng) });
      });

      marker.on('contextmenu', (ev) => {
        L.DomEvent.stopPropagation(ev);
        L.DomEvent.preventDefault(ev);
        onRemovePointRef.current?.(i);
      });
    });

    if (excludeId && fittedEditIdRef.current !== excludeId && latlngs.length >= 3) {
      const padRight = hasOverlayRef.current && (containerRef.current?.clientWidth || 0) > 760 ? 390 : 50;
      map.flyToBounds(latlngs, { paddingTopLeft: [50, 50], paddingBottomRight: [padRight, 70], maxZoom: 16, duration: 0.6 });
      fittedEditIdRef.current = excludeId;
    }
  }, [editable, editColor, excludeId, taskai]);

  return (
    <div style={{ position: 'relative', height, width: '100%' }}>
      <div
        ref={containerRef}
        className={borderless ? undefined : 'map' + (editable ? ' editable' : '')}
        style={{ height: '100%', width: '100%', display: 'block', background: 'var(--color-bg)' }}
        role="region"
        aria-label={ariaLabel}
      />
      {onLocate && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onLocate(); }}
          disabled={locating}
          title={locating ? 'Ieškoma jūsų vietos…' : 'Mano vieta (GPS)'}
          aria-label="Mano vieta"
          style={{
            position: 'absolute',
            top: 84,
            left: 10,
            zIndex: 1000,
            width: 34,
            height: 34,
            padding: 0,
            display: 'grid',
            placeItems: 'center',
            background: '#fff',
            color: userLocation ? '#1976D2' : '#1F2D3A',
            border: '2px solid rgba(0, 0, 0, 0.2)',
            borderRadius: 4,
            cursor: locating ? 'wait' : 'pointer',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" fill={userLocation ? 'currentColor' : 'none'} />
            <circle cx="12" cy="12" r="8" />
            <line x1="12" y1="2" x2="12" y2="4" />
            <line x1="12" y1="20" x2="12" y2="22" />
            <line x1="2" y1="12" x2="4" y2="12" />
            <line x1="20" y1="12" x2="22" y2="12" />
          </svg>
        </button>
      )}
    </div>
  );
}
