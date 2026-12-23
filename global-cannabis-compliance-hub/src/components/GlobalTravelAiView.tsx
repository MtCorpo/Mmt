import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Globe2,
  Loader2,
  Plane,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Truck,
  UserCheck,
} from 'lucide-react';
import type { SubJurisdictionRule } from '../data/federalRules';
import {
  formatMoneyFromPln,
  GLOBAL_TELEMED_DOCTORS,
  PRESET_TRAVEL_CORRIDORS,
  type GlobalTelemedDoctor,
  type PresetTravelCorridor,
  type TravelRiskLevel,
} from '../data/globalizationData';
import { ALL_COUNTRIES } from '../data/mmtData';
import type {
  AppTab,
  CountryCannabisProfile,
  CurrencyCode,
  JurisdictionCode,
  LanguageCode,
} from '../types/mmt';

interface GroundingSource {
  title: string;
  uri: string;
}

interface AiGuideResponse {
  text: string;
  sources: GroundingSource[];
  checkedAt: string;
  model?: string;
  groundingMode?: 'google_search' | 'verified_statutes';
}

interface GlobalTravelAiViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  language: LanguageCode;
  currency: CurrencyCode;
  hasValidPrescription: boolean;
  seniorDiscountPercent: number;
  onSelectCountry: (code: JurisdictionCode, subId?: string) => void;
  onAssignDoctor: (
    doctor: GlobalTelemedDoctor,
    finalPricePln: number,
    routeContext: string
  ) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

const PRODUCT_OPTIONS = [
  'Medyczna konopia — susz THC/CBD (na receptę)',
  'Olejek CBD (< 0,3% THC, bez recepty)',
  'Ekstrakt / olejek THC (na receptę)',
  'Produkty rekreacyjne / żelki THC / HHC (bez recepty)',
  'Inne leki kontrolowane / przeciwbólowe / psychotropowe (na receptę)',
];

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#ECF9F6]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderSafeAiMarkdown(raw: string): React.ReactNode {
  const lines = raw.split(/\r?\n/);
  return (
    <div className="space-y-2 text-xs leading-relaxed text-[#C6E2DE]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (/^#{1,4}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '');
          return (
            <h4
              key={idx}
              className="pt-2 font-display text-[13px] font-bold tracking-wide text-[#34E8B4]"
            >
              {headingText}
            </h4>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          const itemText = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EE6A6]" />
              <span>{renderInlineBold(itemText)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={idx} className="flex items-start gap-2 pt-1">
                <span className="font-mono text-[11px] font-bold text-[#34E8B4] tabular-nums">
                  {match[1]}
                </span>
                <span>{renderInlineBold(match[2])}</span>
              </div>
            );
          }
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

function riskLabel(level: TravelRiskLevel): { text: string; className: string } {
  switch (level) {
    case 'PERMIT_ALLOWED':
      return {
        text: 'Legalny z zezwoleniem / Schengen Art. 75',
        className: 'border-[#2EE6A6]/50 bg-[#0A3B32]/80 text-[#34E8B4]',
      };
    case 'RESTRICTED':
      return {
        text: 'Silnie ograniczony · zgoda indywidualna',
        className: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
      };
    case 'PROHIBITED_ZERO_TOLERANCE':
      return {
        text: 'ZAKAZ · Zero tolerancji / ryzyko karne',
        className: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
      };
  }
}

