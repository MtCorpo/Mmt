import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Globe2,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  CA_PROVINCE_RULES,
  FREE_GLOBAL_COMPLIANCE_STANDARDS,
  US_STATE_RULES,
  type SubJurisdictionRule,
} from '../data/federalRules';
import { ALL_COUNTRIES } from '../data/mmtData';
import type { AppTab, CountryCannabisProfile, JurisdictionCode } from '../types/mmt';

interface LawsAndResolutionsViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  onSelectCountry: (code: JurisdictionCode, subId?: string) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

type ActCategory = 'ALL' | 'STATUTE' | 'RESOLUTION' | 'FEDERAL_NA' | 'EU_STANDARD';

interface LegalEntry {
  id: string;
  countryCode?: JurisdictionCode;
  subId?: string;
  jurisdictionLabel: string;
  category: Exclude<ActCategory, 'ALL'>;
  categoryLabel: string;
  title: string;
  summary: string;
  effectiveScope: string;
}

const INTERNATIONAL_RESOLUTIONS: LegalEntry[] = [
  {
    id: 'SCHENGEN-ART75-1990',
    jurisdictionLabel: 'Schengen / EOG (PL ↔ NO · CZ · DE · NL · SE)',
    category: 'EU_STANDARD',
    categoryLabel: 'Konwencja Schengen / Transport',
    title: 'Konwencja Wykonawcza do Układu z Schengen — Art. 75 oraz Decyzja SCH/Com-ex (94) 28 rev',
    summary:
      'Podstawa prawna legalnego przewozu medycznej konopi i leków odurzających na własne potrzeby pacjenta do 30 dni pomiędzy państwami strefy Schengen i EOG (w tym Polska → Norwegia oraz Norwegia → Polska). Wymaga zaświadczenia uwierzytelnionego przez WIF / GIF (PL) lub aptekę / DMP (NO).',
    effectiveScope: '29 państw Schengen / EOG (m.in. PL, NO, CZ, DE, NL, SE, FR, ES, IT, PT, CH)',
  },
  {
    id: 'PL-NO-BILATERAL-PACK',
    countryCode: 'NO',
    jurisdictionLabel: 'Polska ↔ Norwegia (PL → NO)',
    category: 'RESOLUTION',
    categoryLabel: 'Pakiet przewozowy PL ↔ NO',
    title: 'Polska → Norwegia: Ustawa o przeciwdziałaniu narkomanii art. 37 + Legemiddelloven (LOV-1992-12-04-132) & Narkotikaforskriften § 19–20',
    summary:
      'Kompletny reżim przewozu leków z konopi medycznych między Polską a Norwegią (poza UE, w strefie Schengen/EOG): zaświadczenie Art. 75 z polskiego WIF/GIF (Rozp. MZ z 16.03.2017 r.), maks. 30 dni terapii, obowiązkowe zgłoszenie na czerwonym korytarzu celnym Tolletaten. Dla kierowców obowiązuje Vegtrafikkloven § 22 (limit THC 0,004 µmol/L).',
    effectiveScope: 'Pacjenci (Art. 75 · do 30 dni) oraz transport komercyjny (GIF PL + DMP NO)',
  },
  {
    id: 'SE-TRANSIT-PL-NO',
    countryCode: 'SE',
    jurisdictionLabel: 'Tranzyt Szwecja (trasa PL → SE → NO)',
    category: 'RESOLUTION',
    categoryLabel: 'Ostrzeżenie tranzytowe SE',
    title: 'Szwecja: Narkotikastrafflagen (1968:64) & Läkemedelsverket LVFS 2011:10 (kontrola Tullverket)',
    summary:
      'Przy przejeździe drogą lądową lub promem z Polski do Norwegii przez Szwecję obowiązują bardzo restrykcyjne limity (do 5 dni dla substancji kat. I; CBD z jakimkolwiek śladem THC traktowane jako narkotyk). Bezpieczniejszy jest bezpośredni lot lub prom PL → NO.',
    effectiveScope: 'Tranzyt lądowy / promowy PL ↔ NO przez Szwecję (SE)',
  },
  {
    id: 'UN-1961-ART31',
    jurisdictionLabel: 'ONZ / Globalne (192 kraje)',
    category: 'RESOLUTION',
    categoryLabel: 'Certyfikacja transportu ONZ',
    title: 'Jednolita Konwencja ONZ o środkach odurzających z 1961 r. (Art. 31) & Konwencja z 1971 r.',
    summary:
      'Reguluje międzynarodowy komercyjny i hurtowy transport konopi medycznych oraz substancji kontrolowanych (wymagane indywidualne zezwolenie wywozowe np. GIF PL oraz zezwolenie przywozowe np. DMP NO przed każdym transportem transgranicznym).',
    effectiveScope: 'Globalny obrót hurtowy, apteczny i kurierski (192 państwa ONZ)',
  },
  {
    id: 'EU-GDP-2013',
    jurisdictionLabel: 'UE / EOG (w tym Polska i Norwegia)',
    category: 'EU_STANDARD',
    categoryLabel: 'Wytyczne UE / EOG · GDP',
    title: 'Wytyczne Komisji Europejskiej 2013/C 343/01 — Dobra Praktyka Dystrybucyjna (EU-GDP)',
    summary:
      'Certyfikacja międzynarodowych transportów leków: walidacja pojazdów EV z kodowanym przedziałem (2–8°C / 15–25°C), plombowanie, ciągły rejestr temperatury, odprawa celna TVINN/Tolletaten (NO) i ścieżka audytu dla licencjonowanych przewoźników.',
    effectiveScope: 'PL, NO, DE, CZ, NL, SE, FR, ES, PT, IT, CH (cały obszar UE / EOG)',
  },
  {
    id: 'EU-GDPR-2016',
    jurisdictionLabel: 'UE / EOG · NO · CH · UK',
    category: 'EU_STANDARD',
    categoryLabel: 'Rozporządzenie UE / EOG',
    title: 'Rozporządzenie (UE) 2016/679 (RODO / GDPR) — Art. 5, 9 i 25 (Zero-Storage)',
    summary:
      'Wymaga minimalizacji danych przekazywanych kurierowi i służbom (token QR/SHA-256 bez przechowywania historii choroby w MMT), jawnej zgody pacjenta oraz prawa do cofnięcia dostępu.',
    effectiveScope: 'Wszystkie podmioty europejskie, Norwegia (EOG) i telemedycyna',
  },
  {
    id: 'UN-CND-2020',
    jurisdictionLabel: 'ONZ / Globalne (192 kraje)',
    category: 'RESOLUTION',
    categoryLabel: 'Uchwała międzynarodowa',
    title: 'Decyzja Komisji ds. Środków Odurzających ONZ (CND 63/17) — przeklasyfikowanie konopi',
    summary:
      'Usunięcie konopi i żywicy konopnej z Wykazu IV Jednolitej Konwencji z 1961 r., potwierdzające uznaną wartość terapeutyczną w medycynie.',
    effectiveScope: 'Ramy traktatowe dla 28 krajów w rejestrze i 192 państw ONZ',
  },
  {
    id: 'WHO-INN-GMP',
    jurisdictionLabel: 'UE / EOG / Globalne',
    category: 'EU_STANDARD',
    categoryLabel: 'Standard farmaceutyczny',
    title: 'EU-GMP Aneks 7 & Farmakopea Europejska (Ph. Eur. 3028 — Cannabis flos)',
    summary:
      'Jednolita monografia jakościowa dla kwiatów konopi medycznych: standaryzacja THC/CBD, limity metali ciężkich, pestycydów i czystości mikrobiologicznej.',
    effectiveScope: 'Apteki, producenci i certyfikowani dystrybutorzy medyczni',
  },
];

