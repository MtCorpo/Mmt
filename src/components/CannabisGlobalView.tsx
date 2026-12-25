import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Navigation,
  Scale,
  Search,
  X,
} from 'lucide-react';
import {
  CA_PROVINCE_RULES,
  CROSS_BORDER_ROUTES,
  US_STATE_RULES,
  type SubJurisdictionRule,
} from '../data/federalRules';
import { ALL_COUNTRIES, CATEGORY_LABELS, REGIONS } from '../data/mmtData';
import type {
  CountryCannabisProfile,
  JurisdictionCode,
  LiveCourier,
  MedicalStatus,
  RecreationalStatus,
  RegionName,
} from '../types/mmt';
import { LiveMapWidget } from './LiveMapWidget';

interface CannabisGlobalViewProps {
  title: string;
  selectedCountry: JurisdictionCode;
  activeJurisdiction: JurisdictionCode;
  activeSubRule: SubJurisdictionRule | null;
  onSelectCountry: (code: JurisdictionCode, subId?: string) => void;
  onSelectSubRule: (subId: string) => void;
  onOpenMarketplace: () => void;
  onOpenLicensing: () => void;
  onAssignCourier: (courier: LiveCourier) => void;
  onNotify: (message: string) => void;
}

const FEATURED_MAP_HUBS: Array<{
  code: JurisdictionCode;
  subId?: string;
  label: string;
  tag: string;
}> = [
  { code: 'NL', label: 'Amsterdam (NL)', tag: 'Coffeeshop' },
  { code: 'DE', label: 'Berlin (DE)', tag: 'Cannabis Club' },
  { code: 'ES', label: 'Barcelona (ES)', tag: 'Cannabis Club' },
  { code: 'PL', label: 'Warszawa (PL)', tag: 'Apteka med.' },
  { code: 'US', subId: 'US-CA', label: 'Kalifornia (US)', tag: 'Stan / CSA' },
  { code: 'CA', subId: 'CA-ON', label: 'Ontario (CA)', tag: 'Federalny 19+' },
  { code: 'UY', label: 'Montevideo (UY)', tag: 'Klub / Apteka' },
];

