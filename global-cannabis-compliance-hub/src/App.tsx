import React, { useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  Car,
  Coins,
  Download,
  FileKey2,
  Globe2,
  HeartHandshake,
  Languages,
  LayoutGrid,
  Menu,
  MessageSquare,
  Plane,
  QrCode,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Store,
  Truck,
  Video,
  X,
} from 'lucide-react';
import { AgenciesAndAdvisorsView } from './components/AgenciesAndAdvisorsView';
import { AiClinicalView } from './components/AiClinicalView';
import { AnalyticsDashboardView } from './components/AnalyticsDashboardView';
import { Art75ComplianceView } from './components/Art75ComplianceView';
import { CannabisGlobalView } from './components/CannabisGlobalView';
import { CouriersHubView } from './components/CouriersHubView';
import { DashboardHomeView } from './components/DashboardHomeView';
import { EPrescriptionView } from './components/EPrescriptionView';
import { GlobalTravelAiView } from './components/GlobalTravelAiView';
import { LawsAndResolutionsView } from './components/LawsAndResolutionsView';
import { LeasingView } from './components/LeasingView';
import { LicensingGlobalView } from './components/LicensingGlobalView';
import { LicensingAgentsView } from './components/LicensingAgentsView';
import { ProcurementLeasingHub } from './components/ProcurementLeasingHub';
import { LoginScreen, type MmtAuthSession } from './components/LoginScreen';
import { MarketplaceView } from './components/MarketplaceView';
import { SanctionsView } from './components/SanctionsView';
import { StaffAndSeniorsView } from './components/StaffAndSeniorsView';
import { TelemedView } from './components/TelemedView';
import { ASSET_DOCTOR_VIDEO, calculateSeniorDiscount } from './data/extendedData';
import {
  ALL_SUB_JURISDICTIONS,
  CA_PROVINCE_RULES,
  US_STATE_RULES,
  type FreeDigitalLicenseRecord,
} from './data/federalRules';
import {
  CURRENCY_LIST,
  formatMoneyFromPln,
  type GlobalTelemedDoctor,
} from './data/globalizationData';
import {
  ALL_COUNTRIES,
  COUNTRY_CANNABIS_PROFILES,
  INITIAL_TELECONSULT_LOG,
  MARKETPLACE_CATALOG,
  ROLE_LABELS,
  SANCTION_STEPS,
} from './data/mmtData';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from './i18n/translations';
import type {
  AppTab,
  ClinicalCheckRecord,
  CountryCannabisProfile,
  CourierShareGrant,
  CurrencyCode,
  JurisdictionCode,
  LanguageCode,
  LeaseReferralRecord,
  LicensingInquiry,
  LiveCourier,
  MarketplaceItem,
  MarketplaceOrder,
  SanctionCase,
  SeniorServiceItem,
  SeniorStatus,
  TeleconsultEntry,
  UserRole,
} from './types/mmt';

interface NavItemSpec {
  id: AppTab;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const PRIMARY_NAV_ITEMS: NavItemSpec[] = [
  { id: 'HOME_DASHBOARD', icon: LayoutGrid },
  { id: 'ANALYTICS_DASHBOARD', icon: BarChart3 },
  { id: 'GLOBAL_TRAVEL_AI', icon: Plane },
  { id: 'ART75_PASSPORT', icon: BadgeCheck },
  { id: 'OVERVIEW_TELEMED', icon: Video },
  { id: 'COURIERS_MAP', icon: Truck },
  { id: 'MARKETPLACE_LOGISTICS', icon: ShoppingCart },
  { id: 'LEASING_COMPLIANCE', icon: Car },
  { id: 'AGENCIES_ADVISORS', icon: Building2 },
  { id: 'LICENSING_GLOBAL', icon: Store },
  { id: 'LAWS_RESOLUTIONS', icon: Scale },
  { id: 'CANNABIS_GLOBAL', icon: Globe2 },
];

const SECONDARY_NAV_ITEMS: NavItemSpec[] = [
  { id: 'E_PRESCRIPTION', icon: FileKey2 },
  { id: 'AI_CLINICAL', icon: Activity },
  { id: 'STAFF_AND_SENIORS', icon: HeartHandshake },
  { id: 'SANCTIONS', icon: ShieldAlert },
];

const ALL_NAV_ITEMS: NavItemSpec[] = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

const DATE_LOCALES: Record<LanguageCode, string> = {
  PL: 'pl-PL',
  EN: 'en-US',
  DE: 'de-DE',
  ES: 'es-ES',
  CS: 'cs-CZ',
  NL: 'nl-NL',
  NO: 'nb-NO',
  FR: 'fr-FR',
  AR: 'ar-AE',
  UKR: 'uk-UA',
};

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function App() {
  const [authSession, setAuthSession] = useState<MmtAuthSession | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('HOME_DASHBOARD');
  const [language, setLanguage] = useState<LanguageCode>('PL');
  const [currency, setCurrency] = useState<CurrencyCode>('PLN');
  const [role, setRole] = useState<UserRole>('PATIENT');
  const [jurisdiction, setJurisdiction] = useState<JurisdictionCode>('NL');
  const [subJurisdictionId, setSubJurisdictionId] = useState<string>('US-CA');
  const [userAge, setUserAge] = useState<number>(32);
  const [seniorStatus, setSeniorStatus] = useState<SeniorStatus>('NONE');
  const [hasValidPrescription, setHasValidPrescription] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);

  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // Module state
  const [teleconsultLog, setTeleconsultLog] = useState<TeleconsultEntry[]>(
    INITIAL_TELECONSULT_LOG
  );
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [medicationsInput, setMedicationsInput] = useState<string>('sertralina, witamina D');
  const [clinicalHistory, setClinicalHistory] = useState<ClinicalCheckRecord[]>([]);
  const [shareGrants, setShareGrants] = useState<CourierShareGrant[]>([]);
  const [preselectedCourierId, setPreselectedCourierId] = useState<string | null>(null);
  const [licensingInquiries, setLicensingInquiries] = useState<LicensingInquiry[]>([]);
  const [digitalLicenses, setDigitalLicenses] = useState<FreeDigitalLicenseRecord[]>([
    {
      licenseCode: 'MMT-DIG-NL-10420',
      entityName: 'Apotheek Centrum & MMT Partner B.V.',
      taxId: 'NL824910442B01',
      entityType: 'Apteka / Apteka konopna',
      professionalLicenseNo: 'BIG-99041820',
      jurisdictionLabel: 'Holandia (NL)',
      issuedAt: '2026-12-01 09:00',
      costLabel: '0 EUR / 0 PLN (Darmowa licencja cyfrowa MMT)',
      verificationHash: 'SHA-4B9E21C0-MMT1',
      liabilityAccepted: true,
      verifiedMedical: true,
      verifiedCourier: true,
      verifiedTax: true,
    },
  ]);
  const [leaseReferrals, setLeaseReferrals] = useState<LeaseReferralRecord[]>([]);
  const [sanctions, setSanctions] = useState<SanctionCase[]>([]);