function normalizeLegalSearch(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/norwegj\w*/g, 'norwegia')
    .replace(/szwecj\w*/g, 'szwecja')
    .replace(/francj\w*/g, 'francja')
    .replace(/holandj\w*/g, 'holandia')
    .replace(/hiszpanj\w*/g, 'hiszpania')
    .replace(/portugalj\w*/g, 'portugalia')
    .replace(/szwajcarj\w*/g, 'szwajcaria')
    .replace(/art\.\s*75/g, 'art 75')
    .trim();
}

export const LawsAndResolutionsView: React.FC<LawsAndResolutionsViewProps> = ({
  activeCountry,
  activeSubRule,
  onSelectCountry,
  onNavigate,
  onNotify,
}) => {
  const [query, setQuery] = useState<string>('');
  const [category, setCategory] = useState<ActCategory>('ALL');
  const [onlyActiveCountry, setOnlyActiveCountry] = useState<boolean>(false);

  const allEntries = useMemo<LegalEntry[]>(() => {
    const countryEntries: LegalEntry[] = ALL_COUNTRIES.flatMap((c) =>
      c.keyLaws.map((law, idx) => {
        const lower = law.toLowerCase();
        const isRes =
          lower.includes('rozporządzeni') ||
          lower.includes('uchwał') ||
          lower.includes('dekret') ||
          lower.includes('rezolucj') ||
          lower.includes('wytyczn') ||
          lower.includes('okólnik') ||
          lower.includes('pilotaż') ||
          lower.includes('ordynacj');
        return {
          id: `${c.code}-LAW-${idx}`,
          countryCode: c.code,
          jurisdictionLabel: `${c.countryName} (${c.code})`,
          category: isRes ? 'RESOLUTION' : 'STATUTE',
          categoryLabel: isRes ? 'Uchwała / Rozporządzenie' : 'Ustawa krajowa',
          title: law,
          summary: c.legalNote,
          effectiveScope: `Medyczna: ${c.medicalStatus} · Rekreacyjna: ${c.recreationalStatus}`,
        };
      })
    );

    const usEntries: LegalEntry[] = US_STATE_RULES.map((s) => ({
      id: `FED-${s.id}`,
      countryCode: 'US',
      subId: s.id,
      jurisdictionLabel: `USA · ${s.name} (${s.abbr})`,
      category: 'FEDERAL_NA',
      categoryLabel: 'USA: Federalne / Stanowe',
      title: `${s.localLaw} · vs. ${s.federalRule}`,
      summary: s.note,
      effectiveScope: `Wiek rekreacyjny: ${s.minAgeRec}+ · Wysyłka międzystanowa THC: zablokowana`,
    }));

    const caEntries: LegalEntry[] = CA_PROVINCE_RULES.map((s) => ({
      id: `FED-${s.id}`,
      countryCode: 'CA',
      subId: s.id,
      jurisdictionLabel: `Kanada · ${s.name} (${s.abbr})`,
      category: 'FEDERAL_NA',
      categoryLabel: 'Kanada: Federalne / Prowincja',
      title: `${s.localLaw} · (${s.federalRule})`,
      summary: s.note,
      effectiveScope: `Wiek legalny: ${s.minAgeRec}+ · Ramy federalne Cannabis Act (Bill C-45)`,
    }));

    return [...INTERNATIONAL_RESOLUTIONS, ...countryEntries, ...usEntries, ...caEntries];
  }, []);

  const filtered = useMemo(() => {
    const normalized = normalizeLegalSearch(query);
    const tokens = normalized
      .split(/[\s,→↔/\\\-–—|+]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !['do', 'na', 'w', 'i', 'z', 'ze', 'od', 'podroz', 'trasa', 'przewoz'].includes(t));

    return allEntries.filter((entry) => {
      if (category !== 'ALL' && entry.category !== category) return false;
      if (onlyActiveCountry && entry.countryCode && entry.countryCode !== activeCountry.code) {
        return false;
      }
      if (!normalized) return true;
      const hay = normalizeLegalSearch(
        `${entry.title} ${entry.summary} ${entry.jurisdictionLabel} ${entry.categoryLabel} ${entry.effectiveScope} ${entry.countryCode ?? ''}`
      );
      if (hay.includes(normalized)) return true;
      if (tokens.length === 0) return true;
      // Match all tokens first; if query names multiple countries (e.g. "polska norwegia"), include entries matching either token
      const countryTokens = tokens.filter((tk) =>
        [
          'polsk', 'polska', 'pl', 'norweg', 'norwegia', 'no', 'czech', 'czechy', 'cz',
          'niemc', 'niemcy', 'de', 'holand', 'holandia', 'nl', 'szwec', 'szwecja', 'se',
          'francj', 'francja', 'fr', 'hiszpan', 'es', 'wloch', 'it', 'usa', 'us', 'kanad', 'ca',
          'dubaj', 'zea', 'ae', 'saud', 'sa', 'katar', 'qa', 'szwajcar', 'ch',
        ].some((prefix) => tk.startsWith(prefix) || prefix === tk)
      );
      if (countryTokens.length >= 2) {
        return countryTokens.some((tk) => hay.includes(tk.length > 4 ? tk.slice(0, 5) : tk));
      }
      return tokens.every((tk) => hay.includes(tk.length > 5 ? tk.slice(0, 5) : tk));
    });
  }, [allEntries, category, onlyActiveCountry, activeCountry.code, query]);

  const handleCopyCitation = async (entry: LegalEntry) => {
    const text = `[${entry.jurisdictionLabel}] ${entry.title} — ${entry.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Skopiowano sygnaturę aktu: ${entry.jurisdictionLabel}.`);
    } catch {
      onNotify(`Sygnatura gotowa: ${entry.title}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#ECF9F6]">
            Przepisy, ustawy i uchwały
          </h1>
          <p className="mt-1 text-sm text-[#8EB6B1]">
            Centralny rejestr aktów prawnych, rozporządzeń ministerialnych, wytycznych UE/GDP oraz
            zestawienie prawa federalnego i stanowego USA / Kanady.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('CANNABIS_GLOBAL')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#236168] bg-[#082125] px-3.5 py-2 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
          >
            <Globe2 className="h-3.5 w-3.5 text-[#34E8B4]" />
            <span>Automat transgraniczny</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('SANCTIONS')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Protokół sankcji (5 kroków)</span>
          </button>
        </div>
      </div>

      {/* Active Jurisdiction Highlight Strip */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ECF9F6]">
            <Scale className="h-4 w-4 text-[#2EE6A6]" />
            <span>
              Obowiązujące źródła dla aktywnej jurysdykcji: {activeCountry.countryName} (
              {activeSubRule ? activeSubRule.id : activeCountry.code})
            </span>
          </div>
          <span className="text-xs text-[#34E8B4]">
            Odpowiedzialność prawna po stronie zarejestrowanego podmiotu
          </span>
        </div>
        <ul className="mt-3 space-y-1.5 text-xs text-[#C6E2DE]">
          {activeCountry.keyLaws.map((law) => (
            <li key={law} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EE6A6]" />
              <span>{law}</span>
            </li>
          ))}
          {activeSubRule && (
            <li className="flex items-start gap-2 text-[#34E8B4]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>
                <strong>{activeSubRule.name}:</strong> {activeSubRule.localLaw} ·{' '}
                {activeSubRule.federalRule}
              </span>
            </li>
          )}
        </ul>
      </section>

      {/* Filter & Search Bar */}
      <div className="mmt-panel flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Wszystkie' },
              { id: 'STATUTE', label: 'Ustawy krajowe' },
              { id: 'RESOLUTION', label: 'Uchwały i rozporządzenia' },
              { id: 'FEDERAL_NA', label: 'USA / Kanada federalne' },
              { id: 'EU_STANDARD', label: 'UE / EOG / GMP' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                category === tab.id
                  ? 'bg-[#2EE6A6] text-[#031915] font-semibold'
                  : 'bg-[#061A1E] text-[#8EB6B1] hover:text-[#ECF9F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-[#C6E2DE] select-none">
            <input
              type="checkbox"
              checked={onlyActiveCountry}
              onChange={(e) => setOnlyActiveCountry(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
            />
            <span>Tylko {activeCountry.code} + ogólne</span>
          </label>

          <div className="relative min-w-[240px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Szukaj: Polska Norwegia, Art. 75, GDP..."
              className="w-full rounded-lg border border-[#1B4F55] bg-[#05161A] py-1.5 pr-3 pl-8 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Quick Corridor & Certification Shortcuts */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="font-semibold text-[#7BA5A0]">Szybkie filtry tras i certyfikatów:</span>
        {[
          { label: 'Polska ↔ Norwegia', q: 'Polska Norwegia' },
          { label: 'Schengen Art. 75', q: 'Art. 75' },
          { label: 'Certyfikacja EU-GDP / ONZ', q: 'GDP' },
          { label: 'Tranzyt Szwecja (SE)', q: 'Szwecja' },
          { label: 'Czechy ↔ Polska', q: 'Czechy Polska' },
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => {
              setCategory('ALL');
              setOnlyActiveCountry(false);
              setQuery(chip.q);
            }}
            className="rounded-md border border-[#1B4F55] bg-[#061B1F] px-2.5 py-1 font-medium text-[#9EC2BD] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
          >
            {chip.label}
          </button>
        ))}
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-[#34E8B4] hover:underline"
          >
            Wyczyść
          </button>
        )}
      </div>

      {/* Results List */}
      <section className="mmt-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[#164448] bg-[#071D21] px-5 py-3 text-xs text-[#8EB6B1]">
          <span>Zindeksowane akty prawne, ustawy i certyfikaty transportowe</span>
          <span className="font-mono text-[#34E8B4] tabular-nums">{filtered.length} pozycji</span>
        </div>

        {filtered.length === 0 ? (
          <div className="space-y-3 p-8 text-center text-sm text-[#7BA5A0]">
            <p>
              Nie znaleziono dokładnego aktu dla frazy <strong className="text-[#ECF9F6]">„{query}”</strong> w lokalnym filtrze.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('ALL');
                  setOnlyActiveCountry(false);
                }}
                className="rounded-lg border border-[#1E595F] bg-[#061C20] px-3 py-1.5 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
              >
                Pokaż wszystkie ustawy ({allEntries.length})
              </button>
              <button
                type="button"
                onClick={() => onNavigate('GLOBAL_TRAVEL_AI')}
                className="rounded-lg bg-[#2EE6A6] px-3 py-1.5 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
              >
                Sprawdź dowolną trasę w Podróże AI
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#143D42]">
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#0A292E] sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7BA5A0]">
                    <span className="font-semibold text-[#34E8B4]">{entry.jurisdictionLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.categoryLabel}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#ECF9F6]">{entry.title}</h3>
                  <p className="text-xs leading-relaxed text-[#A4C7C2]">{entry.summary}</p>
                  <div className="text-[11px] text-[#6F9A95]">{entry.effectiveScope}</div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCitation(entry)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#1E555B] bg-[#061B1F] px-2.5 py-1.5 text-[11px] font-medium text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Kopiuj</span>
                  </button>
                  {entry.countryCode && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCountry(entry.countryCode!, entry.subId);
                        onNotify(`Przełączono aktywną jurysdykcję na ${entry.jurisdictionLabel}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2EE6A6]/40 bg-[#2EE6A6]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                    >
                      <span>Aktywuj</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Open Compliance Standards Summary */}
      <section className="mmt-panel overflow-hidden rounded-xl">
        <div className="border-b border-[#164448] bg-[#071D21] px-5 py-3 text-xs font-semibold text-[#ECF9F6]">
          Otwarte standardy i odpowiedzialność licencyjna MMT (0 EUR)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#143D42] text-[11px] text-[#7BA5A0]">
                <th className="px-5 py-2.5 font-medium">Standard / Licencja</th>
                <th className="px-5 py-2.5 font-medium">Koszt</th>
                <th className="px-5 py-2.5 font-medium">Zakres</th>
                <th className="px-5 py-2.5 font-medium">Podmiot odpowiedzialny</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#143D42] text-[#C6E2DE]">
              {FREE_GLOBAL_COMPLIANCE_STANDARDS.map((st) => (
                <tr key={st.standard}>
                  <td className="px-5 py-3 font-medium text-[#ECF9F6]">{st.standard}</td>
                  <td className="px-5 py-3 font-mono text-[#34E8B4] whitespace-nowrap">{st.fee}</td>
                  <td className="px-5 py-3">{st.scope}</td>
                  <td className="px-5 py-3 text-[#8EB6B1]">{st.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
