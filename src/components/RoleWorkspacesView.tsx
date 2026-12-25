import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  HeartPulse,
  MapPin,
  Navigation,
  Power,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Truck,
  UserCheck,
} from 'lucide-react';
import type { MmtUserSession } from '../data/adminAccess';
import { formatMoneyFromPln } from '../data/globalizationData';
import type { AppTab, CurrencyCode, MarketplaceOrder, TeleconsultEntry } from '../types/mmt';

export interface RosterUnit {
  id: string;
  role: 'DOCTOR' | 'NURSE' | 'COURIER';
  name: string;
  licenseCode: string;
  countryCode: string;
  active: boolean;
  shiftLabel: string;
  zoneLabel: string;
  vehicleOrSpecialty: string;
  latOffset: number;
  lngOffset: number;
  etaMin: number;
  updatedAt: string;
}

type RolePanelId = 'PATIENT' | 'DOCTOR' | 'NURSE' | 'COURIER';

interface RoleWorkspacesViewProps {
  userSession: MmtUserSession | null;
  orders: MarketplaceOrder[];
  teleconsultLog: TeleconsultEntry[];
  currency: CurrencyCode;
  countryCode: string;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

const ROLE_CARDS: Array<{
  id: RolePanelId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'PATIENT',
    label: 'Pacjent / Klient',
    desc: 'Zamówienia, aktywny kurier i umówione teleporady',
    icon: ShoppingBag,
  },
  {
    id: 'DOCTOR',
    label: 'Medyk (Lekarz)',
    desc: 'Terminarz dyżurów i włącznik AKTYWNY / NIEAKTYWNY',
    icon: Stethoscope,
  },
  {
    id: 'NURSE',
    label: 'Pielęgniarz',
    desc: 'Wizyty domowe, zabiegi i status gotowości',
    icon: HeartPulse,
  },
  {
    id: 'COURIER',
    label: 'Kurier Medyczny',
    desc: 'Status trasy, znacznik na mapie i nawigacja GPS',
    icon: Truck,
  },
];

