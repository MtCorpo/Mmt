import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BatteryCharging,
  Box,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Factory,
  FileCheck2,
  Gauge,
  Gavel,
  Leaf,
  Loader2,
  Lock,
  Percent,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { ASSET_WHITE_EV_VAN } from '../data/extendedData';
import { formatMoneyFromPln } from '../data/globalizationData';
import {
  calculateLeaseQuote,
  DEMO_LEASING_PRESETS,
  getCountryIncentiveProfile,
  getSegmentBudgetFit,
  LEASING_BRANDS,
  LEASING_MODELS,
  LEASING_SEGMENTS,
  resolveDynamicSubsidyPln,
  SPECIAL_UPFIT_OPTIONS,
  type DemoLeasingPreset,
  type LeasingBrandId,
  type LeasingSegmentId,
  type LeasingVehicleModel,
} from '../data/leasingCatalog';
import type {
  CountryCannabisProfile,
  CurrencyCode,
  LanguageCode,
  LeaseReferralRecord,
  UserRole,
} from '../types/mmt';
import { MedicalLeasingMtoPanel } from './MedicalLeasingMtoPanel';
import { OwnVehicleCalculatorPanel } from './OwnVehicleCalculatorPanel';

interface IncentiveAiSource {
  title: string;
  uri: string;
}

interface IncentiveAiBulletin {
  text: string;
  sources: IncentiveAiSource[];
  checkedAt: string;
  countryCode: string;
  model?: string;
}

interface LeasingViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  language: LanguageCode;
  currency: CurrencyCode;
  role: UserRole;
  referrals: LeaseReferralRecord[];
  onAddReferral: (record: LeaseReferralRecord) => void;
  onTriggerSanction: (entityName: string, violationReason: string) => void;
  onOpenSanctions: () => void;
  onNotify: (message: string) => void;
}

const BRAND_BY_ID = Object.fromEntries(LEASING_BRANDS.map((b) => [b.id, b])) as Record<
  LeasingBrandId,
  (typeof LEASING_BRANDS)[number]
>;

