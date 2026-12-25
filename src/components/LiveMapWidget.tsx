import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Pause,
  Play,
  Search,
  Snowflake,
  Star,
  Truck,
} from 'lucide-react';
import {
  getInitialCouriersForCountry,
  getNearbyPointsForCountry,
  HUB_CITIES,
  SUB_HUB_COORDS,
} from '../data/extendedData';
import type { JurisdictionCode, LiveCourier, NearbyPoint } from '../types/mmt';

export interface LiveMapWidgetProps {
  countryCode: JurisdictionCode;
  countryName: string;
  subJurisdictionId?: string;
  highlightedProductId?: string;
  quotaExceeded?: boolean;
  /** Compact full-height hero panel layout matching the Home Dashboard mockup */
  compactHero?: boolean;
  onAssignCourier?: (courier: LiveCourier) => void;
  onSelectPharmacy?: (point: NearbyPoint) => void;
  onOpenFullMap?: () => void;
  onNotify: (message: string) => void;
}

interface GooglePlacePin {
  id: string;
  displayName: string;
  formattedAddress: string;
  rating: number | null;
  googleMapsURI: string | null;
  categoryLabel: string;
  lat: number;
  lng: number;
}

function offsetToLatLng(
  centerLat: number,
  centerLng: number,
  normX: number,
  normY: number,
  spreadKm: number
): { lat: number; lng: number } {
  const dxKm = ((normX - 50) / 36) * spreadKm;
  const dyKm = ((50 - normY) / 36) * spreadKm;
  const latDelta = dyKm / 111.0;
  const cosLat = Math.max(0.25, Math.cos((centerLat * Math.PI) / 180));
  const lngDelta = dxKm / (111.0 * cosLat);
  return {
    lat: centerLat + latDelta,
    lng: centerLng + lngDelta,
  };
}

function getZoomForRadius(radiusKm: number): number {
  if (radiusKm <= 2) return 14;
  if (radiusKm <= 5) return 13;
  return 11;
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err ?? '').toUpperCase();
  const obj = err as { status?: unknown; code?: unknown } | null;
  const status = String(obj?.status ?? obj?.code ?? '').toUpperCase();
  return (
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'OVER_QUERY_LIMIT' ||
    status === '429' ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QUOTA') ||
    msg.includes('429')
  );
}

/** Signature glowing Rx teardrop pin matching the dark emerald command mockup */
const RxTeardropPin: React.FC<{
  label: string;
  accent: 'mint' | 'emerald' | 'amber' | 'cyan' | 'slate';
  selected?: boolean;
}> = ({ label, accent, selected }) => {
  const fill =
    accent === 'mint'
      ? '#2EE6A6'
      : accent === 'emerald'
        ? '#10B981'
        : accent === 'amber'
          ? '#F59E0B'
          : accent === 'cyan'
            ? '#22D3EE'
            : '#64748B';
  return (
    <div
      className={`relative flex cursor-pointer flex-col items-center transition-transform ${
        selected ? 'scale-125' : 'hover:scale-110'
      }`}
    >
      <svg
        width="32"
        height="40"
        viewBox="0 0 32 40"
        fill="none"
        className="drop-shadow-[0_0_10px_rgba(46,230,166,0.55)]"
        aria-hidden="true"
      >
        <path
          d="M16 1C8.268 1 2 7.268 2 15c0 9.6 11.4 21.3 13.3 23.2a1 1 0 0 0 1.4 0C18.6 36.3 30 24.6 30 15 30 7.268 23.732 1 16 1Z"
          fill={fill}
          stroke="#041916"
          strokeWidth="1.5"
        />
        <circle cx="16" cy="14.5" r="9.2" fill="#041916" fillOpacity="0.88" />
        <text
          x="16"
          y="18"
          textAnchor="middle"
          fill="#ECF9F6"
          fontSize="9"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {label}
        </text>
      </svg>
    </div>
  );
};

/**
 * Imperatively synchronizes camera, search radius Circle, and active EV route Polyline
 * using refs only (never storing imperative SDK instances in React state).
 */
const MapCameraAndOverlaysSync: React.FC<{
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  routeKey: string;
  routePoints: Array<{ lat: number; lng: number }>;
}> = ({ centerLat, centerLng, radiusKm, routeKey, routePoints }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const circleRef = useRef<google.maps.Circle | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const latestRouteRef = useRef(routePoints);
  latestRouteRef.current = routePoints;

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: centerLat, lng: centerLng });
    map.setZoom(getZoomForRadius(radiusKm));
  }, [map, centerLat, centerLng, radiusKm]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!circleRef.current) {
      circleRef.current = new mapsLib.Circle({
        map,
        center: { lat: centerLat, lng: centerLng },
        radius: radiusKm * 1000,
        fillColor: '#2EE6A6',
        fillOpacity: 0.05,
        strokeColor: '#2EE6A6',
        strokeOpacity: 0.3,
        strokeWeight: 1.2,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat: centerLat, lng: centerLng });
      circleRef.current.setRadius(radiusKm * 1000);
      circleRef.current.setMap(map);
    }
    return () => {
      circleRef.current?.setMap(null);
    };
  }, [map, mapsLib, centerLat, centerLng, radiusKm]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    const pts = latestRouteRef.current;
    if (pts.length < 2) {
      polylineRef.current?.setMap(null);
      return;
    }
    if (!polylineRef.current) {
      polylineRef.current = new mapsLib.Polyline({
        map,
        path: pts,
        geodesic: true,
        strokeColor: '#34E8B4',
        strokeOpacity: 0.85,
        strokeWeight: 3,
        clickable: false,
      });
    } else {
      polylineRef.current.setPath(pts);
      polylineRef.current.setMap(map);
    }
    return () => {
      polylineRef.current?.setMap(null);
    };
  }, [map, mapsLib, routeKey]);

  return null;
};