  // Non-blocking toast notification
  const [toast, setToast] = useState<string | null>(null);

  // Google Maps Platform Demo Key quota state (persists at app root across tab unmounts)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? '';

  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Close header popovers on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const t = TRANSLATIONS[language];

  const activeSubRule = useMemo(() => {
    if (jurisdiction !== 'US' && jurisdiction !== 'CA') return null;
    const match = ALL_SUB_JURISDICTIONS.find(
      (s) => s.id === subJurisdictionId && s.countryCode === jurisdiction
    );
    if (match) return match;
    return jurisdiction === 'US' ? US_STATE_RULES[0] : CA_PROVINCE_RULES[0];
  }, [jurisdiction, subJurisdictionId]);

  // Effective country profile dynamically merges US state / CA province restrictions
  const effectiveCountry: CountryCannabisProfile = useMemo(() => {
    const base = COUNTRY_CANNABIS_PROFILES[jurisdiction];
    if (!activeSubRule) return base;
    return {
      ...base,
      shippingRestrictedProducts: activeSubRule.restrictedCategories,
      legalNote: `${activeSubRule.name} (${activeSubRule.id}): ${activeSubRule.note} [${activeSubRule.federalRule}]`,
    };
  }, [jurisdiction, activeSubRule]);

  const seniorDiscount = useMemo(
    () => calculateSeniorDiscount(userAge, seniorStatus),
    [userAge, seniorStatus]
  );

