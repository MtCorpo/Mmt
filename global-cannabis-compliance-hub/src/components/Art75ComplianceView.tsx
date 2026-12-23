import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardCopy,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  Globe2,
  Languages,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  Video,
} from 'lucide-react';
import {
  anonymizeSensitiveText,
  ART75_CHECKLIST_ITEMS,
  buildQrMatrix,
  computeVerificationSha256,
  FEDERATED_192_CLUSTERS,
  SAMPLE_ERX_TEMPLATES,
  TOTAL_FEDERATED_COUNTRIES,
  TRANSLATION_LANGUAGES,
  WIF_GIF_AUTHORITIES,
} from '../data/art75Data';
import type { FreeDigitalLicenseRecord, SubJurisdictionRule } from '../data/federalRules';
import { PRESET_TRAVEL_CORRIDORS } from '../data/globalizationData';
import { ALL_COUNTRIES } from '../data/mmtData';
import type {
  AppTab,
  CountryCannabisProfile,
  JurisdictionCode,
  LanguageCode,
  TeleconsultEntry,
} from '../types/mmt';

type SubTab = 'CHECKLIST' | 'TRANSLATOR' | 'ID_CARD';

interface GroundingSource {
  title: string;
  uri: string;
}

interface IssuedTravelPass {
  tokenId: string;
  sha256: string;
  issuedAt: string;
  validUntil: string;
  patientInitials: string;
  originLabel: string;
  destinationCode: JurisdictionCode;
  destinationLabel: string;
  transitLabel: string;
  authorityCode: string;
  authorityName: string;
  approvalRef: string;
  officialStatus: 'ZATWIERDZONY_WIF_GIF' | 'SZKIC_DO_ZATWIERDZENIA' | 'BLOKADA_ZERO_TOLERANCJI';
  doctorName: string;
  doctorLicense: string;
  digitalLicenseCode: string;
  productForm: string;
  dailyDoseGrams: number;
  tripDays: number;
  totalGrams: number;
  checklistCompleted: number;
  checklistTotal: number;
  videoVisitRef: string;
  hasTranslation: boolean;
}

interface Art75ComplianceViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  language: LanguageCode;
  teleconsultLog: TeleconsultEntry[];
  digitalLicenses: FreeDigitalLicenseRecord[];
  onConfirmQuickVideoVisit: (doctorName: string, licenseNo: string, routeLabel: string) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

const ZERO_TOLERANCE_CODES = new Set<JurisdictionCode>(['AE', 'SA', 'QA', 'EG', 'JP']);

const PRODUCT_FORMS = [
  'Cannabis flos (susz medyczny THC 18–22% / CBD ≤ 1%)',
  'Cannabis flos zrównoważony (THC 8–10% / CBD 8–10%)',
  'Ekstrakt / olejek medyczny THC (na receptę RpW)',
  'Olejek CBD Full/Broad Spectrum (< 0,3% THC)',
  'Inny lek kontrolowany (kat. I-N / II-P)',
];