/** Safe inline bold formatter for AI Markdown lines (no dangerouslySetInnerHTML). */
function renderSafeBold(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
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

export const LeasingView: React.FC<LeasingViewProps> = ({
  title,
  activeCountry,
  language,
  currency,
  role,
  referrals,
  onAddReferral,
  onTriggerSanction,
  onOpenSanctions,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'LEASING' | 'BYOV' | 'MEDICAL_SIMPLIFIED' | 'ECO_MTO'>(
    'LEASING'
  );
  const [vanImgFailed, setVanImgFailed] = useState(false);
  const submitSectionRef = useRef<HTMLElement | null>(null);
  const lastAutoFetchedKeyRef = useRef<string>('');

  // Active segment, brand & drivetrain filter
  const [segmentId, setSegmentId] = useState<LeasingSegmentId>('PHARMACY');
  const [brandFilter, setBrandFilter] = useState<'ALL' | LeasingBrandId>('ALL');
  const [drivetrainFilter, setDrivetrainFilter] = useState<'ALL' | 'EV' | 'HYBRID'>('ALL');
  const [selectedModelId, setSelectedModelId] = useState<string>('mb-evito');
  const [customVehicleNetPln, setCustomVehicleNetPln] = useState<number>(229500);
  const [activePresetId, setActivePresetId] = useState<string | null>('demo-pharmacy');

  // Special medical configuration modules
  const [selectedUpfitIds, setSelectedUpfitIds] = useState<string[]>([
    'ral9003',
    'windshield',
    'coldbox',
    'safe-s1',
    'backup-pwr',
    'gps-temp',
  ]);

  // Financial calculator params + automatic rebates & grants
  const [fleetCount, setFleetCount] = useState<number>(2);
  const [leaseMonths, setLeaseMonths] = useState<number>(48);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(10);
  const [buyoutPct, setBuyoutPct] = useState<number>(15);
  const [annualInterestPct, setAnnualInterestPct] = useState<number>(5.9);
  const [applyOemRebate, setApplyOemRebate] = useState<boolean>(true);
  const [applyLessorRebate, setApplyLessorRebate] = useState<boolean>(true);
  const [extraPromoDiscountPct, setExtraPromoDiscountPct] = useState<number>(0);
  const [applySubsidy, setApplySubsidy] = useState<boolean>(true);
  const [applyUpfitGrant, setApplyUpfitGrant] = useState<boolean>(true);
  const [includeInsurance, setIncludeInsurance] = useState<boolean>(true);
  const [includeService, setIncludeService] = useState<boolean>(true);

  // Auto-updating AI subsidies bulletin
  const [autoSyncIncentives, setAutoSyncIncentives] = useState<boolean>(true);
  const [incentiveLoading, setIncentiveLoading] = useState<boolean>(false);
  const [incentiveError, setIncentiveError] = useState<string | null>(null);
  const [incentiveBulletin, setIncentiveBulletin] = useState<IncentiveAiBulletin | null>(null);
  const [showFullBulletin, setShowFullBulletin] = useState<boolean>(false);

  // Simplified 3-step express verification state
  const [taxId, setTaxId] = useState<string>('PL5210000000');
  const [licenseId, setLicenseId] = useState<string>('PWZ-987654');
  const [leaseAcceptedDirectTerms, setLeaseAcceptedDirectTerms] = useState<boolean>(false);
  const [leaseAcceptedRevocationClause, setLeaseAcceptedRevocationClause] =
    useState<boolean>(false);
  const [apiPrechecked, setApiPrechecked] = useState<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const incentiveProfile = useMemo(
    () => getCountryIncentiveProfile(activeCountry.code, activeCountry.countryName),
    [activeCountry.code, activeCountry.countryName]
  );

  const activeSegment = useMemo(
    () => LEASING_SEGMENTS.find((s) => s.id === segmentId) ?? LEASING_SEGMENTS[0],
    [segmentId]
  );

  const selectedModel = useMemo(
    () => LEASING_MODELS.find((m) => m.id === selectedModelId) ?? LEASING_MODELS[0],
    [selectedModelId]
  );

  const selectedBrand = BRAND_BY_ID[selectedModel.brandId];

  const upfitNetPln = useMemo(
    () =>
      SPECIAL_UPFIT_OPTIONS.filter((u) => selectedUpfitIds.includes(u.id)).reduce(
        (sum, u) => sum + u.netPricePln,
        0
      ),
    [selectedUpfitIds]
  );

  const activeModelSubsidyPln = useMemo(
    () => resolveDynamicSubsidyPln(selectedModel, incentiveProfile),
    [selectedModel, incentiveProfile]
  );

  const fetchLiveIncentives = useCallback(
    async (silent = false) => {
      setIncentiveLoading(true);
      setIncentiveError(null);
      try {
        const resp = await fetch('/api/ai/leasing-incentives', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryName: activeCountry.countryName,
            countryCode: activeCountry.code,
            segmentLabel: activeSegment.label,
            drivetrain: selectedModel.drivetrain,
            language,
          }),
        });
        const data = (await resp.json()) as Partial<IncentiveAiBulletin> & { error?: string };
        if (!resp.ok || !data.text) {
          throw new Error(data.error || 'Nie udało się pobrać biuletynu dotacji EV/hybryd.');
        }
        setIncentiveBulletin({
          text: data.text,
          sources: Array.isArray(data.sources) ? data.sources : [],
          checkedAt: data.checkedAt || new Date().toISOString(),
          countryCode: data.countryCode || activeCountry.code,
          model: data.model,
        });
        if (!silent) {
          setShowFullBulletin(true);
          onNotify(`Zaktualizowano dotacje EV i hybryd dla: ${activeCountry.countryName}.`);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Błąd połączenia z usługą aktualizacji dotacji.';
        setIncentiveError(msg);
      } finally {
        setIncentiveLoading(false);
      }
    },
    [
      activeCountry.countryName,
      activeCountry.code,
      activeSegment.label,
      selectedModel.drivetrain,
      language,
      onNotify,
    ]
  );

  useEffect(() => {
    if (!autoSyncIncentives) return;
    const syncKey = `${activeCountry.code}:${language}`;
    if (lastAutoFetchedKeyRef.current === syncKey) return;
    lastAutoFetchedKeyRef.current = syncKey;
    void fetchLiveIncentives(true);
  }, [autoSyncIncentives, activeCountry.code, language, fetchLiveIncentives]);

  const activeQuote = useMemo(
    () =>
      calculateLeaseQuote({
        vehicleNetPln: customVehicleNetPln,
        upfitNetPln,
        fleetCount,
        termMonths: leaseMonths,
        downPaymentPct,
        buyoutPct,
        annualInterestPct,
        subsidyPerCarPln: applySubsidy ? activeModelSubsidyPln : 0,
        upfitGrantPln: applyUpfitGrant ? incentiveProfile.upfitRetrofitGrantPln : 0,
        oemDiscountPct: applyOemRebate ? selectedBrand.oemMmtDiscountPct : 0,
        lessorDiscountPct: applyLessorRebate ? selectedBrand.lessorMmtDiscountPct : 0,
        extraPromoDiscountPct,
        includeInsurance,
        includeService,
      }),
    [
      customVehicleNetPln,
      upfitNetPln,
      fleetCount,
      leaseMonths,
      downPaymentPct,
      buyoutPct,
      annualInterestPct,
      applySubsidy,
      activeModelSubsidyPln,
      applyUpfitGrant,
      incentiveProfile.upfitRetrofitGrantPln,
      applyOemRebate,
      selectedBrand.oemMmtDiscountPct,
      applyLessorRebate,
      selectedBrand.lessorMmtDiscountPct,
      extraPromoDiscountPct,
      includeInsurance,
      includeService,
    ]
  );

  // Models shown in showroom grid
  const visibleModels = useMemo(() => {
    const byBrand =
      brandFilter === 'ALL'
        ? LEASING_MODELS
        : LEASING_MODELS.filter((m) => m.brandId === brandFilter);
    const filtered =
      drivetrainFilter === 'ALL'
        ? byBrand
        : drivetrainFilter === 'EV'
          ? byBrand.filter((m) => m.drivetrain === 'EV 100%')
          : byBrand.filter((m) => m.drivetrain === 'PHEV' || m.drivetrain === 'HEV');
    return [...filtered].sort((a, b) => {
      const aRec = a.recommendedSegments.includes(segmentId) ? 1 : 0;
      const bRec = b.recommendedSegments.includes(segmentId) ? 1 : 0;
      if (aRec !== bRec) return bRec - aRec;
      return (
        Math.abs(a.suggestedNetPln - activeSegment.suggestedTargetPln) -
        Math.abs(b.suggestedNetPln - activeSegment.suggestedTargetPln)
      );
    });
  }, [brandFilter, drivetrainFilter, segmentId, activeSegment.suggestedTargetPln]);

  // 6-Brand live side-by-side comparison (best matching model per brand!)
  const brandComparisonRows = useMemo(() => {
    const rows = LEASING_BRANDS.map((brand) => {
      const brandModels = LEASING_MODELS.filter((m) => m.brandId === brand.id);
      const currentlySelected = brandModels.find((m) => m.id === selectedModel.id);
      const bestModel =
        currentlySelected ??
        [...brandModels].sort((a, b) => {
          const aRec = a.recommendedSegments.includes(segmentId) ? 1 : 0;
          const bRec = b.recommendedSegments.includes(segmentId) ? 1 : 0;
          if (aRec !== bRec) return bRec - aRec;
          return (
            Math.abs(a.suggestedNetPln - activeSegment.suggestedTargetPln) -
            Math.abs(b.suggestedNetPln - activeSegment.suggestedTargetPln)
          );
        })[0];

      const priceToUse =
        bestModel.id === selectedModel.id ? customVehicleNetPln : bestModel.suggestedNetPln;
      const modelSubsidyPln = resolveDynamicSubsidyPln(bestModel, incentiveProfile);
      const quote = calculateLeaseQuote({
        vehicleNetPln: priceToUse,
        upfitNetPln,
        fleetCount,
        termMonths: leaseMonths,
        downPaymentPct,
        buyoutPct,
        annualInterestPct,
        subsidyPerCarPln: applySubsidy ? modelSubsidyPln : 0,
        upfitGrantPln: applyUpfitGrant ? incentiveProfile.upfitRetrofitGrantPln : 0,
        oemDiscountPct: applyOemRebate ? brand.oemMmtDiscountPct : 0,
        lessorDiscountPct: applyLessorRebate ? brand.lessorMmtDiscountPct : 0,
        extraPromoDiscountPct,
        includeInsurance,
        includeService,
      });
      const fit = getSegmentBudgetFit(priceToUse, activeSegment);
      return { brand, model: bestModel, priceToUse, modelSubsidyPln, quote, fit };
    });

    const minMonthly = Math.min(...rows.map((r) => r.quote.totalMonthlyNetPln));
    const maxRange = Math.max(...rows.map((r) => r.model.rangeWltpKm));
    return rows.map((r) => ({
      ...r,
      isLowestRate: r.quote.totalMonthlyNetPln === minMonthly,
      isLongestRange: r.model.rangeWltpKm === maxRange,
    }));
  }, [
    selectedModel.id,
    customVehicleNetPln,
    segmentId,
    activeSegment,
    upfitNetPln,
    fleetCount,
    leaseMonths,
    downPaymentPct,
    buyoutPct,
    annualInterestPct,
    applySubsidy,
    applyUpfitGrant,
    incentiveProfile,
    applyOemRebate,
    applyLessorRebate,
    extraPromoDiscountPct,
    includeInsurance,
    includeService,
  ]);

  const handleSelectModel = (model: LeasingVehicleModel) => {
    setSelectedModelId(model.id);
    setCustomVehicleNetPln(model.suggestedNetPln);
    setActivePresetId(null);
  };

  const handleApplySegmentDefaults = (segId: LeasingSegmentId) => {
    const seg = LEASING_SEGMENTS.find((s) => s.id === segId) ?? LEASING_SEGMENTS[0];
    const recModel =
      LEASING_MODELS.find((m) => m.id === seg.recommendedModelId) ?? LEASING_MODELS[0];
    setSegmentId(seg.id);
    setSelectedModelId(recModel.id);
    setCustomVehicleNetPln(recModel.suggestedNetPln);
    setSelectedUpfitIds(seg.defaultUpfitIds);
    setLeaseMonths(seg.defaultTermMonths);
    setDownPaymentPct(seg.defaultDownPaymentPct);
    setBuyoutPct(seg.defaultBuyoutPct);
    setFleetCount(seg.defaultFleetCount);
    setActivePresetId(null);
    onNotify(
      `Dopasowano sugerowaną konfigurację dla segmentu „${seg.shortLabel}”: ${recModel.brandName} ${recModel.modelName}.`
    );
  };

  const handleApplyPreset = (preset: DemoLeasingPreset) => {
    const model = LEASING_MODELS.find((m) => m.id === preset.modelId) ?? LEASING_MODELS[0];
    setActivePresetId(preset.id);
    setSegmentId(preset.segmentId);
    setBrandFilter('ALL');
    setDrivetrainFilter('ALL');
    setSelectedModelId(model.id);
    setCustomVehicleNetPln(model.suggestedNetPln);
    setFleetCount(preset.fleetCount);
    setLeaseMonths(preset.termMonths);
    setDownPaymentPct(preset.downPaymentPct);
    setBuyoutPct(preset.buyoutPct);
    setSelectedUpfitIds(preset.upfitIds);
    setApplySubsidy(preset.applySubsidy);
    setIncludeInsurance(preset.includeInsurance);
    setIncludeService(preset.includeService);
    onNotify(`Załadowano scenariusz DEMO: ${preset.label}.`);
  };

  const toggleUpfit = (id: string) => {
    setActivePresetId(null);
    setSelectedUpfitIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const estimateUpfitMonthlyDelta = (netPln: number): number => {
    if (netPln === 0) return 0;
    const withVal = calculateLeaseQuote({
      vehicleNetPln: customVehicleNetPln,
      upfitNetPln: netPln,
      fleetCount,
      termMonths: leaseMonths,
      downPaymentPct,
      buyoutPct,
      annualInterestPct,
      subsidyPerCarPln: 0,
      includeInsurance: false,
      includeService: false,
    }).baseMonthlyNetPln;
    const baseVal = calculateLeaseQuote({
      vehicleNetPln: customVehicleNetPln,
      upfitNetPln: 0,
      fleetCount,
      termMonths: leaseMonths,
      downPaymentPct,
      buyoutPct,
      annualInterestPct,
      subsidyPerCarPln: 0,
      includeInsurance: false,
      includeService: false,
    }).baseMonthlyNetPln;
    return Math.max(0, withVal - baseVal);
  };

  const hasRal9003 = selectedUpfitIds.includes('ral9003');
  const hasWindshield =
    selectedUpfitIds.includes('windshield') || selectedUpfitIds.includes('front-rear-glass-badge');
  const hasDiscreetGlassBadge = selectedUpfitIds.includes('front-rear-glass-badge');
  const hasColdbox = selectedUpfitIds.includes('coldbox');
  const hasUnmarkedPriority = selectedUpfitIds.includes('unmarked-priority-kit');
  const hasSignals = selectedUpfitIds.includes('priority-signals') || hasUnmarkedPriority;

  const showSignalWarning =
    hasSignals && (!activeSegment.prioritySignalEligible || role === 'COURIER');

  const budgetFit = getSegmentBudgetFit(customVehicleNetPln, activeSegment);

  // Proportional SVG bar fractions (0..100) — avoids any inline style={{}}
  const barTotal = Math.max(1, activeQuote.totalLeaseOutflowNetPln);
  const downBarW = Math.round((activeQuote.downPaymentPln / barTotal) * 100);
  const buyoutBarW = Math.round((activeQuote.buyoutPln / barTotal) * 100);
  const installmentsBarW = Math.max(0, 100 - downBarW - buyoutBarW);

  // Price marker position on segment range gauge (90k..450k scale)
  const scaleMin = 90000;
  const scaleMax = 450000;
  const toGaugePct = (val: number) =>
    Math.max(0, Math.min(100, ((val - scaleMin) / (scaleMax - scaleMin)) * 100));
  const bandStartPct = toGaugePct(activeSegment.suggestedMinPln);
  const bandWidthPct = Math.max(4, toGaugePct(activeSegment.suggestedMaxPln) - bandStartPct);
  const currentPricePct = toGaugePct(customVehicleNetPln);

  const handleCopyDemoOffer = async () => {
    const activeUpfits = SPECIAL_UPFIT_OPTIONS.filter((u) => selectedUpfitIds.includes(u.id));
    const lines = [
      `MMT MEDICAL — Kalkulacja DEMO leasingu pojazdu medycznego EV`,
      `Jurysdykcja: ${activeCountry.countryName} (${activeCountry.code}) · Waluta: ${currency}`,
      `Segment: ${activeSegment.label}`,
      `Sugerowana wartość dla segmentu: ${formatMoneyFromPln(activeSegment.suggestedMinPln, currency)} – ${formatMoneyFromPln(activeSegment.suggestedMaxPln, currency)} netto`,
      ``,
      `Pojazd: ${selectedModel.brandName} ${selectedModel.modelName} (${selectedModel.variant})`,
      `Liczba pojazdów: ${fleetCount} szt.${activeQuote.fleetDiscountPct > 0 ? ` (rabat flotowy -${activeQuote.fleetDiscountPct}%)` : ''}`,
      `Wartość bazowa netto: ${formatMoneyFromPln(customVehicleNetPln, currency)}`,
      `Zabudowa specjalna netto: ${formatMoneyFromPln(upfitNetPln, currency)}`,
      ...activeUpfits.map(
        (u) => `  • ${u.name} (${u.netPricePln === 0 ? 'w standardzie' : formatMoneyFromPln(u.netPricePln, currency)})`
      ),
      ``,
      `Parametry finansowania:`,
      `  • Okres: ${leaseMonths} mies. | Oprocentowanie DEMO: ${annualInterestPct.toFixed(1)}%`,
      `  • Opłata wstępna (${downPaymentPct}%): ${formatMoneyFromPln(activeQuote.downPaymentPln, currency)}`,
      `  • Wykup końcowy (${buyoutPct}%): ${formatMoneyFromPln(activeQuote.buyoutPln, currency)}`,
      `  • Autom. rabaty (OEM -${activeQuote.oemDiscountPct}% / leasing -${activeQuote.lessorDiscountPct}% / flota -${activeQuote.fleetDiscountPct}%): -${formatMoneyFromPln(activeQuote.totalAutoRebatesPln, currency)}`,
      `  • Dotacja EV/hybrydy (${activeCountry.code}): ${applySubsidy && activeQuote.subsidyAppliedPln > 0 ? `-${formatMoneyFromPln(activeQuote.subsidyAppliedPln, currency)}` : 'brak'}`,
      `  • Refundacja zabudowy medycznej: ${applyUpfitGrant && activeQuote.upfitGrantAppliedPln > 0 ? `-${formatMoneyFromPln(activeQuote.upfitGrantAppliedPln, currency)}` : 'brak'}`,
      `  • Rata miesięczna netto (1 auto): ${formatMoneyFromPln(activeQuote.totalMonthlyNetPln, currency)} (brutto: ${formatMoneyFromPln(activeQuote.totalMonthlyGrossPln, currency)})`,
      fleetCount > 1
        ? `  • Łączna rata floty (${fleetCount} szt.) netto: ${formatMoneyFromPln(activeQuote.fleetMonthlyNetPln, currency)}/mies.`
        : '',
      `  • Wskaźnik sumy opłat: ${activeQuote.totalCostRatioPct.toFixed(1)}%`,
      `  • Chroniona stała prowizja MMT (${activeQuote.mmtCommissionRatePct}% od ceny katalogowej — 0% wpływu rabatów/dotacji): ${formatMoneyFromPln(activeQuote.mmtProtectedCommissionFleetPln, currency)}`,
      ``,
      `Uwaga: Kalkulacja DEMO. Umowa zawierana wyłącznie bezpośrednio klient ↔ leasingodawca (0% odpowiedzialności MMT). Naruszenie zasad MMT prowadzi do natychmiastowego wypowiedzenia i odwołania licencji (w tym za porozumieniem stron) bez ingerencji prawnej MMT w spór klient ↔ leasingodawca.`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      onNotify(
        `Skopiowano kalkulację DEMO: ${selectedModel.brandName} ${selectedModel.modelName} (${formatMoneyFromPln(
          activeQuote.totalMonthlyNetPln,
          currency
        )} netto/mies.).`
      );
    } catch {
      onNotify('Brak dostępu do schowka — skopiuj dane bezpośrednio z ekranu.');
    }
  };

  const handleQuickApiCheck = () => {
    if (!taxId.trim() || !licenseId.trim()) {
      setStatusFeedback({
        type: 'error',
        text: 'Wpisz NIP / REGON / Tax ID oraz numer licencji (PWZ / NPWZ / KRAZ / koncesji), aby uruchomić szybką weryfikację.',
      });
      setApiPrechecked(false);
      return;
    }
    setApiPrechecked(true);
    setStatusFeedback(null);
    onNotify(`Weryfikacja API zakończona pozytywnie dla ${taxId.trim().toUpperCase()}.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taxId.trim() || !licenseId.trim()) {
      setStatusFeedback({
        type: 'error',
        text: 'Uzupełnij identyfikator podatkowy (NIP/REGON/Tax ID) oraz numer licencji.',
      });
      return;
    }
    if (!leaseAcceptedDirectTerms || !leaseAcceptedRevocationClause) {
      setStatusFeedback({
        type: 'error',
        text: 'Wymagana akceptacja obu klauzul: bezpośrednia umowa klient ↔ leasingodawca (ochrona prowizji MMT) oraz pełna odpowiedzialność medyka / pielęgniarza / opiekuna z rygorem natychmiastowego wypowiedzenia i odwołania licencji.',
      });
      return;
    }

    const id = `LSE-${Date.now().toString().slice(-5)}`;
    const record: LeaseReferralRecord = {
      id,
      taxId: taxId.trim().toUpperCase(),
      licenseId: licenseId.trim().toUpperCase(),
      entitySegment: activeSegment.label,
      vehicleType: `${selectedModel.brandName} ${selectedModel.modelName}${
        fleetCount > 1 ? ` × ${fleetCount} szt.` : ''
      } (${leaseMonths} mies.)`,
      isWhiteMedicalBody: hasRal9003,
      windshieldMarking: hasWindshield,
      codedColdCompartment: hasColdbox,
      lightAndSoundSignals: hasSignals,
      monthlyEstimatePln: activeQuote.fleetMonthlyNetPln,
      countryName: activeCountry.countryName,
      countryCode: activeCountry.code,
      submittedAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      directContractAccepted: true,
    };

    onAddReferral(record);
    setApiPrechecked(true);
    setStatusFeedback({
      type: 'success',
      text: `Wniosek DEMO ${id} przekazany bezpośrednio do partnera leasingowego dla ${record.taxId} (${record.licenseId}): ${record.vehicleType}, rata netto ${formatMoneyFromPln(
        activeQuote.fleetMonthlyNetPln,
        currency
      )}/mies., wkład ${downPaymentPct}%, wykup ${buyoutPct}%, zabudowa specjalna (${selectedUpfitIds.length} poz.). MMT nie jest stroną umowy (0% odpowiedzialności).`,
    });
    onNotify(`Zarejestrowano wniosek leasingowy ${id} (${selectedModel.brandName}).`);
  };

  const handleLeaseEscalation = (mode: 'IMMEDIATE' | 'MUTUAL') => {
    const entityLabel = `${taxId.trim().toUpperCase() || 'PODMIOT-MMT'} (${licenseId.trim().toUpperCase() || 'LICENCJA'})`;
    const reason =
      mode === 'MUTUAL'
        ? `Wniosek o rozwiązanie umowy i odwołanie licencji na usługi za porozumieniem stron (${selectedModel.brandName} ${selectedModel.modelName}) — bez ingerencji i skutkowania prawnego MMT w sporze klient ↔ leasingodawca.`
        : `Natychmiastowe wypowiedzenie umowy i wniosek o odwołanie licencji po naruszeniu zasad MMT (${selectedModel.brandName} ${selectedModel.modelName}) — pełne wyłączenie odpowiedzialności MMT w sporze klient ↔ leasingodawca.`;
    onTriggerSanction(entityLabel, reason);
    setStatusFeedback({
      type: 'error',
      text: `Zarejestrowano procedurę w module Sankcje dla ${entityLabel}: ${reason}`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header + 2-Mode Switcher (Leasing EV/Hybrydy vs Own Vehicle BYOV) */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#34E8B4] uppercase">
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>
                Flota Medyczna · Leasing EV / Hybryd · Dotacje AI · Własny Pojazd (MMT / MTC)
              </span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#ECF9F6] sm:text-2xl">
              {title}
            </h1>
            <p className="text-xs leading-relaxed text-[#9EC2BD]">
              Automatyczna aktualizacja dotacji i refundacji{' '}
              <strong className="text-[#ECF9F6]">EV / bezemisyjnych / hybryd (PHEV, HEV)</strong>,
              rabaty producentów i leasingodawców (bez wpływu na prowizję i zyski{' '}
              <strong className="text-[#34E8B4]">MMT</strong>), pakiety{' '}
              <strong className="text-[#ECF9F6]">nieoznakowane uprzywilejowane*</strong> z
              oznaczeniem szyb <strong className="text-[#ECF9F6]">PRZÓD i TYŁ</strong> oraz
              kalkulator <strong className="text-[#ECF9F6]">własnych pojazdów (MMT / MTC)</strong>.
            </p>
          </div>
          <div className="rounded-lg border border-[#194E54] bg-[#05181C] px-3.5 py-2 text-right font-mono text-xs tabular-nums">
            <div className="text-[10px] tracking-wider text-[#7BA5A0] uppercase">
              Aktywny rynek / waluta
            </div>
            <div className="mt-0.5 font-bold text-[#34E8B4]">
              {activeCountry.code} · {currency}
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#143D42] pt-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => setViewMode('LEASING')}
            className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left transition-colors ${
              viewMode === 'LEASING'
                ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                : 'border-[#18484D] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Car
                className={`h-4 w-4 shrink-0 ${
                  viewMode === 'LEASING' ? 'text-[#2EE6A6]' : 'text-[#6D9994]'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-[#ECF9F6]">
                  Leasing EV / Hybrydy (6 marek · Dotacje AI)
                </div>
                <div className="text-[10.5px] text-[#8EB6B1]">
                  {LEASING_MODELS.length} modeli · autom. rabaty OEM/leasing · tarcza prowizji MMT
                </div>
              </div>
            </div>
            {viewMode === 'LEASING' && (
              <span className="font-mono text-[10px] font-bold text-[#34E8B4]">AKTYWNY</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('BYOV')}
            className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left transition-colors ${
              viewMode === 'BYOV'
                ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                : 'border-[#18484D] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Leaf
                className={`h-4 w-4 shrink-0 ${
                  viewMode === 'BYOV' ? 'text-[#2EE6A6]' : 'text-[#6D9994]'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-[#ECF9F6]">
                  Własny pojazd (BYOV · MMT / MTC)
                </div>
                <div className="text-[10.5px] text-[#8EB6B1]">
                  Test bezemisyjności, doposażenie i zysk na platformach Holding MTC
                </div>
              </div>
            </div>
            {viewMode === 'BYOV' && (
              <span className="font-mono text-[10px] font-bold text-[#34E8B4]">AKTYWNY</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('MEDICAL_SIMPLIFIED')}
            className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left transition-colors ${
              viewMode === 'MEDICAL_SIMPLIFIED'
                ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                : 'border-[#18484D] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Factory
                className={`h-4 w-4 shrink-0 ${
                  viewMode === 'MEDICAL_SIMPLIFIED' ? 'text-[#2EE6A6]' : 'text-[#6D9994]'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-[#ECF9F6]">
                  Ułatwiony leasing medyczny i producenci
                </div>
                <div className="text-[10.5px] text-[#8EB6B1]">
                  Priorytet: partnerstwa producentów (−8%) lub leasing partnerski
                </div>
              </div>
            </div>
            {viewMode === 'MEDICAL_SIMPLIFIED' && (
              <span className="font-mono text-[10px] font-bold text-[#34E8B4]">AKTYWNY</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('ECO_MTO')}
            className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left transition-colors ${
              viewMode === 'ECO_MTO'
                ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                : 'border-[#18484D] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Sparkles
                className={`h-4 w-4 shrink-0 ${
                  viewMode === 'ECO_MTO' ? 'text-[#2EE6A6]' : 'text-[#6D9994]'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-[#ECF9F6]">
                  Hurt marki MMT (Eko · Zero Nadwyżek)
                </div>
                <div className="text-[10.5px] text-[#8EB6B1]">
                  Produkcja pod zamówienia partnerskie bez magazynowania
                </div>
              </div>
            </div>
            {viewMode === 'ECO_MTO' && (
              <span className="font-mono text-[10px] font-bold text-[#34E8B4]">AKTYWNY</span>
            )}
          </button>
        </div>

        {/* 1-Click Demo Scenarios (Leasing mode only) */}
        {viewMode === 'LEASING' && (
          <div className="mt-3.5 border-t border-[#143D42] pt-3.5">
            <div className="mb-2 text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
              Szybkie scenariusze DEMO (1 kliknięcie):
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {DEMO_LEASING_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isActive
                        ? 'border-[#2EE6A6] bg-[#0C3732] text-[#ECF9F6]'
                        : 'border-[#18484D] bg-[#061B1F] text-[#C6E2DE] hover:border-[#2EE6A6]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#ECF9F6]">
                        {preset.label}
                      </div>
                      <div className="truncate text-[10.5px] text-[#8EB6B1]">{preset.sublabel}</div>
                    </div>
                    <Sparkles
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#2EE6A6]' : 'text-[#527C77]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {viewMode === 'BYOV' ? (
        <OwnVehicleCalculatorPanel
          activeCountry={activeCountry}
          currency={currency}
          incentiveProfile={incentiveProfile}
          onTriggerSanction={onTriggerSanction}
          onOpenSanctions={onOpenSanctions}
          onNotify={onNotify}
        />
      ) : viewMode === 'MEDICAL_SIMPLIFIED' || viewMode === 'ECO_MTO' ? (
        <MedicalLeasingMtoPanel
          mode={viewMode}
          countryCode={activeCountry.code}
          currency={currency}
          onNotify={onNotify}
        />
      ) : (
        <>
          {/* AUTO-UPDATING EV / ZERO-EMISSION / HYBRID SUBSIDIES & REIMBURSEMENTS PANEL */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3.5">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  <BatteryCharging className="h-3.5 w-3.5" />
                  <span>
                    Auto-aktualizacja dofinansowań i refundacji · {incentiveProfile.countryLabel} (
                    {incentiveProfile.countryCode})
                  </span>
                  <span className="text-[#7BA5A0]">· {incentiveProfile.effectiveWindow}</span>
                </div>
                <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  {incentiveProfile.programName}
                </h2>
                <p className="mt-0.5 text-xs text-[#9EC2BD]">
                  Organ: <strong className="text-[#ECF9F6]">{incentiveProfile.agency}</strong> —{' '}
                  {incentiveProfile.taxDepreciationNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1A4E54] bg-[#05181C] px-2.5 py-1.5 text-[11px] text-[#C6E2DE]">
                  <input
                    type="checkbox"
                    checked={autoSyncIncentives}
                    onChange={(e) => setAutoSyncIncentives(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span>Auto-sync kraju</span>
                </label>

                <button
                  type="button"
                  onClick={() => void fetchLiveIncentives(false)}
                  disabled={incentiveLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/65 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915] disabled:opacity-55"
                >
                  {incentiveLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {incentiveLoading ? 'Aktualizuję...' : 'Aktualizuj dotacje na żywo (AI)'}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5 md:grid-cols-5 font-mono tabular-nums">
              <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                <div className="font-sans text-[10px] text-[#7BA5A0]">Osobowe BEV (0 g)</div>
                <div className="mt-0.5 text-sm font-bold text-[#34E8B4]">
                  {formatMoneyFromPln(incentiveProfile.bevMaxSubsidyPln, currency)}
                </div>
              </div>
              <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                <div className="font-sans text-[10px] text-[#7BA5A0]">Furgon / Van BEV</div>
                <div className="mt-0.5 text-sm font-bold text-[#34E8B4]">
                  {formatMoneyFromPln(incentiveProfile.bevCommercialVanBonusPln, currency)}
                </div>
              </div>
              <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                <div className="font-sans text-[10px] text-[#7BA5A0]">Hybryda PHEV</div>
                <div className="mt-0.5 text-sm font-bold text-[#ECF9F6]">
                  {incentiveProfile.phevMaxSubsidyPln > 0
                    ? formatMoneyFromPln(incentiveProfile.phevMaxSubsidyPln, currency)
                    : '0 (ulgi pod.)'}
                </div>
              </div>
              <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                <div className="font-sans text-[10px] text-[#7BA5A0]">Hybryda HEV</div>
                <div className="mt-0.5 text-sm font-bold text-[#ECF9F6]">
                  {incentiveProfile.hevMaxSubsidyPln > 0
                    ? formatMoneyFromPln(incentiveProfile.hevMaxSubsidyPln, currency)
                    : '0 (brak dot.)'}
                </div>
              </div>
              <div className="col-span-2 rounded-lg border border-[#2EE6A6]/35 bg-[#072629] p-3 md:col-span-1">
                <div className="font-sans text-[10px] text-[#8CEFD0]">Refundacja zabudowy</div>
                <div className="mt-0.5 text-sm font-bold text-[#34E8B4]">
                  {formatMoneyFromPln(incentiveProfile.upfitRetrofitGrantPln, currency)}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8EB6B1]">
              <a
                href={incentiveProfile.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#34E8B4] hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Oficjalny portal programu ({incentiveProfile.agency})</span>
              </a>
              <div className="flex items-center gap-3">
                {incentiveBulletin && (
                  <button
                    type="button"
                    onClick={() => setShowFullBulletin((prev) => !prev)}
                    className="font-semibold text-[#34E8B4] hover:underline"
                  >
                    {showFullBulletin
                      ? 'Zwiń biuletyn AI ▲'
                      : `Pokaż biuletyn AI (${new Date(
                          incentiveBulletin.checkedAt
                        ).toLocaleTimeString('pl-PL', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}) ▼`}
                  </button>
                )}
                <span className="text-[10.5px] text-[#6F9A95]">
                  Kwoty poglądowe — wymagają zatwierdzenia wniosku przez organ dotujący.
                </span>
              </div>
            </div>

            {incentiveError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{incentiveError} (użyto wbudowanej tabeli refundacji {activeCountry.code}).</span>
              </div>
            )}

            {incentiveBulletin && showFullBulletin && (
              <div className="mt-3 rounded-lg border border-[#1B5359] bg-[#04161A] p-4 text-xs leading-relaxed text-[#C6E2DE]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#143D42] pb-2 font-mono text-[10px] text-[#7BA5A0]">
                  <span className="font-semibold text-[#34E8B4]">
                    BIULETYN DOTACJI AI · {incentiveBulletin.countryCode}
                  </span>
                  <span>
                    Zaktualizowano:{' '}
                    {new Date(incentiveBulletin.checkedAt).toLocaleString('pl-PL')}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {incentiveBulletin.text
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((line, i) => {
                      const clean = line.replace(/^#{1,4}\s*/, '');
                      if (clean.startsWith('- ') || clean.startsWith('* ')) {
                        return (
                          <div key={i} className="flex gap-2 pl-2">
                            <span className="text-[#34E8B4]">•</span>
                            <span>{renderSafeBold(clean.slice(2))}</span>
                          </div>
                        );
                      }
                      return <p key={i}>{renderSafeBold(clean)}</p>;
                    })}
                </div>
                {incentiveBulletin.sources.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#143D42] pt-2.5 text-[10.5px]">
                    <span className="text-[#7BA5A0]">Źródła oficjalne:</span>
                    {incentiveBulletin.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-[#1A4E54] bg-[#061D21] px-2 py-0.5 text-[#34E8B4] hover:border-[#2EE6A6]"
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                        <span>{src.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

      {/* STEP 1: Segment Selection + Suggested Value Band */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
              Krok 01 · Segment działalności i sugerowany budżet
            </div>
            <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
              Wybierz segment, aby zobaczyć sugerowaną wartość pojazdu
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleApplySegmentDefaults(segmentId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Dopasuj sugerowany model i zabudowę</span>
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {LEASING_SEGMENTS.map((seg) => {
            const isSelected = seg.id === segmentId;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSegmentId(seg.id)}
                className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-[#2EE6A6] bg-[#0B3530]/90 text-[#ECF9F6]'
                    : 'border-[#17464B] bg-[#061B1F] text-[#9EC2BD] hover:border-[#2EE6A6]/50 hover:text-[#ECF9F6]'
                }`}
              >
                <div className="text-xs font-bold leading-snug text-[#ECF9F6]">
                  {seg.shortLabel}
                </div>
                <div className="mt-2 border-t border-[#164448] pt-2 font-mono text-[10.5px] tabular-nums">
                  <div className="text-[#7BA5A0]">Sugerowana wartość:</div>
                  <div className={isSelected ? 'font-bold text-[#34E8B4]' : 'text-[#C6E2DE]'}>
                    {formatMoneyFromPln(seg.suggestedMinPln, currency)} –{' '}
                    {formatMoneyFromPln(seg.suggestedMaxPln, currency)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#153E43] bg-[#05171B] px-3.5 py-2.5 text-xs text-[#A8CBC6]">
          <span>
            <strong className="text-[#ECF9F6]">{activeSegment.label}:</strong>{' '}
            {activeSegment.description}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[#34E8B4] tabular-nums whitespace-nowrap">
            Cel: {formatMoneyFromPln(activeSegment.suggestedTargetPln, currency)} netto
          </span>
        </div>
      </section>

      {/* STEP 2: 6-Brand Showroom & Model Picker */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] pb-3.5">
          <div>
            <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
              Krok 02 · Wybór marki i modelu ({LEASING_MODELS.length} konfiguracji)
            </div>
            <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
              Mercedes-Benz · Audi · Volkswagen · Peugeot · Volvo · Citroën
            </h2>
          </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'Wszystkie napędy' },
                  { id: 'EV', label: 'EV 100% (0 g)' },
                  { id: 'HYBRID', label: 'Hybrydy PHEV / HEV' },
                ] as const
              ).map((df) => (
                <button
                  key={df.id}
                  type="button"
                  onClick={() => setDrivetrainFilter(df.id)}
                  className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    drivetrainFilter === df.id
                      ? 'border-[#2EE6A6] bg-[#0B3530] text-[#34E8B4]'
                      : 'border-[#18484D] bg-[#041418] text-[#8EB6B1] hover:border-[#2EE6A6]/50'
                  }`}
                >
                  {df.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBrandFilter('ALL')}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                brandFilter === 'ALL'
                  ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                  : 'border-[#18484D] bg-[#05181C] text-[#9BC1BC] hover:border-[#2EE6A6]/60 hover:text-[#ECF9F6]'
              }`}
            >
              Wszystkie ({LEASING_MODELS.length})
            </button>
            {LEASING_BRANDS.map((brand) => {
              const count = LEASING_MODELS.filter((m) => m.brandId === brand.id).length;
              const active = brandFilter === brand.id;
              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setBrandFilter(brand.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#2EE6A6] bg-[#0B3530] text-[#34E8B4]'
                      : 'border-[#18484D] bg-[#05181C] text-[#9BC1BC] hover:border-[#2EE6A6]/60 hover:text-[#ECF9F6]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75">{brand.monogram}</span>
                  <span>{brand.shortName}</span>
                  <span className="font-mono text-[10px] text-[#34E8B4]/80">
                    −{brand.oemMmtDiscountPct}%
                  </span>
                  <span className="font-mono text-[10px] opacity-60">({count})</span>
                </button>
              );
            })}
          </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleModels.map((model) => {
            const isSelected = model.id === selectedModel.id;
            const isRec = model.recommendedSegments.includes(segmentId);
            const brand = BRAND_BY_ID[model.brandId];
            const cardSubsidyPln = resolveDynamicSubsidyPln(model, incentiveProfile);
            const cardQuote = calculateLeaseQuote({
              vehicleNetPln: isSelected ? customVehicleNetPln : model.suggestedNetPln,
              upfitNetPln,
              fleetCount,
              termMonths: leaseMonths,
              downPaymentPct,
              buyoutPct,
              annualInterestPct,
              subsidyPerCarPln: applySubsidy ? cardSubsidyPln : 0,
              upfitGrantPln: applyUpfitGrant ? incentiveProfile.upfitRetrofitGrantPln : 0,
              oemDiscountPct: applyOemRebate ? brand.oemMmtDiscountPct : 0,
              lessorDiscountPct: applyLessorRebate ? brand.lessorMmtDiscountPct : 0,
              extraPromoDiscountPct,
              includeInsurance,
              includeService,
            });
            const fit = getSegmentBudgetFit(model.suggestedNetPln, activeSegment);

            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleSelectModel(model)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#2EE6A6] bg-[#0B3330] shadow-[0_0_0_1px_rgba(46,230,166,0.35)]'
                    : 'border-[#17464B] bg-[#061B1F] hover:border-[#2EE6A6]/60 hover:bg-[#082429]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-display text-xs font-bold tracking-wider ${
                          isSelected
                            ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                            : 'border-[#215B61] bg-[#08252A] text-[#34E8B4]'
                        }`}
                      >
                        {brand.monogram}
                      </span>
                      <div>
                        <div className="text-[10.5px] font-semibold tracking-wide text-[#8EB6B1] uppercase">
                          {model.brandName} · {model.bodyType}
                        </div>
                        <div className="text-sm font-bold text-[#ECF9F6]">{model.modelName}</div>
                      </div>
                    </div>

                    {isSelected ? (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2EE6A6] text-[#031915]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : isRec ? (
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-[#34E8B4]">
                        Polecany
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-2 text-[11px] text-[#9EC2BD]">{model.variant}</p>

                  {/* Key EV Specs */}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[#143D42] py-2 font-mono text-[11px] tabular-nums">
                    <div>
                      <span className="block text-[9.5px] text-[#6F9A95]">ZASIĘG WLTP</span>
                      <span className="font-semibold text-[#ECF9F6]">{model.rangeWltpKm} km</span>
                    </div>
                    <div>
                      <span className="block text-[9.5px] text-[#6F9A95]">PRZESTRZEŃ</span>
                      <span className="font-semibold text-[#ECF9F6]">
                        {model.cargoLiters >= 1000
                          ? `${(model.cargoLiters / 1000).toFixed(1)} m³`
                          : `${model.cargoLiters} L`}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9.5px] text-[#6F9A95]">MOC / NAPĘD</span>
                      <span className="font-semibold text-[#ECF9F6]">
                        {model.powerHp} KM
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2 font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#7BA5A0]">Sugerowana netto</div>
                    <div className="text-xs font-semibold text-[#D2EAE6]">
                      {formatMoneyFromPln(model.suggestedNetPln, currency)}
                    </div>
                    <div
                      className={`mt-0.5 font-sans text-[10px] ${
                        fit.tone === 'optimal'
                          ? 'text-[#34E8B4]'
                          : fit.tone === 'below'
                            ? 'text-sky-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {fit.tone === 'optimal'
                        ? 'W widełkach segmentu'
                        : fit.tone === 'below'
                          ? 'Poniżej widełek (eko)'
                          : 'Powyżej widełek (premium)'}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-[#7BA5A0]">Rata netto / mies.</div>
                    <div className="text-sm font-bold text-[#34E8B4]">
                      {formatMoneyFromPln(cardQuote.totalMonthlyNetPln, currency)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* STEP 3: Split Value + Special Upfit Configurator (Left) & Live Sticky Quote (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Vehicle Showcase + Editable Value + Special Medical Upfits */}
        <div className="space-y-5 xl:col-span-7">
          {/* Selected Vehicle Showcase Card */}
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="relative bg-[#05171B] md:col-span-5">
                {vanImgFailed ? (
                  <div className="flex h-48 w-full flex-col items-center justify-center text-[#7BA5A0] md:h-full">
                    <Car className="h-10 w-10 text-[#2EE6A6]" />
                    <span className="mt-2 text-xs">Biały EV Medyczny RAL 9003</span>
                  </div>
                ) : (
                  <img
                    src={ASSET_WHITE_EV_VAN}
                    alt={`Podgląd białej zabudowy medycznej ${selectedModel.brandName} ${selectedModel.modelName}`}
                    onError={() => setVanImgFailed(true)}
                    className="h-48 w-full object-cover md:h-full"
                  />
                )}
                <div className="absolute bottom-2.5 left-2.5 rounded-md border border-[#2EE6A6]/50 bg-[#04161A]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#34E8B4] backdrop-blur-xs">
                  {hasRal9003 ? 'RAL 9003 BIAŁY' : 'KOLOR FABRYCZNY'} · {selectedModel.drivetrain}
                </div>
              </div>

              <div className="flex flex-col justify-between p-5 md:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#8EB6B1]">
                    <span className="font-semibold text-[#34E8B4]">
                      {selectedBrand.name} · {selectedBrand.origin}
                    </span>
                    <span className="font-mono">Odbiór: {selectedBrand.fleetLeadTimeWeeks}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#ECF9F6]">
                    {selectedModel.modelName}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#9EC2BD]">{selectedModel.variant}</p>

                  {/* Live Front & Rear Windshield Marking Preview */}
                  {hasWindshield && (
                    <div className="mt-3 rounded-lg border border-[#2EE6A6]/40 bg-[#05181C] px-3 py-2 text-center">
                      <div className="text-[9.5px] tracking-wider text-[#6F9A95] uppercase">
                        {hasDiscreetGlassBadge && !selectedUpfitIds.includes('windshield')
                          ? 'Dyskretne tabliczki: SZYBA PRZÓD i TYŁ (auto nieoznakowane)'
                          : 'Oznaczenie medyczne 3M + QR: SZYBA PRZÓD i TYŁ'}
                      </div>
                      <div className="mt-0.5 font-display text-xs font-bold tracking-[0.14em] text-[#34E8B4]">
                        + UPRZYWILEJOWANIE MEDYCZNE · LEKI RECEPTOWE +
                      </div>
                    </div>
                  )}
                  {hasUnmarkedPriority && (
                    <div className="mt-2 flex items-center justify-center gap-1.5 rounded-md border border-amber-400/45 bg-amber-500/10 px-2.5 py-1 text-[10.5px] font-semibold text-amber-200">
                      <Siren className="h-3.5 w-3.5 text-amber-300" />
                      <span>Pakiet nieoznakowany: ukryte LED przód/tył (wymagana decyzja adm.)</span>
                    </div>
                  )}

                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#C6E2DE]">
                    {selectedModel.highlights.map((h) => (
                      <li key={h} className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2EE6A6]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#143D42] pt-3 text-[11px] text-[#9EC2BD]">
                  <div className="flex items-center gap-1.5">
                    <BatteryCharging className="h-3.5 w-3.5 text-[#2EE6A6]" />
                    <span className="font-mono">{selectedModel.batteryKwh} kWh</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-[#2EE6A6]" />
                    <span className="font-mono">{selectedModel.rangeWltpKm} km</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Box className="h-3.5 w-3.5 text-[#2EE6A6]" />
                    <span className="font-mono">{selectedModel.cargoLiters} L</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Editable Vehicle Net Value vs Suggested Segment Band */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  Wartość bazowa pojazdu (netto, PLN)
                </div>
                <div className="mt-0.5 text-xs text-[#9EC2BD]">
                  Możesz ręcznie zasymulować rabat dealerski lub inną wersję wyposażenia.
                </div>
              </div>
              {customVehicleNetPln !== selectedModel.suggestedNetPln && (
                <button
                  type="button"
                  onClick={() => setCustomVehicleNetPln(selectedModel.suggestedNetPln)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#225E64] bg-[#072226] px-2.5 py-1 text-[11px] font-medium text-[#34E8B4] hover:border-[#2EE6A6]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Przywróć sugerowaną</span>
                </button>
              )}
            </div>

            <div className="mt-3.5 grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <input
                  type="range"
                  min={90000}
                  max={450000}
                  step={1000}
                  value={customVehicleNetPln}
                  onChange={(e) => {
                    setCustomVehicleNetPln(Number(e.target.value));
                    setActivePresetId(null);
                  }}
                  aria-label="Wartość bazowa pojazdu netto w PLN"
                  className="w-full accent-[#2EE6A6]"
                />
                {/* SVG visual gauge showing suggested segment band */}
                <svg
                  viewBox="0 0 100 10"
                  preserveAspectRatio="none"
                  className="mt-1 h-2.5 w-full overflow-visible rounded-full"
                  aria-hidden="true"
                >
                  <rect x="0" y="3" width="100" height="4" rx="2" fill="#103439" />
                  <rect
                    x={bandStartPct}
                    y="2"
                    width={bandWidthPct}
                    height="6"
                    rx="2"
                    fill="#2EE6A6"
                    fillOpacity="0.4"
                  />
                  <rect
                    x={Math.max(0, currentPricePct - 1.2)}
                    y="0.5"
                    width="2.4"
                    height="9"
                    rx="1"
                    fill="#34E8B4"
                  />
                </svg>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#749E99] tabular-nums">
                  <span>{formatMoneyFromPln(90000, currency)}</span>
                  <span className="text-[#34E8B4]">
                    Widełki segmentu: {formatMoneyFromPln(activeSegment.suggestedMinPln, currency)}{' '}
                    – {formatMoneyFromPln(activeSegment.suggestedMaxPln, currency)}
                  </span>
                  <span>{formatMoneyFromPln(450000, currency)}</span>
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[10px] font-medium text-[#7BA5A0]">
                  Kwota netto (baza PLN)
                </label>
                <input
                  type="number"
                  min={60000}
                  max={650000}
                  step={500}
                  value={customVehicleNetPln}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      setCustomVehicleNetPln(Math.max(60000, Math.min(650000, parsed)));
                      setActivePresetId(null);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-[#1E585E] bg-[#05181C] px-3 py-2 font-mono text-sm font-bold text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                />
                {currency !== 'PLN' && (
                  <div className="mt-0.5 text-right font-mono text-[10.5px] text-[#34E8B4] tabular-nums">
                    ≈ {formatMoneyFromPln(customVehicleNetPln, currency)}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-[#143D42] pt-2.5 text-xs">
              <span className="text-[#8EB6B1]">Ocena dopasowania do segmentu:</span>
              <span
                className={`font-semibold ${
                  budgetFit.tone === 'optimal'
                    ? 'text-[#34E8B4]'
                    : budgetFit.tone === 'below'
                      ? 'text-sky-300'
                      : 'text-amber-300'
                }`}
              >
                {budgetFit.label}
              </span>
            </div>
          </section>

          {/* Special Medical Configuration Checkboxes */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Specjalna konfiguracja medyczna (wliczana w leasing)</span>
                </div>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  Zabudowa i wyposażenie ({selectedUpfitIds.length}/{SPECIAL_UPFIT_OPTIONS.length})
                </h3>
              </div>
              <div className="text-right font-mono text-xs tabular-nums">
                <div className="text-[10px] text-[#7BA5A0]">Suma zabudowy netto</div>
                <div className="font-bold text-[#34E8B4]">
                  {formatMoneyFromPln(upfitNetPln, currency)}
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SPECIAL_UPFIT_OPTIONS.map((opt) => {
                const checked = selectedUpfitIds.includes(opt.id);
                const monthlyDelta = estimateUpfitMonthlyDelta(opt.netPricePln);
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer flex-col justify-between rounded-lg border p-3 transition-colors ${
                      checked
                        ? opt.requiresAdminPermit
                          ? 'border-amber-400/70 bg-amber-500/10'
                          : 'border-[#2EE6A6]/70 bg-[#0A312D]'
                        : 'border-[#164448] bg-[#05181C] hover:border-[#25656C]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUpfit(opt.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ECF9F6]">
                          {opt.requiresAdminPermit && (
                            <Siren className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                          )}
                          <span>{opt.name}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#8EB6B1]">
                          {opt.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-[#143D42] pl-6 pt-2 font-mono text-[10.5px] tabular-nums">
                      <span className="text-[#6F9A95]">{opt.code}</span>
                      <span className={checked ? 'font-bold text-[#34E8B4]' : 'text-[#C6E2DE]'}>
                        {opt.netPricePln === 0
                          ? '0 (w standardzie)'
                          : `+${formatMoneyFromPln(opt.netPricePln, currency)} (+${formatMoneyFromPln(
                              monthlyDelta,
                              currency
                            )}/m)`}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>

            {(showSignalWarning || hasUnmarkedPriority) && (
              <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  <strong>Wymóg prawny ({activeCountry.code}):</strong> Sygnalizacja świetlna i
                  dźwiękowa — w tym <strong>ukryty pakiet nieoznakowany (LED za szybą PRZÓD/TYŁ)</strong>{' '}
                  — przysługuje wyłącznie po uzyskaniu ważnego zezwolenia administracyjnego organu.
                  Oznaczenia informacyjne na szybie przedniej i tylnej nie zastępują decyzji.
                  Nieuprawnione użycie skutkuje natychmiastowym wypowiedzeniem umowy i odwołaniem
                  licencji MMT.
                </span>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Sticky Live Financial Calculator */}
        <aside className="xl:col-span-5">
          <div className="mmt-panel sticky top-20 space-y-4 rounded-xl p-5">
            <div className="flex items-start justify-between gap-2 border-b border-[#164448] pb-3.5">
              <div>
                <div className="font-mono text-[10px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  Symulacja raty DEMO · {selectedModel.brandName}
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[#ECF9F6]">
                  {selectedModel.modelName}
                </div>
              </div>
              {activeQuote.fleetDiscountPct > 0 && (
                <span className="rounded-md border border-[#2EE6A6]/60 bg-[#0A3B32] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#34E8B4]">
                  Rabat −{activeQuote.fleetDiscountPct}%
                </span>
              )}
            </div>

            {/* Hero Monthly Rate */}
            <div className="rounded-xl border border-[#2EE6A6]/45 bg-[#051F22] p-4 font-mono tabular-nums">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-sans text-xs text-[#9EC2BD]">
                  Rata netto / mies. (1 auto)
                </span>
                <span className="text-[11px] text-[#7BA5A0]">{leaseMonths} rat</span>
              </div>
              <div className="mt-1 text-3xl font-bold tracking-tight text-[#34E8B4]">
                {formatMoneyFromPln(activeQuote.totalMonthlyNetPln, currency)}
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8EB6B1]">
                <span>
                  Brutto (VAT 23%):{' '}
                  <strong className="text-[#ECF9F6]">
                    {formatMoneyFromPln(activeQuote.totalMonthlyGrossPln, currency)}
                  </strong>
                </span>
                <span>
                  Suma opłat:{' '}
                  <strong className="text-[#ECF9F6]">
                    {activeQuote.totalCostRatioPct.toFixed(1)}%
                  </strong>
                </span>
              </div>

              {fleetCount > 1 && (
                <div className="mt-3 flex items-center justify-between border-t border-[#154448] pt-2.5 text-xs">
                  <span className="font-sans font-medium text-[#C6E2DE]">
                    Cała flota ({fleetCount} szt.) netto / mies.:
                  </span>
                  <span className="text-sm font-bold text-[#ECF9F6]">
                    {formatMoneyFromPln(activeQuote.fleetMonthlyNetPln, currency)}
                  </span>
                </div>
              )}
            </div>

            {/* Sliders & Financing Controls */}
            <div className="space-y-3 text-xs">
              {/* Term buttons */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[#9EC2BD]">
                  <span>Okres leasingu</span>
                  <strong className="font-mono text-[#ECF9F6]">{leaseMonths} miesięcy</strong>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[24, 36, 48, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setLeaseMonths(m);
                        setActivePresetId(null);
                      }}
                      className={`rounded-lg border py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                        leaseMonths === m
                          ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                          : 'border-[#1A4E54] bg-[#05181C] text-[#A8CBC6] hover:border-[#2EE6A6]/60'
                      }`}
                    >
                      {m} m.
                    </button>
                  ))}
                </div>
              </div>

              {/* Fleet count slider */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[#9EC2BD]">
                  <span>Liczba pojazdów (rabat od 3 szt.)</span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    {fleetCount} szt.
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={fleetCount}
                  onChange={(e) => {
                    setFleetCount(Number(e.target.value));
                    setActivePresetId(null);
                  }}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              {/* Down payment % */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[#9EC2BD]">
                  <span>Opłata wstępna (wkład własny)</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {downPaymentPct}% ({formatMoneyFromPln(activeQuote.downPaymentPln, currency)})
                  </strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => {
                    setDownPaymentPct(Number(e.target.value));
                    setActivePresetId(null);
                  }}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              {/* Buyout % */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[#9EC2BD]">
                  <span>Wartość wykupu końcowego</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {buyoutPct}% ({formatMoneyFromPln(activeQuote.buyoutPln, currency)})
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={35}
                  step={1}
                  value={buyoutPct}
                  onChange={(e) => {
                    setBuyoutPct(Number(e.target.value));
                    setActivePresetId(null);
                  }}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              {/* Indicative annual interest rate */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[#9EC2BD]">
                  <span>Oprocentowanie bazowe DEMO (roczne)</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {annualInterestPct.toFixed(1)}%
                  </strong>
                </div>
                <input
                  type="range"
                  min={3.9}
                  max={9.5}
                  step={0.1}
                  value={annualInterestPct}
                  onChange={(e) => setAnnualInterestPct(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              {/* Toggles: Automatic OEM/Lessor Rebates, Dynamic Subsidies, Insurance, Service */}
              <div className="space-y-1.5 border-t border-[#143D42] pt-2.5 text-[11.5px] text-[#C6E2DE]">
                <div className="flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  <Percent className="h-3 w-3" />
                  <span>Automatyczne rabaty MMT i refundacje ({activeCountry.code})</span>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={applyOemRebate}
                      onChange={(e) => setApplyOemRebate(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>Rabat producenta OEM ({selectedBrand.shortName})</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#34E8B4] tabular-nums">
                    −{selectedBrand.oemMmtDiscountPct.toFixed(1)}%
                  </span>
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={applyLessorRebate}
                      onChange={(e) => setApplyLessorRebate(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>Rabat partnera leasingowego</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#34E8B4] tabular-nums">
                    −{selectedBrand.lessorMmtDiscountPct.toFixed(1)}%
                  </span>
                </label>

                <div className="rounded-lg border border-[#164448] bg-[#041519] px-2.5 py-2">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#9EC2BD]">
                    <span>Symuluj dodatkowy rabat / zmianę ceny</span>
                    <strong className="font-mono text-[#34E8B4] tabular-nums">
                      −{extraPromoDiscountPct}%
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={1}
                    value={extraPromoDiscountPct}
                    onChange={(e) => setExtraPromoDiscountPct(Number(e.target.value))}
                    className="w-full accent-[#2EE6A6]"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={applySubsidy}
                      disabled={activeModelSubsidyPln === 0}
                      onChange={(e) => setApplySubsidy(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>Dotacja EV / PHEV ({activeCountry.code})</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#34E8B4] tabular-nums">
                    {activeModelSubsidyPln > 0
                      ? `−${formatMoneyFromPln(activeModelSubsidyPln, currency)}`
                      : `brak (${selectedModel.drivetrain})`}
                  </span>
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={applyUpfitGrant}
                      disabled={upfitNetPln === 0}
                      onChange={(e) => setApplyUpfitGrant(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>Refundacja zabudowy medycznej</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#34E8B4] tabular-nums">
                    {upfitNetPln > 0
                      ? `−${formatMoneyFromPln(activeQuote.upfitGrantAppliedPln || incentiveProfile.upfitRetrofitGrantPln, currency)}`
                      : 'brak zabudowy'}
                  </span>
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 pt-1">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeInsurance}
                      onChange={(e) => setIncludeInsurance(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>OC / AC / NNW + GAP w racie</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#9EC2BD] tabular-nums">
                    {includeInsurance
                      ? `+${formatMoneyFromPln(activeQuote.insuranceMonthlyNetPln, currency)}/m`
                      : 'wyłączone'}
                  </span>
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeService}
                      onChange={(e) => setIncludeService(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                    />
                    <span>Pakiet serwisowy EV/hybryd + opony</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#9EC2BD] tabular-nums">
                    {includeService
                      ? `+${formatMoneyFromPln(activeQuote.serviceMonthlyNetPln, currency)}/m`
                      : 'wyłączone'}
                  </span>
                </label>
              </div>
            </div>

            {/* MMT PROTECTED COMMISSION & PROFIT SHIELD */}
            <div className="rounded-xl border border-[#2EE6A6]/55 bg-[#062527] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#34E8B4] uppercase">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Ochrona prowizji i zysków MMT</span>
                </span>
                <span className="rounded border border-[#2EE6A6]/45 bg-[#0A3B32] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#34E8B4]">
                  ZABLOKOWANA · 0,00 ZMIANY
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between font-mono text-xs tabular-nums">
                <span className="font-sans text-[#A8CBC6]">
                  Stała prowizja ({activeQuote.mmtCommissionRatePct}% od ceny katalogowej):
                </span>
                <strong className="text-sm text-[#ECF9F6]">
                  {formatMoneyFromPln(activeQuote.mmtProtectedCommissionUnitPln, currency)} / auto
                </strong>
              </div>
              {fleetCount > 1 && (
                <div className="mt-0.5 flex items-baseline justify-between font-mono text-[11px] tabular-nums text-[#8CEFD0]">
                  <span className="font-sans">Łącznie dla floty ({fleetCount} szt.):</span>
                  <strong>
                    {formatMoneyFromPln(activeQuote.mmtProtectedCommissionFleetPln, currency)}
                  </strong>
                </div>
              )}
              <p className="mt-1.5 text-[10.5px] leading-snug text-[#8EB6B1]">
                Rabaty OEM, rabaty leasingodawcy, dotacje i zmiany cen (łącznie{' '}
                <strong className="text-[#ECF9F6]">
                  −
                  {formatMoneyFromPln(
                    activeQuote.totalAutoRebatesPln +
                      activeQuote.subsidyAppliedPln +
                      activeQuote.upfitGrantAppliedPln,
                    currency
                  )}
                </strong>
                /auto) obniżają ratę klienta, ale <strong>nie wpływają na prowizję ani zyski MMT</strong>.
              </p>
            </div>

            {/* Proportional Cost Bar (pure SVG, zero inline styles) */}
            <div className="space-y-1.5 border-t border-[#143D42] pt-3">
              <div className="text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                Struktura spłaty leasingu (1 pojazd)
              </div>
              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="h-2.5 w-full overflow-hidden rounded-full"
                aria-hidden="true"
              >
                <rect x="0" y="0" width={downBarW} height="6" fill="#0EA5E9" />
                <rect x={downBarW} y="0" width={installmentsBarW} height="6" fill="#2EE6A6" />
                <rect
                  x={downBarW + installmentsBarW}
                  y="0"
                  width={buyoutBarW}
                  height="6"
                  fill="#F59E0B"
                />
              </svg>
              <div className="flex flex-wrap justify-between gap-2 font-mono text-[10px] text-[#9EC2BD] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-sky-500" />
                  Wkład {downBarW}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-[#2EE6A6]" />
                  Raty {installmentsBarW}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-amber-500" />
                  Wykup {buyoutBarW}%
                </span>
              </div>
            </div>

            {/* Detailed Cost Ledger */}
            <dl className="space-y-1.5 border-t border-[#143D42] pt-3 text-[11.5px]">
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">Pojazd netto</dt>
                <dd className="font-mono text-[#ECF9F6] tabular-nums">
                  {formatMoneyFromPln(customVehicleNetPln, currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">Zabudowa specjalna ({selectedUpfitIds.length} poz.)</dt>
                <dd className="font-mono text-[#ECF9F6] tabular-nums">
                  +{formatMoneyFromPln(upfitNetPln, currency)}
                </dd>
              </div>
              {activeQuote.totalAutoRebatesPln > 0 && (
                <div className="flex justify-between text-[#34E8B4]">
                  <dt>
                    Rabaty auto (OEM {activeQuote.oemDiscountPct}% + leas.{' '}
                    {activeQuote.lessorDiscountPct}%
                    {activeQuote.fleetDiscountPct > 0
                      ? ` + flota ${activeQuote.fleetDiscountPct}%`
                      : ''}
                    {activeQuote.extraPromoDiscountPct > 0
                      ? ` + dod. ${activeQuote.extraPromoDiscountPct}%`
                      : ''}
                    )
                  </dt>
                  <dd className="font-mono tabular-nums whitespace-nowrap">
                    −{formatMoneyFromPln(activeQuote.totalAutoRebatesPln, currency)}
                  </dd>
                </div>
              )}
              {activeQuote.subsidyAppliedPln > 0 && (
                <div className="flex justify-between text-[#34E8B4]">
                  <dt>Dotacja EV / PHEV ({activeCountry.code})</dt>
                  <dd className="font-mono tabular-nums">
                    −{formatMoneyFromPln(activeQuote.subsidyAppliedPln, currency)}
                  </dd>
                </div>
              )}
              {activeQuote.upfitGrantAppliedPln > 0 && (
                <div className="flex justify-between text-[#34E8B4]">
                  <dt>Refundacja zabudowy medycznej</dt>
                  <dd className="font-mono tabular-nums">
                    −{formatMoneyFromPln(activeQuote.upfitGrantAppliedPln, currency)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[#143D42] pt-1.5 font-semibold">
                <dt className="text-[#ECF9F6]">Kwota finansowana (1 auto)</dt>
                <dd className="font-mono text-[#34E8B4] tabular-nums">
                  {formatMoneyFromPln(activeQuote.financedPrincipalPln, currency)}
                </dd>
              </div>
            </dl>

            {/* Actions */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleCopyDemoOffer()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#225F66] bg-[#062024] px-3 py-2.5 text-xs font-semibold text-[#ECF9F6] transition-colors hover:border-[#2EE6A6]"
              >
                <ClipboardCopy className="h-3.5 w-3.5 text-[#34E8B4]" />
                <span>Kopiuj ofertę DEMO</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  submitSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Złóż wniosek</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Live 6-Brand Side-by-Side Comparison Table */}
      <section className="mmt-panel overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] px-5 py-3.5">
          <div>
            <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
              Porównanie 1:1 przy Twoich parametrach ({leaseMonths} mies. · wkład {downPaymentPct}%
              · wykup {buyoutPct}% · zabudowa +{formatMoneyFromPln(upfitNetPln, currency)})
            </div>
            <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
              Porównywarka wszystkich 6 marek dla segmentu: {activeSegment.shortLabel}
            </h2>
          </div>
          <span className="font-mono text-xs text-[#7BA5A0] tabular-nums">
            Flota: {fleetCount} szt. · {currency}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-[#143D42] bg-[#05181C] text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
              <tr>
                <th className="px-4 py-3">Marka i dopasowany model</th>
                <th className="px-4 py-3 text-right">WLTP</th>
                <th className="px-4 py-3 text-right">Przestrzeń</th>
                <th className="px-4 py-3 text-right">Cena netto (+zabud.)</th>
                <th className="px-4 py-3">Dopasowanie</th>
                <th className="px-4 py-3 text-right">Dotacja EV</th>
                <th className="px-4 py-3 text-right">Rata netto / m.</th>
                <th className="px-4 py-3 text-right">Suma %</th>
                <th className="px-4 py-3 text-right">Akcja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12383D]">
              {brandComparisonRows.map(
                ({
                  brand,
                  model,
                  priceToUse,
                  modelSubsidyPln,
                  quote,
                  fit,
                  isLowestRate,
                  isLongestRange,
                }) => {
                  const isCurrent = model.id === selectedModel.id;
                  return (
                    <tr
                      key={brand.id}
                      className={`transition-colors ${
                        isCurrent ? 'bg-[#0B3530]/75' : 'hover:bg-[#09262B]/65'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1E585E] bg-[#062024] font-mono text-[10px] font-bold text-[#34E8B4]">
                            {brand.monogram}
                          </span>
                          <div>
                            <div className="font-semibold text-[#ECF9F6]">
                              {brand.name} {model.modelName}
                            </div>
                            <div className="flex flex-wrap gap-2 text-[10px] text-[#7BA5A0]">
                              <span>{model.bodyType}</span>
                              {isLowestRate && (
                                <span className="font-semibold text-[#34E8B4]">
                                  · Najniższa rata
                                </span>
                              )}
                              {isLongestRange && (
                                <span className="font-semibold text-sky-300">
                                  · Największy zasięg
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECF9F6]">
                        {model.rangeWltpKm} km
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#C6E2DE]">
                        {model.cargoLiters >= 1000
                          ? `${(model.cargoLiters / 1000).toFixed(1)} m³`
                          : `${model.cargoLiters} L`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECF9F6]">
                        <div>{formatMoneyFromPln(priceToUse, currency)}</div>
                        <div className="text-[10px] text-[#7BA5A0]">
                          z zab.: {formatMoneyFromPln(priceToUse + upfitNetPln, currency)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px]">
                        <span
                          className={
                            fit.tone === 'optimal'
                              ? 'font-medium text-[#34E8B4]'
                              : fit.tone === 'below'
                                ? 'text-sky-300'
                                : 'text-amber-300'
                          }
                        >
                          {fit.tone === 'optimal'
                            ? 'Optymalny'
                            : fit.tone === 'below'
                              ? 'Ekonomiczny'
                              : 'Premium'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#8CEFD0]">
                        {applySubsidy && modelSubsidyPln > 0
                          ? `−${formatMoneyFromPln(modelSubsidyPln, currency)}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-bold tabular-nums text-[#34E8B4]">
                        {formatMoneyFromPln(quote.totalMonthlyNetPln, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#C6E2DE]">
                        {quote.totalCostRatioPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isCurrent ? (
                          <span className="font-mono text-[11px] font-bold text-[#34E8B4]">
                            Aktywny
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectModel(model)}
                            className="rounded-md border border-[#2EE6A6]/60 bg-[#082B28] px-2.5 py-1 text-[11px] font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                          >
                            Wybierz
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Simplified 3-Step Express Lease Application */}
      <section ref={submitSectionRef} className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3.5">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Wniosek bezpośredni · Klient ↔ Leasingodawca (0% MMT)</span>
            </div>
            <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
              Przekaż konfigurację DEMO do partnera leasingowego
            </h2>
            <p className="mt-0.5 text-xs text-[#8EB6B1]">{activeCountry.leasingBehavior}</p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-[10px] text-[#7BA5A0]">Wybrany pakiet ({fleetCount} szt.)</div>
            <div className="text-sm font-bold text-[#34E8B4]">
              {formatMoneyFromPln(activeQuote.fleetMonthlyNetPln, currency)} netto / mies.
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <label htmlFor="lease-tax-id" className="block text-[11px] font-medium text-[#9EC2BD]">
                NIP / REGON / VAT UE
              </label>
              <input
                id="lease-tax-id"
                type="text"
                value={taxId}
                onChange={(e) => {
                  setTaxId(e.target.value);
                  setApiPrechecked(false);
                }}
                placeholder="PL5210000000"
                className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label
                htmlFor="lease-license-id"
                className="block text-[11px] font-medium text-[#9EC2BD]"
              >
                Nr PWZ / NPWZ / KRAZ / koncesji
              </label>
              <input
                id="lease-license-id"
                type="text"
                value={licenseId}
                onChange={(e) => {
                  setLicenseId(e.target.value);
                  setApiPrechecked(false);
                }}
                placeholder="PWZ-987654"
                className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <div className="md:col-span-4">
              <div className="text-[11px] font-medium text-[#9EC2BD]">Wybrany pojazd i segment</div>
              <div className="mt-1 truncate rounded-lg border border-[#143D42] bg-[#041418] px-3 py-2 text-xs text-[#ECF9F6]">
                {selectedModel.brandName} {selectedModel.modelName} × {fleetCount} ·{' '}
                {activeSegment.shortLabel}
              </div>
            </div>
            <div className="flex items-end md:col-span-2">
              <button
                type="button"
                onClick={handleQuickApiCheck}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  apiPrechecked
                    ? 'border-[#2EE6A6] bg-[#0B3530] text-[#34E8B4]'
                    : 'border-[#2EE6A6]/60 bg-[#061E22] text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]'
                }`}
              >
                {apiPrechecked ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>OK (API)</span>
                  </>
                ) : (
                  <span>Sprawdź API</span>
                )}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#164448] bg-[#05181C] p-3.5 text-xs leading-relaxed text-[#C6E2DE]">
            <input
              type="checkbox"
              checked={leaseAcceptedDirectTerms}
              onChange={(e) => setLeaseAcceptedDirectTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
            />
            <span>
              Potwierdzam, że{' '}
              <strong className="text-[#ECF9F6]">MMT nie jest stroną umowy leasingu</strong> i nie
              ponosi odpowiedzialności za warunki leasingowe, finansowe ani gwarancyjne — umowa
              zawierana jest wyłącznie bezpośrednio{' '}
              <strong className="text-[#ECF9F6]">klient ↔ leasingodawca</strong>. Automatyczne
              rabaty producentów/leasingodawców, dotacje i inne zmiany cen{' '}
              <strong className="text-[#34E8B4]">
                nie wpływają na prowizję, profity ani zyski MMT
              </strong>
              .
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-400/35 bg-amber-500/6 p-3.5 text-xs leading-relaxed text-[#D7E9E6]">
            <input
              type="checkbox"
              checked={leaseAcceptedRevocationClause}
              onChange={(e) => setLeaseAcceptedRevocationClause(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
            />
            <span>
              Akceptuję, że{' '}
              <strong className="text-[#ECF9F6]">
                pełną odpowiedzialność globalną ponosi licencjonowany medyk / pielęgniarz / opiekun
              </strong>{' '}
              z odpowiednimi uprawnieniami. Naruszenie zasad MMT skutkuje{' '}
              <strong className="text-[#ECF9F6]">natychmiastowym wypowiedzeniem umów</strong> i
              złożeniem wniosków o{' '}
              <strong className="text-[#ECF9F6]">
                odwołanie licencji na usługi (w tym za porozumieniem stron)
              </strong>{' '}
              bez jakiejkolwiek ingerencji ani skutkowania prawnego MMT do czasu rozstrzygnięcia
              sporu między <strong className="text-[#ECF9F6]">klientem a leasingodawcą</strong>{' '}
              (całkowite wyłączenie odpowiedzialności MMT).
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-5 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Zweryfikuj API i przekieruj wniosek leasingowy</span>
            </button>
            <span className="font-mono text-[11px] text-[#7BA5A0] tabular-nums">
              {selectedModel.brandName} · {leaseMonths} mies. · wkład {downPaymentPct}% · wykup{' '}
              {buyoutPct}% · {activeCountry.countryName}
            </span>
          </div>
        </form>

        {statusFeedback && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
              statusFeedback.type === 'success'
                ? 'border-[#2EE6A6]/50 bg-[#0A352F] text-[#D7FBF0]'
                : 'border-rose-400/50 bg-rose-500/12 text-rose-200'
            }`}
          >
            {statusFeedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34E8B4]" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            )}
            <span>{statusFeedback.text}</span>
          </div>
        )}
        {/* Compliance, Instant Termination & Dispute Neutrality Box */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1A4E54] bg-[#041519] px-4 py-3 text-xs">
          <div className="max-w-2xl text-[#9EC2BD]">
            <strong className="text-[#ECF9F6]">
              Neutralność prawna MMT i procedura odwołania licencji:
            </strong>{' '}
            W razie naruszenia regulaminu lub wniosku o rozwiązanie{' '}
            <em>za porozumieniem stron</em> MMT natychmiast wypowiada dostęp i składa wniosek o
            odwołanie licencji bez ingerencji w spór{' '}
            <strong className="text-[#ECF9F6]">klient ↔ leasingodawca</strong>.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleLeaseEscalation('MUTUAL')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#245C62] bg-[#061D21] px-3 py-1.5 text-[11px] font-semibold text-[#C6E2DE] hover:border-amber-400/70 hover:text-amber-200"
            >
              <Gavel className="h-3.5 w-3.5 text-amber-300" />
              <span>Za porozumieniem stron</span>
            </button>
            <button
              type="button"
              onClick={() => handleLeaseEscalation('IMMEDIATE')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/12 px-3 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Natychmiastowe wypowiedzenie</span>
            </button>
            <button
              type="button"
              onClick={onOpenSanctions}
              className="text-[11px] font-semibold text-[#34E8B4] hover:underline"
            >
              Sankcje →
            </button>
          </div>
        </div>
      </section>

      {/* Referral History Register */}
      <section className="mmt-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[#164448] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#2EE6A6]" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
              Rejestr przekierowanych wniosków leasingowych
            </h2>
          </div>
          <span className="font-mono text-xs text-[#7BA5A0] tabular-nums">
            {referrals.length} wniosków
          </span>
        </div>

        {referrals.length === 0 ? (
          <div className="px-5 py-7 text-center text-xs text-[#7BA5A0]">
            Brak przekierowanych wniosków w bieżącej sesji. Wybierz markę, skonfiguruj zabudowę i
            prześlij uproszczony wniosek powyżej.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-[#143D42] bg-[#05181C] text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Nr ref.</th>
                  <th className="px-4 py-2.5">Tax ID / Licencja</th>
                  <th className="px-4 py-2.5">Pojazd i segment</th>
                  <th className="px-4 py-2.5">Zabudowa medyczna</th>
                  <th className="px-4 py-2.5 text-right">Szac. rata netto</th>
                  <th className="px-4 py-2.5 text-right">Kraj / godz.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12383D]">
                {referrals.map((ref) => (
                  <tr key={ref.id} className="hover:bg-[#09262B]/60">
                    <td className="px-4 py-3 font-mono font-bold text-[#34E8B4] tabular-nums">
                      {ref.id}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <div className="text-[#ECF9F6]">{ref.taxId}</div>
                      <div className="text-[10.5px] text-[#7BA5A0]">{ref.licenseId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#ECF9F6]">{ref.vehicleType}</div>
                      <div className="text-[10.5px] text-[#8EB6B1]">{ref.entitySegment}</div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#C6E2DE]">
                      {[
                        ref.isWhiteMedicalBody ? 'RAL 9003' : null,
                        ref.windshieldMarking ? 'Szyba: MEDYCYNA' : null,
                        ref.codedColdCompartment ? 'Schowki 2–8°C' : null,
                        ref.lightAndSoundSignals ? 'Sygnały LED/dźw.' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Standard'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#34E8B4] tabular-nums">
                      {formatMoneyFromPln(ref.monthlyEstimatePln, currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#7BA5A0] tabular-nums">
                      {ref.countryCode} · {ref.submittedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
};