  const formattedDate = useMemo(() => {
    const raw = new Date().toLocaleDateString(DATE_LOCALES[language], {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [language]);

  const handleSelectCountry = (code: JurisdictionCode, subId?: string) => {
    setJurisdiction(code);
    if (subId) {
      setSubJurisdictionId(subId);
    } else if (code === 'US' && !subJurisdictionId.startsWith('US-')) {
      setSubJurisdictionId('US-CA');
    } else if (code === 'CA' && !subJurisdictionId.startsWith('CA-')) {
      setSubJurisdictionId('CA-ON');
    }
  };

  const handleCreateOrder = (item: MarketplaceItem, pharmacyName?: string) => {
    const id = `ORD-${Date.now().toString().slice(-5)}`;
    const disc = seniorDiscount.percent;
    const finalPricePln = disc > 0 ? Math.round(item.pricePln * (1 - disc / 100)) : item.pricePln;
    const newOrder: MarketplaceOrder = {
      id,
      itemId: item.id,
      itemName: item.name,
      pricePln: item.pricePln,
      discountPercent: disc,
      finalPricePln,
      jurisdictionCode: effectiveCountry.code,
      countryName: activeSubRule
        ? `${effectiveCountry.countryName} · ${activeSubRule.abbr}`
        : effectiveCountry.countryName,
      role,
      coldChainRequired: item.coldChainRequired,
      pharmacyName,
      createdAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      status: 'Zarejestrowane',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setToast(
      `Zlecenie ${id} utworzone: ${item.name} (${formatMoneyFromPln(finalPricePln, currency)} · ${
        activeSubRule ? activeSubRule.id : effectiveCountry.code
      }).`
    );
  };

  const handleAssignGlobalDoctor = (
    doctor: GlobalTelemedDoctor,
    finalPricePln: number,
    routeContext: string
  ) => {
    const id = `GLB-${String(Math.floor(100 + Math.random() * 899))}`;
    setTeleconsultLog((prev) => [
      {
        id,
        topic: `${doctor.fullName} (${doctor.licenseCode}) — ${routeContext}`,
        serviceType: 'VIDEO',
        countryName: effectiveCountry.countryName,
        jurisdictionCode: effectiveCountry.code,
        roleLabel: ROLE_LABELS[role].label,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        note: `${doctor.clinicName} · ${doctor.nextSlot}`,
        pricePln: finalPricePln,
        discountPercent: seniorDiscount.percent,
        status: 'Zaplanowana',
      },
      ...prev,
    ]);
    setToast(
      `Przypisano lekarza ${doctor.fullName} (${formatMoneyFromPln(
        finalPricePln,
        currency
      )} · ${doctor.nextSlot}). Wizyta ${id} dodana do Teleporad.`
    );
  };

  const handleConfirmQuickVideoVisit = (
    doctorName: string,
    licenseNo: string,
    routeLabel: string
  ) => {
    const id = `VID75-${String(Math.floor(100 + Math.random() * 899))}`;
    setTeleconsultLog((prev) => [
      {
        id,
        topic: `Weryfikacja Live Video Art. 75 (${routeLabel}) · ${doctorName} (${licenseNo})`,
        serviceType: 'VIDEO',
        countryName: activeSubRule
          ? `${effectiveCountry.countryName} · ${activeSubRule.abbr}`
          : effectiveCountry.countryName,
        jurisdictionCode: effectiveCountry.code,
        roleLabel: ROLE_LABELS[role].label,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: 'Zakończona',
      },
      ...prev,
    ]);
    setToast(
      `Potwierdzono wizytę Live Video ${id} (${doctorName} · ${licenseNo}) dla pakietu Art. 75.`
    );
  };

  const handleRemoveOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setToast(`Anulowano zlecenie ${orderId}.`);
  };

  const handleAssignCourierToErx = (courier: LiveCourier) => {
    setPreselectedCourierId(courier.id);
    setActiveTab('E_PRESCRIPTION');
    setToast(
      `Wybrano kuriera ${courier.name} (${courier.licenseId}) — wygeneruj token udostępnienia e-recepty.`
    );
  };

  const handleBookSeniorService = (
    service: SeniorServiceItem,
    finalPricePln: number,
    discountPercent: number
  ) => {
    const id = `SNR-${String(Math.floor(200 + Math.random() * 799))}`;
    const serviceType: TeleconsultEntry['serviceType'] =
      service.category === 'TELEMED'
        ? 'VIDEO'
        : service.category === 'TRANSPORT'
          ? 'SENIOR_TRANSPORT'
          : 'HOME_VISIT';
    setTeleconsultLog((prev) => [
      {
        id,
        topic: `${service.name} (${finalPricePln} PLN${
          discountPercent > 0 ? `, rabat -${discountPercent}%` : ''
        })`,
        serviceType,
        countryName: activeSubRule
          ? `${effectiveCountry.countryName} · ${activeSubRule.abbr}`
          : effectiveCountry.countryName,
        jurisdictionCode: effectiveCountry.code,
        roleLabel: ROLE_LABELS[role].label,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        pricePln: finalPricePln,
        discountPercent,
        status: 'Zaplanowana',
      },
      ...prev,
    ]);
    setToast(
      `Zarezerwowano usługę ${id}: ${service.name} (${finalPricePln} PLN · ${effectiveCountry.code}).`
    );
  };

  const handleTriggerSanction = (entityName: string, violationReason: string) => {
    const newCase: SanctionCase = {
      id: `SANC-${Date.now().toString().slice(-6)}`,
      entityName,
      violationReason,
      jurisdictionCode: effectiveCountry.code,
      triggeredAt: new Date().toLocaleString('pl-PL'),
      stepsCompleted: [...SANCTION_STEPS],
      status: 'BLOCKED_AND_TERMINATED',
    };
    setSanctions((prev) => [newCase, ...prev]);
    setToast(`Wykonano protokół 5 kroków i zablokowano podmiot: ${entityName}.`);
  };

  const handleExportRegistryCsv = () => {
    const headers = [
      'Kod',
      'Kraj',
      'Region',
      'Status medyczny',
      'Status rekreacyjny',
      'Kluczowe akty prawne',
      'Blokady wysyłkowe',
      'Nota prawna',
    ];
    const rows = ALL_COUNTRIES.map((c) => [
      c.code,
      c.countryName,
      c.region,
      c.medicalStatus,
      c.recreationalStatus,
      c.keyLaws.join(' | '),
      c.shippingRestrictedProducts.join(', ') || 'Brak',
      c.legalNote,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmt-rejestr-regulacji-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast(`Pobrano rejestr regulacji ${ALL_COUNTRIES.length} krajów (CSV).`);
  };

  // Global search results (live across modules, countries, products, and laws)
  const searchResults = useMemo(() => {
    const rawQ = globalSearch.trim();
    if (rawQ.length < 2) return [];
    const norm = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l')
        .replace(/norwegj\w*/g, 'norwegia')
        .replace(/szwecj\w*/g, 'szwecja')
        .replace(/francj\w*/g, 'francja')
        .replace(/holandj\w*/g, 'holandia')
        .replace(/art\.\s*75/g, 'art 75');
    const q = norm(rawQ);
    const qTokens = q.split(/[\s,→↔/\-]+/).filter((tk) => tk.length >= 2);
    const results: Array<{
      id: string;
      kind: string;
      title: string;
      sub: string;
      action: () => void;
    }> = [];

    if (
      q.includes('norweg') ||
      q.includes('art 75') ||
      q.includes('schengen') ||
      q.includes('gdp') ||
      q.includes('tolletaten') ||
      q.includes('certyfik')
    ) {
      results.push({
        id: 'route-pl-no-ai',
        kind: 'Trasa AI / Ustawy',
        title: 'Polska → Norwegia (Schengen Art. 75 · WIF/GIF → Tolletaten)',
        sub: 'Legemiddelloven, Narkotikaforskriften § 19–20, Ustawa o przeciwdziałaniu narkomanii art. 37',
        action: () => setActiveTab('GLOBAL_TRAVEL_AI'),
      });
      results.push({
        id: 'route-pl-no-cert',
        kind: 'Certyfikacja',
        title: 'Art. 75 · e-Paszport i Certyfikacja Transportu (EU-GDP / QR)',
        sub: 'Checklista WIF/GIF PL, audyt AI, tłumacz e-recept na norweski i karta QR (192 kraje)',
        action: () => setActiveTab('ART75_PASSPORT'),
      });
    }

    for (const nav of ALL_NAV_ITEMS) {
      const meta = t.nav[nav.id];
      const hay = norm(`${meta.label} ${meta.breadcrumb}`);
      if (hay.includes(q) || (qTokens.length > 1 && qTokens.every((tk) => hay.includes(tk.slice(0, 4))))) {
        results.push({
          id: `nav-${nav.id}`,
          kind: 'Zakładka',
          title: meta.label,
          sub: meta.breadcrumb,
          action: () => setActiveTab(nav.id),
        });
      }
    }

    for (const c of ALL_COUNTRIES) {
      const hay = norm(`${c.countryName} ${c.code} ${c.keyLaws.join(' ')}`);
      if (
        hay.includes(q) ||
        c.code.toLowerCase() === q ||
        (qTokens.length >= 2 && qTokens.some((tk) => tk.length >= 4 && hay.includes(tk.slice(0, 5))))
      ) {
        results.push({
          id: `country-${c.code}`,
          kind: 'Kraj / Ustawa',
          title: `${c.countryName} (${c.code})`,
          sub: `${c.medicalStatus} · ${c.recreationalStatus}`,
          action: () => {
            handleSelectCountry(c.code);
            setActiveTab('CANNABIS_GLOBAL');
          },
        });
      }
    }

    for (const item of MARKETPLACE_CATALOG) {
      if (
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      ) {
        results.push({
          id: `item-${item.id}`,
          kind: 'Produkt',
          title: item.name,
          sub: `${formatMoneyFromPln(item.pricePln, currency)} · ${item.categoryLabel}`,
          action: () => setActiveTab('MARKETPLACE_LOGISTICS'),
        });
      }
    }

    return results.slice(0, 7);
  }, [globalSearch, t.nav, currency]);

  const activeShareGrantsCount = shareGrants.filter((g) => g.status === 'ACTIVE').length;

  const notifications = useMemo(() => {
    const list: Array<{ id: string; text: string; target: AppTab }> = [
      {
        id: 'n-lic',
        text: `Aktywne darmowe licencje cyfrowe MMT: ${digitalLicenses.length} (0 EUR)`,
        target: 'LICENSING_GLOBAL',
      },
      {
        id: 'n-tele',
        text: `Teleporada na żywo dostępna · ${teleconsultLog.length} sesji w grafiku`,
        target: 'OVERVIEW_TELEMED',
      },
    ];
    if (orders.length > 0) {
      list.unshift({
        id: 'n-ord',
        text: `Nowe zlecenie Marketplace: ${orders[0].itemName} (${orders[0].finalPricePln} PLN)`,
        target: 'MARKETPLACE_LOGISTICS',
      });
    }
    if (sanctions.length > 0) {
      list.unshift({
        id: 'n-sanc',
        text: `Protokół sankcji wykonany: ${sanctions[0].entityName}`,
        target: 'SANCTIONS',
      });
    }
    return list;
  }, [digitalLicenses.length, teleconsultLog.length, orders, sanctions]);

  const getTabCounter = (tab: AppTab): number | null => {
    switch (tab) {
      case 'OVERVIEW_TELEMED':
        return teleconsultLog.length;
      case 'MARKETPLACE_LOGISTICS':
        return orders.length > 0 ? orders.length : null;
      case 'LICENSING_GLOBAL':
        return digitalLicenses.length;
      case 'E_PRESCRIPTION':
        return activeShareGrantsCount > 0 ? activeShareGrantsCount : null;
      case 'AI_CLINICAL':
        return clinicalHistory.length > 0 ? clinicalHistory.length : null;
      case 'STAFF_AND_SENIORS':
        return seniorDiscount.percent > 0 ? -seniorDiscount.percent : null;
      case 'LEASING_COMPLIANCE':
        return leaseReferrals.length > 0 ? leaseReferrals.length : null;
      case 'SANCTIONS':
        return sanctions.length > 0 ? sanctions.length : null;
      default:
        return null;
    }
  };

  const handleSelectNav = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const appShell = (
    <div
      dir={language === 'AR' ? 'rtl' : 'ltr'}
      className="flex min-h-screen flex-col text-[#ECF9F6]"
    >
      {gmpQuotaExceeded && (
        <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Deep Dark Abyssal Left Sidebar (matches reference graphic) */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[238px] shrink-0 flex-col border-r border-[#12383D] bg-[#041013] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
          aria-label="Nawigacja główna MMT"
        >
          {/* Brand Header (Medical Cross + MMT MEDICAL) */}
          <div className="flex h-16 items-center justify-between px-5">
            <button
              type="button"
              onClick={() => handleSelectNav('HOME_DASHBOARD')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0 drop-shadow-[0_0_8px_rgba(46,230,166,0.45)]"
              >
                <path
                  d="M12.5 4h7v8.5H28v7h-8.5V28h-7v-8.5H4v-7h8.5V4Z"
                  fill="#2EE6A6"
                  fillOpacity="0.92"
                />
                <path
                  d="M16 8.5v15M11.5 13c1.5-1.5 7.5-1.5 9 0M12.5 18.5c1.5 1.2 5.5 1.2 7 0"
                  stroke="#041916"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
              <div className="leading-tight">
                <span className="font-display block text-[15px] font-bold tracking-wider text-[#34E8B4]">
                  MMT MEDICAL
                </span>
                <span className="block text-[10px] tracking-wide text-[#628E89]">
                  Miro Med Therapeticus
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Zamknij menu"
              className="rounded p-1 text-[#7BA5A0] hover:bg-[#0B292E] hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Navigation (exact user-requested tabs) */}
          <nav className="flex-1 overflow-y-auto px-2.5 py-3">
            <ul className="space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const count = getTabCounter(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-[13px] transition-all whitespace-nowrap ${
                        isActive
                          ? 'mmt-sidebar-active font-semibold text-[#ECF9F6]'
                          : 'font-medium text-[#8CB4AF] hover:bg-[#0A2529] hover:text-[#ECF9F6]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#2EE6A6]' : 'text-[#6A948F]'
                          }`}
                          aria-hidden={true}
                        />
                        <span className="truncate">{t.nav[item.id].label}</span>
                      </span>
                      {count !== null && (
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 ${
                            isActive ? 'text-[#34E8B4]' : 'text-[#628C87]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Quiet Divider + Secondary Clinical / Fleet Modules */}
            <div className="mt-5 border-t border-[#103237] pt-4">
              <div className="px-3.5 pb-1.5 text-[10px] font-semibold tracking-wider text-[#557E79] uppercase">
                Klinika i flota
              </div>
              <ul className="space-y-0.5">
                {SECONDARY_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const count = getTabCounter(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-left text-[12.5px] transition-all whitespace-nowrap ${
                          isActive
                            ? 'mmt-sidebar-active font-semibold text-[#ECF9F6]'
                            : 'font-medium text-[#7EA7A2] hover:bg-[#0A2529] hover:text-[#ECF9F6]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-[#2EE6A6]' : 'text-[#5A8580]'
                            }`}
                            aria-hidden={true}
                          />
                          <span className="truncate">{t.nav[item.id].label}</span>
                        </span>
                        {count !== null && (
                          <span
                            className={`font-mono text-[10px] tabular-nums shrink-0 ${
                              count < 0
                                ? 'font-semibold text-[#34E8B4]'
                                : isActive
                                  ? 'text-[#34E8B4]'
                                  : 'text-[#5A8580]'
                            }`}
                          >
                            {count < 0 ? `${count}%` : count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>

          {/* Bottom Settings Trigger (matches mockup bottom-left Settings icon) */}
          <div className="border-t border-[#103237] p-3">
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                settingsOpen
                  ? 'bg-[#0E343A] text-[#34E8B4]'
                  : 'text-[#8CB4AF] hover:bg-[#0A2529] hover:text-[#ECF9F6]'
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Ustawienia · {language} · {currency}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Viewport Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sleek Dark Top Header Bar (matches mockup header exactly) */}
          <header className="sticky top-0 z-30 border-b border-[#12383D] bg-[#05161A]/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-7">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
              {/* Left: Mobile drawer button + Bold Page Title */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Otwórz menu nawigacji"
                  className="rounded-md p-1.5 text-[#8CB4AF] hover:bg-[#0D3036] hover:text-white lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <div className="font-display truncate text-xl font-bold tracking-tight text-[#ECF9F6]">
                    {t.nav[activeTab].label}
                  </div>
                </div>
              </div>

              {/* Right: Search Input + Utility Icons + Date + Avatar */}
              <div className="flex flex-1 items-center justify-end gap-2.5 sm:gap-3">
                {/* Global Live Search (matches mockup rounded dark search input) */}
                <div ref={searchBoxRef} className="relative hidden w-full max-w-[290px] md:block">
                  <input
                    type="search"
                    value={globalSearch}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setGlobalSearch(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Szukaj pacjentów, produktów, aptek, ustaw..."
                    className="w-full rounded-lg border border-[#194A50] bg-[#061C20] py-1.5 pr-8 pl-3.5 text-xs text-[#ECF9F6] placeholder-[#658F8A] transition-colors focus:border-[#2EE6A6] focus:outline-none"
                  />
                  <Search
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]"
                    aria-hidden="true"
                  />

                  {searchFocused && globalSearch.trim().length >= 2 && (
                    <div className="absolute right-0 left-0 mt-1.5 overflow-hidden rounded-lg border border-[#1E595F] bg-[#061C20] shadow-2xl">
                      {searchResults.length === 0 ? (
                        <div className="px-3.5 py-3 text-xs text-[#7BA5A0]">
                          Brak wyników dla „{globalSearch}”.
                        </div>
                      ) : (
                        <ul className="divide-y divide-[#12383D]">
                          {searchResults.map((r) => (
                            <li key={r.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  r.action();
                                  setSearchFocused(false);
                                  setGlobalSearch('');
                                }}
                                className="flex w-full flex-col px-3.5 py-2 text-left hover:bg-[#0D3238]"
                              >
                                <span className="text-[10px] font-semibold text-[#34E8B4]">
                                  {r.kind}
                                </span>
                                <span className="text-xs font-medium text-[#ECF9F6]">
                                  {r.title}
                                </span>
                                <span className="truncate text-[11px] text-[#7BA5A0]">{r.sub}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Compact Currency Switcher */}
                <label className="hidden items-center gap-1 rounded-lg border border-[#17464B] bg-[#072024] px-2 py-1.5 text-[11px] font-mono text-[#C6E2DE] hover:border-[#2EE6A6] xl:inline-flex">
                  <Coins className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden="true" />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    aria-label="Waluta wyświetlania"
                    className="bg-transparent font-semibold text-[#ECF9F6] focus:outline-none"
                  >
                    {CURRENCY_LIST.map((cur) => (
                      <option key={cur.code} value={cur.code} className="bg-[#061C20] text-[#ECF9F6]">
                        {cur.code}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Quick e-Rx QR / Token Button */}
                <button
                  type="button"
                  onClick={() => setActiveTab('E_PRESCRIPTION')}
                  title="Weryfikacja e-recept i token QR dla kuriera"
                  aria-label="Weryfikacja e-recept"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#17464B] bg-[#072024] text-[#9BC1BC] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <QrCode className="h-4 w-4" />
                </button>

                {/* Live Telehealth / Chat Counter Button */}
                <button
                  type="button"
                  onClick={() => setActiveTab('OVERVIEW_TELEMED')}
                  title="Otwórz Teleporady i czat na żywo"
                  aria-label="Teleporady"
                  className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#17464B] bg-[#072024] text-[#9BC1BC] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2EE6A6] px-1 font-mono text-[9px] font-bold text-[#031915] tabular-nums">
                    {teleconsultLog.length}
                  </span>
                </button>

                {/* Notifications Popover Button */}
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen((v) => !v)}
                    title="Powiadomienia systemowe"
                    aria-label="Powiadomienia"
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#17464B] bg-[#072024] text-[#9BC1BC] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                      {notifications.length}
                    </span>
                  </button>

                  {notificationsOpen && (
                    <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-[#1E595F] bg-[#061C20] shadow-2xl">
                      <div className="border-b border-[#12383D] px-4 py-2.5 text-xs font-semibold text-[#ECF9F6]">
                        Powiadomienia MMT
                      </div>
                      <ul className="divide-y divide-[#12383D]">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab(n.target);
                                setNotificationsOpen(false);
                              }}
                              className="block w-full px-4 py-2.5 text-left text-xs text-[#C6E2DE] hover:bg-[#0D3238]"
                            >
                              {n.text}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Live Localized Date + Country Chip */}
                <button
                  type="button"
                  onClick={() => setSettingsOpen((v) => !v)}
                  className="hidden items-center gap-2.5 rounded-lg px-2 py-1 text-right transition-colors hover:bg-[#0B2A2F] sm:flex"
                  title="Kliknij, aby zmienić kraj, rolę, wiek lub język"
                >
                  <div className="leading-tight">
                    <div className="text-[10px] text-[#7BA5A0]">
                      {activeSubRule ? activeSubRule.id : jurisdiction} ·{' '}
                      {ROLE_LABELS[role].shortLabel}
                    </div>
                    <div className="text-xs font-semibold text-[#ECF9F6]">{formattedDate}</div>
                  </div>
                  <img
                    src={ASSET_DOCTOR_VIDEO}
                    alt="Profil użytkownika MMT"
                    className="h-8 w-8 rounded-full border border-[#2EE6A6]/60 object-cover object-top"
                  />
                </button>
              </div>
            </div>
          </header>

          {/* Compact Collapsible Global Jurisdiction / Role / Age / Language Settings Bar */}
          {settingsOpen && (
            <div className="border-b border-[#164448] bg-[#061B1F] px-4 py-3 sm:px-6 lg:px-7">
              <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-2.5 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="font-medium text-[#8EB6B1] whitespace-nowrap">
                    {t.toolbar.activeCountry}
                  </span>
                  <select
                    value={jurisdiction}
                    onChange={(e) => handleSelectCountry(e.target.value as JurisdictionCode)}
                    className="rounded-md border border-[#1E555B] bg-[#041418] px-2.5 py-1 text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {ALL_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.countryName} ({c.code}) — {c.region}
                      </option>
                    ))}
                  </select>
                </label>

                {(jurisdiction === 'US' || jurisdiction === 'CA') && (
                  <label className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#34E8B4] whitespace-nowrap">
                      {jurisdiction === 'US' ? 'Stan USA' : 'Prowincja CA'}
                    </span>
                    <select
                      value={activeSubRule?.id ?? ''}
                      onChange={(e) => setSubJurisdictionId(e.target.value)}
                      className="rounded-md border border-[#2EE6A6] bg-[#041418] px-2 py-1 text-xs font-semibold text-[#ECF9F6] focus:outline-none"
                    >
                      {(jurisdiction === 'US' ? US_STATE_RULES : CA_PROVINCE_RULES).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.abbr}) · {s.minAgeRec}+
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="flex items-center gap-1.5">
                  <span className="font-medium text-[#8EB6B1] whitespace-nowrap">
                    {t.toolbar.role}
                  </span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="rounded-md border border-[#1E555B] bg-[#041418] px-2.5 py-1 text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {(Object.keys(ROLE_LABELS) as UserRole[]).map((rKey) => (
                      <option key={rKey} value={rKey}>
                        {ROLE_LABELS[rKey].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="font-medium text-[#8EB6B1] whitespace-nowrap">
                    {t.toolbar.age}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={userAge}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      if (!Number.isNaN(parsed)) {
                        setUserAge(Math.max(0, Math.min(120, parsed)));
                      }
                    }}
                    className="w-15 rounded-md border border-[#1E555B] bg-[#041418] px-2 py-1 font-mono text-xs font-medium text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="font-medium text-[#8EB6B1] whitespace-nowrap">
                    {t.toolbar.seniorStatus}
                  </span>
                  <select
                    value={seniorStatus}
                    onChange={(e) => setSeniorStatus(e.target.value as SeniorStatus)}
                    className="rounded-md border border-[#1E555B] bg-[#041418] px-2 py-1 text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    <option value="NONE">{t.seniorOptions.NONE}</option>
                    <option value="EMERYT">{t.seniorOptions.EMERYT}</option>
                    <option value="RENCISTA">{t.seniorOptions.RENCISTA}</option>
                    <option value="KARTA_SENIORA">{t.seniorOptions.KARTA_SENIORA}</option>
                  </select>
                </label>

                <label className="flex items-center gap-1.5 select-none">
                  <input
                    type="checkbox"
                    checked={hasValidPrescription}
                    onChange={(e) => setHasValidPrescription(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span className="font-medium text-[#ECF9F6] whitespace-nowrap">
                    {t.toolbar.verifiedErx}
                  </span>
                </label>

                {seniorDiscount.percent > 0 && (
                  <span className="font-mono text-xs font-semibold text-[#34E8B4] tabular-nums whitespace-nowrap">
                    {t.toolbar.seniorDiscountActive}: −{seniorDiscount.percent}%
                  </span>
                )}

                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5">
                    <Coins className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                      aria-label="Waluta"
                      className="rounded-md border border-[#1E555B] bg-[#041418] px-2 py-1 font-mono text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    >
                      {CURRENCY_LIST.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    <Languages className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                      aria-label={t.toolbar.language}
                      className="rounded-md border border-[#1E555B] bg-[#041418] px-2 py-1 text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    >
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.native}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handleExportRegistryCsv}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2EE6A6]/45 bg-[#08252A] px-2.5 py-1 text-xs font-medium text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Canvas */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-7">
            {activeTab === 'HOME_DASHBOARD' && (
              <DashboardHomeView
                activeCountry={effectiveCountry}
                activeSubRule={activeSubRule}
                currency={currency}
                userAge={userAge}
                hasValidPrescription={hasValidPrescription}
                seniorDiscountPercent={seniorDiscount.percent}
                ordersCount={orders.length}
                digitalLicensesCount={digitalLicenses.length}
                activeShareGrantsCount={activeShareGrantsCount}
                quotaExceeded={gmpQuotaExceeded}
                onSelectCountry={handleSelectCountry}
                onNavigate={setActiveTab}
                onCreateOrder={handleCreateOrder}
                onAssignCourier={handleAssignCourierToErx}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'ANALYTICS_DASHBOARD' && (
              <AnalyticsDashboardView
                title={t.viewHeaders.analyticsTitle}
                activeCountry={effectiveCountry}
                currency={currency}
                teleconsultLog={teleconsultLog}
                orders={orders}
                leaseReferrals={leaseReferrals}
                sanctions={sanctions}
                digitalLicensesCount={digitalLicenses.length}
                onSelectCountry={(code) => handleSelectCountry(code)}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'GLOBAL_TRAVEL_AI' && (
              <GlobalTravelAiView
                activeCountry={effectiveCountry}
                activeSubRule={activeSubRule}
                language={language}
                currency={currency}
                hasValidPrescription={hasValidPrescription}
                seniorDiscountPercent={seniorDiscount.percent}
                onSelectCountry={handleSelectCountry}
                onAssignDoctor={handleAssignGlobalDoctor}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'ART75_PASSPORT' && (
              <Art75ComplianceView
                activeCountry={effectiveCountry}
                activeSubRule={activeSubRule}
                language={language}
                teleconsultLog={teleconsultLog}
                digitalLicenses={digitalLicenses}
                onConfirmQuickVideoVisit={handleConfirmQuickVideoVisit}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'AGENCIES_ADVISORS' && (
              <AgenciesAndAdvisorsView
                activeCountry={effectiveCountry}
                language={language}
                currency={currency}
                onAddAgencyLeaseReferral={(rec) => setLeaseReferrals((prev) => [rec, ...prev])}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'COURIERS_MAP' && (
              <CouriersHubView
                activeCountry={effectiveCountry}
                activeSubRule={activeSubRule}
                shareGrants={shareGrants}
                quotaExceeded={gmpQuotaExceeded}
                onAssignCourier={handleAssignCourierToErx}
                onRevokeShareGrant={(tokenId) => {
                  setShareGrants((prev) =>
                    prev.map((g) => (g.tokenId === tokenId ? { ...g, status: 'REVOKED' } : g))
                  );
                  setToast(`Cofnięto dostęp do tokenu ${tokenId}.`);
                }}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'LAWS_RESOLUTIONS' && (
              <LawsAndResolutionsView
                activeCountry={effectiveCountry}
                activeSubRule={activeSubRule}
                onSelectCountry={handleSelectCountry}
                onNavigate={setActiveTab}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {activeTab === 'LEASING_COMPLIANCE' && (
              <>
              <LeasingView
                title={t.viewHeaders.leasingTitle}
                activeCountry={effectiveCountry}
                language={language}
                currency={currency}
                role={role}
                referrals={leaseReferrals}
                onAddReferral={(rec) => setLeaseReferrals((prev) => [rec, ...prev])}
                onTriggerSanction={handleTriggerSanction}
                onOpenSanctions={() => setActiveTab('SANCTIONS')}
                onNotify={(msg) => setToast(msg)}
              />
              <ProcurementLeasingHub />
              </>
            )}

            {currency !== 'PLN' &&
              activeTab !== 'HOME_DASHBOARD' &&
              activeTab !== 'ANALYTICS_DASHBOARD' &&
              activeTab !== 'GLOBAL_TRAVEL_AI' &&
              activeTab !== 'ART75_PASSPORT' &&
              activeTab !== 'AGENCIES_ADVISORS' &&
              activeTab !== 'COURIERS_MAP' &&
              activeTab !== 'LAWS_RESOLUTIONS' &&
              activeTab !== 'LEASING_COMPLIANCE' && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#194E54] bg-[#061D21] px-3.5 py-2 text-[11px] text-[#9EC2BD]">
                  <span>
                    Aktywna waluta podglądu: <strong className="font-mono text-[#34E8B4]">{currency}</strong>{' '}
                    (przelicznik orientacyjny: <span className="font-mono text-[#ECF9F6]">100 PLN ≈ {formatMoneyFromPln(100, currency)}</span>)
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrency('PLN')}
                    className="font-medium text-[#34E8B4] hover:underline"
                  >
                    Wróć do PLN
                  </button>
                </div>
              )}

            {/* Existing Rich Modules styled seamlessly with .mmt-dark-scope */}
            <div className="mmt-dark-scope">
              {activeTab === 'CANNABIS_GLOBAL' && (
                <CannabisGlobalView
                  title={t.viewHeaders.registryTitle}
                  selectedCountry={jurisdiction}
                  activeJurisdiction={jurisdiction}
                  activeSubRule={activeSubRule}
                  onSelectCountry={handleSelectCountry}
                  onSelectSubRule={setSubJurisdictionId}
                  onOpenMarketplace={() => setActiveTab('MARKETPLACE_LOGISTICS')}
                  onOpenLicensing={() => setActiveTab('LICENSING_GLOBAL')}
                  onAssignCourier={handleAssignCourierToErx}
                  onNotify={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'E_PRESCRIPTION' && (
                <EPrescriptionView
                  title={t.viewHeaders.erxTitle}
                  activeCountry={effectiveCountry}
                  hasValidPrescription={hasValidPrescription}
                  onSyncPrescriptionValid={setHasValidPrescription}
                  onSyncMedicationsToAi={(meds) => {
                    setMedicationsInput(meds);
                    setActiveTab('AI_CLINICAL');
                    setToast('Przekazano leki z karty pacjenta do modułu interakcji lekowych.');
                  }}
                  shareGrants={shareGrants}
                  onCreateShareGrant={(grant) => setShareGrants((prev) => [grant, ...prev])}
                  onRevokeShareGrant={(tokenId) => {
                    setShareGrants((prev) =>
                      prev.map((g) => (g.tokenId === tokenId ? { ...g, status: 'REVOKED' } : g))
                    );
                    setToast(`Cofnięto dostęp do tokenu ${tokenId}.`);
                  }}
                  preselectedCourierId={preselectedCourierId}
                  onNotify={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'OVERVIEW_TELEMED' && (
                <TelemedView
                  title={t.viewHeaders.telemedTitle}
                  activeCountry={effectiveCountry}
                  role={role}
                  seniorDiscountPercent={seniorDiscount.percent}
                  entries={teleconsultLog}
                  onAddEntry={(entry) => setTeleconsultLog((prev) => [entry, ...prev])}
                  onUpdateStatus={(id, nextStatus) =>
                    setTeleconsultLog((prev) =>
                      prev.map((e) => (e.id === id ? { ...e, status: nextStatus } : e))
                    )
                  }
                  onNotify={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'MARKETPLACE_LOGISTICS' && (
                <>
                <MarketplaceView
                  title={t.viewHeaders.marketplaceTitle}
                  activeCountry={effectiveCountry}
                  role={role}
                  userAge={userAge}
                  hasValidPrescription={hasValidPrescription}
                  seniorDiscountPercent={seniorDiscount.percent}
                  orders={orders}
                  onCreateOrder={handleCreateOrder}
                  onRemoveOrder={handleRemoveOrder}
                  onAssignCourierToErx={handleAssignCourierToErx}
                  onNotify={(msg) => setToast(msg)}
                />
                <ProcurementLeasingHub />
                </>
              )}

              {activeTab === 'AI_CLINICAL' && (
                <AiClinicalView
                  title={t.viewHeaders.aiTitle}
                  activeCountry={effectiveCountry}
                  medicationsInput={medicationsInput}
                  onMedicationsChange={setMedicationsInput}
                  history={clinicalHistory}
                  onSaveCheck={(rec) => setClinicalHistory((prev) => [rec, ...prev])}
                  onNotify={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'STAFF_AND_SENIORS' && (
                <StaffAndSeniorsView
                  title={t.viewHeaders.staffTitle}
                  activeCountry={effectiveCountry}
                  userAge={userAge}
                  seniorStatus={seniorStatus}
                  onChangeAge={setUserAge}
                  onChangeSeniorStatus={setSeniorStatus}
                  onBookService={handleBookSeniorService}
                  onNotify={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'LICENSING_GLOBAL' && (
                <>
                <LicensingGlobalView
                  title={t.viewHeaders.licensingTitle}
                  activeCountry={effectiveCountry}
                  activeSubRule={activeSubRule}
                  inquiries={licensingInquiries}
                  onAddInquiry={(inq) => setLicensingInquiries((prev) => [inq, ...prev])}
                  digitalLicenses={digitalLicenses}
                  onIssueDigitalLicense={(lic) => setDigitalLicenses((prev) => [lic, ...prev])}
                  onNotify={(msg) => setToast(msg)}
                />
                <div className="mt-6 border-t border-[#194E54] pt-6">
                  <LicensingAgentsView />
                </div>
                </>
              )}

              {activeTab === 'SANCTIONS' && (
                <SanctionsView
                  title={t.viewHeaders.sanctionsTitle}
                  activeCountry={effectiveCountry}
                  sanctions={sanctions}
                  onTriggerSanction={handleTriggerSanction}
                  onNotify={(msg) => setToast(msg)}
                />
              )}
            </div>
          </main>

          {/* Quiet Dark Footer */}
          <footer className="border-t border-[#103237] bg-[#041215]/80 px-4 py-3 text-[11px] text-[#648E89] sm:px-6 lg:px-7">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>{t.footer.left} · Licencja cyfrowa: 0 EUR (odpowiedzialność podmiotu)</span>
              <span>{t.footer.right}</span>
            </div>
          </footer>
        </div>

        {/* Non-blocking Dark Emerald Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-3 rounded-xl border border-[#2EE6A6] bg-[#072226] px-4 py-3 text-xs font-medium text-[#ECF9F6] shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
          >
            <span className="leading-relaxed">{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Zamknij powiadomienie"
              className="shrink-0 rounded p-0.5 text-[#7BA5A0] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (!authSession) {
    return (
      <LoginScreen
        onCompleteAuth={(session) => {
          setAuthSession(session);
          setRole(session.role);
        }}
      />
    );
  }

  if (mapsApiKey) {
    return (
      <APIProvider apiKey={mapsApiKey} language="pl" region="PL">
        {appShell}
      </APIProvider>
    );
  }

  return appShell;
}

export default App;
