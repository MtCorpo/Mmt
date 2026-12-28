import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  Crosshair,
  HeartPulse,
  Navigation,
  Power,
  ShieldCheck,
  Stethoscope,
  Truck,
} from 'lucide-react';
import { publicAsset } from '../pagesAsset';
import type { RosterUnit } from './RoleWorkspacesView';

interface GpsDigitalOverlayHudProps {
  cityName: string;
  countryCode: string;
  onNotify: (msg: string) => void;
}

export const GpsDigitalOverlayHud: React.FC<GpsDigitalOverlayHudProps> = ({
  cityName,
  countryCode,
  onNotify,
}) => {
  const [hudEnabled, setHudEnabled] = useState<boolean>(true);
  const [transportMode, setTransportMode] = useState<'EV_RX' | 'NURSE' | 'DOCTOR' | 'PHARMACY'>(
    'EV_RX'
  );
  const [units, setUnits] = useState<RosterUnit[]>([]);
  const [liveGps, setLiveGps] = useState<{
    lat: number;
    lng: number;
    heading: number | null;
    speedKmh: number;
    active: boolean;
  }>({
    lat: 52.2297,
    lng: 21.0122,
    heading: 42,
    speedKmh: 0,
    active: false,
  });

  const loadUnits = useCallback(async () => {
    try {
      const res = await fetch('/api/roster/availability');
      if (res.ok) {
        const data = (await res.json()) as { units?: RosterUnit[] };
        if (Array.isArray(data.units)) setUnits(data.units);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadUnits();
    const timer = window.setInterval(() => void loadUnits(), 8000);
    return () => window.clearInterval(timer);
  }, [loadUnits]);

  const handleToggleGpsWatch = () => {
    if (!navigator.geolocation) {
      onNotify(`Brak modułu GPS w przeglądarce — aktywny węzeł ${cityName} (${countryCode}).`);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLiveGps({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: typeof pos.coords.heading === 'number' ? Math.round(pos.coords.heading) : 42,
          speedKmh:
            typeof pos.coords.speed === 'number' ? Math.max(0, Math.round(pos.coords.speed * 3.6)) : 0,
          active: true,
        });
        onNotify(
          `GPS Live podpięty: ${pos.coords.latitude.toFixed(4)}°, ${pos.coords.longitude.toFixed(4)}°.`
        );
      },
      () => {
        onNotify(`Brak zgody na lokalizację — podgląd nakładki AR dla węzła ${cityName}.`);
      },
      { timeout: 5000, enableHighAccuracy: true }
    );
  };

  const handleToggleRosterUnit = async (unit: RosterUnit) => {
    try {
      const res = await fetch(`/api/roster/availability/${encodeURIComponent(unit.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !unit.active }),
      });
      const data = (await res.json()) as { units?: RosterUnit[] };
      if (res.ok && data.units) {
        setUnits(data.units);
        onNotify(
          `Znacznik mapy: ${unit.name} → ${!unit.active ? 'AKTYWNY' : 'NIEAKTYWNY'}.`
        );
      }
    } catch {
      onNotify('Nie udało się zmienić statusu znacznika.');
    }
  };

  const activeUnits = units.filter((u) => u.active);
  const nextDirective =
    transportMode === 'EV_RX'
      ? 'Prosto 420 m → Apteka Partnerska Rx (2–8°C)'
      : transportMode === 'NURSE'
        ? 'Skręć w prawo za 180 m → Wizyta domowa pacjenta'
        : transportMode === 'DOCTOR'
          ? 'Połączono z dyżurem online → Węzeł Telemedycyny'
          : 'Najbliższy punkt apteczny 1,2 km (otwarty do 22:00)';

  return (
    <section className="mmt-panel overflow-hidden rounded-xl border-[#2EE6A6]/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] bg-[#061C20] px-5 py-3">
        <div className="flex items-center gap-2">
          <Navigation className="h-4.5 w-4.5 text-[#2EE6A6]" aria-hidden={true} />
          <div>
            <h2 className="text-sm font-bold text-[#ECF9F6]">
              Cyfrowa nakładka GPS AR · Google Maps Live
            </h2>
            <p className="text-[11px] text-[#8EB6B1]">
              Wizualizacja trasy, wektory nawigacji oraz żywe znaczniki aktywnych medyków, pielęgniarzy i kurierów EV.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleGpsWatch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/60 bg-[#082428] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6]/15"
          >
            <Crosshair className="h-3.5 w-3.5" aria-hidden={true} />
            <span>{liveGps.active ? 'Odśwież GPS Live' : 'Podłącz GPS Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => setHudEnabled((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              hudEnabled
                ? 'bg-[#2EE6A6] text-[#031915]'
                : 'border border-[#225F66] bg-[#041418] text-[#9EC2BD]'
            }`}
          >
            {hudEnabled ? 'Nakładka AR: WŁ' : 'Nakładka AR: WYŁ'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12">
        {/* Left: Digital AR HUD Visual Preview Card using user's attached reference asset */}
        <div className="relative overflow-hidden rounded-xl border border-[#2EE6A6]/50 bg-[#031317] lg:col-span-5">
          <div className="relative h-64 w-full overflow-hidden sm:h-72">
            <img
              src={publicAsset('assets/aistudio/1797870498118_0ff01399.jpg')}
              alt="Cyfrowa nakładka GPS AR z trasą nawigacji w czasie rzeczywistym"
              className={`h-full w-full object-cover object-center transition-all duration-300 ${
                hudEnabled ? 'opacity-95' : 'opacity-40 grayscale'
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#031317]/95 via-[#031317]/20 to-[#031317]/50" />

            {hudEnabled && (
              <>
                <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/60 bg-[#04191D]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-[#34E8B4] backdrop-blur-md">
                  <Compass className="h-3.5 w-3.5" aria-hidden={true} />
                  <span>
                    {liveGps.lat.toFixed(4)}°, {liveGps.lng.toFixed(4)}° ·{' '}
                    {liveGps.heading !== null ? `${liveGps.heading}°` : 'N'}
                  </span>
                </div>

                <div className="absolute inset-x-3 bottom-3 space-y-2 rounded-xl border border-[#2EE6A6]/50 bg-[#04191D]/90 p-3 backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#ECF9F6]">
                      <ArrowUpRight className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
                      <span>{nextDirective}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#2EE6A6] tabular-nums">
                      {liveGps.speedKmh} km/h
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[10px] font-semibold">
                    {(
                      [
                        { id: 'EV_RX', label: 'EV e-Rx' },
                        { id: 'NURSE', label: 'Pielęg.' },
                        { id: 'DOCTOR', label: 'Medyk' },
                        { id: 'PHARMACY', label: 'Apteka' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTransportMode(m.id)}
                        className={`rounded-md py-1 text-center transition-colors ${
                          transportMode === m.id
                            ? 'bg-[#2EE6A6] text-[#031915]'
                            : 'bg-[#082428] text-[#9EC2BD] hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Real-time Active / Inactive Roster Map Markers */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#ECF9F6]">
              Znaczniki jednostek na żywo ({activeUnits.length} aktywnych / {units.length} razem)
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#34E8B4]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Synchronizacja z Panelem Ról</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {units.map((u) => {
              const Icon =
                u.role === 'DOCTOR' ? Stethoscope : u.role === 'NURSE' ? HeartPulse : Truck;
              return (
                <div
                  key={u.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                    u.active
                      ? 'border-[#2EE6A6]/50 bg-[#0A342C]/35'
                      : 'border-[#1C4D53] bg-[#041418] opacity-75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          u.active ? 'text-[#2EE6A6]' : 'text-slate-400'
                        }`}
                        aria-hidden={true}
                      />
                      <span className="truncate font-semibold text-[#ECF9F6]">{u.name}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] text-[#7DA8A3]">
                      {u.zoneLabel} · ETA {u.etaMin} min
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleRosterUnit(u)}
                    title={u.active ? 'Ustaw jako nieaktywny' : 'Ustaw jako aktywny'}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold ${
                      u.active
                        ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                        : 'border-[#335C61] bg-[#061B1F] text-[#9EC2BD]'
                    }`}
                  >
                    <Power className="h-3 w-3" aria-hidden={true} />
                    <span>{u.active ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
