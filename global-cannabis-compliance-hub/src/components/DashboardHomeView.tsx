import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Car,
  ChevronRight,
  FileKey2,
  FileText,
  Globe2,
  Info,
  Maximize2,
  Mic,
  MicOff,
  MonitorUp,
  Phone,
  PhoneOff,
  Plane,
  Scale,
  ShieldCheck,
  Store,
  Truck,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import {
  ASSET_DOCTOR_VIDEO,
  getInitialCouriersForCountry,
  PRODUCT_CLINICAL_INFO,
} from '../data/extendedData';
import type { SubJurisdictionRule } from '../data/federalRules';
import { formatMoneyFromPln } from '../data/globalizationData';
import { ALL_COUNTRIES, MARKETPLACE_CATALOG } from '../data/mmtData';
import type {
  AppTab,
  CountryCannabisProfile,
  CurrencyCode,
  JurisdictionCode,
  LiveCourier,
  MarketplaceItem,
} from '../types/mmt';
import { LiveMapWidget } from './LiveMapWidget';

interface DashboardHomeViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  currency: CurrencyCode;
  userAge: number;
  hasValidPrescription: boolean;
  seniorDiscountPercent: number;
  ordersCount: number;
  digitalLicensesCount: number;
  activeShareGrantsCount: number;
  quotaExceeded: boolean;
  onSelectCountry: (code: JurisdictionCode, subId?: string) => void;
  onNavigate: (tab: AppTab) => void;
  onCreateOrder: (item: MarketplaceItem, pharmacyName?: string) => void;
  onAssignCourier: (courier: LiveCourier) => void;
  onNotify: (msg: string) => void;
}