export const GlobalTravelAiView: React.FC<GlobalTravelAiViewProps> = ({
  activeCountry,
  activeSubRule,
  language,
  currency,
  hasValidPrescription,
  seniorDiscountPercent,
  onSelectCountry,
  onAssignDoctor,
  onNavigate,
  onNotify,
}) => {
  const [selectedCorridorId, setSelectedCorridorId] = useState<string>('PL-NO');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [transportMode, setTransportMode] = useState<'PATIENT' | 'COMMERCIAL_GDP'>('PATIENT');

  // Custom AI travel route form (pre-initialized with Polska -> Norwegia)
  const [originCode, setOriginCode] = useState<JurisdictionCode>('PL');
  const [originCustom, setOriginCustom] = useState<string>('');
  const [destCode, setDestCode] = useState<JurisdictionCode>('NO');
  const [destCustom, setDestCustom] = useState<string>('');
  const [transitText, setTransitText] = useState<string>(
    'Bezpośredni lot lub prom (uwaga na tranzyt przez Szwecję)'
  );
  const [productType, setProductType] = useState<string>(PRODUCT_OPTIONS[0]);
  const [durationDays, setDurationDays] = useState<number>(21);
  const [routeHasRx, setRouteHasRx] = useState<boolean>(hasValidPrescription);

  const [aiGuideLoading, setAiGuideLoading] = useState<boolean>(false);
  const [aiGuideError, setAiGuideError] = useState<string | null>(null);
  const [aiGuideResult, setAiGuideResult] = useState<AiGuideResponse | null>(null);

  // Live AI law update monitor (pre-initialized with Norwegia for PL -> NO)
  const [lawCountryCode, setLawCountryCode] = useState<JurisdictionCode>(
    activeCountry.code === 'PL' ? 'NO' : activeCountry.code
  );
  const [lawCountryCustom, setLawCountryCustom] = useState<string>('');
  const [lawSubRegion, setLawSubRegion] = useState<string>(activeSubRule?.name ?? '');
  const [lawLoading, setLawLoading] = useState<boolean>(false);
  const [lawError, setLawError] = useState<string | null>(null);
  const [lawResult, setLawResult] = useState<AiGuideResponse | null>(null);

  const [assignedDocId, setAssignedDocId] = useState<string | null>(null);
  const didAutoInitRef = useRef<boolean>(false);

  const activeCorridor: PresetTravelCorridor = useMemo(
    () =>
      PRESET_TRAVEL_CORRIDORS.find((c) => c.id === selectedCorridorId) ??
      PRESET_TRAVEL_CORRIDORS[0],
    [selectedCorridorId]
  );

  const countryNameByCode = (code: JurisdictionCode): string =>
    ALL_COUNTRIES.find((c) => c.code === code)?.countryName ?? code;

  const handleSelectCorridor = (corridor: PresetTravelCorridor) => {
    setSelectedCorridorId(corridor.id);
    setOriginCode(corridor.originCode);
    setOriginCustom('');
    setDestCode(corridor.destinationCode);
    setDestCustom('');
    setTransitText(
      corridor.id === 'PL-NO'
        ? 'Bezpośredni lot lub prom (uwaga na tranzyt przez Szwecję)'
        : corridor.id === 'PL-DE'
          ? 'Niemcy (DE)'
          : ''
    );
    setDurationDays(corridor.maxSupplyDays > 0 ? Math.min(30, corridor.maxSupplyDays) : 10);
    setLawCountryCode(corridor.destinationCode);
    setLawCountryCustom('');
  };

  const runTravelGuideAi = async (overrides?: {
    origin?: string;
    destination?: string;
    transit?: string;
    days?: number;
    mode?: 'PATIENT' | 'COMMERCIAL_GDP';
    silent?: boolean;
  }) => {
    const resolvedOrigin = (overrides?.origin ?? originCustom.trim()) || countryNameByCode(originCode);
    const resolvedDest = (overrides?.destination ?? destCustom.trim()) || countryNameByCode(destCode);
    const resolvedTransit = overrides?.transit ?? transitText.trim();
    const resolvedDays = overrides?.days ?? durationDays;
    const resolvedMode = overrides?.mode ?? transportMode;

    setAiGuideLoading(true);
    setAiGuideError(null);
    try {
      const res = await fetch('/api/ai/travel-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCountry: resolvedOrigin,
          destinationCountry: resolvedDest,
          transitCountries: resolvedTransit,
          productType,
          transportMode: resolvedMode,
          durationDays: resolvedDays,
          hasPrescription: routeHasRx,
          language,
        }),
      });
      const data = (await res.json()) as AiGuideResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Błąd serwera (${res.status}).`);
      }
      setAiGuideResult(data);
      if (!overrides?.silent) {
        onNotify(`Wygenerowano aktualny przewodnik AI: ${resolvedOrigin} → ${resolvedDest}.`);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Nie udało się pobrać odpowiedzi przewodnika AI.';
      setAiGuideError(msg);
    } finally {
      setAiGuideLoading(false);
    }
  };

  // Auto-initialize live AI guide once on opening the Travel AI tab (Polska -> Norwegia)
  useEffect(() => {
    if (didAutoInitRef.current) return;
    didAutoInitRef.current = true;
    void runTravelGuideAi({
      origin: 'Polska',
      destination: 'Norwegia',
      transit: 'Bezpośredni lot lub prom (uwaga na tranzyt przez Szwecję)',
      days: 21,
      mode: 'PATIENT',
      silent: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runLawUpdateAi = async () => {
    const targetName = lawCountryCustom.trim() || countryNameByCode(lawCountryCode);
    setLawLoading(true);
    setLawError(null);
    try {
      const res = await fetch('/api/ai/law-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryName: targetName,
          subRegion: lawSubRegion.trim(),
          language,
        }),
      });
      const data = (await res.json()) as AiGuideResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Błąd serwera (${res.status}).`);
      }
      setLawResult(data);
      onNotify(`Zaktualizowano biuletyn prawny AI dla: ${targetName}.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Nie udało się pobrać aktualizacji przepisów.';
      setLawError(msg);
    } finally {
      setLawLoading(false);
    }
  };

  const handleCopyChecklist = async () => {
    const text = [
      `MMT MEDICAL — Checklista przewozu: ${activeCorridor.label}`,
      `Reżim: ${activeCorridor.regime}`,
      `Max zapas: ${activeCorridor.maxSupplyDays > 0 ? `${activeCorridor.maxSupplyDays} dni` : 'ZAKAZ WWOZU (0 dni)'}`,
      '',
      'Wymagane dokumenty:',
      ...activeCorridor.documents.map((d, i) => {
        const key = `${activeCorridor.id}-${i}`;
        return `${checkedDocs[key] ? '[x]' : '[ ]'} ${d}`;
      }),
      '',
      'Organy właściwe: ' + activeCorridor.authorities.join(', '),
      'Nota: Dokument informacyjny oprogramowania MMT. Ostateczną weryfikację przeprowadza pacjent, lekarz oraz urząd celny.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Skopiowano checklistę dokumentów dla trasy ${activeCorridor.label}.`);
    } catch {
      onNotify('Nie udało się skopiować do schowka — zaznacz listę ręcznie.');
    }
  };

  // Auto-rank global telemedicine doctors for patient's active route & language
  const rankedDoctors = useMemo(() => {
    const schengenSet = new Set<JurisdictionCode>([
      'PL',
      'DE',
      'CZ',
      'NL',
      'ES',
      'PT',
      'IT',
      'CH',
      'NO',
      'SE',
      'FR',
    ]);
    const isSchengenRoute = schengenSet.has(originCode) && schengenSet.has(destCode);

    return [...GLOBAL_TELEMED_DOCTORS]
      .map((doc) => {
        let score = 0;
        const reasons: string[] = [];
        if (doc.countries.includes(destCode)) {
          score += 4;
          reasons.push(`uprawnienia ${destCode}`);
        }
        if (doc.countries.includes(originCode)) {
          score += 3;
          reasons.push(`kraj wyjazdu ${originCode}`);
        }
        if (doc.countries.includes(activeCountry.code) && activeCountry.code !== originCode && activeCountry.code !== destCode) {
          score += 2;
          reasons.push(`aktywny kraj ${activeCountry.code}`);
        }
        if (doc.languages.includes(language)) {
          score += 2;
          reasons.push(`język ${language}`);
        }
        if (isSchengenRoute && doc.schengenArt75Ready) {
          score += 1;
          reasons.push('Schengen Art. 75');
        }
        return { doc, score, reasons };
      })
      .sort((a, b) => b.score - a.score);
  }, [originCode, destCode, activeCountry.code, language]);

  const medBadge = riskLabel(activeCorridor.riskMedical);
  const recBadge = riskLabel(activeCorridor.riskRecreational);
  const checkedCount = activeCorridor.documents.filter(
    (_, idx) => checkedDocs[`${activeCorridor.id}-${idx}`]
  ).length;

  return (
    <div className="space-y-5">
      {/* Top Global Overview Strip */}
      <section className="mmt-panel flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#34E8B4] uppercase">
            <Plane className="h-4 w-4" aria-hidden="true" />
            <span>Globalizacja 195+ krajów · Przewodnik AI i Legalizacja Przewozu</span>
          </div>
          <p className="max-w-3xl text-xs leading-relaxed text-[#9EC2BD]">
            Sprawdzaj na żywo zasady przewozu medycznej konopi, CBD, środków rekreacyjnych i leków
            kontrolowanych między państwami — w tym procedury{' '}
            <strong className="text-[#ECF9F6]">Schengen Art. 75</strong> (np. Czechy → Polska,
            Polska → Norwegia), ostrzeżenia dla{' '}
            <strong className="text-[#ECF9F6]">krajów arabskich i Zatoki Perskiej</strong> oraz
            granice federalne USA / Kanada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('ART75_PASSPORT')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6] bg-[#2EE6A6] px-3 py-2 text-xs font-semibold text-[#031915] transition-colors hover:bg-[#52F0BC]"
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Checklista Art. 75 · Tłumacz e-Rx · QR</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('LAWS_RESOLUTIONS')}
            className="rounded-lg border border-[#1E595F] bg-[#061C20] px-3 py-2 text-xs font-medium text-[#C6E2DE] transition-colors hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
          >
            Przepisy i uchwały
          </button>
          <button
            type="button"
            onClick={() => onNavigate('CANNABIS_GLOBAL')}
            className="rounded-lg border border-[#2EE6A6]/50 bg-[#0A3430] px-3 py-2 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
          >
            Rejestr 28 krajów
          </button>
        </div>
      </section>

      {/* Preset Featured Corridors Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[11px] font-semibold tracking-wide text-[#7BA5A0] uppercase">
          Najczęstsze trasy:
        </span>
        {PRESET_TRAVEL_CORRIDORS.map((corridor) => {
          const isActive = corridor.id === activeCorridor.id;
          const isZeroTol = corridor.riskMedical === 'PROHIBITED_ZERO_TOLERANCE';
          return (
            <button
              key={corridor.id}
              type="button"
              onClick={() => handleSelectCorridor(corridor)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? isZeroTol
                    ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                    : 'border-[#2EE6A6] bg-[#2EE6A6]/18 text-[#ECF9F6]'
                  : 'border-[#18484D] bg-[#061B1F] text-[#9BC1BC] hover:border-[#2EE6A6]/60 hover:text-[#ECF9F6]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isZeroTol ? 'bg-rose-400' : 'bg-[#2EE6A6]'
                }`}
              />
              <span>{corridor.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split: Structured Corridor Matrix (Left) + Live Gemini AI Guide (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT: Instant Offline-Ready Legalization Matrix */}
        <section className="mmt-panel flex flex-col justify-between rounded-xl p-5 xl:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3.5">
              <div>
                <div className="text-[11px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  Zweryfikowany korytarz prawny
                </div>
                <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
                  {activeCorridor.label}
                </h2>
                <div className="mt-1 text-xs text-[#9EC2BD]">{activeCorridor.regime}</div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-[10px] tracking-wider text-[#7BA5A0] uppercase">
                  Maks. zapas
                </div>
                <div
                  className={`text-base font-bold ${
                    activeCorridor.maxSupplyDays > 0 ? 'text-[#34E8B4]' : 'text-rose-300'
                  }`}
                >
                  {activeCorridor.maxSupplyDays > 0
                    ? `${activeCorridor.maxSupplyDays} dni`
                    : '0 dni · ZAKAZ'}
                </div>
              </div>
            </div>

            {/* Medical vs Recreational Verdict Row */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className={`rounded-lg border px-3 py-2.5 text-xs ${medBadge.className}`}>
                <div className="text-[10px] font-semibold tracking-wider uppercase opacity-80">
                  Konopie medyczne (recepta)
                </div>
                <div className="mt-1 font-semibold">{medBadge.text}</div>
              </div>
              <div className={`rounded-lg border px-3 py-2.5 text-xs ${recBadge.className}`}>
                <div className="text-[10px] font-semibold tracking-wider uppercase opacity-80">
                  Rekreacyjne / bez recepty
                </div>
                <div className="mt-1 font-semibold">{recBadge.text}</div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#D2EAE6]">{activeCorridor.summary}</p>

            {/* Transit & Authorities */}
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#143E43] bg-[#05181C] p-3.5 text-xs sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  Tranzyt
                </div>
                <div className="mt-1 text-[#D2EAE6]">{activeCorridor.transit}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  Właściwe organy
                </div>
                <div className="mt-1 text-[#D2EAE6]">{activeCorridor.authorities.join(' · ')}</div>
              </div>
            </div>

            {/* Official Statutes & Legal Acts */}
            <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#34E8B4] uppercase">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Obowiązujące ustawy i akty prawne ({activeCorridor.statutes.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('LAWS_RESOLUTIONS')}
                  className="text-[11px] font-medium text-[#8CEFD0] hover:underline"
                >
                  Pełny rejestr
                </button>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {activeCorridor.statutes.map((st, idx) => (
                  <li
                    key={`${activeCorridor.id}-st-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-md border border-[#12383D] bg-[#041317] px-2.5 py-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-semibold text-[#34E8B4]">{st.citation}</span>
                        <span className="text-[#6F9A95]">· {st.jurisdiction}</span>
                      </div>
                      <div className="mt-0.5 text-[#C6E2DE]">{st.title}</div>
                    </div>
                    {st.url && (
                      <a
                        href={st.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 shrink-0 text-[#8CEFD0] hover:text-white"
                        aria-label={`Źródło: ${st.citation}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* International Transport Certifications (Personal vs Commercial GDP) */}
            <div className="rounded-lg border border-[#164448] bg-[#061C20] p-3.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#ECF9F6] uppercase">
                <Truck className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden="true" />
                <span>Certyfikacja transportów międzynarodowych</span>
              </div>
              <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-[#C6E2DE]">
                {activeCorridor.transportCertifications.map((cert, idx) => (
                  <li key={`${activeCorridor.id}-cert-${idx}`} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EE6A6]" />
                    <span>{cert}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legalization Steps */}
            <div>
              <h3 className="text-xs font-bold tracking-wider text-[#ECF9F6] uppercase">
                Procedura krok po kroku
              </h3>
              <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#C6E2DE]">
                {activeCorridor.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#1E595F] bg-[#061E22] font-mono text-[10px] font-bold text-[#34E8B4] tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Interactive Document Checklist */}
            <div className="rounded-lg border border-[#164448] bg-[#061B1F] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#ECF9F6]">
                  Checklista dokumentów ({checkedCount}/{activeCorridor.documents.length})
                </span>
                <button
                  type="button"
                  onClick={handleCopyChecklist}
                  className="inline-flex items-center gap-1 rounded-md border border-[#215D63] bg-[#08252A] px-2.5 py-1 text-[11px] font-medium text-[#34E8B4] hover:border-[#2EE6A6]"
                >
                  <ClipboardCopy className="h-3 w-3" />
                  <span>Kopiuj listę</span>
                </button>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {activeCorridor.documents.map((doc, idx) => {
                  const key = `${activeCorridor.id}-${idx}`;
                  const isChecked = Boolean(checkedDocs[key]);
                  return (
                    <li key={key}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-xs text-[#C6E2DE] hover:bg-[#0B2C31]">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="mt-0.5 h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                        />
                        <span className={isChecked ? 'text-[#7BA5A0] line-through' : ''}>
                          {doc}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {activeCorridor.warningNote && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-400/45 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{activeCorridor.warningNote}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#164448] pt-3.5">
            <button
              type="button"
              onClick={() => {
                onSelectCountry(activeCorridor.destinationCode);
                onNotify(
                  `Automat prawny przełączony na kraj docelowy: ${activeCorridor.destinationName}.`
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#072126] px-3 py-2 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <Globe2 className="h-3.5 w-3.5 text-[#2EE6A6]" />
              <span>Przełącz zasady na {activeCorridor.destinationCode}</span>
            </button>
            <button
              type="button"
              disabled={aiGuideLoading}
              onClick={() =>
                runTravelGuideAi({
                  origin: activeCorridor.originName,
                  destination: activeCorridor.destinationName,
                  transit: activeCorridor.transit,
                  days: activeCorridor.maxSupplyDays > 0 ? activeCorridor.maxSupplyDays : 10,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-semibold text-[#031915] transition-colors hover:bg-[#49F0B6] disabled:opacity-60"
            >
              {aiGuideLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Zweryfikuj trasę na żywo w AI</span>
            </button>
          </div>
        </section>

        {/* RIGHT: Custom Worldwide AI Route Guide (Gemini + Google Search Grounding) */}
        <section className="mmt-panel flex flex-col rounded-xl p-5 xl:col-span-6">
          <div className="flex items-start justify-between gap-3 border-b border-[#164448] pb-3.5">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Przewodnik AI i certyfikacja transportów</span>
              </div>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
                Dowolna trasa i dowolny kraj świata (192 państwa)
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#7BA5A0]">Język: {language}</span>
          </div>

          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void runTravelGuideAi();
            }}
          >
            {/* Transport Certification Mode Switch */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTransportMode('PATIENT')}
                className={`rounded-lg border px-3 py-2 text-left text-[11.5px] font-semibold transition-colors ${
                  transportMode === 'PATIENT'
                    ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                    : 'border-[#18484D] bg-[#05181C] text-[#8EB6B1] hover:text-[#ECF9F6]'
                }`}
              >
                Przewóz pacjenta (Art. 75 · 30 dni)
              </button>
              <button
                type="button"
                onClick={() => setTransportMode('COMMERCIAL_GDP')}
                className={`rounded-lg border px-3 py-2 text-left text-[11.5px] font-semibold transition-colors ${
                  transportMode === 'COMMERCIAL_GDP'
                    ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                    : 'border-[#18484D] bg-[#05181C] text-[#8EB6B1] hover:text-[#ECF9F6]'
                }`}
              >
                Transport międzynarodowy (EU-GDP / ONZ)
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#9EC2BD]">
                  Kraj wyjazdu (skąd)
                </label>
                <select
                  value={originCode}
                  onChange={(e) => {
                    setOriginCode(e.target.value as JurisdictionCode);
                    setOriginCustom('');
                  }}
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {ALL_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.countryName} ({c.code})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={originCustom}
                  onChange={(e) => setOriginCustom(e.target.value)}
                  placeholder="...lub wpisz inny kraj (np. Słowacja)"
                  className="w-full rounded-lg border border-[#153E43] bg-[#041418] px-3 py-1.5 text-[11px] text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#9EC2BD]">
                  Kraj docelowy (dokąd)
                </label>
                <select
                  value={destCode}
                  onChange={(e) => {
                    setDestCode(e.target.value as JurisdictionCode);
                    setDestCustom('');
                  }}
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {ALL_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.countryName} ({c.code})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={destCustom}
                  onChange={(e) => setDestCustom(e.target.value)}
                  placeholder="...lub dowolny na świecie (np. Oman, Singapur)"
                  className="w-full rounded-lg border border-[#153E43] bg-[#041418] px-3 py-1.5 text-[11px] text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#9EC2BD]">
                  Przewożony lek / produkt
                </label>
                <select
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {PRODUCT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#9EC2BD]">
                  Czas pobytu (dni)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={durationDays}
                  onChange={(e) =>
                    setDurationDays(Math.max(1, Math.min(180, Number(e.target.value) || 1)))
                  }
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-[200px] flex-1">
                <label className="mb-1 block text-[11px] font-semibold text-[#9EC2BD]">
                  Kraje tranzytowe / przesiadka lotnicza (opcjonalnie)
                </label>
                <input
                  type="text"
                  value={transitText}
                  onChange={(e) => setTransitText(e.target.value)}
                  placeholder="np. Szwecja, Dubaj (DXB), Doha (DOH)"
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#18484D] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] select-none">
                <input
                  type="checkbox"
                  checked={routeHasRx}
                  onChange={(e) => setRouteHasRx(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                />
                <span>Ważna e-recepta</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={aiGuideLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6] disabled:opacity-60"
            >
              {aiGuideLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Wyszukiwanie aktualnych przepisów celnych i medycznych...</span>
                </>
              ) : (
                <>
                  <Plane className="h-4 w-4" />
                  <span>Generuj przewodnik legalizacji przewozu AI</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>

          {/* AI Output Box */}
          <div className="mt-4 flex-1 rounded-xl border border-[#164448] bg-[#05171B] p-4">
            {aiGuideError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-400/50 bg-rose-500/10 p-3 text-xs text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <div>
                  <div className="font-semibold">Nie udało się pobrać odpowiedzi AI</div>
                  <p className="mt-0.5 opacity-90">{aiGuideError}</p>
                </div>
              </div>
            )}

            {!aiGuideError && !aiGuideResult && !aiGuideLoading && (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
                <Globe2 className="h-8 w-8 text-[#245F65]" />
                <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-[#7BA5A0]">
                  Wybierz trasę powyżej (np. Czechy → Polska, Polska → Norwegia lub lot do kraju
                  arabskiego) i kliknij przycisk, aby AI sprawdziło bieżące wymogi celne, formularze
                  Schengen Art. 75 i ostrzeżenia z Google Search.
                </p>
              </div>
            )}

            {aiGuideLoading && (
              <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-xs text-[#9EC2BD]">
                <Loader2 className="h-6 w-6 animate-spin text-[#2EE6A6]" />
                <span>Analiza przepisów międzynarodowych i źródeł urzędowych...</span>
              </div>
            )}

            {aiGuideResult && !aiGuideLoading && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#143D42] pb-2 text-[11px] text-[#7BA5A0]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {aiGuideResult.groundingMode === 'google_search'
                      ? 'Raport AI · Google Search + akty urzędowe'
                      : 'Raport AI · zweryfikowane akty urzędowe'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(aiGuideResult.checkedAt).toLocaleString('pl-PL')}
                  </span>
                </div>

                {renderSafeAiMarkdown(aiGuideResult.text)}

                {aiGuideResult.sources.length > 0 && (
                  <div className="border-t border-[#143D42] pt-3">
                    <div className="text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                      Oficjalne źródła i portale urzędowe
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {aiGuideResult.sources.map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#1E595F] bg-[#082428] px-2 py-1 text-[11px] text-[#8CEFD0] hover:border-[#2EE6A6] hover:text-white"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate max-w-[210px]">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Split: Real-Time AI Law Monitor + Global Auto-Assigned Telemedicine Doctors */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Live Law Update Monitor */}
        <section className="mmt-panel rounded-xl p-5 xl:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#164448] pb-3">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                Bieżąca aktualizacja prawa
              </div>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                Monitor zmian ustawowych AI
              </h3>
            </div>
            <RefreshCw className="h-4 w-4 text-[#2EE6A6]" aria-hidden="true" />
          </div>

          <div className="mt-3.5 space-y-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <select
                value={lawCountryCode}
                onChange={(e) => {
                  setLawCountryCode(e.target.value as JurisdictionCode);
                  setLawCountryCustom('');
                }}
                className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              >
                {ALL_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.countryName} ({c.code})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={lawSubRegion}
                onChange={(e) => setLawSubRegion(e.target.value)}
                placeholder="Stan / prowincja (opcjonalnie)"
                className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={lawCountryCustom}
              onChange={(e) => setLawCountryCustom(e.target.value)}
              placeholder="Lub wpisz dowolny inny kraj spoza listy 28..."
              className="w-full rounded-lg border border-[#153E43] bg-[#041418] px-3 py-1.5 text-[11px] text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
            />

            <button
              type="button"
              disabled={lawLoading}
              onClick={() => void runLawUpdateAi()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2EE6A6] bg-[#0B3530] px-3.5 py-2 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915] disabled:opacity-60"
            >
              {lawLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>Sprawdź najnowsze przepisy (2024–2026)</span>
            </button>
          </div>

          <div className="mt-3.5 rounded-lg border border-[#143D42] bg-[#05171B] p-3.5">
            {lawError && (
              <div className="text-xs text-rose-200">{lawError}</div>
            )}
            {!lawError && !lawResult && !lawLoading && (
              <p className="text-xs leading-relaxed text-[#7BA5A0]">
                Kliknij przycisk powyżej, aby pobrać bieżący biuletyn zmian w ustawach o konopiach
                medycznych, rekreacyjnych, CBD oraz zasadach telemedycyny dla wybranego państwa lub
                stanu.
              </p>
            )}
            {lawLoading && (
              <div className="flex items-center gap-2 py-6 text-xs text-[#9EC2BD]">
                <Loader2 className="h-4 w-4 animate-spin text-[#2EE6A6]" />
                <span>Pobieranie aktualizacji z wyszukiwarki...</span>
              </div>
            )}
            {lawResult && !lawLoading && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5 font-mono text-[10px] text-[#7BA5A0] tabular-nums">
                  <span className="text-[#34E8B4]">ZAKTUALIZOWANO</span>
                  <span>{new Date(lawResult.checkedAt).toLocaleString('pl-PL')}</span>
                </div>
                {renderSafeAiMarkdown(lawResult.text)}
                {lawResult.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-[#143D42] pt-2">
                    {lawResult.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-[#1E595F] bg-[#082428] px-2 py-0.5 text-[10px] text-[#8CEFD0] hover:border-[#2EE6A6]"
                      >
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate max-w-[160px]">{src.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Global Auto-Assign Telemedicine Doctor Matcher */}
        <section className="mmt-panel rounded-xl p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                <Stethoscope className="h-3.5 w-3.5" />
                <span>Automatyczne przypisywanie lekarza globalnie</span>
              </div>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                Dopasowani lekarze telemedycyny dla trasy {originCode} → {destCode}
              </h3>
            </div>
            <span className="text-[11px] text-[#7BA5A0]">
              Waluta: <strong className="font-mono text-[#ECF9F6]">{currency}</strong>
              {seniorDiscountPercent > 0 && (
                <span className="ml-1.5 font-mono text-[#34E8B4]">
                  (−{seniorDiscountPercent}% senior)
                </span>
              )}
            </span>
          </div>

          <div className="mt-3.5 divide-y divide-[#143D42]">
            {rankedDoctors.slice(0, 5).map(({ doc, reasons }, idx) => {
              const finalPln =
                seniorDiscountPercent > 0
                  ? Math.round(doc.consultationPln * (1 - seniorDiscountPercent / 100))
                  : doc.consultationPln;
              const isBooked = assignedDocId === doc.id;
              return (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#ECF9F6]">{doc.fullName}</span>
                      {idx === 0 && (
                        <span className="rounded border border-[#2EE6A6]/60 bg-[#0A3B32] px-1.5 py-0.5 text-[10px] font-bold text-[#34E8B4]">
                          Najlepsze dopasowanie
                        </span>
                      )}
                      {doc.schengenArt75Ready && (
                        <span className="text-[10px] font-medium text-[#8CEFD0]">
                          · Art. 75 Schengen
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#A8CBC6]">{doc.specialty}</div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10.5px] text-[#749E99]">
                      <span>{doc.licenseCode}</span>
                      <span>· {doc.clinicName}</span>
                      <span>· Języki: {doc.languages.join(', ')}</span>
                    </div>
                    {reasons.length > 0 && (
                      <div className="text-[11px] text-[#34E8B4]">
                        Dopasowano: {reasons.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-[#34E8B4]">
                        {formatMoneyFromPln(finalPln, currency)}
                      </div>
                      <div className="text-[10px] text-[#7BA5A0]">{doc.nextSlot}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAssignedDocId(doc.id);
                        onAssignDoctor(
                          doc,
                          finalPln,
                          `${originCustom.trim() || countryNameByCode(originCode)} → ${destCustom.trim() || countryNameByCode(destCode)}`
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isBooked
                          ? 'border border-[#2EE6A6] bg-[#0B3530] text-[#34E8B4]'
                          : 'bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6]'
                      }`}
                    >
                      {isBooked ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Przypisano</span>
                        </>
                      ) : (
                        <>
                          <CalendarCheck className="h-3.5 w-3.5" />
                          <span>Przypisz i umów</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#154146] bg-[#05181C] px-3 py-2 text-[11px] text-[#8EB6B1]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
            <span>
              Każdy lekarz i klinika partnerska posiada własny numer prawa wykonywania zawodu oraz
              ubezpieczenie OC i ponosi pełną odpowiedzialność medyczną za wystawione e-recepty i
              zaświadczenia. MMT dostarcza wyłącznie system cyfrowy.
            </span>
          </div>
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('OVERVIEW_TELEMED')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#34E8B4] hover:underline"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Przejdź do pełnego grafiku Teleporad</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