function renderMedicalStatusIndicator(status: MedicalStatus) {
  if (status === 'Legalna (na receptę)') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Ograniczona / Pilotaż') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-800">
        <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-800">
      <Ban className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

function renderRecreationalStatusIndicator(status: RecreationalStatus) {
  if (status === 'Legalna / Kluby / Apteki') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Dekryminalizacja / Częściowa' || status === 'Ograniczona / Pilotaż') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-800">
        <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-800">
      <Ban className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export const CannabisGlobalView: React.FC<CannabisGlobalViewProps> = ({
  title,
  selectedCountry,
  activeJurisdiction,
  activeSubRule,
  onSelectCountry,
  onSelectSubRule,
  onOpenMarketplace,
  onOpenLicensing,
  onAssignCourier,
  onNotify,
}) => {
  const [regionFilter, setRegionFilter] = useState<'ALL' | RegionName>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRouteId, setSelectedRouteId] = useState<string>(CROSS_BORDER_ROUTES[1].id);
  const [borderEventLog, setBorderEventLog] = useState<string[]>([
    'Automat jurysdykcyjny aktywny — reguły, wiek (18+/19+/21+) i blokady wysyłkowe przełączają się przy każdej zmianie granicy.',
  ]);

  const activeRoute =
    CROSS_BORDER_ROUTES.find((r) => r.id === selectedRouteId) ?? CROSS_BORDER_ROUTES[0];

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_COUNTRIES.filter((c) => {
      if (regionFilter !== 'ALL' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.countryName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.legalNote.toLowerCase().includes(q) ||
        c.keyLaws.some((law) => law.toLowerCase().includes(q))
      );
    });
  }, [regionFilter, searchQuery]);

  const detailCountry: CountryCannabisProfile = useMemo(() => {
    const found = ALL_COUNTRIES.find((c) => c.code === selectedCountry);
    return found ?? ALL_COUNTRIES[0];
  }, [selectedCountry]);

  const metrics = useMemo(() => {
    const total = filteredCountries.length;
    const medicalLegal = filteredCountries.filter(
      (c) => c.medicalStatus === 'Legalna (na receptę)'
    ).length;
    const recreationalLegal = filteredCountries.filter(
      (c) => c.recreationalStatus === 'Legalna / Kluby / Apteki'
    ).length;
    const openShipping = filteredCountries.filter(
      (c) => c.shippingRestrictedProducts.length === 0
    ).length;
    return { total, medicalLegal, recreationalLegal, openShipping };
  }, [filteredCountries]);

  const handleTriggerBorderStep = (
    label: string,
    country: JurisdictionCode,
    eventNote: string,
    subId?: string
  ) => {
    onSelectCountry(country, subId);
    const time = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setBorderEventLog((prev) => [`[${time}] ${label} — ${eventNote}`, ...prev.slice(0, 4)]);
    onNotify(`Automat prawny przełączył zasady na: ${label}.`);
  };

  const resetFilters = () => {
    setRegionFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Main Hero Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15] sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
            Mapa na żywo z lokalizacją kurierów EV, aptek konopnych oraz coffeeshopów i cannabis
            clubów, połączona z automatem przełączania prawa międzynarodowego i federalnego (USA /
            Kanada) oraz bezpłatnymi licencjami cyfrowymi MMT.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLicensing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5A38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B] whitespace-nowrap"
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Darmowa licencja cyfrowa (0 EUR)</span>
          </button>
          <button
            type="button"
            onClick={onOpenMarketplace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD8D1] bg-white px-4 py-2 text-xs font-semibold text-[#0F1B15] transition-colors hover:border-[#0F5A38] hover:text-[#0F5A38] whitespace-nowrap"
          >
            <span>Marketplace ({activeSubRule ? activeSubRule.id : detailCountry.code})</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Prominent Home Live Map */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#25352D]">
            Szybki wybór mapy — apteki konopne, coffeeshopy, cannabis cluby i kurierzy EV:
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FEATURED_MAP_HUBS.map((hub) => {
              const active =
                selectedCountry === hub.code &&
                (!hub.subId || activeSubRule?.id === hub.subId);
              return (
                <button
                  key={hub.label}
                  type="button"
                  onClick={() => onSelectCountry(hub.code, hub.subId)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#0F5A38] bg-[#E7F4EC] text-[#0B4A2E] font-semibold'
                      : 'border-[#DCE4E0] bg-white text-[#43544B] hover:border-[#9EB2A7] hover:text-[#0F1B15]'
                  }`}
                >
                  {hub.label} · {hub.tag}
                </button>
              );
            })}
          </div>
        </div>

        <LiveMapWidget
          countryCode={detailCountry.code}
          subJurisdictionId={activeSubRule?.id}
          countryName={
            activeSubRule
              ? `${detailCountry.countryName} · ${activeSubRule.name}`
              : detailCountry.countryName
          }
          onAssignCourier={onAssignCourier}
          onSelectPharmacy={(pt) => {
            onNotify(`Wybrano punkt: ${pt.name} (${pt.distanceKm} km). Otwieram Marketplace.`);
            onOpenMarketplace();
          }}
          onNotify={onNotify}
        />
      </div>

      {/* Automated Cross-Border & US/Canada Federal Law Switcher */}
      <section className="overflow-hidden rounded-lg border border-[#CBD8D1] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#DCE4E0] bg-[#F2F8F5] px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1B15]">
              <Navigation className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
              <h2>Automat przełączania zasad transgranicznych i ustaw federalnych (USA / Kanada)</h2>
            </div>
            <p className="mt-0.5 text-xs text-[#43544B]">
              Symuluj przekroczenie granicy państwa, stanu USA lub prowincji Kanady — system
              automatycznie dostosowuje ustawy, wiek (18+/19+/21+) i blokuje nielegalny przewóz.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md bg-white p-0.5 border border-[#DCE4E0] self-start lg:self-auto">
            {CROSS_BORDER_ROUTES.map((route) => (
              <button
                key={route.id}
                type="button"
                onClick={() => setSelectedRouteId(route.id)}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedRouteId === route.id
                    ? 'bg-[#0F5A38] text-white'
                    : 'text-[#43544B] hover:text-[#0F1B15]'
                }`}
              >
                {route.id === 'eu-corridor' ? 'Korytarz UE' : 'USA & Kanada (Federal)'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 p-6">
          {/* Clickable Border Crossing Steps */}
          <div className="flex flex-wrap items-center gap-2">
            {activeRoute.steps.map((step, i) => {
              const isHere =
                selectedCountry === step.country &&
                (!step.subId || activeSubRule?.id === step.subId);
              return (
                <React.Fragment key={step.label}>
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerBorderStep(step.label, step.country, step.eventNote, step.subId)
                    }
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isHere
                        ? 'border-[#0F5A38] bg-[#E7F4EC] text-[#0B4A2E] font-semibold'
                        : 'border-[#DCE4E0] bg-[#FAFDFB] text-[#25352D] hover:border-[#0F5A38]'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[#64756C] tabular-nums">
                      0{i + 1}.
                    </span>{' '}
                    {step.label}
                  </button>
                  {i < activeRoute.steps.length - 1 && (
                    <span className="text-[#9EB2A7] font-mono text-xs" aria-hidden="true">
                      →
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Dedicated US States or Canada Provinces Switcher when US/CA active (or quick access) */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#E9EFEC] pt-4 lg:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-[#0F1B15]">
                Stany Zjednoczone (USA) — prawo federalne CSA vs. stanowe
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {US_STATE_RULES.map((st) => {
                  const active = activeSubRule?.id === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        onSelectCountry('US', st.id);
                        onSelectSubRule(st.id);
                      }}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                          : 'border-[#DCE4E0] bg-white text-[#25352D] hover:border-[#0F5A38]'
                      }`}
                    >
                      {st.abbr} · {st.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#0F1B15]">
                Kanada (CA) — federalny Cannabis Act vs. prowincje
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CA_PROVINCE_RULES.map((pr) => {
                  const active = activeSubRule?.id === pr.id;
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => {
                        onSelectCountry('CA', pr.id);
                        onSelectSubRule(pr.id);
                      }}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                          : 'border-[#DCE4E0] bg-white text-[#25352D] hover:border-[#0F5A38]'
                      }`}
                    >
                      {pr.abbr} · {pr.name} ({pr.minAgeRec}+)
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active US/CA Sub-Jurisdiction Federal Conflict Card */}
          {activeSubRule && (
            <div className="rounded-lg border border-[#D4E0DA] bg-[#F7FAF8] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[#0F1B15]">
                  Aktywna podjurysdykcja federalna: {activeSubRule.name} ({activeSubRule.id}) ·
                  Wiek rekr. {activeSubRule.minAgeRec}+ / med. {activeSubRule.minAgeMed}+
                </div>
                {activeSubRule.interstateShippingBlocked && (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Blokada przewozu międzystanowego (CSA)</span>
                  </span>
                )}
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-3 border-t border-[#E4ECE8] pt-2.5 md:grid-cols-2">
                <div>
                  <span className="text-[#64756C]">Prawo federalne: </span>
                  <span className="text-[#0F1B15]">{activeSubRule.federalRule}</span>
                </div>
                <div>
                  <span className="text-[#64756C]">Ustawa stanowa / prowincjonalna: </span>
                  <span className="text-[#0F1B15]">{activeSubRule.localLaw}</span>
                </div>
                <div>
                  <span className="text-[#64756C]">Status medyczny: </span>
                  <span className="font-medium text-[#0F1B15]">{activeSubRule.medicalStatus}</span>
                </div>
                <div>
                  <span className="text-[#64756C]">Status rekreacyjny: </span>
                  <span className="font-medium text-[#0F1B15]">
                    {activeSubRule.recreationalStatus}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[#43544B]">{activeSubRule.note}</p>
            </div>
          )}

          {/* Compact Auto-Switch Audit Strip */}
          <div className="border-t border-[#E9EFEC] pt-3 text-[11px] text-[#43544B]">
            <div className="font-semibold text-[#25352D]">Dziennik przełączeń granicznych:</div>
            <ul className="mt-1 space-y-0.5 font-mono">
              {borderEventLog.map((line) => (
                <li key={line} className="truncate">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Flat Quantitative Strip */}
      <div className="grid grid-cols-2 divide-y divide-[#DCE4E0] rounded-lg border border-[#DCE4E0] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <div className="text-xs text-[#64756C]">Kraje w widoku</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0F1B15] tabular-nums">
            {metrics.total}
            <span className="ml-1 text-sm font-normal text-[#64756C]">/ {ALL_COUNTRIES.length}</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-[#64756C]">Medyczna na receptę</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
            {metrics.medicalLegal}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-[#64756C]">Coffeeshop / Klub / Rekreacja</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0F1B15] tabular-nums">
            {metrics.recreationalLegal}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-[#64756C]">Stany USA + Prowincje CA</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#0F5A38] tabular-nums">
            {US_STATE_RULES.length + CA_PROVINCE_RULES.length}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EAF0ED] p-1"
          role="group"
          aria-label="Filtruj według regionu"
        >
          {REGIONS.map((region) => {
            const active = regionFilter === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0F1B15] shadow-xs'
                    : 'text-[#43544B] hover:text-[#0F1B15]'
                }`}
              >
                {region === 'ALL' ? 'Wszystkie regiony' : region}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756C]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Szukaj kraju, kodu lub ustawy..."
            aria-label="Szukaj kraju, kodu ISO lub ustawy"
            className="w-full rounded-lg border border-[#DCE4E0] bg-white py-2 pr-8 pl-9 text-sm text-[#0F1B15] placeholder:text-[#64756C] focus:border-[#0F5A38] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Wyczyść wyszukiwanie"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#64756C] hover:text-[#0F1B15]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Country Quick Selector Strip */}
      {filteredCountries.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wybierz kraj do podglądu">
          {filteredCountries.map((c) => {
            const isSelected = c.code === selectedCountry;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCountry(c.code)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                    : 'border-[#DCE4E0] bg-white text-[#0F1B15] hover:border-[#9EB2A7] hover:bg-[#F2F8F5]'
                }`}
              >
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isSelected ? 'text-emerald-100' : 'text-[#64756C]'
                  }`}
                >
                  {c.code}
                </span>
                <span>{c.countryName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Country Dossier */}
      <article className="overflow-hidden rounded-lg border border-[#CBD8D1] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#DCE4E0] bg-[#F2F8F5] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#43544B]">
              <span>{detailCountry.region}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                ISO {activeSubRule ? activeSubRule.id : detailCountry.code}
              </span>
              {detailCountry.code === activeJurisdiction && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0F5A38]">Aktywny kraj w silniku MMT</span>
                </>
              )}
            </div>
            <h2 className="mt-1 text-xl font-semibold text-[#0F1B15]">
              {detailCountry.countryName}
              {activeSubRule ? ` — ${activeSubRule.name}` : ''}
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenMarketplace}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-[#0F5A38] bg-white px-4 py-2 text-xs font-semibold text-[#0F5A38] transition-colors hover:bg-[#0F5A38] hover:text-white whitespace-nowrap shrink-0 sm:self-auto"
          >
            <span>
              Sprawdź Marketplace ({activeSubRule ? activeSubRule.id : detailCountry.code})
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#DCE4E0] border-b border-[#DCE4E0] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="px-6 py-4">
            <div className="text-xs text-[#64756C]">Konopia medyczna</div>
            <div className="mt-1.5">
              {renderMedicalStatusIndicator(detailCountry.medicalStatus)}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-[#64756C]">Konopia rekreacyjna / kluby / apteki</div>
            <div className="mt-1.5">
              {renderRecreationalStatusIndicator(detailCountry.recreationalStatus)}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-[#64756C]">Blokady wysyłkowe w silniku MMT</div>
            <div className="mt-1.5 text-sm font-medium text-[#0F1B15]">
              {(activeSubRule
                ? activeSubRule.restrictedCategories
                : detailCountry.shippingRestrictedProducts
              ).length > 0 ? (
                <span className="text-red-800">
                  {(activeSubRule
                    ? activeSubRule.restrictedCategories
                    : detailCountry.shippingRestrictedProducts
                  )
                    .map((cat) => `${CATEGORY_LABELS[cat]} (${cat})`)
                    .join(' · ')}
                </span>
              ) : (
                <span className="text-emerald-800">
                  Brak stałej blokady kategorii (zależnie od recepty, wieku i granic)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="border-b border-[#DCE4E0] px-6 py-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1B15]">
            <Scale className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
            <h3>Ustawy i akty prawne — {detailCountry.countryName}</h3>
          </div>
          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[#25352D]">
            {detailCountry.keyLaws.map((law, i) => (
              <li key={law} className="flex gap-3">
                <span className="font-mono text-xs leading-6 text-[#64756C] tabular-nums shrink-0">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span>{law}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#DCE4E0] border-b border-[#DCE4E0] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="px-6 py-5">
            <h3 className="text-sm font-semibold text-[#0F1B15]">Telemedycyna i recepty</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#43544B]">
              {detailCountry.telemedicineRules}
            </p>
          </div>
          <div className="px-6 py-5">
            <h3 className="text-sm font-semibold text-[#0F1B15]">Zachowanie leasingowe i flota</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#43544B]">
              {detailCountry.leasingBehavior}
            </p>
          </div>
        </div>

        <div className="bg-[#FAFBFB] px-6 py-3.5 text-xs leading-relaxed text-[#43544B]">
          <span className="font-semibold text-[#0F1B15]">Nota operacyjna: </span>
          {activeSubRule ? activeSubRule.note : detailCountry.legalNote}
        </div>
      </article>

      {/* Comparative Table */}
      <div className="overflow-hidden rounded-lg border border-[#DCE4E0] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#DCE4E0] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F1B15]">
              Tabela porównawcza jurysdykcji
            </h2>
            <p className="text-xs text-[#64756C]">
              Kliknij wybrany wiersz, aby przełączyć mapę i aktywny kraj w silniku MMT.
            </p>
          </div>
          <span className="font-mono text-xs text-[#64756C] tabular-nums">
            Wyświetlono {filteredCountries.length} z {ALL_COUNTRIES.length}
          </span>
        </div>

        {filteredCountries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#0F1B15]">
              Brak jurysdykcji spełniających kryteria wyszukiwania.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg bg-[#0F5A38] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0B452B]"
            >
              Wyczyść filtry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#DCE4E0] bg-[#F7FAF8] text-xs font-semibold text-[#43544B]">
                  <th className="px-4 py-3 w-44">Kraj</th>
                  <th className="px-4 py-3 w-44">Medyczna</th>
                  <th className="px-4 py-3 w-48">Rekreacyjna</th>
                  <th className="px-4 py-3">Główne ustawy i przepisy</th>
                  <th className="px-4 py-3 w-56">Telemedycyna</th>
                  <th className="px-4 py-3 w-56">Zachowanie leasingowe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9EFEC]">
                {filteredCountries.map((c) => {
                  const isActive = c.code === selectedCountry;
                  return (
                    <tr
                      key={c.code}
                      onClick={() => onSelectCountry(c.code)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectCountry(c.code);
                        }
                      }}
                      tabIndex={0}
                      className={`cursor-pointer align-top transition-colors focus-visible:-outline-offset-2 ${
                        isActive ? 'bg-[#ECF6F0]' : 'bg-white hover:bg-[#F7FAF8]'
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F5A38] tabular-nums">
                            {c.code}
                          </span>
                          <span className="font-semibold text-[#0F1B15]">{c.countryName}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#64756C]">{c.region}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-medium ${
                            c.medicalStatus === 'Legalna (na receptę)'
                              ? 'text-emerald-800'
                              : c.medicalStatus === 'Ograniczona / Pilotaż'
                                ? 'text-amber-800'
                                : 'text-red-800'
                          }`}
                        >
                          {c.medicalStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-medium ${
                            c.recreationalStatus === 'Legalna / Kluby / Apteki'
                              ? 'text-emerald-800'
                              : c.recreationalStatus === 'Nielegalna'
                                ? 'text-red-800'
                                : 'text-amber-800'
                          }`}
                        >
                          {c.recreationalStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed text-[#25352D]">
                        {c.keyLaws.join(' · ')}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed text-[#43544B]">
                        {c.telemedicineRules}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed text-[#43544B]">
                        {c.leasingBehavior}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