/**
 * On-demand Places API (New) lookup button (`Place.searchByText`).
 * Docs: https://developers.google.com/maps/documentation/javascript/place-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
const PlacesSearchTrigger: React.FC<{
  queryText: string;
  label: string;
  categoryLabel: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  disabled?: boolean;
  onResults: (places: GooglePlacePin[]) => void;
  onNotify: (msg: string) => void;
}> = ({
  queryText,
  label,
  categoryLabel,
  centerLat,
  centerLng,
  radiusKm,
  disabled,
  onResults,
  onNotify,
}) => {
  const placesLib = useMapsLibrary('places');
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!placesLib || loading || disabled) return;
    setLoading(true);
    try {
      const request: google.maps.places.SearchByTextRequest = {
        textQuery: queryText,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'googleMapsURI'],
        locationBias: {
          center: { lat: centerLat, lng: centerLng },
          radius: Math.min(50000, radiusKm * 1000),
        },
        maxResultCount: 6,
      };
      const response = await placesLib.Place.searchByText(request);
      const rawPlaces = response?.places ?? [];
      const mapped: GooglePlacePin[] = rawPlaces
        .filter((p) => p.location != null)
        .map((p, idx) => ({
          id: p.id || `gp-${idx}`,
          displayName: p.displayName ?? 'Punkt na mapie',
          formattedAddress: p.formattedAddress ?? 'Adres dostępny w Google Maps',
          rating: typeof p.rating === 'number' ? p.rating : null,
          googleMapsURI: p.googleMapsURI ?? null,
          categoryLabel,
          lat: p.location!.lat(),
          lng: p.location!.lng(),
        }));
      onResults(mapped);
      if (mapped.length === 0) {
        onNotify(`Brak wyników Google Places dla „${label}” w tym promieniu.`);
      } else {
        onNotify(`Znaleziono ${mapped.length} zweryfikowanych placówek w Google Maps.`);
      }
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        onNotify('Osiągnięto limit zapytań Google Maps Platform.');
      } else {
        onNotify('Nie udało się pobrać listy z Google Places — aktywne warstwy MMT.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSearch}
      disabled={!placesLib || loading || disabled}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#2EE6A6]/40 bg-[#082428] px-2.5 py-1 text-[11px] font-medium text-[#34E8B4] transition-colors hover:border-[#2EE6A6] hover:bg-[#0D363C] disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
      ) : (
        <Search className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
};

export const LiveMapWidget: React.FC<LiveMapWidgetProps> = ({
  countryCode,
  countryName,
  subJurisdictionId,
  highlightedProductId,
  quotaExceeded = false,
  compactHero = false,
  onAssignCourier,
  onSelectPharmacy,
  onOpenFullMap,
  onNotify,
}) => {
  const hasMapsKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
  const hub =
    (subJurisdictionId && SUB_HUB_COORDS[subJurisdictionId]) || HUB_CITIES[countryCode];

  const points = useMemo(() => getNearbyPointsForCountry(countryCode), [countryCode]);
  const [couriers, setCouriers] = useState<LiveCourier[]>(() =>
    getInitialCouriersForCountry(countryCode)
  );
  const [googlePlaces, setGooglePlaces] = useState<GooglePlacePin[]>([]);
  const [mapMode, setMapMode] = useState<'GOOGLE' | 'SVG'>(hasMapsKey ? 'GOOGLE' : 'SVG');
  const [isLiveRunning, setIsLiveRunning] = useState<boolean>(true);
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [showPharmacies, setShowPharmacies] = useState<boolean>(true);
  const [showCannabisVenues, setShowCannabisVenues] = useState<boolean>(true);
  const [showCouriers, setShowCouriers] = useState<boolean>(true);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [selectedCourierId, setSelectedCourierId] = useState<string | null>(null);
  const [selectedGooglePlaceId, setSelectedGooglePlaceId] = useState<string | null>(null);
  const [userGps, setUserGps] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [quotaHit, setQuotaHit] = useState<boolean>(false);

  useEffect(() => {
    const onQuota = () => setQuotaHit(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const isQuotaBlocked = quotaExceeded || quotaHit;
  const effectiveUseGoogle = hasMapsKey && !isQuotaBlocked && mapMode === 'GOOGLE';
  const activeCenterLat = userGps ? userGps.lat : hub.lat;
  const activeCenterLng = userGps ? userGps.lng : hub.lng;

  useEffect(() => {
    setCouriers(getInitialCouriersForCountry(countryCode));
    setGooglePlaces([]);
    setSelectedPointId(compactHero ? null : points[0]?.id ?? null);
    setSelectedCourierId(null);
    setSelectedGooglePlaceId(null);
    setUserGps(null);
  }, [countryCode, subJurisdictionId, points, compactHero]);

  useEffect(() => {
    if (!isLiveRunning) return;
    const interval = window.setInterval(() => {
      setCouriers((prev) =>
        prev.map((c) => {
          let nextX = c.x + c.dx;
          let nextY = c.y + c.dy;
          let nextDx = c.dx;
          let nextDy = c.dy;

          if (nextX < 14 || nextX > 86) {
            nextDx = -nextDx;
            nextX = Math.max(14, Math.min(86, nextX));
          }
          if (nextY < 16 || nextY > 84) {
            nextDy = -nextDy;
            nextY = Math.max(16, Math.min(84, nextY));
          }

          const distFromCenter = Math.hypot(nextX - 50, nextY - 50);
          const etaMin = Math.max(4, Math.round(distFromCenter * 0.45 + 3));

          return {
            ...c,
            x: Number(nextX.toFixed(1)),
            y: Number(nextY.toFixed(1)),
            dx: nextDx,
            dy: nextDy,
            etaMin,
          };
        })
      );
    }, 2200);
    return () => window.clearInterval(interval);
  }, [isLiveRunning]);

  const visiblePoints = useMemo(() => {
    return points.filter((p) => {
      if (p.distanceKm > radiusKm) return false;
      if (p.type === 'PHARMACY' && !showPharmacies) return false;
      if (
        (p.type === 'CANNABIS_PHARMACY' ||
          p.type === 'CLUB_COFFEESHOP' ||
          p.type === 'SMARTSHOP_KIOSK') &&
        !showCannabisVenues
      ) {
        return false;
      }
      return true;
    });
  }, [points, radiusKm, showPharmacies, showCannabisVenues]);

  const pointGeoLookup = useMemo(() => {
    const mapObj: Record<string, { lat: number; lng: number }> = {};
    for (const p of points) {
      mapObj[p.id] = offsetToLatLng(
        activeCenterLat,
        activeCenterLng,
        p.x,
        p.y,
        Math.max(2.2, radiusKm * 0.72)
      );
    }
    return mapObj;
  }, [points, activeCenterLat, activeCenterLng, radiusKm]);

  const courierGeoLookup = useMemo(() => {
    const mapObj: Record<string, { lat: number; lng: number }> = {};
    for (const c of couriers) {
      mapObj[c.id] = offsetToLatLng(
        activeCenterLat,
        activeCenterLng,
        c.x,
        c.y,
        Math.max(2.0, radiusKm * 0.65)
      );
    }
    return mapObj;
  }, [couriers, activeCenterLat, activeCenterLng, radiusKm]);

  const activeRoutePoints = useMemo(() => {
    const leadCourier = couriers[0];
    const firstPt = visiblePoints[0];
    const secondPt = visiblePoints[1];
    const seq: Array<{ lat: number; lng: number }> = [];
    if (leadCourier && courierGeoLookup[leadCourier.id]) {
      seq.push(courierGeoLookup[leadCourier.id]);
    }
    if (firstPt && pointGeoLookup[firstPt.id]) {
      seq.push(pointGeoLookup[firstPt.id]);
    }
    if (secondPt && pointGeoLookup[secondPt.id]) {
      seq.push(pointGeoLookup[secondPt.id]);
    }
    return seq;
  }, [couriers, courierGeoLookup, visiblePoints, pointGeoLookup]);

  const routeKey = activeRoutePoints
    .map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)
    .join('|');

  const selectedPoint = points.find((p) => p.id === selectedPointId) ?? null;
  const selectedCourier = couriers.find((c) => c.id === selectedCourierId) ?? null;
  const selectedGooglePlace = googlePlaces.find((g) => g.id === selectedGooglePlaceId) ?? null;
  const fastestCourier = couriers[0];

  const canSearchCannabisVenues =
    countryCode === 'NL' ||
    countryCode === 'DE' ||
    countryCode === 'ES' ||
    countryCode === 'US' ||
    countryCode === 'CA' ||
    countryCode === 'TH' ||
    countryCode === 'UY';

  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      onNotify(`Wyśrodkowano mapę na węźle regionalnym: ${hub.city} (${countryCode}).`);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const label = `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;
        setUserGps({ lat, lng, label });
        onNotify(`Zlokalizowano pozycję GPS (${label}).`);
      },
      () => {
        setUserGps(null);
        onNotify(
          `Brak dostępu do GPS — aktywny węzeł: ${hub.city} (${hub.latLabel}, ${hub.lngLabel}).`
        );
      },
      { timeout: 4000 }
    );
  };

  const renderMapCanvas = (heightClass: string) => (
    <div className={`relative w-full overflow-hidden bg-[#05181C] ${heightClass}`}>
      {effectiveUseGoogle ? (
        <GoogleMap
          defaultCenter={{ lat: hub.lat, lng: hub.lng }}
          defaultZoom={getZoomForRadius(radiusKm)}
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          gestureHandling="greedy"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={!compactHero}
          zoomControl={!compactHero}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="h-full w-full"
        >
          <MapCameraAndOverlaysSync
            centerLat={activeCenterLat}
            centerLng={activeCenterLng}
            radiusKm={radiusKm}
            routeKey={routeKey}
            routePoints={activeRoutePoints}
          />

          {/* User / Hub Center Marker */}
          <AdvancedMarker
            position={{ lat: activeCenterLat, lng: activeCenterLng }}
            title={userGps ? 'Twoja pozycja GPS' : `Centrum węzła: ${hub.city}`}
          >
            <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#34E8B4] bg-[#ECF9F6] shadow-[0_0_12px_rgba(52,232,180,0.9)]" />
          </AdvancedMarker>

          {/* MMT Partner Pharmacies & Licensed Cannabis Venues (Rx Pins) */}
          {visiblePoints.map((p) => {
            const pos = pointGeoLookup[p.id];
            if (!pos) return null;
            const isSelected = selectedPointId === p.id;
            const stockState = highlightedProductId ? p.stock[highlightedProductId] : undefined;
            const accent =
              stockState === 'RESTRICTED' || stockState === 'OUT'
                ? 'slate'
                : p.type === 'PHARMACY'
                  ? 'mint'
                  : p.type === 'CANNABIS_PHARMACY'
                    ? 'emerald'
                    : p.type === 'CLUB_COFFEESHOP'
                      ? 'amber'
                      : 'cyan';
            const label =
              p.type === 'PHARMACY' || p.type === 'CANNABIS_PHARMACY'
                ? 'Rx'
                : p.type === 'CLUB_COFFEESHOP'
                  ? 'CC'
                  : 'SM';

            return (
              <AdvancedMarker
                key={p.id}
                position={pos}
                title={p.name}
                zIndex={isSelected ? 40 : 20}
                onClick={() => {
                  setSelectedPointId(p.id);
                  setSelectedCourierId(null);
                  setSelectedGooglePlaceId(null);
                }}
              >
                <RxTeardropPin label={label} accent={accent} selected={isSelected} />
              </AdvancedMarker>
            );
          })}

          {/* Verified Google Places (New) Markers (on-demand) */}
          {googlePlaces.map((gp) => {
            const isSelected = selectedGooglePlaceId === gp.id;
            return (
              <AdvancedMarker
                key={gp.id}
                position={{ lat: gp.lat, lng: gp.lng }}
                title={gp.displayName}
                zIndex={isSelected ? 45 : 25}
                onClick={() => {
                  setSelectedGooglePlaceId(gp.id);
                  setSelectedPointId(null);
                  setSelectedCourierId(null);
                }}
              >
                <RxTeardropPin label="G" accent="cyan" selected={isSelected} />
              </AdvancedMarker>
            );
          })}

          {/* Real-time Moving EV Courier Markers */}
          {showCouriers &&
            couriers.map((c) => {
              const pos = courierGeoLookup[c.id];
              if (!pos) return null;
              const isSelected = selectedCourierId === c.id;
              const isAvailable = c.status === 'Dostępny';
              return (
                <AdvancedMarker
                  key={c.id}
                  position={pos}
                  title={`${c.name} · ETA ${c.etaMin} min`}
                  zIndex={isSelected ? 50 : 30}
                  onClick={() => {
                    setSelectedCourierId(c.id);
                    setSelectedPointId(null);
                    setSelectedGooglePlaceId(null);
                  }}
                >
                  <div
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border bg-[#061D21]/95 px-2 py-0.5 text-[10px] font-semibold text-[#ECF9F6] shadow-[0_0_12px_rgba(46,230,166,0.35)] transition-transform ${
                      isAvailable ? 'border-[#2EE6A6]' : 'border-amber-400'
                    } ${isSelected ? 'scale-115' : 'hover:scale-105'}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isAvailable ? 'bg-[#2EE6A6]' : 'bg-amber-400'
                      }`}
                    />
                    <span className="font-mono tabular-nums">ETA: {c.etaMin} min</span>
                  </div>
                </AdvancedMarker>
              );
            })}

          {/* InfoWindows */}
          {selectedGooglePlace && (
            <InfoWindow
              position={{ lat: selectedGooglePlace.lat, lng: selectedGooglePlace.lng }}
              pixelOffset={[0, -34]}
              onCloseClick={() => setSelectedGooglePlaceId(null)}
            >
              <div className="max-w-[220px] space-y-1 p-0.5 text-xs text-[#ECF9F6]">
                <div className="text-[10px] font-semibold text-[#34E8B4]">
                  {selectedGooglePlace.categoryLabel}
                </div>
                <div className="font-semibold">{selectedGooglePlace.displayName}</div>
                <div className="text-[11px] text-[#A4C7C2]">
                  {selectedGooglePlace.formattedAddress}
                </div>
                {selectedGooglePlace.rating !== null && (
                  <div className="font-mono text-[11px] text-amber-300 tabular-nums">
                    ★ {selectedGooglePlace.rating.toFixed(1)}
                  </div>
                )}
              </div>
            </InfoWindow>
          )}

          {selectedPoint && pointGeoLookup[selectedPoint.id] && (
            <InfoWindow
              position={pointGeoLookup[selectedPoint.id]}
              pixelOffset={[0, -34]}
              onCloseClick={() => setSelectedPointId(null)}
            >
              <div className="max-w-[220px] space-y-1 p-0.5 text-xs text-[#ECF9F6]">
                <div className="text-[10px] font-medium text-[#34E8B4]">
                  {selectedPoint.typeLabel} · {selectedPoint.distanceKm} km
                </div>
                <div className="font-semibold">{selectedPoint.name}</div>
                <div className="text-[11px] text-[#A4C7C2]">
                  do {selectedPoint.openUntil} ·{' '}
                  {selectedPoint.coldChainReady ? 'Chłodnia 2–8°C' : 'Standard'}
                </div>
              </div>
            </InfoWindow>
          )}

          {selectedCourier && courierGeoLookup[selectedCourier.id] && (
            <InfoWindow
              position={courierGeoLookup[selectedCourier.id]}
              pixelOffset={[0, -24]}
              onCloseClick={() => setSelectedCourierId(null)}
            >
              <div className="max-w-[210px] space-y-1 p-0.5 text-xs text-[#ECF9F6]">
                <div className="font-mono text-[10px] text-[#34E8B4]">
                  {selectedCourier.licenseId}
                </div>
                <div className="font-semibold">{selectedCourier.name}</div>
                <div className="text-[11px] text-[#A4C7C2]">
                  {selectedCourier.status} · ETA {selectedCourier.etaMin} min
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      ) : (
        /* Signature Dark Teal Tactical Blueprint Map (matches reference image aesthetic) */
        <svg
          viewBox="0 0 100 84"
          className="block h-full w-full select-none"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`Interaktywna mapa operacyjna aptek i kurierów dla miasta ${hub.city}`}
        >
          <defs>
            <linearGradient id="mmt-route-glow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#67F5C7" />
              <stop offset="100%" stopColor="#1BC796" />
            </linearGradient>
            <radialGradient id="mmt-map-bg" cx="52%" cy="46%" r="65%">
              <stop offset="0%" stopColor="#0C3137" />
              <stop offset="100%" stopColor="#041519" />
            </radialGradient>
            <filter id="mmt-glow">
              <feGaussianBlur stdDeviation="0.9" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="100" height="84" fill="url(#mmt-map-bg)" />

          {/* Diagonal urban street grid */}
          <g stroke="#113F47" strokeWidth="0.32" opacity="0.85">
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`h-${i}`} x1="0" y1={i * 5.6} x2="100" y2={i * 5.6 - 4} />
            ))}
            {Array.from({ length: 18 }).map((_, i) => (
              <line key={`v-${i}`} x1={i * 6} y1="0" x2={i * 6 + 5} y2="84" />
            ))}
          </g>

          {/* Major teal avenues & water channel */}
          <path
            d="M 0 66 Q 30 58 55 68 T 100 60 L 100 71 Q 72 79 48 73 T 0 76 Z"
            fill="#031216"
            opacity="0.72"
          />
          <g stroke="#17525C" strokeWidth="1.05" fill="none" opacity="0.9">
            <path d="M 0 22 L 42 20 L 82 0" />
            <path d="M 10 84 L 46 38 L 92 14" />
            <path d="M 28 0 L 44 48 L 62 84" />
            <path d="M 68 0 L 60 44 L 98 78" />
          </g>

          {/* Search radius dashed ring */}
          <circle
            cx="50"
            cy="42"
            r={radiusKm === 2 ? 16 : radiusKm === 5 ? 27 : 37}
            fill="#2EE6A6"
            fillOpacity="0.04"
            stroke="#2EE6A6"
            strokeOpacity="0.28"
            strokeWidth="0.35"
            strokeDasharray="1.6 1.4"
          />

          {/* Luminous active delivery route connecting couriers and Rx nodes */}
          <polyline
            points={`${couriers[0]?.x ?? 68},${((couriers[0]?.y ?? 20) / 100) * 76 + 4} 66,30 48,44 38,56 54,64`}
            fill="none"
            stroke="#2EE6A6"
            strokeWidth="1.8"
            strokeOpacity="0.24"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#mmt-glow)"
          />
          <polyline
            points={`${couriers[0]?.x ?? 68},${((couriers[0]?.y ?? 20) / 100) * 76 + 4} 66,30 48,44 38,56 54,64`}
            fill="none"
            stroke="url(#mmt-route-glow)"
            strokeWidth="0.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Pharmacy & Venue Rx Teardrop Pins */}
          {visiblePoints.map((p) => {
            const py = (p.y / 100) * 72 + 6;
            const isSelected = selectedPointId === p.id;
            const pinColor =
              p.type === 'PHARMACY'
                ? '#2EE6A6'
                : p.type === 'CANNABIS_PHARMACY'
                  ? '#10B981'
                  : p.type === 'CLUB_COFFEESHOP'
                    ? '#F59E0B'
                    : '#22D3EE';
            const badge =
              p.type === 'PHARMACY' || p.type === 'CANNABIS_PHARMACY'
                ? 'Rx'
                : p.type === 'CLUB_COFFEESHOP'
                  ? 'CC'
                  : 'SM';
            return (
              <g
                key={p.id}
                transform={`translate(${p.x}, ${py})`}
                onClick={() => {
                  setSelectedPointId(p.id);
                  setSelectedCourierId(null);
                  setSelectedGooglePlaceId(null);
                }}
                className="cursor-pointer"
              >
                {isSelected && <circle r="5.6" fill={pinColor} fillOpacity="0.28" />}
                <path
                  d="M0 -6.4 C-2.6 -6.4 -4.5 -4.4 -4.5 -1.9 C-4.5 1.1 -0.6 4.7 0 5.3 C0.6 4.7 4.5 1.1 4.5 -1.9 C4.5 -4.4 2.6 -6.4 0 -6.4 Z"
                  fill={pinColor}
                  filter="url(#mmt-glow)"
                />
                <circle cx="0" cy="-2.1" r="2.9" fill="#041916" />
                <text
                  x="0"
                  y="-1.1"
                  textAnchor="middle"
                  fill="#ECF9F6"
                  fontSize="2.55"
                  fontWeight="700"
                >
                  {badge}
                </text>
              </g>
            );
          })}

          {/* Real-time Moving EV Courier Beacons with floating ETA */}
          {showCouriers &&
            couriers.map((c, idx) => {
              const cy = (c.y / 100) * 72 + 6;
              const isSelected = selectedCourierId === c.id;
              return (
                <g
                  key={c.id}
                  transform={`translate(${c.x}, ${cy})`}
                  onClick={() => {
                    setSelectedCourierId(c.id);
                    setSelectedPointId(null);
                    setSelectedGooglePlaceId(null);
                  }}
                  className="cursor-pointer transition-transform duration-1000 ease-linear"
                >
                  {isLiveRunning && <circle r="3.4" fill="#34E8B4" fillOpacity="0.22" />}
                  <circle
                    r={isSelected ? '1.9' : '1.45'}
                    fill="#ECF9F6"
                    stroke={c.status === 'Dostępny' ? '#2EE6A6' : '#F59E0B'}
                    strokeWidth="0.65"
                  />
                  {idx < 2 && (
                    <g transform="translate(2.6, -3.5)">
                      <rect
                        width="16.5"
                        height="4.4"
                        rx="0.9"
                        fill="#051B1F"
                        fillOpacity="0.92"
                        stroke="#1E5D63"
                        strokeWidth="0.28"
                      />
                      <text
                        x="8.25"
                        y="2.95"
                        textAnchor="middle"
                        fill="#D5F6EE"
                        fontSize="2.1"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        ETA: {c.etaMin} min
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
        </svg>
      )}

      {/* Subtle Floating Top-Left / Top-Right Map Labels in compactHero mode (matching graphic) */}
      {compactHero && (
        <>
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-md border border-[#1B5359]/80 bg-[#05181C]/88 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#DDF6F1] backdrop-blur-xs">
            <span className="uppercase">Lokalizacje aptek · {hub.city}</span>
          </div>
          <div className="pointer-events-none absolute top-3 right-3 rounded-md border border-[#1B5359]/80 bg-[#05181C]/88 px-2.5 py-1 font-mono text-[10px] font-medium tracking-wide text-[#A4C7C2] backdrop-blur-xs">
            AKTYWNA TRASA{' '}
            <span className="font-semibold text-[#2EE6A6]">
              {isLiveRunning ? 'NA ŻYWO' : 'PAUZA'}
            </span>
          </div>

          {/* Bottom-left live ETA indicator */}
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-[#1B5359]/80 bg-[#05181C]/88 px-2.5 py-1.5 font-mono text-[10px] text-[#A4C7C2] backdrop-blur-xs tabular-nums">
            NAJBLIŻSZY KURIER EV:{' '}
            <span className="font-semibold text-[#2EE6A6]">
              {fastestCourier ? `${fastestCourier.etaMin} min` : '—'}
            </span>
          </div>

          {/* Bottom-right compact delivery ETA sparkline graph (direct nod to mockup) */}
          <div className="pointer-events-none absolute right-3 bottom-3 hidden w-36 rounded-lg border border-[#1B5359]/85 bg-[#05181C]/90 p-2 backdrop-blur-xs sm:block">
            <div className="flex items-end gap-1.5">
              <div className="flex flex-col justify-between font-mono text-[8px] leading-tight text-[#6F9A95] tabular-nums">
                <span>30m</span>
                <span>20m</span>
                <span>10m</span>
              </div>
              <svg viewBox="0 0 80 34" className="h-9 w-full" aria-hidden="true">
                <g fill="#164B51" opacity="0.65">
                  <rect x="2" y="24" width="5" height="10" rx="1" />
                  <rect x="11" y="21" width="5" height="13" rx="1" />
                  <rect x="20" y="22" width="5" height="12" rx="1" />
                  <rect x="29" y="18" width="5" height="16" rx="1" />
                  <rect x="38" y="15" width="5" height="19" rx="1" />
                  <rect x="47" y="9" width="5" height="25" rx="1" />
                  <rect x="56" y="4" width="5" height="30" rx="1" />
                  <rect x="65" y="16" width="5" height="18" rx="1" />
                  <rect x="74" y="20" width="5" height="14" rx="1" />
                </g>
                <path
                  d="M 4 24 L 13 21 L 22 23 L 31 19 L 40 16 L 49 11 L 58 4 L 67 16 L 76 20"
                  fill="none"
                  stroke="#34E8B4"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );

  /* Compact Hero Mode for Strona główna (matches tall left map card in graphic) */
  if (compactHero) {
    return (
      <section className="mmt-panel flex h-full flex-col overflow-hidden rounded-xl">
        {/* Slim map control header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] bg-[#071D21] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[#ECF9F6]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#2EE6A6]" />
            <span className="font-semibold">
              {hub.city} · {countryName}
            </span>
            <span className="hidden text-[#6F9A95] sm:inline tabular-nums">
              ({visiblePoints.length} pkt · {couriers.length} EV)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-md border border-[#17464B] bg-[#05161A] p-0.5">
              {[2, 5, 10].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums transition-colors ${
                    radiusKm === r
                      ? 'bg-[#2EE6A6] text-[#031915]'
                      : 'text-[#8BB5B0] hover:text-[#ECF9F6]'
                  }`}
                >
                  {r}km
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRequestGeolocation}
              title="Użyj lokalizacji GPS"
              className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2 py-1 text-[11px] text-[#A4C7C2] hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
            >
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              <span>GPS</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLiveRunning((v) => !v)}
              title={isLiveRunning ? 'Wstrzymaj ruch kurierów' : 'Wznów ruch kurierów'}
              className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2 py-1 text-[11px] text-[#A4C7C2] hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
            >
              {isLiveRunning ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
            </button>

            {hasMapsKey && !isQuotaBlocked && (
              <button
                type="button"
                onClick={() => setMapMode((m) => (m === 'GOOGLE' ? 'SVG' : 'GOOGLE'))}
                className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2 py-1 text-[11px] text-[#34E8B4] hover:border-[#2EE6A6]"
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>{mapMode === 'GOOGLE' ? 'Schemat' : 'Google'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Full-height Map Canvas */}
        <div className="min-h-[380px] flex-1 lg:min-h-[470px]">
          {renderMapCanvas('h-full min-h-[380px] lg:min-h-[470px]')}
        </div>

        {/* Compact on-demand Places + Legend / Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#164448] bg-[#061B1F] px-4 py-2.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {effectiveUseGoogle && (
              <>
                <PlacesSearchTrigger
                  queryText={`pharmacy in ${hub.city}`}
                  label="Apteki Google"
                  categoryLabel="Apteka (Google Maps)"
                  centerLat={activeCenterLat}
                  centerLng={activeCenterLng}
                  radiusKm={radiusKm}
                  onResults={(res) => {
                    setGooglePlaces(res);
                    if (res[0]) {
                      setSelectedGooglePlaceId(res[0].id);
                      setSelectedPointId(null);
                      setSelectedCourierId(null);
                    }
                  }}
                  onNotify={onNotify}
                />
                {canSearchCannabisVenues && (
                  <PlacesSearchTrigger
                    queryText={
                      countryCode === 'NL'
                        ? `coffeeshop in ${hub.city}`
                        : countryCode === 'ES'
                          ? `cannabis social club in ${hub.city}`
                          : `cannabis dispensary in ${hub.city}`
                    }
                    label={
                      countryCode === 'NL'
                        ? 'Coffeeshopy'
                        : countryCode === 'ES'
                          ? 'Kluby'
                          : 'Punkty THC'
                    }
                    categoryLabel="Punkt konopny (Google Maps)"
                    centerLat={activeCenterLat}
                    centerLng={activeCenterLng}
                    radiusKm={radiusKm}
                    onResults={(res) => {
                      setGooglePlaces(res);
                      if (res[0]) {
                        setSelectedGooglePlaceId(res[0].id);
                        setSelectedPointId(null);
                        setSelectedCourierId(null);
                      }
                    }}
                    onNotify={onNotify}
                  />
                )}
              </>
            )}
            <span className="hidden text-[#6F9A95] xl:inline">
              Rx Apteki · CC Kluby/Coffeeshop · SM Smartshop
            </span>
          </div>

          <div className="flex items-center gap-2">
            {selectedCourier && onAssignCourier && (
              <button
                type="button"
                onClick={() => onAssignCourier(selectedCourier)}
                className="inline-flex items-center gap-1 rounded-md bg-[#2EE6A6] px-2.5 py-1 text-[11px] font-semibold text-[#031915] hover:bg-[#49F0B6]"
              >
                <Truck className="h-3 w-3" aria-hidden="true" />
                <span>Wyślij e-Rx ({selectedCourier.name.split(' ')[0]})</span>
              </button>
            )}
            {onOpenFullMap && (
              <button
                type="button"
                onClick={onOpenFullMap}
                className="font-medium text-[#34E8B4] hover:underline"
              >
                Pełna mapa i kurierzy →
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  /* Full Operational Mode (used in Kurierzy, Regulacje prawne, Marketplace) */
  return (
    <section className="mmt-panel overflow-hidden rounded-xl">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[#164448] bg-[#071D21] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#ECF9F6]">
            <MapPin className="h-4 w-4 text-[#2EE6A6]" aria-hidden="true" />
            <span>
              {effectiveUseGoogle ? 'Google Maps (live)' : 'Mapa operacyjna (live)'} — {hub.city} (
              {countryName})
            </span>
          </div>
          <div className="mt-0.5 text-xs text-[#7BA5A0] tabular-nums">
            {userGps
              ? `GPS: ${userGps.label}`
              : `${hub.district} · ${hub.latLabel}, ${hub.lngLabel}`}{' '}
            · {visiblePoints.length} pkt MMT
            {googlePlaces.length > 0 ? ` · ${googlePlaces.length} Google Places` : ''} ·{' '}
            {couriers.length} kurierów EV
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] p-0.5">
            {[2, 5, 10].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`rounded px-2 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                  radiusKm === r
                    ? 'bg-[#2EE6A6] text-[#031915]'
                    : 'text-[#8BB5B0] hover:text-[#ECF9F6]'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPharmacies((v) => !v)}
            className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
              showPharmacies
                ? 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#34E8B4]'
                : 'border-[#17464B] bg-[#05161A] text-[#6F9A95]'
            }`}
          >
            Apteki
          </button>
          <button
            type="button"
            onClick={() => setShowCannabisVenues((v) => !v)}
            className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
              showCannabisVenues
                ? 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#34E8B4]'
                : 'border-[#17464B] bg-[#05161A] text-[#6F9A95]'
            }`}
          >
            Konopne / Kioski
          </button>
          <button
            type="button"
            onClick={() => setShowCouriers((v) => !v)}
            className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
              showCouriers
                ? 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#34E8B4]'
                : 'border-[#17464B] bg-[#05161A] text-[#6F9A95]'
            }`}
          >
            Kurierzy EV
          </button>

          <button
            type="button"
            onClick={handleRequestGeolocation}
            title="Użyj lokalizacji GPS (za zgodą przeglądarki)"
            className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2.5 py-1 font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
          >
            <Crosshair className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
            <span>GPS</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLiveRunning((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2.5 py-1 font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
          >
            {isLiveRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pauza</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden="true" />
                <span>Live</span>
              </>
            )}
          </button>

          {hasMapsKey && !isQuotaBlocked && (
            <button
              type="button"
              onClick={() => setMapMode((m) => (m === 'GOOGLE' ? 'SVG' : 'GOOGLE'))}
              className="inline-flex items-center gap-1 rounded-md border border-[#17464B] bg-[#05161A] px-2.5 py-1 font-medium text-[#34E8B4] hover:border-[#2EE6A6]"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{mapMode === 'GOOGLE' ? 'Schemat' : 'Google Maps'}</span>
            </button>
          )}
        </div>
      </div>

      {/* On-demand real Google Places API (New) lookup bar */}
      {effectiveUseGoogle && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] bg-[#061B1F] px-5 py-2 text-xs">
          <span className="text-[#8EB6B1]">
            Wyszukaj prawdziwe placówki w pobliżu {hub.city} (Google Places API):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <PlacesSearchTrigger
              queryText={`pharmacy in ${hub.city}`}
              label="Realne apteki"
              categoryLabel="Apteka (Google Maps)"
              centerLat={activeCenterLat}
              centerLng={activeCenterLng}
              radiusKm={radiusKm}
              onResults={(res) => {
                setGooglePlaces(res);
                if (res[0]) {
                  setSelectedGooglePlaceId(res[0].id);
                  setSelectedPointId(null);
                  setSelectedCourierId(null);
                }
              }}
              onNotify={onNotify}
            />
            {canSearchCannabisVenues && (
              <PlacesSearchTrigger
                queryText={
                  countryCode === 'NL'
                    ? `coffeeshop in ${hub.city}`
                    : countryCode === 'ES'
                      ? `cannabis social club in ${hub.city}`
                      : `cannabis dispensary in ${hub.city}`
                }
                label={
                  countryCode === 'NL'
                    ? 'Coffeeshopy'
                    : countryCode === 'ES'
                      ? 'Cannabis Cluby'
                      : 'Punkty konopne'
                }
                categoryLabel={
                  countryCode === 'NL'
                    ? 'Coffeeshop (Google Maps)'
                    : countryCode === 'ES'
                      ? 'Cannabis Club (Google Maps)'
                      : 'Punkt konopny (Google Maps)'
                }
                centerLat={activeCenterLat}
                centerLng={activeCenterLng}
                radiusKm={radiusKm}
                onResults={(res) => {
                  setGooglePlaces(res);
                  if (res[0]) {
                    setSelectedGooglePlaceId(res[0].id);
                    setSelectedPointId(null);
                    setSelectedCourierId(null);
                  }
                }}
                onNotify={onNotify}
              />
            )}
            {googlePlaces.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setGooglePlaces([]);
                  setSelectedGooglePlaceId(null);
                }}
                className="text-[11px] font-medium text-[#7BA5A0] underline hover:text-[#ECF9F6]"
              >
                Wyczyść wyniki
              </button>
            )}
          </div>
        </div>
      )}

      {/* Map + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="relative lg:col-span-8">
          {renderMapCanvas('h-[360px] sm:h-[420px]')}

          {/* Subtle Dark Legend */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#164448] bg-[#061B1F] px-4 py-2 text-[11px] text-[#8EB6B1]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2EE6A6]" />
                Rx Apteka MMT
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Rx Apteka konopna
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
                CC Klub / Coffeeshop
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-400" />
                SM Smartshop / Google
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#2EE6A6] bg-[#ECF9F6]" />
                Kurier EV (symulacja live)
              </span>
            </div>
            <span className="text-[10px] text-[#608A85]">
              Do planowania zaopatrzenia (nie dla służb ratunkowych 112/911).
            </span>
          </div>
        </div>

        {/* Dark Side Inspector Panel */}
        <div className="flex flex-col justify-between border-t border-[#164448] bg-[#071E22] p-5 lg:col-span-4 lg:border-t-0 lg:border-l">
          {selectedGooglePlace ? (
            <div className="space-y-3">
              <div className="text-xs font-medium text-cyan-300">
                {selectedGooglePlace.categoryLabel}
              </div>
              <h3 className="text-base font-semibold text-[#ECF9F6]">
                {selectedGooglePlace.displayName}
              </h3>
              <p className="text-xs text-[#A4C7C2]">{selectedGooglePlace.formattedAddress}</p>
              <div className="space-y-1.5 border-y border-[#153E43] py-3 text-xs text-[#C6E2DE]">
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Źródło danych</span>
                  <span className="font-medium text-cyan-300">Google Places API (New)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Ocena</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    {selectedGooglePlace.rating !== null ? (
                      <>
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {selectedGooglePlace.rating.toFixed(1)}
                      </>
                    ) : (
                      'Brak oceny'
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Współrzędne</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {selectedGooglePlace.lat.toFixed(4)}, {selectedGooglePlace.lng.toFixed(4)}
                  </span>
                </div>
              </div>
              {selectedGooglePlace.googleMapsURI && (
                <a
                  href={selectedGooglePlace.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400 hover:text-[#031915]"
                >
                  <span>Otwórz w Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ) : selectedCourier ? (
            <div className="space-y-3">
              <div className="text-xs text-[#7BA5A0]">
                Kurier licencjonowany ·{' '}
                <span className="font-mono text-[#34E8B4] tabular-nums">
                  {selectedCourier.licenseId}
                </span>
              </div>
              <h3 className="text-base font-semibold text-[#ECF9F6]">{selectedCourier.name}</h3>
              <div className="space-y-1.5 border-y border-[#153E43] py-3 text-xs text-[#C6E2DE]">
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Status</span>
                  <span
                    className={`font-semibold ${
                      selectedCourier.status === 'Dostępny' ? 'text-[#34E8B4]' : 'text-amber-300'
                    }`}
                  >
                    {selectedCourier.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Szacowany dojazd</span>
                  <span className="font-mono font-semibold text-[#ECF9F6] tabular-nums">
                    {selectedCourier.etaMin} min
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F9A95]">Pojazd</span>
                  <span className="text-right font-medium text-[#ECF9F6]">
                    {selectedCourier.vehicleLabel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Schowek 2–8°C</span>
                  <span>{selectedCourier.coldChain ? 'Tak (kodowany)' : 'Standard'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Sygnalizacja uprzywilej.</span>
                  <span>
                    {selectedCourier.hasPrioritySignaling ? 'Uprawniony podmiot' : 'Brak'}
                  </span>
                </div>
              </div>
              {onAssignCourier && (
                <button
                  type="button"
                  onClick={() => onAssignCourier(selectedCourier)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
                >
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Udostępnij e-receptę temu kurierowi</span>
                </button>
              )}
            </div>
          ) : selectedPoint ? (
            <div className="space-y-3">
              <div className="text-xs text-[#7BA5A0]">
                {selectedPoint.typeLabel} ·{' '}
                <span className="font-mono text-[#34E8B4] tabular-nums">
                  {selectedPoint.distanceKm} km
                </span>
              </div>
              <h3 className="text-base font-semibold text-[#ECF9F6]">{selectedPoint.name}</h3>
              <p className="text-xs text-[#A4C7C2]">
                {selectedPoint.address} · <span className="text-[#6F9A95]">sieć MMT (demo)</span>
              </p>
              <div className="space-y-1.5 border-y border-[#153E43] py-3 text-xs text-[#C6E2DE]">
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Godziny otwarcia</span>
                  <span className="font-mono tabular-nums">do {selectedPoint.openUntil}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Łańcuch chłodniczy</span>
                  <span className="inline-flex items-center gap-1">
                    {selectedPoint.coldChainReady && (
                      <Snowflake className="h-3 w-3 text-[#34E8B4]" aria-hidden="true" />
                    )}
                    {selectedPoint.coldChainReady ? 'Aktywny (2–8°C)' : 'Nie dotyczy'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Strefa konsumpcyjna</span>
                  <span>{selectedPoint.hasConsumptionRoom ? 'Tak (wg prawa)' : 'Brak'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F9A95]">Susz THC (e-Rx)</span>
                  <span
                    className={`font-semibold ${
                      selectedPoint.stock['item-1'] === 'IN_STOCK'
                        ? 'text-[#34E8B4]'
                        : selectedPoint.stock['item-1'] === 'LOW'
                          ? 'text-amber-300'
                          : 'text-[#6F9A95]'
                    }`}
                  >
                    {selectedPoint.stock['item-1'] === 'IN_STOCK'
                      ? 'Na stanie'
                      : selectedPoint.stock['item-1'] === 'LOW'
                        ? 'Ostatnie opak.'
                        : 'Niedostępny'}
                  </span>
                </div>
              </div>
              {onSelectPharmacy && (
                <button
                  type="button"
                  onClick={() => onSelectPharmacy(selectedPoint)}
                  className="w-full rounded-lg border border-[#2EE6A6] bg-[#2EE6A6]/10 px-3.5 py-2 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
                >
                  Wybierz punkt odbioru
                </button>
              )}
            </div>
          ) : (
            <div className="text-xs text-[#7BA5A0]">
              Kliknij znacznik Rx apteki, punktu konopnego, wyniku Google Places lub kuriera EV na
              mapie, aby zobaczyć szczegóły.
            </div>
          )}

          {/* Quick Live Courier List */}
          <div className="mt-5 border-t border-[#153E43] pt-3">
            <div className="text-[11px] font-semibold text-[#8EB6B1]">
              Najbliżsi kurierzy EV (czas rzeczywisty)
            </div>
            <ul className="mt-2 space-y-1.5">
              {couriers.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourierId(c.id);
                      setSelectedPointId(null);
                      setSelectedGooglePlaceId(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                      selectedCourierId === c.id
                        ? 'bg-[#2EE6A6]/18 text-[#ECF9F6]'
                        : 'text-[#C6E2DE] hover:bg-[#0D3137]'
                    }`}
                  >
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="ml-2 shrink-0 font-mono text-[11px] text-[#34E8B4] tabular-nums">
                      {c.etaMin} min
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