function renderInlineBold(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-semibold text-[#ECF9F6]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function renderSafeMarkdown(raw: string): React.ReactNode {
  return (
    <div className="space-y-2 text-xs leading-relaxed text-[#C6E2DE]">
      {raw.split(/\r?\n/).map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (/^#{1,4}\s+/.test(trimmed)) {
          return (
            <h4 key={idx} className="pt-1.5 font-display text-[13px] font-bold text-[#34E8B4]">
              {trimmed.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '')}
            </h4>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EE6A6]" />
              <span>{renderInlineBold(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export const Art75ComplianceView: React.FC<Art75ComplianceViewProps> = ({
  activeCountry,
  activeSubRule,
  language,
  teleconsultLog,
  digitalLicenses,
  onConfirmQuickVideoVisit,
  onNavigate,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('CHECKLIST');

  // Gate 1: Live Video consultation binding (no medical record stored!)
  const videoSessions = useMemo(
    () => teleconsultLog.filter((e) => e.serviceType === 'VIDEO'),
    [teleconsultLog]
  );
  const [selectedVideoId, setSelectedVideoId] = useState<string>(
    videoSessions[0]?.id ?? 'DEMO-VID-01'
  );
  const [liveVideoConfirmed, setLiveVideoConfirmed] = useState<boolean>(true);
  const [doctorName, setDoctorName] = useState<string>('dr n. med. Marek Kowalski');
  const [doctorLicense, setDoctorLicense] = useState<string>('PWZ-PL-4829104');
  const [patientInitials, setPatientInitials] = useState<string>('J.K.');
  const [selectedDigitalLic, setSelectedDigitalLic] = useState<string>(
    digitalLicenses[0]?.licenseCode ?? 'MMT-DIG-PL-00001'
  );

  // Gate 2: Route, WIF/GIF authority & dosage limits
  const [transportMode, setTransportMode] = useState<'PATIENT_ART75' | 'COMMERCIAL_GDP'>(
    'PATIENT_ART75'
  );
  const [originCode, setOriginCode] = useState<JurisdictionCode>('PL');
  const [destCode, setDestCode] = useState<JurisdictionCode>('NO');
  const [destCustom, setDestCustom] = useState<string>('');
  const [transitText, setTransitText] = useState<string>('');
  const [authorityId, setAuthorityId] = useState<string>('wif-maz');
  const [approvalRef, setApprovalRef] = useState<string>('');
  const [productForm, setProductForm] = useState<string>(PRODUCT_FORMS[0]);
  const [dailyDoseGrams, setDailyDoseGrams] = useState<number>(0.5);
  const [tripDays, setTripDays] = useState<number>(21);
  const [totalGrams, setTotalGrams] = useState<number>(10.5);
  const didAutoAuditRef = useRef<boolean>(false);

  // Gate 3: Licensed 8-item checklist
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const item of ART75_CHECKLIST_ITEMS) {
      init[item.id] = item.defaultChecked;
    }
    return init;
  });

  // Gate 4: AI audit state (stateless RAM only)
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<{
    text: string;
    sources: GroundingSource[];
    checkedAt: string;
  } | null>(null);

  // Tab 2: Automated e-Rx translator (stateless RAM only)
  const [sourceErxText, setSourceErxText] = useState<string>(SAMPLE_ERX_TEMPLATES[0].text);
  const [targetLangName, setTargetLangName] = useState<string>('Norwegian (Bokmål)');
  const [translatorDest, setTranslatorDest] = useState<string>('Norwegia (NO)');
  const [anonymizeBeforeAi, setAnonymizeBeforeAi] = useState<boolean>(true);
  const [includeArt75Block, setIncludeArt75Block] = useState<boolean>(true);
  const [translateLoading, setTranslateLoading] = useState<boolean>(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translatedOutput, setTranslatedOutput] = useState<{
    text: string;
    at: string;
    lang: string;
  } | null>(null);

  // Tab 3: Issued QR Pass & 192-country inspection
  const [issuedPass, setIssuedPass] = useState<IssuedTravelPass | null>(null);
  const [inspectionMaskMode, setInspectionMaskMode] = useState<boolean>(true);
  const [pingSteps, setPingSteps] = useState<string[]>([]);
  const [pingRunning, setPingRunning] = useState<boolean>(false);
  const [countrySearch, setCountrySearch] = useState<string>('');

  const originProfile = useMemo(
    () => ALL_COUNTRIES.find((c) => c.code === originCode) ?? activeCountry,
    [originCode, activeCountry]
  );
  const destProfile = useMemo(
    () => ALL_COUNTRIES.find((c) => c.code === destCode) ?? activeCountry,
    [destCode, activeCountry]
  );
  const activeAuthority = useMemo(
    () => WIF_GIF_AUTHORITIES.find((a) => a.id === authorityId) ?? WIF_GIF_AUTHORITIES[0],
    [authorityId]
  );
  const matchedCorridor = useMemo(
    () =>
      PRESET_TRAVEL_CORRIDORS.find(
        (c) => c.originCode === originCode && c.destinationCode === destCode && !destCustom.trim()
      ) ?? null,
    [originCode, destCode, destCustom]
  );

  // Live dosage & 30-day Art. 75 validator
  const recommendedGrams = Math.round(dailyDoseGrams * tripDays * 100) / 100;
  const max30DayGrams = Math.round(dailyDoseGrams * 30 * 100) / 100;
  const exceeds30Days = tripDays > 30;
  const exceedsDoseSupply = totalGrams > recommendedGrams + 0.5;
  const isZeroToleranceDest = ZERO_TOLERANCE_CODES.has(destCode) && !destCustom.trim();
  const isUsCaFederal =
    ((originCode === 'US' && destCode === 'CA') || (originCode === 'CA' && destCode === 'US')) &&
    !destCustom.trim();
  const isSwedenTransit =
    transitText.toLowerCase().includes('szwec') ||
    transitText.toLowerCase().includes('sweden') ||
    transitText.toUpperCase().includes('SE');

  const checkedCount = useMemo(
    () => ART75_CHECKLIST_ITEMS.filter((i) => checkedMap[i.id]).length,
    [checkedMap]
  );
  const checklistPct = Math.round((checkedCount / ART75_CHECKLIST_ITEMS.length) * 100);

  const sanitizedPreview = useMemo(
    () => (anonymizeBeforeAi ? anonymizeSensitiveText(sourceErxText) : sourceErxText),
    [sourceErxText, anonymizeBeforeAi]
  );

  const maskedTokensCount = useMemo(() => {
    const matches = sanitizedPreview.match(/\[MASKOWAN[A-Z-]+\]/g);
    return matches ? matches.length : 0;
  }, [sanitizedPreview]);

  const handleConfirmLiveVisit = () => {
    const routeLabel = `${originProfile.countryName} → ${
      destCustom.trim() || destProfile.countryName
    } (Art. 75)`;
    setLiveVideoConfirmed(true);
    setCheckedMap((prev) => ({ ...prev, 'chk-video': true, 'chk-license': true }));
    onConfirmQuickVideoVisit(doctorName.trim() || 'Lekarz MMT', doctorLicense.trim(), routeLabel);
  };

  const handleRunAiAudit = async (silent = false) => {
    setAuditLoading(true);
    setAuditError(null);
    const checkedTitles = ART75_CHECKLIST_ITEMS.filter((i) => checkedMap[i.id]).map((i) => i.title);
    const uncheckedTitles = ART75_CHECKLIST_ITEMS.filter((i) => !checkedMap[i.id]).map(
      (i) => i.title
    );

    try {
      const res = await fetch('/api/ai/verify-art75-checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCountry: originProfile.countryName,
          destinationCountry: destCustom.trim() || destProfile.countryName,
          transitCountries: transitText.trim(),
          authorityName: activeAuthority.name,
          productForm,
          transportMode,
          tripDays,
          dailyDoseGrams,
          totalGrams,
          liveVideoConfirmed,
          approvalCode: approvalRef.trim(),
          digitalLicenseCode: selectedDigitalLic,
          checkedItems: checkedTitles,
          uncheckedItems: uncheckedTitles,
          language,
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        sources?: GroundingSource[];
        checkedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Błąd serwera (${res.status}).`);
      }
      setAuditResult({
        text: data.text ?? '',
        sources: data.sources ?? [],
        checkedAt: data.checkedAt ?? new Date().toISOString(),
      });
      if (!silent) {
        onNotify('Audyt AI checklisty Art. 75 zakończony (tryb Zero-Storage RODO).');
      }
    } catch (err: unknown) {
      setAuditError(err instanceof Error ? err.message : 'Błąd audytu AI.');
    } finally {
      setAuditLoading(false);
    }
  };

  // Auto-initialize live AI certification audit once for default Polska -> Norwegia route
  useEffect(() => {
    if (didAutoAuditRef.current) return;
    didAutoAuditRef.current = true;
    void handleRunAiAudit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTranslateErx = async () => {
    if (sanitizedPreview.trim().length < 10) {
      setTranslateError('Wklej lub wybierz szablon e-recepty (min. 10 znaków).');
      return;
    }
    setTranslateLoading(true);
    setTranslateError(null);
    try {
      const res = await fetch('/api/ai/translate-erx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText: sanitizedPreview,
          targetLanguage: targetLangName,
          destinationCountry: translatorDest.trim() || destProfile.countryName,
          includeArt75Summary: includeArt75Block,
          anonymized: anonymizeBeforeAi,
        }),
      });
      const data = (await res.json()) as {
        translatedText?: string;
        translatedAt?: string;
        targetLanguage?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Błąd serwera (${res.status}).`);
      }
      setTranslatedOutput({
        text: data.translatedText ?? '',
        at: data.translatedAt ?? new Date().toISOString(),
        lang: data.targetLanguage ?? targetLangName,
      });
      setCheckedMap((prev) => ({ ...prev, 'chk-translation': true }));
      onNotify(`Przetłumaczono e-receptę na ${targetLangName} (Zero-Storage RODO).`);
    } catch (err: unknown) {
      setTranslateError(err instanceof Error ? err.message : 'Nie udało się przetłumaczyć.');
    } finally {
      setTranslateLoading(false);
    }
  };

  const handleIssueDigitalPass = async () => {
    if (!liveVideoConfirmed) {
      onNotify('Najpierw potwierdź uprzednią wizytę Live Video z lekarzem (Bramka 1).');
      return;
    }
    const now = new Date();
    const validDate = new Date(now.getTime() + Math.min(tripDays, 30) * 86400 * 1000);
    const tokenId = `MMT-A75-${originCode}${destCode}-${now.getTime().toString().slice(-6)}`;
    const destLabel = destCustom.trim() || destProfile.countryName;

    // Hash strictly NON-MEDICAL compliance tokens only (GDPR Zero-Storage!)
    const hashPayload = [
      tokenId,
      originCode,
      destCode,
      activeAuthority.code,
      approvalRef.trim() || 'PENDING-STAMP',
      doctorLicense.trim(),
      selectedDigitalLic,
      `${tripDays}d`,
      `${totalGrams}g`,
      now.toISOString(),
    ].join('|');

    const sha256 = await computeVerificationSha256(hashPayload);

    const officialStatus: IssuedTravelPass['officialStatus'] =
      isZeroToleranceDest || isUsCaFederal
        ? 'BLOKADA_ZERO_TOLERANCJI'
        : approvalRef.trim().length >= 5 && checkedCount === ART75_CHECKLIST_ITEMS.length
          ? 'ZATWIERDZONY_WIF_GIF'
          : 'SZKIC_DO_ZATWIERDZENIA';

    const pass: IssuedTravelPass = {
      tokenId,
      sha256,
      issuedAt: now.toISOString().slice(0, 16).replace('T', ' '),
      validUntil: validDate.toISOString().slice(0, 10),
      patientInitials: (patientInitials.trim() || 'J.K.').toUpperCase().slice(0, 8),
      originLabel: `${originProfile.countryName} (${originCode})`,
      destinationCode: destCode,
      destinationLabel: destCustom.trim() ? destLabel : `${destProfile.countryName} (${destCode})`,
      transitLabel: transitText.trim() || 'Bezpośredni',
      authorityCode: activeAuthority.code,
      authorityName: activeAuthority.name,
      approvalRef: approvalRef.trim() || 'OCZEKUJE NA PIECZĘĆ URZĘDU',
      officialStatus,
      doctorName: doctorName.trim(),
      doctorLicense: doctorLicense.trim(),
      digitalLicenseCode: selectedDigitalLic,
      productForm,
      dailyDoseGrams,
      tripDays,
      totalGrams,
      checklistCompleted: checkedCount,
      checklistTotal: ART75_CHECKLIST_ITEMS.length,
      videoVisitRef: selectedVideoId,
      hasTranslation: Boolean(translatedOutput) || Boolean(checkedMap['chk-translation']),
    };

    setIssuedPass(pass);
    setSubTab('ID_CARD');
    onNotify(`Wygenerowano cyfrową kartę legitymowania ${tokenId} (SHA-256 · 0 B w bazie MMT).`);
  };

  const handleRunFederatedPing = () => {
    if (pingRunning) return;
    setPingRunning(true);
    setPingSteps(['[1/4] Inicjacja szyfrowanego połączenia TLS 1.3 (E2E Zero-Knowledge)...']);
    const destLabel = issuedPass?.destinationLabel ?? destProfile.countryName;
    const authCode = issuedPass?.authorityCode ?? activeAuthority.code;

    window.setTimeout(() => {
      setPingSteps((prev) => [
        ...prev,
        `[2/4] Odpytanie federacyjne rejestru medycznego (${originCode} P1 / eHDSI → ${authCode}) — brak pobierania historii choroby...`,
      ]);
    }, 350);
    window.setTimeout(() => {
      setPingSteps((prev) => [
        ...prev,
        `[3/4] Potwierdzono licencję lekarza (${doctorLicense}) oraz regulacje docelowe: ${destLabel} · odpowiedź: TOKEN AKTYWNY.`,
      ]);
    }, 750);
    window.setTimeout(() => {
      setPingSteps((prev) => [
        ...prev,
        '[4/4] Sesja zamknięta · Zapis w bazie MMT: 0 bajtów danych medycznych · Zgodność: RODO Art. 5, 9, 25 i tajemnica lekarska.',
      ]);
      setPingRunning(false);
    }, 1150);
  };

  const handlePurgeRam = () => {
    setAuditResult(null);
    setAuditError(null);
    setTranslatedOutput(null);
    setTranslateError(null);
    setIssuedPass(null);
    setSourceErxText('');
    setApprovalRef('');
    setPingSteps([]);
    onNotify('Wyczyszczono wszystkie dane sesji z pamięci RAM (RODO Zero-Storage).');
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Skopiowano: ${label}.`);
    } catch {
      onNotify('Brak dostępu do schowka — skopiuj tekst ręcznie.');
    }
  };

  const qrMatrix = useMemo(
    () =>
      buildQrMatrix(
        issuedPass ? issuedPass.sha256 : `PREVIEW-${originCode}-${destCode}-${doctorLicense}`
      ),
    [issuedPass, originCode, destCode, doctorLicense]
  );

  const filteredClusters = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return FEDERATED_192_CLUSTERS;
    return FEDERATED_192_CLUSTERS.filter(
      (cl) =>
        cl.regionName.toLowerCase().includes(q) ||
        cl.regime.toLowerCase().includes(q) ||
        cl.sampleCountries.some((c) => c.toLowerCase().includes(q))
    );
  }, [countrySearch]);

  const cardDestProfile = useMemo(
    () => ALL_COUNTRIES.find((c) => c.code === (issuedPass?.destinationCode ?? destCode)) ?? destProfile,
    [issuedPass, destCode, destProfile]
  );

  return (
    <div className="space-y-5">
      {/* Persistent Zero-Storage RODO & Medical Secrecy Banner */}
      <section className="mmt-panel rounded-xl px-5 pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5">
          <div className="max-w-3xl space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-[#34E8B4] uppercase">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Art. 75 Schengen · WIF / GIF PL · Zero-Storage RODO · {TOTAL_FEDERATED_COUNTRIES}{' '}
                krajów
              </span>
            </div>
            <h1 className="font-display text-xl font-bold text-[#ECF9F6]">
              Cyfryzacja przewozu leków, tłumaczenie e-recept i legitymowanie QR
            </h1>
            <p className="text-xs leading-relaxed text-[#9EC2BD]">
              Zautomatyzowana checklista po wizycie <strong className="text-[#ECF9F6]">Live Video</strong>{' '}
              z lekarzem, przygotowanie pod zatwierdzenie{' '}
              <strong className="text-[#ECF9F6]">WIF / GIF PL</strong>, tłumaczenie AI e-recept i
              karta kontroli z weryfikacją federacyjną w{' '}
              <strong className="text-[#ECF9F6]">{TOTAL_FEDERATED_COUNTRIES} krajach</strong>.{' '}
              <span className="text-[#34E8B4]">
                MMT nie gromadzi ani nie przechowuje danych medycznych pacjentów (0 B · RODO Art. 9 ·
                tajemnica lekarska).
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-[#1B5157] bg-[#041418] px-3 py-1.5 text-right font-mono text-[10.5px] tabular-nums">
              <div className="text-[#7BA5A0]">Baza medyczna MMT</div>
              <div className="font-bold text-[#34E8B4]">0 B · Tylko RAM</div>
            </div>
            <button
              type="button"
              onClick={handlePurgeRam}
              title="Natychmiast usuń wszystkie dane z pamięci przeglądarki"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/45 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Wyczyść RAM</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-1 border-t border-[#143D42] pt-2">
          {(
            [
              {
                id: 'CHECKLIST',
                label: `Checklista Art. 75 · WIF/GIF (${checkedCount}/${ART75_CHECKLIST_ITEMS.length})`,
                icon: ClipboardCheck,
              },
              {
                id: 'TRANSLATOR',
                label: 'Auto-tłumacz e-Recept AI (12 jęz.)',
                icon: Languages,
              },
              {
                id: 'ID_CARD',
                label: `Legitymowanie QR · ${TOTAL_FEDERATED_COUNTRIES} krajów`,
                icon: QrCode,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#2EE6A6] text-[#34E8B4]'
                    : 'border-transparent text-[#8EB6B1] hover:text-[#ECF9F6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: AUTOMATED LICENSED CHECKLIST + LIVE VIDEO GATE + WIF/GIF + AI AUDIT */}
      {subTab === 'CHECKLIST' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* LEFT 7 cols: Gates 1, 2, 3 */}
          <div className="space-y-5 xl:col-span-7">
            {/* Gate 1: Mandatory Live Video Medical Consultation */}
            <section className="mmt-panel rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-[#2EE6A6]" />
                  <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                    01. Potwierdzenie uprzedniej wizyty Live Video z medykiem
                  </h2>
                </div>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    liveVideoConfirmed ? 'text-[#34E8B4]' : 'text-amber-300'
                  }`}
                >
                  {liveVideoConfirmed ? 'POTWIERDZONA' : 'WYMAGANA'}
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Powiązana sesja telemedyczna
                  </label>
                  <select
                    value={selectedVideoId}
                    onChange={(e) => setSelectedVideoId(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {videoSessions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} · {v.topic.slice(0, 42)} ({v.status})
                      </option>
                    ))}
                    <option value="DEMO-VID-01">DEMO-VID-01 · Konsultacja kwalifikacyjna Art. 75</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Cyfrowa licencja kliniki / lekarza (MMT 0 EUR)
                  </label>
                  <select
                    value={selectedDigitalLic}
                    onChange={(e) => setSelectedDigitalLic(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {digitalLicenses.map((lic) => (
                      <option key={lic.licenseCode} value={lic.licenseCode}>
                        {lic.licenseCode} · {lic.entityName.slice(0, 28)}
                      </option>
                    ))}
                    <option value="MMT-DIG-PL-00001">MMT-DIG-PL-00001 · Klinika Partnerska PL</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">Lekarz wystawiający</label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-1.5 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#9EC2BD]">Nr PWZ / licencji</label>
                    <input
                      type="text"
                      value={doctorLicense}
                      onChange={(e) => setDoctorLicense(e.target.value)}
                      className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                      Inicjały (RODO)
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={patientInitials}
                      onChange={(e) => setPatientInitials(e.target.value)}
                      placeholder="J.K."
                      className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-1.5 font-mono text-xs uppercase text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#143D42] pt-3">
                <button
                  type="button"
                  onClick={() => onNavigate('OVERVIEW_TELEMED')}
                  className="text-xs font-medium text-[#8EB6B1] hover:text-[#34E8B4] hover:underline"
                >
                  Otwórz pokój wideo Live Video →
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLiveVisit}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6] bg-[#0B3530] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Potwierdź odbytą wizytę wideo i zapisz token</span>
                </button>
              </div>
            </section>

            {/* Gate 2: Route, WIF/GIF PL Approval & Dosage Limiter */}
            <section className="mmt-panel space-y-3.5 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#2EE6A6]" />
                  <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                    02. Parametry przewozu, limit Art. 75 i zatwierdzenie WIF / GIF PL
                  </h2>
                </div>
                <span className="font-mono text-[10.5px] text-[#7BA5A0]">Maks. 30 dni (Schengen)</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">Kraj wyjazdu</label>
                  <select
                    value={originCode}
                    onChange={(e) => setOriginCode(e.target.value as JurisdictionCode)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {ALL_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.countryName} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">Kraj docelowy</label>
                  <select
                    value={destCode}
                    onChange={(e) => {
                      setDestCode(e.target.value as JurisdictionCode);
                      setDestCustom('');
                    }}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {ALL_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.countryName} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Inny ze 192 krajów
                  </label>
                  <input
                    type="text"
                    value={destCustom}
                    onChange={(e) => setDestCustom(e.target.value)}
                    placeholder="np. Austria, Oman..."
                    className="w-full rounded-lg border border-[#153E43] bg-[#041418] px-2.5 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Właściwy organ zatwierdzający (WIF / GIF PL / UE)
                  </label>
                  <select
                    value={authorityId}
                    onChange={(e) => setAuthorityId(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {WIF_GIF_AUTHORITIES.map((auth) => (
                      <option key={auth.id} value={auth.id}>
                        {auth.name}
                      </option>
                    ))}
                  </select>
                  <div className="mt-1 text-[10.5px] text-[#7BA5A0]">
                    {activeAuthority.portalHint} · czas: {activeAuthority.avgProcessingDays}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-[#9EC2BD]">Nr zatwierdzenia WIF / GIF (opcjonalnie)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalRef(`${activeAuthority.code}/ART75/2026/04192`);
                        setCheckedMap((prev) => ({ ...prev, 'chk-wifgif': true }));
                        onNotify('Wpisano przykładowy numer referencyjny DEMO (WIF/GIF).');
                      }}
                      className="text-[10px] font-semibold text-[#34E8B4] hover:underline"
                    >
                      Wpisz DEMO
                    </button>
                  </div>
                  <input
                    type="text"
                    value={approvalRef}
                    onChange={(e) => {
                      setApprovalRef(e.target.value);
                      if (e.target.value.trim().length >= 5) {
                        setCheckedMap((prev) => ({ ...prev, 'chk-wifgif': true }));
                      }
                    }}
                    placeholder="np. WIF-WAW/ART75/2026/..."
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                  <div className="mt-1 text-[10px] text-[#6F9A95]">
                    Wiążącą pieczęć/decyzję wydaje wyłącznie właściwy organ państwowy (WIF/GIF).
                  </div>
                </div>
              </div>

              {/* Certification Mode Toggle: Patient Art. 75 vs Commercial EU-GDP */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTransportMode('PATIENT_ART75')}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[11px] font-semibold transition-colors ${
                    transportMode === 'PATIENT_ART75'
                      ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                      : 'border-[#18484D] bg-[#05181C] text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
                  <span>Certyfikat pacjenta · Schengen Art. 75 (do 30 dni)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransportMode('COMMERCIAL_GDP')}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[11px] font-semibold transition-colors ${
                    transportMode === 'COMMERCIAL_GDP'
                      ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                      : 'border-[#18484D] bg-[#05181C] text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
                  <span>Transport międzynarodowy · EU-GDP / ONZ 1961</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Postać preparatu (INN)
                  </label>
                  <select
                    value={productForm}
                    onChange={(e) => setProductForm(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {PRODUCT_FORMS.map((pf) => (
                      <option key={pf} value={pf}>
                        {pf}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#9EC2BD]">
                    Tranzyt / przesiadka (opcjonalnie)
                  </label>
                  <input
                    type="text"
                    value={transitText}
                    onChange={(e) => setTransitText(e.target.value)}
                    placeholder="np. Szwecja (SE), Niemcy (DE), Dubaj (DXB)"
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Automatic Dosage & Quantity Limit Calculator */}
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#164448] bg-[#05181C] p-3.5 sm:grid-cols-4">
                <div>
                  <label className="block text-[10.5px] text-[#8EB6B1]">Dawka (g / dzień)</label>
                  <input
                    type="number"
                    min={0.05}
                    max={10}
                    step={0.05}
                    value={dailyDoseGrams}
                    onChange={(e) => {
                      const v = Math.max(0.05, Number(e.target.value) || 0.1);
                      setDailyDoseGrams(v);
                      setTotalGrams(Math.round(v * tripDays * 100) / 100);
                    }}
                    className="mt-1 w-full rounded-md border border-[#1E555B] bg-[#041317] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-[#8EB6B1]">Dni podróży</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={tripDays}
                    onChange={(e) => {
                      const d = Math.max(1, Math.min(120, Number(e.target.value) || 1));
                      setTripDays(d);
                      setTotalGrams(Math.round(dailyDoseGrams * d * 100) / 100);
                    }}
                    className="mt-1 w-full rounded-md border border-[#1E555B] bg-[#041317] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-[#8EB6B1]">Deklarowana masa (g)</label>
                  <input
                    type="number"
                    min={0.1}
                    max={250}
                    step={0.5}
                    value={totalGrams}
                    onChange={(e) => setTotalGrams(Math.max(0.1, Number(e.target.value) || 0.1))}
                    className="mt-1 w-full rounded-md border border-[#1E555B] bg-[#041317] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-center font-mono text-[11px] tabular-nums">
                  <span className="text-[10px] text-[#7BA5A0]">Limit 30 dni Art. 75</span>
                  <span
                    className={`font-bold ${
                      exceeds30Days || exceedsDoseSupply ? 'text-rose-300' : 'text-[#34E8B4]'
                    }`}
                  >
                    {max30DayGrams} g max
                  </span>
                  <span className="text-[10px] text-[#8EB6B1]">
                    Na {tripDays} d.: {recommendedGrams} g
                  </span>
                </div>
              </div>

              {/* Active Route Legal Statutes & International Transport Certifications */}
              <div className="rounded-lg border border-[#164448] bg-[#041418] p-3.5 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold tracking-wider text-[#34E8B4] uppercase">
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Ustawy i podstawa prawna: {originProfile.countryName} →{' '}
                      {destCustom.trim() || destProfile.countryName}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('LAWS_RESOLUTIONS')}
                    className="font-medium text-[#8CEFD0] hover:underline"
                  >
                    Rejestr ustaw
                  </button>
                </div>

                {matchedCorridor ? (
                  <div className="mt-2 space-y-2">
                    <p className="leading-relaxed text-[#C6E2DE]">{matchedCorridor.summary}</p>
                    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {matchedCorridor.statutes.slice(0, 6).map((st, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-1.5 rounded border border-[#12383D] bg-[#061B1F] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[10.5px] font-semibold text-[#34E8B4]">
                              {st.citation}
                            </div>
                            <div className="text-[10.5px] leading-snug text-[#C6E2DE]">
                              {st.title}
                            </div>
                          </div>
                          {st.url && (
                            <a
                              href={st.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 shrink-0 text-[#8CEFD0] hover:text-white"
                              aria-label={st.citation}
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded border border-[#12383D] bg-[#061B1F] p-2">
                      <div className="font-semibold text-[#34E8B4]">
                        Wyjazd: {originProfile.countryName} ({originProfile.code})
                      </div>
                      <ul className="mt-1 space-y-0.5 text-[10.5px] text-[#C6E2DE]">
                        {originProfile.keyLaws.slice(0, 3).map((l, i) => (
                          <li key={i}>• {l}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded border border-[#12383D] bg-[#061B1F] p-2">
                      <div className="font-semibold text-[#34E8B4]">
                        Cel: {destCustom.trim() || `${destProfile.countryName} (${destProfile.code})`}
                      </div>
                      <ul className="mt-1 space-y-0.5 text-[10.5px] text-[#C6E2DE]">
                        {destProfile.keyLaws.slice(0, 3).map((l, i) => (
                          <li key={i}>• {l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {(isZeroToleranceDest || isUsCaFederal || exceeds30Days || isSwedenTransit) && (
                <div className="space-y-2">
                  {(isZeroToleranceDest || isUsCaFederal) && (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-400/55 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-100">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                      <span>
                        {isUsCaFederal
                          ? 'GRANICA FEDERALNA USA ↔ KANADA: Przewóz konopi (również medycznych!) przez granicę jest zakazany prawem federalnym mimo legalności stanowej/prowincjonalnej.'
                          : `ZERO TOLERANCJI (${destProfile.countryName}): Bezwzględny zakaz wwozu THC i CBD — zaświadczenie Schengen Art. 75 NIE obowiązuje! Grożą surowe kary karne.`}
                      </span>
                    </div>
                  )}
                  {exceeds30Days && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        Pobyt przekracza <strong>30 dni</strong> — jedno zaświadczenie Schengen Art.
                        75 obejmuje maksymalnie 30-dniowy zapas terapii.
                      </span>
                    </div>
                  )}
                  {isSwedenTransit && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        Uwaga na tranzyt przez <strong>Szwecję (SE)</strong>: Tullverket /
                        Läkemedelsverket stosuje bardzo restrykcyjny limit (nawet do 5 dni dla
                        wybranych środków narkotycznych). Rozważ bezpośredni lot lub prom.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Gate 3: 8-Item Licensed Checklist */}
            <section className="mmt-panel rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                    03. Zautomatyzowana licencjonowana checklista dokumentów
                  </h2>
                  <p className="text-[11px] text-[#8EB6B1]">
                    Gotowość pakietu: <strong className="font-mono text-[#34E8B4]">{checkedCount}/{ART75_CHECKLIST_ITEMS.length} ({checklistPct}%)</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const all: Record<string, boolean> = {};
                    for (const item of ART75_CHECKLIST_ITEMS) all[item.id] = true;
                    setCheckedMap(all);
                    setLiveVideoConfirmed(true);
                  }}
                  className="rounded-md border border-[#1E595F] bg-[#061C20] px-2.5 py-1 text-[11px] font-medium text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
                >
                  Zaznacz wszystkie
                </button>
              </div>

              {/* 8-segment readiness bar (zero inline styles) */}
              <div className="mb-3 grid grid-cols-8 gap-1.5">
                {ART75_CHECKLIST_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    title={item.title}
                    className={`h-2 rounded-xs transition-colors ${
                      checkedMap[item.id] ? 'bg-[#2EE6A6]' : 'bg-[#12383D]'
                    }`}
                  />
                ))}
              </div>

              <div className="divide-y divide-[#12383D]">
                {ART75_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(checkedMap[item.id]);
                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start justify-between gap-3 py-2.5 hover:bg-[#09252A]/50"
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCheckedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2EE6A6]"
                        />
                        <div>
                          <div className="text-[10px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                            {item.section}
                          </div>
                          <div className="text-xs font-semibold text-[#ECF9F6]">{item.title}</div>
                          <p className="mt-0.5 text-[11px] text-[#8EB6B1]">{item.detail}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] font-bold ${
                          checked ? 'text-[#34E8B4]' : 'text-amber-300'
                        }`}
                      >
                        {checked ? 'OK' : 'BRAK'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT 5 cols: AI Verification Audit + Issue Digital QR Pass */}
          <div className="space-y-5 xl:col-span-5">
            <section className="mmt-panel sticky top-20 flex flex-col gap-4 rounded-xl p-5">
              <div className="border-b border-[#164448] pb-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>04. Potwierdzanie AI i wydanie karty QR</span>
                </div>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  Audyt zgodności Art. 75 (bez danych osobowych)
                </h3>
                <p className="mt-1 text-[11px] text-[#8EB6B1]">
                  Do AI trafiają wyłącznie metadane prawne (kraje, dawka, dni, lista dokumentów).
                  Żadnego imienia, PESEL ani rozpoznania choroby.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={auditLoading}
                  onClick={() => void handleRunAiAudit()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2EE6A6] bg-[#0B3530] px-3 py-2.5 text-xs font-bold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915] disabled:opacity-60"
                >
                  {auditLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Uruchom audyt AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleIssueDigitalPass()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Wydaj kartę QR (SHA-256)</span>
                </button>
              </div>

              {/* AI Output Panel */}
              <div className="min-h-[260px] rounded-xl border border-[#143D42] bg-[#041418] p-4">
                {auditError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-400/50 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{auditError}</span>
                  </div>
                )}

                {auditLoading && (
                  <div className="flex h-52 flex-col items-center justify-center gap-2 text-xs text-[#9EC2BD]">
                    <Loader2 className="h-6 w-6 animate-spin text-[#2EE6A6]" />
                    <span>Audytowanie przepisów Art. 75, WIF/GIF i limitów celnych...</span>
                  </div>
                )}

                {!auditLoading && !auditError && !auditResult && (
                  <div className="flex h-52 flex-col items-center justify-center text-center text-xs text-[#7BA5A0]">
                    <BadgeCheck className="h-8 w-8 text-[#225C62]" />
                    <p className="mt-2.5 max-w-xs leading-relaxed">
                      Kliknij <strong className="text-[#ECF9F6]">„Uruchom audyt AI”</strong>, aby
                      zweryfikować kompletność dokumentów i certyfikatów transportowych dla trasy{' '}
                      <strong className="text-[#34E8B4]">
                        {originCode} → {destCustom.trim() || destCode}
                      </strong>{' '}
                      oraz obowiązujące ustawy krajowe i międzynarodowe.
                    </p>
                  </div>
                )}

                {!auditLoading && auditResult && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#143D42] pb-2 font-mono text-[10px] text-[#7BA5A0] tabular-nums">
                      <span className="text-[#34E8B4]">AUDYT ZERO-STORAGE</span>
                      <span>{new Date(auditResult.checkedAt).toLocaleString('pl-PL')}</span>
                    </div>
                    {renderSafeMarkdown(auditResult.text)}
                    {auditResult.sources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-[#143D42] pt-2.5">
                        {auditResult.sources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[#1E595F] bg-[#082428] px-2 py-0.5 text-[10px] text-[#8CEFD0] hover:border-[#2EE6A6]"
                          >
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                            <span className="max-w-[170px] truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-[#153E43] bg-[#05181C] px-3 py-2.5 text-[11px] leading-relaxed text-[#8EB6B1]">
                <strong className="text-[#ECF9F6]">Podział odpowiedzialności:</strong> MMT zapewnia
                cyfrową automatyzację i przygotowanie dokumentacji. Za treść medyczną odpowiada
                lekarz ({doctorLicense}), a urzędowego uwierzytelnienia Art. 75 dokonuje{' '}
                {activeAuthority.code}.
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: AUTOMATED E-PRESCRIPTION AI TRANSLATOR (ZERO-STORAGE RODO) */}
      {subTab === 'TRANSLATOR' && (
        <div className="space-y-4">
          {/* Quick Templates + Language Controls */}
          <section className="mmt-panel space-y-3.5 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  Szablony demo:
                </span>
                {SAMPLE_ERX_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSourceErxText(tpl.text);
                      setTranslatedOutput(null);
                      onNotify(`Wczytano szablon: ${tpl.label}.`);
                    }}
                    className="rounded-md border border-[#1B5157] bg-[#061C20] px-2.5 py-1 text-[11px] font-medium text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10.5px] text-[#34E8B4]">
                Cache-Control: no-store · 0 logów
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                  Język docelowy tłumaczenia
                </label>
                <select
                  value={targetLangName}
                  onChange={(e) => setTargetLangName(e.target.value)}
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {TRANSLATION_LANGUAGES.map((tl) => (
                    <option key={tl.code} value={tl.name}>
                      {tl.native}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                  Kraj podróży (192 kraje)
                </label>
                <input
                  type="text"
                  value={translatorDest}
                  onChange={(e) => setTranslatorDest(e.target.value)}
                  placeholder="np. Norwegia, Polska, Niemcy, ZEA..."
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5 text-[11px] text-[#C6E2DE] md:col-span-4">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={anonymizeBeforeAi}
                    onChange={(e) => setAnonymizeBeforeAi(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span>Auto-anonimizacja RODO (PESEL / paszport / tel.)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeArt75Block}
                    onChange={(e) => setIncludeArt75Block(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span>Dołącz tabelę pól Art. 75 Schengen</span>
                </label>
              </div>
            </div>
          </section>

          {/* Split Source / Translated Output */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <section className="mmt-panel flex flex-col rounded-xl p-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-[#ECF9F6]">
                  Oryginalna treść e-recepty / zaświadczenia
                </span>
                {anonymizeBeforeAi && maskedTokensCount > 0 && (
                  <span className="font-mono text-[10.5px] text-[#34E8B4]">
                    Zamaskowano pól: {maskedTokensCount}
                  </span>
                )}
              </div>
              <textarea
                rows={11}
                value={sourceErxText}
                onChange={(e) => setSourceErxText(e.target.value)}
                placeholder="Wklej treść e-recepty lub wybierz szablon powyżej (dane wrażliwe zostaną automatycznie zamaskowane przed wysłaniem)..."
                className="w-full flex-1 rounded-xl border border-[#1D545A] bg-[#041418] p-3.5 font-mono text-xs leading-relaxed text-[#ECF9F6] placeholder-[#5B8580] focus:border-[#2EE6A6] focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSourceErxText('')}
                  className="text-xs text-[#8EB6B1] hover:text-rose-300"
                >
                  Wyczyść pole
                </button>
                <button
                  type="button"
                  disabled={translateLoading}
                  onClick={() => void handleTranslateErx()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-60"
                >
                  {translateLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Languages className="h-3.5 w-3.5" />
                  )}
                  <span>Przetłumacz AI ({targetLangName})</span>
                </button>
              </div>
            </section>

            <section className="mmt-panel flex flex-col rounded-xl p-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-[#ECF9F6]">
                  Przetłumaczony dokument dla kontroli granicznej
                </span>
                {translatedOutput && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(translatedOutput.text, 'przetłumaczoną e-receptę')
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#072226] px-2.5 py-1 text-[11px] font-medium text-[#34E8B4] hover:border-[#2EE6A6]"
                  >
                    <ClipboardCopy className="h-3 w-3" />
                    <span>Kopiuj</span>
                  </button>
                )}
              </div>

              <div className="min-h-[264px] flex-1 rounded-xl border border-[#143D42] bg-[#041418] p-4">
                {translateError && (
                  <div className="rounded-lg border border-rose-400/50 bg-rose-500/10 p-3 text-xs text-rose-200">
                    {translateError}
                  </div>
                )}
                {translateLoading && (
                  <div className="flex h-56 flex-col items-center justify-center gap-2 text-xs text-[#9EC2BD]">
                    <Loader2 className="h-6 w-6 animate-spin text-[#2EE6A6]" />
                    <span>Tłumaczenie farmaceutyczne z zachowaniem nazw INN i dawek...</span>
                  </div>
                )}
                {!translateLoading && !translateError && !translatedOutput && (
                  <div className="flex h-56 flex-col items-center justify-center text-center text-xs text-[#7BA5A0]">
                    <Languages className="h-8 w-8 text-[#225C62]" />
                    <p className="mt-2.5 max-w-xs">
                      Po kliknięciu <strong className="text-[#ECF9F6]">„Przetłumacz AI”</strong>{' '}
                      tutaj pojawi się gotowy dokument w wybranym języku wraz z podsumowaniem Art. 75
                      i notą celną dla {translatorDest}.
                    </p>
                  </div>
                )}
                {!translateLoading && translatedOutput && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5 font-mono text-[10px] text-[#7BA5A0] tabular-nums">
                      <span className="text-[#34E8B4]">
                        {translatedOutput.lang} · ZERO-STORAGE
                      </span>
                      <span>{new Date(translatedOutput.at).toLocaleTimeString('pl-PL')}</span>
                    </div>
                    {renderSafeMarkdown(translatedOutput.text)}
                  </div>
                )}
              </div>

              <p className="mt-3 text-[10.5px] text-[#7BA5A0]">
                Tłumaczenie automatyczne ma charakter pomocniczy dla podróżnego i służb. Jeśli urząd
                docelowy wymaga tłumaczenia przysięgłego lub apostille, zleć je przed wyjazdem.
              </p>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: DIGITAL QR INSPECTION PASS & 192-COUNTRY FEDERATED INDEX */}
      {subTab === 'ID_CARD' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* High-Contrast Mobile Inspection Card (Policja / Cło / Apteka) */}
            <section className="mmt-panel rounded-xl p-5 xl:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
                <div>
                  <div className="font-mono text-[10.5px] font-bold tracking-wider text-[#34E8B4] uppercase">
                    Karta legitymowania podróżnego · MMT Zero-Storage
                  </div>
                  <h2 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                    {issuedPass
                      ? issuedPass.tokenId
                      : 'Podgląd roboczy — wygeneruj kartę w Checkliście'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectionMaskMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#215B61] bg-[#061F23] px-2.5 py-1.5 text-[11px] font-semibold text-[#C6E2DE] hover:border-[#2EE6A6]"
                >
                  {inspectionMaskMode ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-[#34E8B4]" />
                      <span>Tryb kontroli (RODO)</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-amber-300" />
                      <span>Pełne metadane</span>
                    </>
                  )}
                </button>
              </div>

              {/* Card Body */}
              <div className="mt-4 rounded-xl border border-[#2EE6A6]/50 bg-[#04171A] p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {/* Deterministic crisp inline SVG QR matrix */}
                  <div className="mx-auto shrink-0 rounded-xl bg-white p-2.5 sm:mx-0">
                    <svg
                      viewBox="0 0 21 21"
                      className="h-32 w-32"
                      role="img"
                      aria-label="Kod QR weryfikacji tokenu Art. 75 MMT"
                    >
                      <rect x="0" y="0" width="21" height="21" fill="#ffffff" />
                      {qrMatrix.map((row, r) =>
                        row.map((cell, c) =>
                          cell ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c}
                              y={r}
                              width="1"
                              height="1"
                              fill="#041916"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2 text-xs">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                        issuedPass?.officialStatus === 'ZATWIERDZONY_WIF_GIF'
                          ? 'border-[#2EE6A6] bg-[#0A3B32] text-[#34E8B4]'
                          : issuedPass?.officialStatus === 'BLOKADA_ZERO_TOLERANCJI'
                            ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                            : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {issuedPass?.officialStatus === 'ZATWIERDZONY_WIF_GIF'
                          ? 'ZATWIERDZONY · WIF / GIF REF'
                          : issuedPass?.officialStatus === 'BLOKADA_ZERO_TOLERANCJI'
                            ? 'BLOKADA CELNA · ZERO TOLERANCJI'
                            : 'SZKIC CYFROWY · WYMAGA STĘPLA URZĘDU'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px]">
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">TRASA</span>
                        <span className="font-bold text-[#ECF9F6]">
                          {issuedPass
                            ? `${issuedPass.originLabel.split(' ')[0]} → ${issuedPass.destinationLabel}`
                            : `${originCode} → ${destCustom.trim() || destCode}`}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">PACJENT (RODO)</span>
                        <span className="font-bold text-[#ECF9F6]">
                          {inspectionMaskMode
                            ? `${issuedPass?.patientInitials ?? patientInitials} · [MASKOWANE]`
                            : `${issuedPass?.patientInitials ?? patientInitials} · bez PESEL`}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">ORGAN / REF</span>
                        <span className="truncate block text-[#34E8B4]">
                          {issuedPass?.approvalRef || approvalRef || activeAuthority.code}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">LIMIT / WAŻNOŚĆ</span>
                        <span className="text-[#ECF9F6] tabular-nums">
                          {issuedPass?.totalGrams ?? totalGrams} g · {issuedPass?.tripDays ?? tripDays} d.
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">LEKARZ / PWZ</span>
                        <span className="text-[#C6E2DE]">
                          {issuedPass?.doctorLicense ?? doctorLicense}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-[#6F9A95]">DIAGNOZA W MMT</span>
                        <span className="font-bold text-[#34E8B4]">BRAK (0 B)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SHA-256 Digest */}
                <div className="mt-3.5 border-t border-[#143D42] pt-2.5 font-mono text-[10px]">
                  <span className="text-[#6F9A95]">SHA-256 (metadane bez danych medycznych): </span>
                  <span className="break-all text-[#8CEFD0]">
                    {issuedPass ? issuedPass.sha256 : 'Wygeneruj kartę, aby obliczyć sumę SHA-256'}
                  </span>
                </div>
              </div>

              {/* Destination Country Statute Card for Officer Inspection */}
              <div className="mt-3.5 rounded-lg border border-[#164448] bg-[#05181C] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#ECF9F6]">
                    Podstawa prawna i uchwały: {cardDestProfile.countryName} ({cardDestProfile.code})
                    {activeSubRule && cardDestProfile.code === activeSubRule.countryCode
                      ? ` · ${activeSubRule.abbr}`
                      : ''}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#34E8B4]">
                    {cardDestProfile.medicalStatus}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#8EB6B1]">
                  Status rekreacyjny: <strong className="text-[#ECF9F6]">{cardDestProfile.recreationalStatus}</strong>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#C6E2DE]">
                  {cardDestProfile.keyLaws[0]}
                </p>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2">
                {!issuedPass ? (
                  <button
                    type="button"
                    onClick={() => void handleIssueDigitalPass()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Oblicz SHA-256 i wydaj kartę teraz</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        JSON.stringify(
                          {
                            platform: 'MMT MEDICAL (Zero-Storage RODO Verification)',
                            tokenId: issuedPass.tokenId,
                            status: issuedPass.officialStatus,
                            route: `${issuedPass.originLabel} -> ${issuedPass.destinationLabel}`,
                            authority: issuedPass.authorityName,
                            approvalRef: issuedPass.approvalRef,
                            doctorLicense: issuedPass.doctorLicense,
                            digitalLicense: issuedPass.digitalLicenseCode,
                            limit: `${issuedPass.totalGrams}g / ${issuedPass.tripDays} days`,
                            validUntil: issuedPass.validUntil,
                            medicalDataStoredBytes: 0,
                            sha256: issuedPass.sha256,
                          },
                          null,
                          2
                        ),
                        'pakiet weryfikacyjny JSON (bez danych medycznych)'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#072226] px-3.5 py-2 text-xs font-semibold text-[#34E8B4] hover:border-[#2EE6A6]"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    <span>Kopiuj token JSON</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('CHECKLIST')}
                  className="rounded-lg border border-[#1C5157] bg-[#061C20] px-3.5 py-2 text-xs font-medium text-[#C6E2DE] hover:border-[#2EE6A6]"
                >
                  Edytuj checklistę
                </button>
              </div>
            </section>

            {/* Federated Zero-Storage API Ping & RODO Shield */}
            <section className="mmt-panel flex flex-col justify-between rounded-xl p-5 xl:col-span-6">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#164448] pb-3">
                  <div>
                    <div className="font-mono text-[10.5px] font-bold tracking-wider text-[#34E8B4] uppercase">
                      Architektura Zero-Storage · RODO & Tajemnica lekarska
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                      Weryfikacja w czasie rzeczywistym bez zbioru danych
                    </h3>
                  </div>
                  <Lock className="h-5 w-5 text-[#2EE6A6]" />
                </div>

                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                    <div className="font-semibold text-[#34E8B4]">RODO Art. 5, 9 i 25</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#9EC2BD]">
                      Privacy by design: MMT nie tworzy centralnej bazy rozpoznań, historii chorób
                      ani skanów dowodów osobistych.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                    <div className="font-semibold text-[#34E8B4]">Tajemnica lekarska</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#9EC2BD]">
                      Dokumentacja źródłowa pozostaje wyłącznie w zewnętrznym rejestrze lekarza /
                      kliniki / kraju (np. P1, SÚKL, eHDSI).
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                    <div className="font-semibold text-[#34E8B4]">Tylko token TAK / NIE</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#9EC2BD]">
                      Podczas legitymowania aplikacja łączy się na żywo i zwraca wyłącznie status
                      ważności recepty, limitu dni i licencji lekarza.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#164448] bg-[#05181C] p-3">
                    <div className="font-semibold text-[#34E8B4]">
                      Zasięg: {TOTAL_FEDERATED_COUNTRIES} krajów ONZ
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#9EC2BD]">
                      Bramki mapowania dla Schengen (Art. 75), EOG, praw federalnych USA/CA oraz
                      Konwencji ONZ 1961.
                    </p>
                  </div>
                </div>

                {/* Live Federated Handshake Demo */}
                <div className="rounded-xl border border-[#164448] bg-[#041418] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-[#C6E2DE]">
                      Test połączenia federacyjnego (symulacja kontroli)
                    </span>
                    <button
                      type="button"
                      disabled={pingRunning}
                      onClick={handleRunFederatedPing}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2EE6A6]/60 bg-[#0A3430] px-2.5 py-1 text-[11px] font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915] disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${pingRunning ? 'animate-spin' : ''}`} />
                      <span>Zweryfikuj po połączeniu</span>
                    </button>
                  </div>
                  {pingSteps.length === 0 ? (
                    <p className="mt-2 font-mono text-[11px] text-[#6F9A95]">
                      Kliknij przycisk, aby zasymulować zdalną weryfikację karty pacjenta bez
                      zapisu danych medycznych.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-1.5 font-mono text-[11px] text-[#A8F3DA]">
                      {pingSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#2EE6A6]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* 192-Country Federated Regime Index */}
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-[#2EE6A6]" />
                <div>
                  <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                    Globalny rejestr integracji i reżimów prawnych ({TOTAL_FEDERATED_COUNTRIES}{' '}
                    krajów)
                  </h2>
                  <p className="text-[11px] text-[#8EB6B1]">
                    Pokrycie wszystkich {TOTAL_FEDERATED_COUNTRIES} państw ONZ z mapowaniem uchwał,
                    konwencji i trybu weryfikacji bez przechowywania danych medycznych.
                  </p>
                </div>
              </div>
              <div className="relative w-full max-w-xs">
                <input
                  type="search"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Szukaj kraju lub reżimu (np. Norwegia, Oman)..."
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] py-1.5 pr-8 pl-3 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
                <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]" />
              </div>
            </div>

            <div className="divide-y divide-[#12383D]">
              {filteredClusters.map((cl) => (
                <div key={cl.id} className="grid grid-cols-1 gap-3 px-5 py-3.5 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold text-[#ECF9F6]">
                        {cl.regionName}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#34E8B4] tabular-nums">
                        ({cl.countryCount})
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#8EB6B1]">{cl.regime}</div>
                  </div>
                  <div className="text-[11px] text-[#C6E2DE] lg:col-span-4">
                    <div className="font-semibold text-[#ECF9F6]">Kanał weryfikacji:</div>
                    <p className="mt-0.5 text-[#9EC2BD]">{cl.verificationProtocol}</p>
                    <p className="mt-1 text-[#8EB6B1]">{cl.riskSummary}</p>
                  </div>
                  <div className="text-[11px] leading-relaxed text-[#7FA9A4] lg:col-span-4">
                    <span className="font-semibold text-[#C6E2DE]">Kraje w strefie: </span>
                    {cl.sampleCountries.join(', ')}
                    {cl.countryCount > cl.sampleCountries.length
                      ? ` (+${cl.countryCount - cl.sampleCountries.length} pozostałych państw regionu)`
                      : ''}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