const FEATURED_HUBS: Array<{
  id: string;
  code: JurisdictionCode;
  subId?: string;
  label: string;
  tag: string;
}> = [
  { id: 'NL', code: 'NL', label: 'Amsterdam', tag: 'NL · Coffeeshop' },
  { id: 'DE', code: 'DE', label: 'Berlin', tag: 'DE · KCanG' },
  { id: 'PL', code: 'PL', label: 'Warszawa', tag: 'PL · Medyczna' },
  { id: 'CZ', code: 'CZ', label: 'Praga', tag: 'CZ · Medyczna' },
  { id: 'NO', code: 'NO', label: 'Oslo', tag: 'NO · Schengen' },
  { id: 'AE', code: 'AE', label: 'Dubaj', tag: 'AE · Zero Tol.' },
  { id: 'US-CA', code: 'US', subId: 'US-CA', label: 'Los Angeles', tag: 'US-CA' },
  { id: 'CA-ON', code: 'CA', subId: 'CA-ON', label: 'Toronto', tag: 'CA-ON' },
];

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const DashboardHomeView: React.FC<DashboardHomeViewProps> = ({
  activeCountry,
  activeSubRule,
  currency,
  userAge,
  hasValidPrescription,
  seniorDiscountPercent,
  ordersCount,
  digitalLicensesCount,
  activeShareGrantsCount,
  quotaExceeded,
  onSelectCountry,
  onNavigate,
  onCreateOrder,
  onAssignCourier,
  onNotify,
}) => {
  const [callActive, setCallActive] = useState<boolean>(true);
  const [micOn, setMicOn] = useState<boolean>(true);
  const [camOn, setCamOn] = useState<boolean>(false);
  const [callSeconds, setCallSeconds] = useState<number>(252); // 04:12 active session
  const [infoModalItem, setInfoModalItem] = useState<MarketplaceItem | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const couriers = useMemo(
    () => getInitialCouriersForCountry(activeCountry.code),
    [activeCountry.code]
  );

  // Total statutes indexed across all 17 countries
  const totalLawsIndexed = useMemo(
    () => ALL_COUNTRIES.reduce((sum, c) => sum + c.keyLaws.length, 0) + 10,
    []
  );

  useEffect(() => {
    if (!callActive) return;
    const timer = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleToggleCam = async () => {
    if (camOn) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
        localStreamRef.current = null;
      }
      setCamOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify('Kamera niedostępna w tej przeglądarce — aktywny podgląd audio-wideo lekarza.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      localStreamRef.current = stream;
      setCamOn(true);
      window.setTimeout(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }, 60);
      onNotify('Włączono podgląd kamery pacjenta (PiP).');
    } catch {
      onNotify('Brak uprawnień do kamery — sesja z dr. Kowalskim trwa w trybie odbioru wideo.');
    }
  };

  const handleToggleCall = () => {
    if (callActive) {
      setCallActive(false);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
        localStreamRef.current = null;
      }
      setCamOn(false);
      onNotify('Zakończono podgląd teleporady. Możesz wznowić połączenie w dowolnej chwili.');
    } else {
      setCallActive(true);
      setCallSeconds(0);
      onNotify('Połączono z dr. Markiem Kowalskim (teleporada szyfrowana RODO).');
    }
  };

  const featuredProducts = MARKETPLACE_CATALOG.slice(0, 4);

  const checkItemEligibility = (item: MarketplaceItem) => {
    const restricted = activeCountry.shippingRestrictedProducts.includes(item.category);
    const minAgeReq =
      activeSubRule && (item.category === 'THC_FLOWER' || item.category === 'EDIBLE')
        ? Math.max(item.minAge, activeSubRule.minAgeRec)
        : item.minAge;
    const tooYoung = userAge < minAgeReq;
    const missingRx = item.requiresPrescription && !hasValidPrescription;
    return {
      canOrder: !restricted && !tooYoung && !missingRx,
      restricted,
      tooYoung,
      missingRx,
      minAgeReq,
    };
  };

  const activeHubId = activeSubRule?.id ?? activeCountry.code;
  const countryLabel = activeSubRule
    ? `${activeCountry.countryName} · ${activeSubRule.abbr}`
    : activeCountry.countryName;

  return (
    <div className="space-y-5">
      {/* Slim Quick-Hub Status Bar (echoes mockup top utility row) */}
      <div className="mmt-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-display text-[11px] font-bold tracking-wider text-[#ECF9F6] uppercase">
            Lokalizacje aptek
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#34E8B4]">
            <span className="h-2 w-2 rounded-full bg-[#2EE6A6]" />
            {countryLabel} · {activeCountry.medicalStatus}
          </span>
          {activeSubRule && (
            <span className="hidden text-[11px] text-[#7BA5A0] md:inline">
              · {activeSubRule.federalRule}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FEATURED_HUBS.map((h) => {
            const isActive = activeHubId === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectCountry(h.code, h.subId)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[#2EE6A6] bg-[#2EE6A6]/18 text-[#34E8B4]'
                    : 'border-[#18484D] bg-[#061A1E] text-[#8EB6B1] hover:border-[#2EE6A6]/50 hover:text-[#ECF9F6]'
                }`}
              >
                {h.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Split Command Grid (matches attached graphic 1:1) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN: Tall Live Pharmacy & Courier Map */}
        <div className="xl:col-span-6">
          <LiveMapWidget
            countryCode={activeCountry.code}
            subJurisdictionId={activeSubRule?.id}
            countryName={countryLabel}
            quotaExceeded={quotaExceeded}
            compactHero={true}
            onAssignCourier={onAssignCourier}
            onSelectPharmacy={(pt) => {
              onNotify(`Wybrano punkt: ${pt.name} (${pt.distanceKm} km).`);
              onNavigate('MARKETPLACE_LOGISTICS');
            }}
            onOpenFullMap={() => onNavigate('COURIERS_MAP')}
            onNotify={onNotify}
          />
        </div>

        {/* RIGHT COLUMN: Live Video Call (Top) + Medical Marketplace Strip (Bottom) */}
        <div className="flex flex-col gap-5 xl:col-span-6">
          {/* TOP RIGHT: Live Telehealth Video Consultation Card */}
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#061C20]">
              <img
                src={ASSET_DOCTOR_VIDEO}
                alt="Dr Marek Kowalski — teleporada medyczna na żywo"
                className={`h-full w-full object-cover object-top transition-all duration-300 ${
                  callActive ? 'opacity-100' : 'scale-105 opacity-30 blur-xs grayscale'
                }`}
              />

              {/* Subtle bottom gradient for crisp control contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#041215]/90 via-[#041215]/35 to-transparent"
              />

              {/* Top-left Live Call Label (matching reference emerald pill) */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-md border border-[#34E8B4]/50 bg-[#0A3B32]/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#ECF9F6] backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    callActive ? 'bg-[#34E8B4]' : 'bg-rose-400'
                  }`}
                />
                <span>
                  {callActive ? 'TELEPORADA NA ŻYWO · DR KOWALSKI' : 'POŁĄCZENIE WSTRZYMANE'}
                </span>
                {callActive && (
                  <span className="ml-1 font-mono text-[10px] text-[#B8F7E3] tabular-nums">
                    {formatDuration(callSeconds)}
                  </span>
                )}
              </div>

              {/* Optional local patient webcam PiP */}
              {camOn && callActive && (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute top-3.5 right-3.5 h-20 w-28 rounded-lg border border-[#2EE6A6]/70 bg-black object-cover shadow-lg"
                />
              )}

              {/* Call paused overlay */}
              {!callActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                  <div className="text-sm font-semibold text-[#ECF9F6]">
                    Dr Marek Kowalski · Gabinet Telemedycyny MMT
                  </div>
                  <p className="text-xs text-[#A4C7C2]">
                    Kliknij zieloną słuchawkę, aby wznowić wideokonsultację lub przejdź do pełnego
                    modułu Teleporad.
                  </p>
                </div>
              )}

              {/* Bottom Center Circular Controls (Camera, Mic, End/Start Call, Share e-Rx) */}
              <div className="absolute inset-x-0 bottom-3.5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleCam}
                  aria-label={camOn ? 'Wyłącz kamerę' : 'Włącz kamerę'}
                  title={camOn ? 'Wyłącz kamerę' : 'Włącz kamerę'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                    camOn
                      ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                      : 'border-white/25 bg-[#082226]/85 text-white hover:border-[#2EE6A6]'
                  }`}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMicOn((v) => !v);
                    onNotify(micOn ? 'Wyciszono mikrofon.' : 'Włączono mikrofon.');
                  }}
                  aria-label={micOn ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
                  title={micOn ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                    micOn
                      ? 'border-white/25 bg-[#082226]/85 text-white hover:border-[#2EE6A6]'
                      : 'border-amber-400/60 bg-amber-500/30 text-amber-100'
                  }`}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleToggleCall}
                  aria-label={callActive ? 'Zakończ połączenie' : 'Rozpocznij połączenie'}
                  title={callActive ? 'Zakończ połączenie' : 'Połącz ponownie'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-colors ${
                    callActive
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6]'
                  }`}
                >
                  {callActive ? <PhoneOff className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNotify('Otwieram moduł weryfikacji e-recept i karty pacjenta.');
                    onNavigate('E_PRESCRIPTION');
                  }}
                  aria-label="Udostępnij e-receptę"
                  title="Udostępnij e-receptę i kartę pacjenta"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#082226]/85 text-white backdrop-blur-sm transition-colors hover:border-[#2EE6A6]"
                >
                  <MonitorUp className="h-4 w-4" />
                </button>
              </div>

              {/* Bottom-Right Expand to Full Teleporady Module */}
              <button
                type="button"
                onClick={() => onNavigate('OVERVIEW_TELEMED')}
                title="Otwórz pełny pokój teleporad"
                aria-label="Otwórz pełny pokój teleporad"
                className="absolute right-3.5 bottom-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#2EE6A6]/45 bg-[#072226]/85 text-[#34E8B4] backdrop-blur-sm transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* BOTTOM RIGHT: Medical Marketplace 4-Card Row (white photo frames + mint buttons) */}
          <section className="mmt-panel flex flex-1 flex-col rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xs font-bold tracking-wider text-[#ECF9F6] uppercase">
                  Medyczny Marketplace
                </h2>
                <span className="text-[11px] text-[#6F9A95] tabular-nums">
                  · {ordersCount > 0 ? `${ordersCount} w zleceniach` : `${activeCountry.code}`}
                </span>
                {seniorDiscountPercent > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#34E8B4] tabular-nums">
                    · −{seniorDiscountPercent}% senior
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('MARKETPLACE_LOGISTICS')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#34E8B4] hover:underline"
              >
                <span>Wszystkie</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
              {featuredProducts.map((item) => {
                const eligibility = checkItemEligibility(item);
                const finalPrice =
                  seniorDiscountPercent > 0
                    ? Math.round(item.pricePln * (1 - seniorDiscountPercent / 100))
                    : item.pricePln;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-lg border border-[#17464B] bg-[#061B1F] p-2.5 transition-colors hover:border-[#2EE6A6]/50"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setInfoModalItem(item)}
                        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-md bg-white p-1"
                        title={`Zobacz działanie i skład: ${item.name}`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          className="h-full w-full rounded-sm object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                      <h3 className="mt-2 line-clamp-2 min-h-[2rem] text-[12px] leading-snug font-semibold text-[#ECF9F6]">
                        {item.name}
                      </h3>
                      <div className="mt-1 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-[#34E8B4]">
                          {formatMoneyFromPln(finalPrice, currency)}
                        </span>
                        {seniorDiscountPercent > 0 && (
                          <span className="text-[10px] text-[#6F9A95] line-through">
                            {formatMoneyFromPln(item.pricePln, currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5">
                      {eligibility.canOrder ? (
                        <button
                          type="button"
                          onClick={() => onCreateOrder(item)}
                          className="w-full rounded-full bg-[#2EE6A6] px-2.5 py-1.5 text-[11px] font-semibold text-[#031915] transition-colors hover:bg-[#49F0B6]"
                        >
                          Dodaj
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInfoModalItem(item)}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-[#245F65] bg-[#082428] px-2.5 py-1.5 text-[11px] font-medium text-[#C6E2DE] transition-colors hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
                        >
                          <Info className="h-3 w-3 text-[#34E8B4]" aria-hidden="true" />
                          <span>Szczegóły</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Quick Regulatory & Operational Navigation Deck (User's Core Tabs) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('COURIERS_MAP')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Truck className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Kurierzy EV i mapa</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {couriers.length} pojazdów 2–8°C w strefie · {activeShareGrantsCount} akt. tokenów e-Rx
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('LICENSING_GLOBAL')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Store className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Licencje cyfrowe (0 EUR)</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {digitalLicensesCount} wydane · apteki, kluby, coffeeshopy, smartshopy i kioski
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('LAWS_RESOLUTIONS')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Scale className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Przepisy i uchwały</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {totalLawsIndexed} ustaw, rozporządzeń, uchwał i aktów federalnych USA / Kanada
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('CANNABIS_GLOBAL')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Globe2 className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Regulacje prawne</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              Automat transgraniczny {ALL_COUNTRIES.length} krajów · aktywny: {countryLabel}
            </p>
          </div>
        </button>
      </div>

      {/* Slim Secondary Clinical & Global Shortcuts */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#143D42] pt-3 text-xs text-[#8EB6B1]">
        <button
          type="button"
          onClick={() => onNavigate('ART75_PASSPORT')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <BadgeCheck className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Art. 75 WIF/GIF · Tłumacz e-recept · QR 192 kraje</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('GLOBAL_TRAVEL_AI')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Plane className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Przewodnik AI podróży (CZ→PL, PL→NO, kraje arabskie)</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('AGENCIES_ADVISORS')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Building2 className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Agencje opieki, sprzęt CE i doradcy AI</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('E_PRESCRIPTION')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <FileKey2 className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Weryfikacja e-recept i karta pacjenta</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('AI_CLINICAL')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Interakcje konopi z lekami</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('LEASING_COMPLIANCE')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Car className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Demo leasing EV · 6 marek (MB, Audi, VW, Peugeot, Volvo, Citroën)</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('STAFF_AND_SENIORS')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <FileText className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Kadra pielęgniarska i rabaty senioralne</span>
        </button>
      </div>

      {/* Product Clinical Details Modal (accessible even when shipping is blocked!) */}
      {infoModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Szczegóły produktu ${infoModalItem.name}`}
          onClick={() => setInfoModalItem(null)}
        >
          <div
            className="mmt-panel max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-xl p-6 text-[#ECF9F6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#34E8B4]">{infoModalItem.categoryLabel}</div>
                <h3 className="mt-0.5 text-lg font-bold">{infoModalItem.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoModalItem(null)}
                aria-label="Zamknij okno"
                className="rounded-md p-1 text-[#8EB6B1] hover:bg-[#113C42] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg bg-white p-2">
              <img
                src={infoModalItem.imageUrl}
                alt={infoModalItem.imageAlt}
                className="h-44 w-full rounded object-contain"
              />
            </div>

            {activeCountry.shippingRestrictedProducts.includes(infoModalItem.category) && (
              <div className="mt-4 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                Wysyłka zablokowana w jurysdykcji <strong>{countryLabel}</strong>. Karta
                informacyjna o składzie i działaniu pozostaje dostępna w celach edukacyjnych i
                globalnych.
              </div>
            )}

            {PRODUCT_CLINICAL_INFO[infoModalItem.id] && (
              <div className="mt-4 space-y-3 text-xs text-[#C6E2DE]">
                <div className="grid grid-cols-2 gap-3 border-y border-[#17464B] py-3">
                  <div>
                    <span className="text-[#6F9A95]">THC</span>
                    <div className="font-mono font-semibold text-[#ECF9F6]">
                      {PRODUCT_CLINICAL_INFO[infoModalItem.id].thcRange}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#6F9A95]">CBD</span>
                    <div className="font-mono font-semibold text-[#ECF9F6]">
                      {PRODUCT_CLINICAL_INFO[infoModalItem.id].cbdRange}
                    </div>
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Działanie: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].effects.join(' · ')}
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Terpeny: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].terpenes.join(', ')}
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Przeciwwskazania: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].contraindications.join(' · ')}
                </div>
                <p className="text-[#8EB6B1]">
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].globalInfoNote}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setInfoModalItem(null);
                  onNavigate('MARKETPLACE_LOGISTICS');
                }}
                className="rounded-lg border border-[#236168] px-3.5 py-2 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
              >
                Przejdź do Marketplace
              </button>
              {checkItemEligibility(infoModalItem).canOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateOrder(infoModalItem);
                    setInfoModalItem(null);
                  }}
                  className="rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
                >
                  Zamów ({formatMoneyFromPln(infoModalItem.pricePln, currency)})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
