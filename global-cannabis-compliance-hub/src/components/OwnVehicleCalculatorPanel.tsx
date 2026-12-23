import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  BatteryCharging,
  Calculator,
  Car,
  CheckCircle2,
  ClipboardCopy,
  FileCheck2,
  Gavel,
  Leaf,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
} from 'lucide-react';
import { formatMoneyFromPln } from '../data/globalizationData';
import {
  calculateOwnVehicleEconomics,
  MTC_OPERATED_PLATFORMS,
  type CountryIncentiveProfile,
  type OwnVehicleDrivetrain,
} from '../data/leasingCatalog';
import type { CountryCannabisProfile, CurrencyCode } from '../types/mmt';

interface OwnVehicleRecord {
  id: string;
  taxId: string;
  licenseId: string;
  vehicleLabel: string;
  plate: string;
  drivetrain: OwnVehicleDrivetrain;
  vehicleCount: number;
  platforms: string[];
  verdict: 'APPROVED' | 'CONDITIONAL';
  frontRearGlassMarking: boolean;
  unmarkedPriorityPermit: boolean;
  monthlyNetProfitFleetPln: number;
  protectedFeeFleetPln: number;
  countryCode: string;
  submittedAt: string;
}

interface OwnVehicleCalculatorPanelProps {
  activeCountry: CountryCannabisProfile;
  currency: CurrencyCode;
  incentiveProfile: CountryIncentiveProfile;
  onTriggerSanction: (entityName: string, violationReason: string) => void;
  onOpenSanctions: () => void;
  onNotify: (message: string) => void;
}

const DRIVETRAIN_OPTIONS: Array<{
  id: OwnVehicleDrivetrain;
  label: string;
  co2Default: number;
  energyPer100DefaultPln: number;
  zeroEmission: boolean;
  lowEmission: boolean;
  badge: string;
}> = [
  {
    id: 'BEV',
    label: 'Elektryczny BEV (100% EV)',
    co2Default: 0,
    energyPer100DefaultPln: 21,
    zeroEmission: true,
    lowEmission: true,
    badge: '0 g CO₂',
  },
  {
    id: 'HYDROGEN',
    label: 'Wodorowy FCEV (H₂)',
    co2Default: 0,
    energyPer100DefaultPln: 46,
    zeroEmission: true,
    lowEmission: true,
    badge: '0 g CO₂',
  },
  {
    id: 'PHEV',
    label: 'Hybryda Plug-in (PHEV)',
    co2Default: 38,
    energyPer100DefaultPln: 34,
    zeroEmission: false,
    lowEmission: true,
    badge: '≤ 50 g CO₂',
  },
  {
    id: 'HEV',
    label: 'Hybryda HEV (48V / pełna)',
    co2Default: 108,
    energyPer100DefaultPln: 41,
    zeroEmission: false,
    lowEmission: true,
    badge: '~108 g CO₂',
  },
  {
    id: 'ICE',
    label: 'Spalinowy (Diesel / Benzyna)',
    co2Default: 165,
    energyPer100DefaultPln: 56,
    zeroEmission: false,
    lowEmission: false,
    badge: 'BLOKADA ZE',
  },
];

const RETROFIT_ITEM_COSTS_PLN = {
  frontRearGlass: 980,
  ral9003Wrap: 4900,
  coldbox2to8: 14900,
  safeS1: 3900,
  gpsTemp: 1950,
  telemed5g: 4200,
};

