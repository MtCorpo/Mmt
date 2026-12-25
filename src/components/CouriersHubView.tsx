import React, { useMemo } from 'react';
import {
  ArrowRight,
  Car,
  FileKey2,
  ShieldCheck,
  Snowflake,
  Truck,
} from 'lucide-react';
import {
  ASSET_WHITE_EV_VAN,
  getInitialCouriersForCountry,
  GLOBAL_COURIER_TIERS,
  HUB_CITIES,
  SUB_HUB_COORDS,
} from '../data/extendedData';
import type { SubJurisdictionRule } from '../data/federalRules';
import type {
  AppTab,
  CountryCannabisProfile,
  CourierShareGrant,
  LiveCourier,
} from '../types/mmt';
import { GpsDigitalOverlayHud } from './GpsDigitalOverlayHud';
import { LiveMapWidget } from './LiveMapWidget';

interface CouriersHubViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  shareGrants: CourierShareGrant[];
  quotaExceeded: boolean;
  onAssignCourier: (courier: LiveCourier) => void;
  onRevokeShareGrant: (tokenId: string) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

export const CouriersHubView: React.FC<CouriersHubViewProps> = ({
  activeCountry,
  activeSubRule,
  shareGrants,
  quotaExceeded,
  onAssignCourier,
  onRevokeShareGrant,
  onNavigate,
  onNotify,
}) => {
  const hub =
    (activeSubRule && SUB_HUB_COORDS[activeSubRule.id]) || HUB_CITIES[activeCountry.code];
  const couriers = useMemo(
    () => getInitialCouriersForCountry(activeCountry.code),
    [activeCountry.code]
  );
  const countryLabel = activeSubRule
    ? `${activeCountry.countryName} · ${activeSubRule.name}`
    : activeCountry.countryName;

  const activeGrants = shareGrants.filter((g) => g.status === 'ACTIVE');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#ECF9F6]">
            Kurierzy EV i mapa aptek na żywo
          </h1>
          <p className="mt-1 text-sm text-[#8EB6B1]">
            Licencjonowany transport leków 2–8°C w strefie {hub.city} ({countryLabel}) ·
            bezpośrednie przekazywanie jednorazowych tokenów e-recepty zgodnie z RODO / GDP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('E_PRESCRIPTION')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#236168] bg-[#082125] px-3.5 py-2 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
          >
            <FileKey2 className="h-3.5 w-3.5 text-[#34E8B4]" />
            <span>Zarządzaj tokenami e-Rx ({activeGrants.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('LEASING_COMPLIANCE')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
          >
            <Car className="h-3.5 w-3.5" />
            <span>Leasing białego pojazdu EV</span>
          </button>
        </div>
      </div>

      {/* Digital AR GPS Navigation HUD & Live Active/Inactive Roster Markers */}
      <GpsDigitalOverlayHud
        cityName={hub.city}
        countryCode={activeCountry.code}
        onNotify={onNotify}
      />

      {/* Full Interactive Google Maps / Tactical Live Map */}
      <LiveMapWidget
        countryCode={activeCountry.code}
        subJurisdictionId={activeSubRule?.id}
        countryName={countryLabel}
        quotaExceeded={quotaExceeded}
        onAssignCourier={onAssignCourier}
        onSelectPharmacy={(pt) => {
          onNotify(`Wybrano punkt odbioru: ${pt.name}.`);
          onNavigate('MARKETPLACE_LOGISTICS');
        }}
        onNotify={onNotify}
      />

      {/* Courier Fleet Roster + White RAL 9003 Medical Vehicle Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="mmt-panel rounded-xl p-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#164448] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#ECF9F6]">
                Aktywni kurierzy licencjonowani — {hub.city}
              </h2>
              <p className="text-xs text-[#7BA5A0]">
                Każdy kurier działa na własnej licencji po 3-etapowej weryfikacji (0 EUR licencja
                cyfrowa MMT).
              </p>
            </div>
            <span className="font-mono text-xs text-[#34E8B4] tabular-nums">
              {couriers.length} aktywnych
            </span>
          </div>

          <div className="mt-3 divide-y divide-[#143D42]">
            {couriers.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#ECF9F6]">
                    <span>{c.name}</span>
                    <span className="font-mono text-[11px] font-normal text-[#34E8B4]">
                      · {c.licenseId}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8EB6B1]">
                    <span>{c.vehicleLabel}</span>
                    <span className="inline-flex items-center gap-1">
                      <Snowflake className="h-3 w-3 text-[#34E8B4]" />
                      {c.coldChain ? 'Schowek 2–8°C kodowany' : 'Standard'}
                    </span>
                    <span
                      className={
                        c.status === 'Dostępny'
                          ? 'font-medium text-[#34E8B4]'
                          : 'font-medium text-amber-300'
                      }
                    >
                      {c.status}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-[#ECF9F6]">{c.etaMin} min</div>
                    <div className="text-[10px] text-[#6F9A95]">dojazd</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAssignCourier(c)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3 py-2 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>Przekaż e-Rx</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Active courier e-Rx share tokens */}
          {activeGrants.length > 0 && (
            <div className="mt-5 border-t border-[#164448] pt-4">
              <div className="text-xs font-semibold text-[#ECF9F6]">
                Aktywne udostępnienia e-recept (RODO · czasowe)
              </div>
              <ul className="mt-2 space-y-2">
                {activeGrants.map((g) => (
                  <li
                    key={g.tokenId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#18484D] bg-[#061A1E] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#34E8B4]">{g.tokenId}</span>
                      <span className="mx-2 text-[#6F9A95]">·</span>
                      <span className="text-[#ECF9F6]">{g.courierName}</span>
                      <span className="ml-2 text-[#7BA5A0]">({g.prescriptionKey})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRevokeShareGrant(g.tokenId)}
                      className="text-[11px] font-medium text-rose-300 hover:underline"
                    >
                      Cofnij dostęp
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* White RAL 9003 Medical EV Standard Showcase */}
        <aside className="mmt-panel flex flex-col justify-between rounded-xl p-5 lg:col-span-4">
          <div className="space-y-3">
            <div className="text-xs font-medium text-[#34E8B4]">
              Standard floty · RAL 9003 Biały EV
            </div>
            <h2 className="text-base font-semibold text-[#ECF9F6]">
              Pojazdy medyczne i zaopatrzeniowe
            </h2>
            <div className="overflow-hidden rounded-lg border border-[#1A4E54] bg-white">
              <img
                src={ASSET_WHITE_EV_VAN}
                alt="Biały elektryczny pojazd medyczny MMT z kodowanym schowkiem 2–8°C"
                className="h-40 w-full object-cover"
              />
            </div>
            <p className="text-xs leading-relaxed text-[#A4C7C2]">
              Oznaczenie na szybie <strong className="text-[#ECF9F6]">ZAOPATRZENIE · MEDYCYNA</strong>,
              klimatyzowany schowek z zamkiem PIN (2–8°C) oraz sygnalizacja świetlno-dźwiękowa
              wyłącznie dla uprawnionych podmiotów medycznych.
            </p>
            <div className="flex items-start gap-2 rounded-lg border border-[#194C52] bg-[#061B1F] p-3 text-[11px] text-[#8EB6B1]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2EE6A6]" />
              <span>
                Umowa leasingowa zawierana bezpośrednio <strong>klient ↔ leasingodawca</strong>. MMT
                nie ponosi odpowiedzialności finansowej ani leasingowej.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('LEASING_COMPLIANCE')}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2EE6A6] bg-[#2EE6A6]/10 px-4 py-2 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
          >
            <span>Wniosek leasingowy (3 kroki)</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </aside>
      </div>

      {/* Global Courier Licensing Tiers */}
      <section className="mmt-panel rounded-xl p-5">
        <h2 className="text-base font-semibold text-[#ECF9F6]">
          Globalne klasy kurierów licencjonowanych MMT
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {GLOBAL_COURIER_TIERS.map((tier) => (
            <div
              key={tier.tier}
              className="rounded-lg border border-[#17464B] bg-[#061B1F] p-4 text-xs"
            >
              <div className="font-semibold text-[#34E8B4]">{tier.tier}</div>
              <p className="mt-1.5 leading-relaxed text-[#C6E2DE]">{tier.scope}</p>
              <div className="mt-3 space-y-1 border-t border-[#143D42] pt-2.5 text-[11px] text-[#8EB6B1]">
                <div>
                  <strong className="text-[#ECF9F6]">Wymagania:</strong> {tier.requirements}
                </div>
                <div>
                  <strong className="text-[#ECF9F6]">Pojazd:</strong> {tier.vehicle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