export const RoleWorkspacesView: React.FC<RoleWorkspacesViewProps> = ({
  userSession,
  orders,
  teleconsultLog,
  currency,
  countryCode,
  onNavigate,
  onNotify,
}) => {
  const [selectedRole, setSelectedRole] = useState<RolePanelId>('PATIENT');
  const [units, setUnits] = useState<RosterUnit[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadRoster = useCallback(async () => {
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
    void loadRoster();
  }, [loadRoster]);

  const handleToggleUnit = async (unit: RosterUnit) => {
    setBusyId(unit.id);
    try {
      const res = await fetch(`/api/roster/availability/${encodeURIComponent(unit.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !unit.active }),
      });
      const data = (await res.json()) as { unit?: RosterUnit; units?: RosterUnit[] };
      if (res.ok && data.units) {
        setUnits(data.units);
        onNotify(
          `${unit.name}: zmieniono status na ${!unit.active ? 'AKTYWNY (widoczny na mapie)' : 'NIEAKTYWNY (poza dyżurem)'}.`
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const doctors = units.filter((u) => u.role === 'DOCTOR');
  const nurses = units.filter((u) => u.role === 'NURSE');
  const couriers = units.filter((u) => u.role === 'COURIER');
  const activeDoctorsCount = doctors.filter((u) => u.active).length;
  const activeNursesCount = nurses.filter((u) => u.active).length;
  const activeCouriersCount = couriers.filter((u) => u.active).length;

  const renderRosterCards = (list: RosterUnit[], roleTitle: string) => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {list.map((unit) => (
        <article
          key={unit.id}
          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
            unit.active
              ? 'border-[#2EE6A6]/60 bg-[#0A342C]/35'
              : 'border-[#1C4D53] bg-[#061B1F]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    unit.active
                      ? 'bg-[#2EE6A6] shadow-[0_0_8px_rgba(46,230,166,0.9)]'
                      : 'bg-slate-500'
                  }`}
                />
                <h3 className="text-sm font-bold text-[#ECF9F6]">{unit.name}</h3>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#34E8B4]">
                {unit.licenseCode} · {unit.countryCode}
              </div>
              <p className="mt-1.5 text-xs text-[#B8DDD7]">{unit.vehicleOrSpecialty}</p>
            </div>

            <button
              type="button"
              disabled={busyId === unit.id}
              onClick={() => handleToggleUnit(unit)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                unit.active
                  ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6]'
                  : 'border-[#3B6267] bg-[#041418] text-[#9EC2BD] hover:border-[#2EE6A6]'
              }`}
            >
              <Power className="h-3.5 w-3.5" aria-hidden={true} />
              <span>{unit.active ? 'AKTYWNY' : 'NIEAKTYWNY'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5 rounded-lg bg-[#041418] p-3 text-[11px] text-[#9EC2BD] sm:grid-cols-2">
            <div className="flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
              <span className="truncate">{unit.shiftLabel}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
              <span className="truncate">{unit.zoneLabel}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-[#7DA8A3] tabular-nums">
              {roleTitle} · ETA {unit.etaMin} min ·{' '}
              {unit.active ? 'widoczny na mapie GPS' : 'ukryty na mapie'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate(unit.role === 'COURIER' ? 'COURIERS_MAP' : 'DOCTOR_PORTAL')}
              className="inline-flex items-center gap-1 font-semibold text-[#34E8B4] hover:underline"
            >
              {unit.role === 'COURIER' ? (
                <>
                  <Navigation className="h-3 w-3" aria-hidden={true} />
                  <span>Otwórz mapę GPS</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" aria-hidden={true} />
                  <span>Otwórz gabinet / silos</span>
                </>
              )}
            </button>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Compact Header & KPI Strip */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-lg font-bold text-[#ECF9F6]">
              Przejrzyste panele ról: Pacjent, Medyk, Pielęgniarz, Kurier
            </h1>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              Każdy przełącznik <strong className="text-[#34E8B4]">AKTYWNY / NIEAKTYWNY</strong>{' '}
              natychmiast aktualizuje dostępność w terminarzu oraz znaczniki na mapie Google Maps GPS.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
            <span className="rounded-lg border border-[#2EE6A6]/40 bg-[#0A3430] px-2.5 py-1 text-[#34E8B4]">
              Medycy: {activeDoctorsCount}/{doctors.length}
            </span>
            <span className="rounded-lg border border-[#2EE6A6]/40 bg-[#0A3430] px-2.5 py-1 text-[#34E8B4]">
              Pielęgniarze: {activeNursesCount}/{nurses.length}
            </span>
            <span className="rounded-lg border border-[#2EE6A6]/40 bg-[#0A3430] px-2.5 py-1 text-[#34E8B4]">
              Kurierzy: {activeCouriersCount}/{couriers.length}
            </span>
          </div>
        </div>

        {/* Clean 4-Role Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = selectedRole === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedRole(card.id)}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6] shadow-[0_0_20px_rgba(46,230,166,0.12)]'
                    : 'border-[#1C4D53] bg-[#061B1F] text-[#A4C7C2] hover:border-[#2EE6A6]/60'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#2EE6A6]' : 'text-[#6D9893]'}`}
                    aria-hidden={true}
                  />
                  <span>{card.label}</span>
                </div>
                <span className="text-[11px] leading-snug text-[#7DA8A3]">{card.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ROLE 1: PATIENT / CLIENT */}
      {selectedRole === 'PATIENT' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#ECF9F6]">
                Panel Pacjenta / Klienta {userSession ? `— ${userSession.name}` : `(${countryCode})`}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('MARKETPLACE_LOGISTICS')}
                className="text-xs font-semibold text-[#34E8B4] hover:underline"
              >
                Marketplace →
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#1E565C] bg-[#041418] p-5 text-center text-xs text-[#8EB6B1]">
                Brak aktywnych zamówień w tej sesji. Zamów produkty lub przekaż e-receptę kurierowi medycznemu.
              </div>
            ) : (
              <div className="space-y-2">
                {orders.slice(0, 6).map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#194D53] bg-[#061B1F] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#34E8B4]">{o.id}</span>
                      <span className="mx-1.5 text-[#537A76]">·</span>
                      <strong className="text-[#ECF9F6]">{o.itemName}</strong>
                      <div className="text-[11px] text-[#7DA8A3]">{o.countryName} · {o.status}</div>
                    </div>
                    <span className="font-mono font-bold text-[#ECF9F6] tabular-nums">
                      {formatMoneyFromPln(o.finalPricePln, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#164448] pt-3">
              <div className="mb-2 text-xs font-semibold text-[#ECF9F6]">
                Dostępna kadra w tej chwili ({activeDoctorsCount + activeNursesCount + activeCouriersCount} aktywnych)
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                {units
                  .filter((u) => u.active)
                  .slice(0, 5)
                  .map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/35 bg-[#0A3430]/70 px-2.5 py-1 text-[#ECF9F6]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-[#2EE6A6]" aria-hidden={true} />
                      <span>{u.name}</span>
                    </span>
                  ))}
              </div>
            </div>
          </section>

          <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5">
            <h2 className="text-sm font-bold text-[#ECF9F6]">Twoje najbliższe teleporady i wizyty</h2>
            <div className="space-y-2 text-xs">
              {teleconsultLog.slice(0, 4).map((t) => (
                <div key={t.id} className="rounded-lg border border-[#194D53] bg-[#061B1F] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-[#34E8B4]">{t.id}</span>
                    <span className="text-[10.5px] text-[#8EB6B1]">{t.status}</span>
                  </div>
                  <div className="mt-1 font-semibold text-[#ECF9F6]">{t.topic}</div>
                  <div className="mt-0.5 text-[11px] text-[#7DA8A3]">{t.timestamp} · {t.countryName}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('OVERVIEW_TELEMED')}
                className="rounded-lg bg-[#2EE6A6] px-3 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
              >
                Umów teleporadę
              </button>
              <button
                type="button"
                onClick={() => onNavigate('COURIERS_MAP')}
                className="rounded-lg border border-[#2EE6A6]/60 bg-[#061B1F] px-3 py-2 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6]/15"
              >
                Mapa kurierów GPS
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ROLE 2: DOCTOR */}
      {selectedRole === 'DOCTOR' && (
        <section className="mmt-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
                <UserCheck className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
                <span>Panel Medyka — terminarz dyżurów (AKTYWNY / NIEAKTYWNY)</span>
              </h2>
              <p className="mt-0.5 text-xs text-[#8EB6B1]">
                Przełącz status dyżuru. Pełne karty pacjentów i e-recepty znajdują się wyłącznie w izolowanym silosie PWZ (brak dostępu admina).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('DOCTOR_PORTAL')}
              className="rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              Otwórz izolowany Panel PWZ
            </button>
          </div>
          {renderRosterCards(doctors, 'Lekarz')}
        </section>
      )}

      {/* ROLE 3: NURSE */}
      {selectedRole === 'NURSE' && (
        <section className="mmt-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
                <HeartPulse className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
                <span>Panel Pielęgniarza — wizyty domowe i gotowość</span>
              </h2>
              <p className="mt-0.5 text-xs text-[#8EB6B1]">
                Zarządzaj aktywnością na żywo — aktywni pielęgniarze i opiekunowie pojawiają się pacjentom na mapie oraz w rezerwacji wizyt.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ESCROW_BILLING')}
              className="rounded-lg border border-[#2EE6A6]/60 bg-[#061B1F] px-3.5 py-2 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6]/15"
            >
              Rozliczenia split pielęgniarskie
            </button>
          </div>
          {renderRosterCards(nurses, 'Pielęgniarz')}
        </section>
      )}

      {/* ROLE 4: COURIER */}
      {selectedRole === 'COURIER' && (
        <section className="mmt-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
                <Truck className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
                <span>Panel Kuriera Medycznego — statusy aktywności i znaczniki mapy</span>
              </h2>
              <p className="mt-0.5 text-xs text-[#8EB6B1]">
                Aktywny kurier natychmiast pojawia się jako zielony znacznik EV na Google Maps z nakładką nawigacji GPS AR.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('COURIERS_MAP')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Uruchom nawigację GPS AR</span>
            </button>
          </div>
          {renderRosterCards(couriers, 'Kurier EV')}
        </section>
      )}
    </div>
  );
};