export const OwnVehicleCalculatorPanel: React.FC<OwnVehicleCalculatorPanelProps> = ({
  activeCountry,
  currency,
  incentiveProfile,
  onTriggerSanction,
  onOpenSanctions,
  onNotify,
}) => {
  // Vehicle identity & technical specs
  const [makeModel, setMakeModel] = useState<string>('Volkswagen ID.4 Pro / własny EV');
  const [plate, setPlate] = useState<string>('WE 884EM');
  const [year, setYear] = useState<number>(2023);
  const [mileageKm, setMileageKm] = useState<number>(34000);
  const [drivetrain, setDrivetrain] = useState<OwnVehicleDrivetrain>('BEV');
  const [co2GPerKm, setCo2GPerKm] = useState<number>(0);

  // Standard MMT requirements & equipment already owned by client
  const [hasInspectionAndInsurance, setHasInspectionAndInsurance] = useState<boolean>(true);
  const [isWhiteOrDiscreetBody, setIsWhiteOrDiscreetBody] = useState<boolean>(true);
  const [hasFrontRearGlassBadges, setHasFrontRearGlassBadges] = useState<boolean>(true);
  const [hasColdbox, setHasColdbox] = useState<boolean>(true);
  const [hasSafeS1, setHasSafeS1] = useState<boolean>(false);
  const [hasGpsTempLogger, setHasGpsTempLogger] = useState<boolean>(true);
  const [hasTelemed5g, setHasTelemed5g] = useState<boolean>(false);
  const [unmarkedPriorityRequested, setUnmarkedPriorityRequested] = useState<boolean>(false);
  const [hasAdminPriorityPermit, setHasAdminPriorityPermit] = useState<boolean>(false);

  // Multi-select MMT / Holding MTC operated platforms
  const [selectedPlatformIds, setSelectedPlatformIds] = useState<string[]>([
    'mmt-rx-express',
    'mtc-seniorcare',
  ]);

  // Economics sliders
  const [vehicleCount, setVehicleCount] = useState<number>(2);
  const [jobsPerDayPerCar, setJobsPerDayPerCar] = useState<number>(11);
  const [workDaysPerMonth, setWorkDaysPerMonth] = useState<number>(22);
  const [avgRatePerJobPln, setAvgRatePerJobPln] = useState<number>(77);
  const [platformFeePct, setPlatformFeePct] = useState<number>(11);
  const [dailyKmPerCar, setDailyKmPerCar] = useState<number>(115);
  const [energyCostPer100KmPln, setEnergyCostPer100KmPln] = useState<number>(21);
  const [energyRebatePct, setEnergyRebatePct] = useState<number>(12);
  const [monthlyFixedOpsPerCarPln, setMonthlyFixedOpsPerCarPln] = useState<number>(1450);
  const [applyRetrofitGrant, setApplyRetrofitGrant] = useState<boolean>(true);
  const [retrofitAmortMonths, setRetrofitAmortMonths] = useState<number>(24);

  // Onboarding form state
  const [taxId, setTaxId] = useState<string>('PL5210000000');
  const [licenseId, setLicenseId] = useState<string>('PWZ-741209');
  const [acceptedByovLiability, setAcceptedByovLiability] = useState<boolean>(false);
  const [acceptedTerminationClause, setAcceptedTerminationClause] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [registeredVehicles, setRegisteredVehicles] = useState<OwnVehicleRecord[]>([]);

  const selectedPlatforms = useMemo(
    () => MTC_OPERATED_PLATFORMS.filter((p) => selectedPlatformIds.includes(p.id)),
    [selectedPlatformIds]
  );

  const anyPlatformRequiresZeroEmission = selectedPlatforms.some((p) => p.requiresZeroEmission);
  const anyPlatformRequiresColdbox = selectedPlatforms.some((p) => p.requiresColdbox);

  const handleSelectDrivetrain = (next: OwnVehicleDrivetrain) => {
    setDrivetrain(next);
    const spec = DRIVETRAIN_OPTIONS.find((d) => d.id === next);
    if (spec) {
      setCo2GPerKm(spec.co2Default);
      setEnergyCostPer100KmPln(spec.energyPer100DefaultPln);
    }
  };

  const togglePlatform = (platformId: string) => {
    setSelectedPlatformIds((prev) => {
      const next = prev.includes(platformId)
        ? prev.filter((id) => id !== platformId)
        : [...prev, platformId];
      const finalIds = next.length > 0 ? next : [platformId];
      const activeSpecs = MTC_OPERATED_PLATFORMS.filter((p) => finalIds.includes(p.id));
      const meanRate = Math.round(
        activeSpecs.reduce((s, p) => s + p.avgRatePerJobPln, 0) / activeSpecs.length
      );
      const meanFee =
        Math.round(
          (activeSpecs.reduce((s, p) => s + p.fixedPlatformFeePct, 0) / activeSpecs.length) * 10
        ) / 10;
      setAvgRatePerJobPln(meanRate);
      setPlatformFeePct(meanFee);
      return finalIds;
    });
  };

  // Auto-computed missing retrofit cost to meet MMT/MTC standard
  const missingRetrofitBreakdown = useMemo(() => {
    const items: Array<{ label: string; costPln: number }> = [];
    if (!hasFrontRearGlassBadges) {
      items.push({
        label: 'Oznaczenie medyczne szyba PRZÓD i TYŁ (dyskretne / 3M)',
        costPln: RETROFIT_ITEM_COSTS_PLN.frontRearGlass,
      });
    }
    if (!isWhiteOrDiscreetBody) {
      items.push({
        label: 'Oklejenie biały medyczny RAL 9003',
        costPln: RETROFIT_ITEM_COSTS_PLN.ral9003Wrap,
      });
    }
    if (anyPlatformRequiresColdbox && !hasColdbox) {
      items.push({
        label: 'Kodowany schowek 2–8°C (EU-GDP)',
        costPln: RETROFIT_ITEM_COSTS_PLN.coldbox2to8,
      });
    }
    if (anyPlatformRequiresColdbox && !hasGpsTempLogger) {
      items.push({
        label: 'Telemetria GPS + rejestrator temperatury',
        costPln: RETROFIT_ITEM_COSTS_PLN.gpsTemp,
      });
    }
    if (selectedPlatformIds.includes('mmt-rx-express') && !hasSafeS1) {
      items.push({
        label: 'Sejf farmaceutyczny S1 (opcjonalny dla RpW/THC)',
        costPln: RETROFIT_ITEM_COSTS_PLN.safeS1,
      });
    }
    if (selectedPlatformIds.includes('mtc-telemed-home') && !hasTelemed5g) {
      items.push({
        label: 'Zestaw telemedyczny 5G (tablet + router)',
        costPln: RETROFIT_ITEM_COSTS_PLN.telemed5g,
      });
    }
    return items;
  }, [
    hasFrontRearGlassBadges,
    isWhiteOrDiscreetBody,
    anyPlatformRequiresColdbox,
    hasColdbox,
    hasGpsTempLogger,
    selectedPlatformIds,
    hasSafeS1,
    hasTelemed5g,
  ]);

  const retrofitCostPerCarPln = useMemo(
    () => missingRetrofitBreakdown.reduce((sum, item) => sum + item.costPln, 0),
    [missingRetrofitBreakdown]
  );

  // Qualification Verdict
  const qualification = useMemo(() => {
    const blockers: string[] = [];
    const warnings: string[] = [];

    const isZeroEmission = (drivetrain === 'BEV' || drivetrain === 'HYDROGEN') && co2GPerKm === 0;
    const currentYear = new Date().getFullYear();
    const vehicleAge = Math.max(0, currentYear - year);

    if (drivetrain === 'ICE') {
      blockers.push(
        'Napęd wyłącznie spalinowy (ICE) nie spełnia wymogu bezemisyjności / niskoemisyjności MMT i platform MTC.'
      );
    } else if (anyPlatformRequiresZeroEmission && !isZeroEmission) {
      blockers.push(
        `Wybrana platforma wymaga pojazdu 100% bezemisyjnego (0 g CO₂: BEV lub H₂). Obecny napęd: ${drivetrain} (${co2GPerKm} g/km).`
      );
    }

    if (!hasInspectionAndInsurance) {
      blockers.push('Brak ważnego badania technicznego lub polisy OC/AC/NNW transportu medycznego.');
    }

    if (vehicleAge > 8) {
      blockers.push(`Wiek pojazdu (${vehicleAge} lat) przekracza limit standardu MMT (maks. 8 lat).`);
    } else if (mileageKm > 250000) {
      warnings.push('Przebieg powyżej 250 000 km wymaga dodatkowej inspekcji technicznej baterii HV.');
    }

    if (unmarkedPriorityRequested && !hasAdminPriorityPermit) {
      blockers.push(
        'Pojazd uprzywilejowany nieoznakowany (ukryte LED/dźwięk) wymaga ważnej decyzji administracyjnej organu!'
      );
    }

    if (!hasFrontRearGlassBadges) {
      warnings.push('Brak oznaczeń medycznych na szybie PRZÓD i TYŁ (doliczono koszt doposażenia).');
    }
    if (anyPlatformRequiresColdbox && !hasColdbox) {
      warnings.push('Wymagana zabudowa termiczna 2–8°C (doliczono do amortyzacji doposażenia).');
    }
    if (anyPlatformRequiresColdbox && !hasGpsTempLogger) {
      warnings.push('Wymagany rejestrator temperatury GPS EU-GDP (doliczono do doposażenia).');
    }

    if (blockers.length > 0) {
      return { status: 'BLOCKED' as const, blockers, warnings, isZeroEmission };
    }
    if (warnings.length > 0 || retrofitCostPerCarPln > 0) {
      return { status: 'CONDITIONAL' as const, blockers, warnings, isZeroEmission };
    }
    return { status: 'APPROVED' as const, blockers, warnings, isZeroEmission };
  }, [
    drivetrain,
    co2GPerKm,
    year,
    mileageKm,
    anyPlatformRequiresZeroEmission,
    hasInspectionAndInsurance,
    unmarkedPriorityRequested,
    hasAdminPriorityPermit,
    hasFrontRearGlassBadges,
    anyPlatformRequiresColdbox,
    hasColdbox,
    hasGpsTempLogger,
    retrofitCostPerCarPln,
  ]);

  const effectiveGrantPln =
    applyRetrofitGrant && drivetrain !== 'ICE' ? incentiveProfile.upfitRetrofitGrantPln : 0;

  const econ = useMemo(
    () =>
      calculateOwnVehicleEconomics({
        vehicleCount,
        drivetrain,
        jobsPerDayPerCar,
        workDaysPerMonth,
        avgRatePerJobPln,
        dailyKmPerCar,
        energyCostPer100KmPln,
        monthlyFixedOpsPerCarPln,
        retrofitCostPerCarPln,
        retrofitGrantPerCarPln: effectiveGrantPln,
        retrofitAmortMonths,
        platformFeePct,
        energyRebatePct,
      }),
    [
      vehicleCount,
      drivetrain,
      jobsPerDayPerCar,
      workDaysPerMonth,
      avgRatePerJobPln,
      dailyKmPerCar,
      energyCostPer100KmPln,
      monthlyFixedOpsPerCarPln,
      retrofitCostPerCarPln,
      effectiveGrantPln,
      retrofitAmortMonths,
      platformFeePct,
      energyRebatePct,
    ]
  );

  // Proportional SVG bar fractions (0..100) — zero inline styles
  const grossUnit = Math.max(1, econ.grossMonthlyRevenueUnitPln);
  const feeBarW = Math.min(100, Math.round((econ.protectedPlatformFeeUnitPln / grossUnit) * 100));
  const opsBarW = Math.min(
    100 - feeBarW,
    Math.round(
      ((econ.energyMonthlyUnitPln + monthlyFixedOpsPerCarPln + econ.retrofitMonthlyAmortUnitPln) /
        grossUnit) *
        100
    )
  );
  const profitBarW = Math.max(0, 100 - feeBarW - opsBarW);

  const handleCopySummary = async () => {
    const text = [
      `MMT / HOLDING MTC — Kalkulacja własnego pojazdu (BYOV)`,
      `Kraj / waluta: ${activeCountry.countryName} (${activeCountry.code}) · ${currency}`,
      `Pojazd: ${makeModel} (${year}, ${plate}, ${drivetrain}, ${co2GPerKm} g CO₂/km) × ${vehicleCount} szt.`,
      `Status kwalifikacji: ${
        qualification.status === 'APPROVED'
          ? 'ZATWIERDZONY — BEZEMISYJNY'
          : qualification.status === 'CONDITIONAL'
            ? 'WARUNKOWY — WYMAGA DOPOSAŻENIA'
            : 'BLOKADA — NIESPEŁNIA WYMOGÓW'
      }`,
      `Platformy: ${selectedPlatforms.map((p) => p.name).join(', ')}`,
      `Przychód brutto floty / mies.: ${formatMoneyFromPln(econ.grossMonthlyRevenueFleetPln, currency)}`,
      `Chroniona stała prowizja MMT/MTC (${platformFeePct.toFixed(1)}%): ${formatMoneyFromPln(econ.protectedPlatformFeeFleetPln, currency)} / mies. (0% wpływu rabatów/dotacji)`,
      `Szacowany zysk netto floty / mies.: ${formatMoneyFromPln(econ.netMonthlyProfitFleetPln, currency)} (rocznie: ${formatMoneyFromPln(econ.netYearlyProfitFleetPln, currency)})`,
      `Doposażenie netto (1 auto): ${formatMoneyFromPln(econ.retrofitNetCostUnitPln, currency)} (zwrot: ${econ.retrofitPaybackMonths} mies.)`,
      `Redukcja CO₂ floty: ${econ.co2SavedKgPerMonthFleet} kg/mies. (${((econ.co2SavedKgPerMonthFleet * 12) / 1000).toFixed(1)} t/rok vs diesel)`,
      `Odpowiedzialność: wyłączna po stronie licencjonowanego medyka/pielęgniarza/opiekuna; MMT/MTC nie ponosi odpowiedzialności za pojazd ani spory finansowe.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify('Skopiowano kalkulację własnego pojazdu (BYOV · MMT / MTC) do schowka.');
    } catch {
      onNotify('Brak dostępu do schowka — skopiuj dane bezpośrednio z ekranu.');
    }
  };

  const handleRegisterOwnVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (qualification.status === 'BLOCKED') {
      setFeedback({
        type: 'error',
        text: `Nie można zgłosić pojazdu — wykryto blokadę zgodności: ${qualification.blockers[0]}`,
      });
      return;
    }
    if (!taxId.trim() || !licenseId.trim() || !makeModel.trim() || !plate.trim()) {
      setFeedback({
        type: 'error',
        text: 'Uzupełnij NIP/Tax ID, numer licencji zawodowej, model oraz numer rejestracyjny pojazdu.',
      });
      return;
    }
    if (!acceptedByovLiability || !acceptedTerminationClause) {
      setFeedback({
        type: 'error',
        text: 'Zaakceptuj oba oświadczenia: wyłączną odpowiedzialność operatora (ochrona prowizji MMT/MTC) oraz klauzulę natychmiastowego wypowiedzenia i odwołania licencji.',
      });
      return;
    }

    const id = `BYOV-${Date.now().toString().slice(-5)}`;
    const record: OwnVehicleRecord = {
      id,
      taxId: taxId.trim().toUpperCase(),
      licenseId: licenseId.trim().toUpperCase(),
      vehicleLabel: `${makeModel.trim()} (${year})`,
      plate: plate.trim().toUpperCase(),
      drivetrain,
      vehicleCount,
      platforms: selectedPlatforms.map((p) => p.name),
      verdict: qualification.status === 'APPROVED' ? 'APPROVED' : 'CONDITIONAL',
      frontRearGlassMarking: hasFrontRearGlassBadges,
      unmarkedPriorityPermit: unmarkedPriorityRequested && hasAdminPriorityPermit,
      monthlyNetProfitFleetPln: econ.netMonthlyProfitFleetPln,
      protectedFeeFleetPln: econ.protectedPlatformFeeFleetPln,
      countryCode: activeCountry.code,
      submittedAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };

    setRegisteredVehicles((prev) => [record, ...prev]);
    setFeedback({
      type: 'success',
      text: `Zgłoszono własny pojazd ${id} (${record.vehicleLabel} · ${record.plate} × ${record.vehicleCount} szt.) do platform: ${record.platforms.join(', ')}. Status: ${
        record.verdict === 'APPROVED' ? 'ZATWIERDZONY — BEZEMISYJNY' : 'WARUNKOWY (wymaga doposażenia przed startem)'
      }.`,
    });
    onNotify(`Zarejestrowano własny pojazd ${id} w MMT / Holding MTC.`);
  };

  const handleQuickRevocation = (mode: 'IMMEDIATE' | 'MUTUAL') => {
    const label = `${taxId.trim().toUpperCase() || 'OPERATOR-BYOV'} (${plate.trim().toUpperCase() || 'POJAZD'})`;
    const reason =
      mode === 'MUTUAL'
        ? 'Wniosek o rozwiązanie umowy i odwołanie licencji na usługi własnym pojazdem za porozumieniem stron — bez ingerencji i skutkowania prawnego MMT/MTC w sporach finansowych.'
        : 'Natychmiastowe wypowiedzenie umowy BYOV i wniosek o odwołanie licencji wskutek naruszenia zasad MMT/MTC (bezemisyjność, oznaczenie szyb przód/tył lub nieuprawniona sygnalizacja).';
    onTriggerSanction(label, reason);
    setFeedback({
      type: 'error',
      text: `Uruchomiono procedurę w module Sankcje dla ${label}: ${reason}`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Intro Banner */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#34E8B4] uppercase">
              <Leaf className="h-4 w-4" aria-hidden="true" />
              <span>Własny pojazd (BYOV) · Ekosystem MMT &amp; Holding MTC (MicroTechCorp)</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#ECF9F6] sm:text-xl">
              Kalkulator wprowadzenia własnego pojazdu spełniającego standardy i bezemisyjność
            </h2>
            <p className="text-xs leading-relaxed text-[#9EC2BD]">
              Sprawdź zgodność swojego pojazdu (w tym{' '}
              <strong className="text-[#ECF9F6]">100% BEV / H₂ · 0 g CO₂</strong>, PHEV lub HEV) z
              wymogami <strong className="text-[#ECF9F6]">MMT</strong> oraz platform obsługiwanych
              przez <strong className="text-[#ECF9F6]">MTC</strong>, policz koszt ewentualnego
              doposażenia (z refundacją {activeCountry.code}) i miesięczny zysk netto operatora.
              Zewnętrzne rabaty na energię i dotacje{' '}
              <strong className="text-[#34E8B4]">
                nie zmieniają stałej prowizji platform MMT/MTC
              </strong>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleSelectDrivetrain('BEV');
              setMakeModel('Volvo EX30 Extended Range (własny)');
              setYear(2024);
              setMileageKm(18500);
              setHasInspectionAndInsurance(true);
              setIsWhiteOrDiscreetBody(true);
              setHasFrontRearGlassBadges(true);
              setHasColdbox(true);
              setHasGpsTempLogger(true);
              setSelectedPlatformIds(['mmt-rx-express', 'mtc-seniorcare', 'mtc-pharmalink']);
              setAvgRatePerJobPln(99);
              setPlatformFeePct(10.3);
              onNotify('Załadowano wzorcowy profil bezemisyjnego pojazdu własnego BEV.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-2 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Wzorzec 0 g CO₂ (DEMO)</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT (7 cols): Compliance, Platforms & Economics Controls */}
        <div className="space-y-5 xl:col-span-7">
          {/* Step A: Vehicle Specs & Zero-Emission Gate */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
              <div>
                <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  Krok 01 · Dane pojazdu i test bezemisyjności
                </div>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  Napęd, emisja CO₂ i parametry techniczne
                </h3>
              </div>
              <span
                className={`rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                  drivetrain === 'ICE'
                    ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                    : qualification.isZeroEmission
                      ? 'border-[#2EE6A6]/60 bg-[#0A3B32] text-[#34E8B4]'
                      : 'border-amber-400/50 bg-amber-500/12 text-amber-200'
                }`}
              >
                {drivetrain === 'ICE'
                  ? 'ICE · ODRZUCONY'
                  : qualification.isZeroEmission
                    ? 'ZERO EMISJI · 0 g CO₂'
                    : `${drivetrain} · ${co2GPerKm} g CO₂/km`}
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {DRIVETRAIN_OPTIONS.map((opt) => {
                const active = drivetrain === opt.id;
                const isIce = opt.id === 'ICE';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectDrivetrain(opt.id)}
                    className={`flex flex-col justify-between rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? isIce
                          ? 'border-rose-400 bg-rose-500/15 text-rose-100'
                          : 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                        : 'border-[#17464B] bg-[#061B1F] text-[#9EC2BD] hover:border-[#2EE6A6]/50'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold text-[#34E8B4]">
                      {isIce ? (
                        <span className="text-rose-300">{opt.badge}</span>
                      ) : (
                        opt.badge
                      )}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold leading-snug text-[#ECF9F6]">
                      {opt.id}
                    </span>
                    <span className="mt-0.5 text-[9.5px] leading-tight text-[#8EB6B1]">
                      {opt.zeroEmission ? 'Strefy SCT / ZE' : opt.lowEmission ? 'Hybryda' : 'Zablokowany'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-medium text-[#9EC2BD]">
                  Marka i model własnego pojazdu
                </label>
                <input
                  type="text"
                  value={makeModel}
                  onChange={(e) => setMakeModel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-[#9EC2BD]">
                  Nr rejestracyjny
                </label>
                <input
                  type="text"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] uppercase focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#9EC2BD]">Rocznik</label>
                <input
                  type="number"
                  min={2012}
                  max={2027}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value) || 2023)}
                  className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#9EC2BD]">CO₂ (g/km)</label>
                <input
                  type="number"
                  min={0}
                  max={350}
                  value={co2GPerKm}
                  disabled={drivetrain === 'BEV' || drivetrain === 'HYDROGEN'}
                  onChange={(e) => setCo2GPerKm(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 font-mono text-xs text-[#ECF9F6] tabular-nums disabled:opacity-60 focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-xs text-[#9EC2BD]">
                <span>Przebieg pojazdu (limit standardowy 250 000 km)</span>
                <strong className="font-mono text-[#ECF9F6] tabular-nums">
                  {mileageKm.toLocaleString('pl-PL')} km
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={320000}
                step={2500}
                value={mileageKm}
                onChange={(e) => setMileageKm(Number(e.target.value))}
                className="w-full accent-[#2EE6A6]"
              />
            </div>
          </section>

          {/* Step B: Standard Equipment & Markings */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="border-b border-[#164448] pb-3">
              <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                Krok 02 · Standardowe wymogi MMT i wyposażenie posiadane
              </div>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                Zaznacz elementy już zamontowane (brakujące wycenimy automatycznie)
              </h3>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasInspectionAndInsurance}
                  onChange={(e) => setHasInspectionAndInsurance(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">Badanie techniczne + OC/AC/NNW</strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Ważny przegląd i polisa z rozszerzeniem usług medyczno-kurierskich.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasFrontRearGlassBadges}
                  onChange={(e) => setHasFrontRearGlassBadges(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">
                    Oznaczenie medyczne na szybie PRZÓD i TYŁ
                  </strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Informacja o uprzywilejowaniu medycznym i przewozie leków (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.frontRearGlass, currency)} jeśli brak).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={isWhiteOrDiscreetBody}
                  onChange={(e) => setIsWhiteOrDiscreetBody(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">
                    Lakier biały RAL 9003 lub wersja dyskretna
                  </strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Jednolity stan wizualny bez reklam zewnętrznych (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.ral9003Wrap, currency)} oklejenie).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasColdbox}
                  onChange={(e) => setHasColdbox(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">Kodowany schowek 2–8°C (EU-GDP)</strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Wymagany do transportu leków receptowych i suszu THC (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.coldbox2to8, currency)}).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasGpsTempLogger}
                  onChange={(e) => setHasGpsTempLogger(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">Rejestrator GPS + alert temp.</strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Raportowanie łańcucha zimna do API MMT/MTC (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.gpsTemp, currency)}).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasSafeS1}
                  onChange={(e) => setHasSafeS1(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">Sejf farmaceutyczny klasy S1</strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Kotwiony sejf dla leków kontrolowanych / RpW (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.safeS1, currency)}).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#17464B] bg-[#05181C] p-3">
                <input
                  type="checkbox"
                  checked={hasTelemed5g}
                  onChange={(e) => setHasTelemed5g(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                />
                <span>
                  <strong className="block text-[#ECF9F6]">Zestaw telemedyczny 5G CE/MDR</strong>
                  <span className="text-[11px] text-[#8EB6B1]">
                    Tablet Live Video + router do wizyt domowych MTC (+
                    {formatMoneyFromPln(RETROFIT_ITEM_COSTS_PLN.telemed5g, currency)}).
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-400/40 bg-amber-500/8 p-3">
                <input
                  type="checkbox"
                  checked={unmarkedPriorityRequested}
                  onChange={(e) => setUnmarkedPriorityRequested(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-amber-400"
                />
                <span>
                  <strong className="flex items-center gap-1 text-amber-100">
                    <Siren className="h-3.5 w-3.5 text-amber-300" />
                    <span>Nieoznakowany uprzywilejowany*</span>
                  </strong>
                  <span className="text-[11px] text-amber-200/80">
                    Ukryte LED przód/tył + modulator (WYŁĄCZNIE z decyzją organu).
                  </span>
                </span>
              </label>
            </div>

            {unmarkedPriorityRequested && (
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-400/60 bg-amber-500/12 p-3 text-xs text-amber-100">
                <input
                  type="checkbox"
                  checked={hasAdminPriorityPermit}
                  onChange={(e) => setHasAdminPriorityPermit(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-amber-400"
                />
                <span>
                  Posiadam <strong>aktualne zezwolenie administracyjne ({activeCountry.code})</strong>{' '}
                  na używanie pojazdu uprzywilejowanego nieoznakowanego i ponoszę pełną
                  odpowiedzialność prawną i karną za jego użycie.
                </span>
              </label>
            )}
          </section>

          {/* Step C: MMT & MTC Platform Multi-Select */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="border-b border-[#164448] pb-3">
              <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                Krok 03 · Platformy obsługiwane przez MMT i Holding MTC
              </div>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                Wybierz kanały zleceń dla własnego pojazdu ({selectedPlatforms.length}/
                {MTC_OPERATED_PLATFORMS.length})
              </h3>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {MTC_OPERATED_PLATFORMS.map((pl) => {
                const checked = selectedPlatformIds.includes(pl.id);
                return (
                  <label
                    key={pl.id}
                    className={`flex cursor-pointer flex-col justify-between rounded-lg border p-3.5 transition-colors ${
                      checked
                        ? 'border-[#2EE6A6] bg-[#0B3530]'
                        : 'border-[#17464B] bg-[#05181C] hover:border-[#2EE6A6]/50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePlatform(pl.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                      />
                      <div>
                        <div className="text-[10px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                          {pl.operator}
                        </div>
                        <div className="text-xs font-bold text-[#ECF9F6]">{pl.name}</div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#8EB6B1]">
                          {pl.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#143D42] pl-6 pt-2 font-mono text-[10.5px] tabular-nums">
                      <span className="text-[#C6E2DE]">
                        Śr. {formatMoneyFromPln(pl.avgRatePerJobPln, currency)} / zlec.
                      </span>
                      <span className="text-[#34E8B4]">
                        Prowizja stała: {pl.fixedPlatformFeePct}%
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2 pl-6 text-[10px] text-[#7BA5A0]">
                      {pl.requiresZeroEmission && (
                        <span className="font-semibold text-[#34E8B4]">· Wymaga 0 g CO₂</span>
                      )}
                      {pl.requiresColdbox && <span>· Wymaga 2–8°C</span>}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step D: Economics Sliders */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="border-b border-[#164448] pb-3">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                <Calculator className="h-3.5 w-3.5" />
                <span>Krok 04 · Parametry operacyjne i koszty własne</span>
              </div>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                Dopasuj intensywność pracy floty i rabaty energetyczne
              </h3>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Liczba własnych pojazdów</span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    {vehicleCount} szt.
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={vehicleCount}
                  onChange={(e) => setVehicleCount(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Zlecenia / dzień (1 auto)</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {jobsPerDayPerCar} zlec.
                  </strong>
                </div>
                <input
                  type="range"
                  min={2}
                  max={32}
                  value={jobsPerDayPerCar}
                  onChange={(e) => setJobsPerDayPerCar(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Dni robocze / miesiąc</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {workDaysPerMonth} dni
                  </strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={30}
                  value={workDaysPerMonth}
                  onChange={(e) => setWorkDaysPerMonth(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Średnia stawka / zlecenie</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {formatMoneyFromPln(avgRatePerJobPln, currency)}
                  </strong>
                </div>
                <input
                  type="range"
                  min={25}
                  max={260}
                  step={1}
                  value={avgRatePerJobPln}
                  onChange={(e) => setAvgRatePerJobPln(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Przebieg dzienny (1 auto)</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {dailyKmPerCar} km
                  </strong>
                </div>
                <input
                  type="range"
                  min={20}
                  max={350}
                  step={5}
                  value={dailyKmPerCar}
                  onChange={(e) => setDailyKmPerCar(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Koszt energii / 100 km</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {formatMoneyFromPln(energyCostPer100KmPln, currency)}
                  </strong>
                </div>
                <input
                  type="range"
                  min={8}
                  max={85}
                  step={1}
                  value={energyCostPer100KmPln}
                  onChange={(e) => setEnergyCostPer100KmPln(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Zewn. rabat ładowania / kart (%)</span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    −{energyRebatePct}%
                  </strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  step={1}
                  value={energyRebatePct}
                  onChange={(e) => setEnergyRebatePct(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
                <div className="mt-0.5 text-[10px] text-[#7BA5A0]">
                  Test: rabat obniża Twój koszt energii, ale <strong>0% wpływa na prowizję MMT/MTC</strong>.
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[#9EC2BD]">
                  <span>Koszty stałe / auto / mies. (OC, serwis)</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {formatMoneyFromPln(monthlyFixedOpsPerCarPln, currency)}
                  </strong>
                </div>
                <input
                  type="range"
                  min={400}
                  max={4500}
                  step={50}
                  value={monthlyFixedOpsPerCarPln}
                  onChange={(e) => setMonthlyFixedOpsPerCarPln(Number(e.target.value))}
                  className="w-full accent-[#2EE6A6]"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#143D42] pt-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-[#C6E2DE]">
                <input
                  type="checkbox"
                  checked={applyRetrofitGrant}
                  disabled={drivetrain === 'ICE' || retrofitCostPerCarPln === 0}
                  onChange={(e) => setApplyRetrofitGrant(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                />
                <span>
                  Uwzględnij refundację doposażenia ({activeCountry.code}: do{' '}
                  {formatMoneyFromPln(incentiveProfile.upfitRetrofitGrantPln, currency)})
                </span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[#8EB6B1]">Amortyzacja doposażenia:</span>
                {[12, 24, 36].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRetrofitAmortMonths(m)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold ${
                      retrofitAmortMonths === m
                        ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                        : 'border-[#1A4E54] bg-[#05181C] text-[#9EC2BD]'
                    }`}
                  >
                    {m} m.
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT (5 cols): Sticky Verdict & Economics Summary */}
        <aside className="xl:col-span-5">
          <div className="mmt-panel sticky top-20 space-y-4 rounded-xl p-5">
            {/* Verdict Header */}
            <div
              className={`rounded-xl border p-4 ${
                qualification.status === 'APPROVED'
                  ? 'border-[#2EE6A6]/60 bg-[#0A352F]'
                  : qualification.status === 'CONDITIONAL'
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-rose-400/60 bg-rose-500/12'
              }`}
            >
              <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-wider uppercase">
                {qualification.status === 'APPROVED' && (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#34E8B4]" />
                    <span className="text-[#34E8B4]">ZATWIERDZONY — BEZEMISYJNY</span>
                  </>
                )}
                {qualification.status === 'CONDITIONAL' && (
                  <>
                    <AlertTriangle className="h-4 w-4 text-amber-300" />
                    <span className="text-amber-200">WARUNKOWY — WYMAGA DOPOSAŻENIA</span>
                  </>
                )}
                {qualification.status === 'BLOCKED' && (
                  <>
                    <Ban className="h-4 w-4 text-rose-300" />
                    <span className="text-rose-200">BLOKADA — NIESPEŁNIA BEZEMISYJNOŚCI</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-sm font-bold text-[#ECF9F6]">
                {makeModel} · {plate.toUpperCase()}
              </div>
              {qualification.blockers.length > 0 && (
                <ul className="mt-2 space-y-1 text-[11px] text-rose-200">
                  {qualification.blockers.map((b) => (
                    <li key={b}>• {b}</li>
                  ))}
                </ul>
              )}
              {qualification.warnings.length > 0 && (
                <ul className="mt-2 space-y-1 text-[11px] text-amber-100/90">
                  {qualification.warnings.map((w) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Hero Net Operator Profit */}
            <div className="rounded-xl border border-[#2EE6A6]/45 bg-[#051F22] p-4 font-mono tabular-nums">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-sans text-xs text-[#9EC2BD]">
                  Zysk netto operatora / mies. ({vehicleCount} szt.)
                </span>
                <span className="text-[11px] text-[#34E8B4]">Marża {econ.marginPct.toFixed(1)}%</span>
              </div>
              <div
                className={`mt-1 text-3xl font-bold tracking-tight ${
                  econ.netMonthlyProfitFleetPln >= 0 ? 'text-[#34E8B4]' : 'text-rose-300'
                }`}
              >
                {formatMoneyFromPln(econ.netMonthlyProfitFleetPln, currency)}
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8EB6B1]">
                <span>
                  1 auto / mies.:{' '}
                  <strong className="text-[#ECF9F6]">
                    {formatMoneyFromPln(econ.netMonthlyProfitUnitPln, currency)}
                  </strong>
                </span>
                <span>
                  Rocznie flota:{' '}
                  <strong className="text-[#ECF9F6]">
                    {formatMoneyFromPln(econ.netYearlyProfitFleetPln, currency)}
                  </strong>
                </span>
              </div>
            </div>

            {/* MMT / MTC Protected Platform Fee Shield */}
            <div className="rounded-xl border border-[#2EE6A6]/50 bg-[#062426] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#34E8B4] uppercase">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Ochrona prowizji MMT / MTC</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-[#ECF9F6]">
                  0,00 zmiany przy rabatach
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between font-mono text-xs tabular-nums">
                <span className="font-sans text-[#9EC2BD]">
                  Stała prowizja ({platformFeePct.toFixed(1)}% obrotu):
                </span>
                <strong className="text-sm text-[#34E8B4]">
                  {formatMoneyFromPln(econ.protectedPlatformFeeFleetPln, currency)} / m.
                </strong>
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#8EB6B1]">
                Rabat ładowania (−{energyRebatePct}% ={' '}
                {formatMoneyFromPln(econ.energySavingsFromRebatePln * vehicleCount, currency)}/m.)
                ani refundacja doposażenia nie obniżają prowizji ani zysków platform MMT/MTC.
              </p>
            </div>

            {/* Proportional SVG Bar */}
            <div className="space-y-1.5 border-t border-[#143D42] pt-3">
              <div className="text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                Podział przychodu (1 pojazd · {econ.monthlyJobsPerCar} zlec. / mies.)
              </div>
              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="h-2.5 w-full overflow-hidden rounded-full"
                aria-hidden="true"
              >
                <rect x="0" y="0" width={feeBarW} height="6" fill="#0EA5E9" />
                <rect x={feeBarW} y="0" width={opsBarW} height="6" fill="#F59E0B" />
                <rect x={feeBarW + opsBarW} y="0" width={profitBarW} height="6" fill="#2EE6A6" />
              </svg>
              <div className="flex flex-wrap justify-between gap-2 font-mono text-[10px] text-[#9EC2BD] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-sky-500" />
                  Prowizja {feeBarW}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-amber-500" />
                  Koszty {opsBarW}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-[#2EE6A6]" />
                  Zysk {profitBarW}%
                </span>
              </div>
            </div>

            {/* Ledger */}
            <dl className="space-y-1.5 border-t border-[#143D42] pt-3 text-[11.5px]">
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">Przychód brutto (1 auto / mies.)</dt>
                <dd className="font-mono text-[#ECF9F6] tabular-nums">
                  {formatMoneyFromPln(econ.grossMonthlyRevenueUnitPln, currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">Energia ({econ.monthlyKmPerCar} km)</dt>
                <dd className="font-mono text-[#C6E2DE] tabular-nums">
                  −{formatMoneyFromPln(econ.energyMonthlyUnitPln, currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">Koszty stałe (OC/AC, serwis)</dt>
                <dd className="font-mono text-[#C6E2DE] tabular-nums">
                  −{formatMoneyFromPln(monthlyFixedOpsPerCarPln, currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8EB6B1]">
                  Doposażenie netto (zwrot: {econ.retrofitPaybackMonths} mies.)
                </dt>
                <dd className="font-mono text-[#C6E2DE] tabular-nums">
                  {econ.retrofitNetCostUnitPln > 0
                    ? `${formatMoneyFromPln(econ.retrofitNetCostUnitPln, currency)} (−${formatMoneyFromPln(
                        econ.retrofitMonthlyAmortUnitPln,
                        currency
                      )}/m.)`
                    : '0 (gotowy)'}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#143D42] pt-1.5 text-[#34E8B4]">
                <dt className="inline-flex items-center gap-1">
                  <BatteryCharging className="h-3.5 w-3.5" />
                  <span>Oszczędność CO₂ floty (vs diesel)</span>
                </dt>
                <dd className="font-mono font-bold tabular-nums">
                  {econ.co2SavedKgPerMonthFleet} kg/m. (
                  {((econ.co2SavedKgPerMonthFleet * 12) / 1000).toFixed(1)} t/rok)
                </dd>
              </div>
            </dl>

            {missingRetrofitBreakdown.length > 0 && (
              <div className="rounded-lg border border-[#164448] bg-[#05171B] p-3 text-[11px]">
                <div className="font-mono text-[10px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  Wyliczone braki doposażenia (1 auto):
                </div>
                <ul className="mt-1.5 space-y-1 text-[#C6E2DE]">
                  {missingRetrofitBreakdown.map((item) => (
                    <li key={item.label} className="flex justify-between gap-2">
                      <span className="truncate">{item.label}</span>
                      <span className="font-mono text-[#34E8B4] tabular-nums whitespace-nowrap">
                        +{formatMoneyFromPln(item.costPln, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#225F66] bg-[#062024] px-3 py-2.5 text-xs font-semibold text-[#ECF9F6] transition-colors hover:border-[#2EE6A6]"
            >
              <ClipboardCopy className="h-3.5 w-3.5 text-[#34E8B4]" />
              <span>Kopiuj kalkulację BYOV (MMT / MTC)</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Onboarding Registration Form */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3.5">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-wider text-[#34E8B4] uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zgłoszenie własnego pojazdu · MMT &amp; Platformy Holding MTC</span>
            </div>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
              Wprowadź pojazd do aktywnej floty licencjonowanej ({activeCountry.countryName})
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#7BA5A0]">
            <Car className="h-3.5 w-3.5 text-[#34E8B4]" />
            <span>
              {vehicleCount} szt. · {drivetrain}
            </span>
          </span>
        </div>

        <form onSubmit={handleRegisterOwnVehicle} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <label className="block text-[11px] font-medium text-[#9EC2BD]">
                NIP / REGON / Tax ID podmiotu
              </label>
              <input
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-medium text-[#9EC2BD]">
                Nr licencji (PWZ / NPWZ / KRAZ / koncesji)
              </label>
              <input
                type="text"
                value={licenseId}
                onChange={(e) => setLicenseId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <div className="md:col-span-4">
              <div className="text-[11px] font-medium text-[#9EC2BD]">Aktywne platformy</div>
              <div className="mt-1 truncate rounded-lg border border-[#143D42] bg-[#041418] px-3 py-2 text-xs text-[#ECF9F6]">
                {selectedPlatforms.map((p) => p.name).join(' · ')}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#164448] bg-[#05181C] p-3 text-xs leading-relaxed text-[#C6E2DE]">
            <input
              type="checkbox"
              checked={acceptedByovLiability}
              onChange={(e) => setAcceptedByovLiability(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
            />
            <span>
              Potwierdzam, że ponoszę{' '}
              <strong className="text-[#ECF9F6]">
                pełną odpowiedzialność globalną (medyczną, licencyjną, techniczną i ubezpieczeniową)
              </strong>{' '}
              jako licencjonowany medyk / pielęgniarz / opiekun / przewoźnik. Wszelkie rabaty,
              refundacje i dotacje nie wpływają na stałą prowizję ani zyski{' '}
              <strong className="text-[#ECF9F6]">MMT i platform Holding MTC</strong>.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-400/35 bg-amber-500/6 p-3 text-xs leading-relaxed text-[#D7E9E6]">
            <input
              type="checkbox"
              checked={acceptedTerminationClause}
              onChange={(e) => setAcceptedTerminationClause(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
            />
            <span>
              Akceptuję, że <strong className="text-[#ECF9F6]">naruszenie zasad MMT/MTC</strong>{' '}
              skutkuje <strong className="text-[#ECF9F6]">natychmiastowym wypowiedzeniem umów</strong>{' '}
              oraz złożeniem wniosku o{' '}
              <strong className="text-[#ECF9F6]">
                odwołanie licencji na usługi (w tym za porozumieniem stron)
              </strong>{' '}
              bez jakiejkolwiek ingerencji ani skutkowania prawnego MMT/MTC w rozstrzyganiu sporów z
              finansującym / leasingodawcą / ubezpieczycielem (całkowite wyłączenie
              odpowiedzialności MMT/MTC).
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={qualification.status === 'BLOCKED'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-5 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Zarejestruj własny pojazd w MMT / MTC</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickRevocation('MUTUAL')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#245C62] bg-[#061D21] px-3 py-2 text-[11px] font-semibold text-[#C6E2DE] hover:border-amber-400/70 hover:text-amber-200"
              >
                <Gavel className="h-3.5 w-3.5 text-amber-300" />
                <span>Odwołaj licencję (za porozumieniem stron)</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickRevocation('IMMEDIATE')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/12 px-3 py-2 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Zgłoś naruszenie (Sankcje)</span>
              </button>
              <button
                type="button"
                onClick={onOpenSanctions}
                className="text-[11px] font-semibold text-[#34E8B4] hover:underline"
              >
                Rejestr sankcji →
              </button>
            </div>
          </div>
        </form>

        {feedback && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
              feedback.type === 'success'
                ? 'border-[#2EE6A6]/50 bg-[#0A352F] text-[#D7FBF0]'
                : 'border-rose-400/50 bg-rose-500/12 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34E8B4]" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* Registered BYOV Table */}
      <section className="mmt-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[#164448] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#2EE6A6]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
              Rejestr wprowadzonych własnych pojazdów (BYOV · MMT / MTC)
            </h3>
          </div>
          <span className="font-mono text-xs text-[#7BA5A0] tabular-nums">
            {registeredVehicles.length} pojazdów
          </span>
        </div>

        {registeredVehicles.length === 0 ? (
          <div className="px-5 py-6 text-center text-xs text-[#7BA5A0]">
            Brak zgłoszonych pojazdów własnych w tej sesji. Zweryfikuj napęd bezemisyjny, wybierz
            platformy MTC i kliknij „Zarejestruj własny pojazd”.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-[#143D42] bg-[#05181C] text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Nr ref.</th>
                  <th className="px-4 py-2.5">Podmiot / Licencja</th>
                  <th className="px-4 py-2.5">Pojazd / Napęd</th>
                  <th className="px-4 py-2.5">Status / Szyby</th>
                  <th className="px-4 py-2.5 text-right">Zysk netto floty</th>
                  <th className="px-4 py-2.5 text-right">Prowizja MMT/MTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12383D]">
                {registeredVehicles.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#09262B]/60">
                    <td className="px-4 py-3 font-mono font-bold text-[#34E8B4] tabular-nums">
                      {rec.id}
                      <div className="text-[10px] font-normal text-[#7BA5A0]">
                        {rec.countryCode} · {rec.submittedAt}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <div className="text-[#ECF9F6]">{rec.taxId}</div>
                      <div className="text-[10.5px] text-[#7BA5A0]">{rec.licenseId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#ECF9F6]">
                        {rec.vehicleLabel} × {rec.vehicleCount}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#8EB6B1]">
                        {rec.plate} · {rec.drivetrain}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px]">
                      <span
                        className={
                          rec.verdict === 'APPROVED'
                            ? 'font-semibold text-[#34E8B4]'
                            : 'font-semibold text-amber-300'
                        }
                      >
                        {rec.verdict === 'APPROVED' ? 'Zatwierdzony' : 'Warunkowy'}
                      </span>
                      <div className="text-[10px] text-[#8EB6B1]">
                        {rec.frontRearGlassMarking ? 'Szyba PRZÓD/TYŁ OK' : 'Do oklejenia'}
                        {rec.unmarkedPriorityPermit ? ' · Uprzywilejowany*' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#34E8B4] tabular-nums">
                      {formatMoneyFromPln(rec.monthlyNetProfitFleetPln, currency)}/m.
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#ECF9F6] tabular-nums">
                      {formatMoneyFromPln(rec.protectedFeeFleetPln, currency)}/m.
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
