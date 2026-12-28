import React, { useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Lock,
  Map as MapIcon,
  Package,
  Settings,
  Snowflake,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Unlock,
  X,
} from 'lucide-react';
import {
  applyPricingRulesToVenue,
  DEFAULT_PRICING_RULES,
  DOCUMENT_TIERS,
  evaluateMtcCategoryRule,
  EXTRA_MTC_CATALOG_ITEMS,
  findShippingOverride,
  type ExtendedMarketplaceItem,
  getAvailableDocuments,
  getCategoryFulfillmentInfo,
  INITIAL_LICENSED_VENUES,
  LICENSE_PACKAGE_CATALOG_ITEMS,
  LICENSING_REGULATION_POINTS,
  MARKETPLACE_TABS,
  type MarketplaceTabId,
  MTC_BRAND_CONFIG,
  MTC_CATEGORIES,
  type MtcCategoryId,
  type PricingRuleSet,
  type PublishedLicensedVenue,
  resolveMtcCategoryForItem,
  type ShippingOverrideRule,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import {
  getNearbyPointsForCountry,
  PRODUCT_CLINICAL_INFO,
} from '../data/extendedData';
import { EXCLUSIVE_PHARMACY_OFFERS } from '../data/escrowBillingConfig';
import { formatMoneyFromPln } from '../data/globalizationData';
import { ALL_COUNTRIES, MARKETPLACE_CATALOG } from '../data/mmtData';
import { publicAsset } from '../pagesAsset';
import { getWorldMedicalServiceRates } from '../data/world192Countries';
import type {
  CountryCannabisProfile,
  CurrencyCode,
  LiveCourier,
  MarketplaceItem,
  MarketplaceOrder,
  NearbyPoint,
  UserRole,
} from '../types/mmt';
import { LiveMapWidget } from './LiveMapWidget';
import { RESPONSIBILITY_MODEL_CLAUSES, SocialOfferStudio } from './SocialOfferStudio';

interface MarketplaceViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  role: UserRole;
  userAge: number;
  hasValidPrescription: boolean;
  seniorDiscountPercent: number;
  orders: MarketplaceOrder[];
  licensedVenues?: PublishedLicensedVenue[];
  customCatalogItems?: ExtendedMarketplaceItem[];
  shippingOverrides?: ShippingOverrideRule[];
  pricingRules?: PricingRuleSet;
  worldCountryCode?: string;
  currency?: CurrencyCode;
  depositPaid?: boolean;
  fullPaid?: boolean;
  activeSubTab?: MarketplaceTabId;
  onChangeSubTab?: (tab: MarketplaceTabId) => void;
  onToggleDepositPaid?: (next: boolean) => void;
  onToggleFullPaid?: (next: boolean) => void;
  onOpenAdminPanel?: () => void;
  onCreateOrder: (item: MarketplaceItem, pharmacyName?: string) => void;
  onRemoveOrder: (orderId: string) => void;
  onAssignCourierToErx: (courier: LiveCourier) => void;
  onNotify: (message: string) => void;
}

const ProductImage: React.FC<{ item: MarketplaceItem; blocked: boolean }> = ({ item, blocked }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#EBF1ED] px-4 text-center text-[#43544B]">
        <Package className="h-7 w-7 text-[#0F5A38]/70" aria-hidden="true" />
        <span className="mt-2 text-xs font-medium">{item.categoryLabel}</span>
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EBF1ED]">
      <img
        src={item.imageUrl}
        alt={item.imageAlt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-200 ${
          blocked ? 'grayscale opacity-80' : 'group-hover:scale-[1.02]'
        }`}
      />
    </div>
  );
};

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  title,
  activeCountry,
  userAge,
  hasValidPrescription,
  seniorDiscountPercent,
  orders,
  licensedVenues = INITIAL_LICENSED_VENUES,
  customCatalogItems = [],
  shippingOverrides = [],
  pricingRules = DEFAULT_PRICING_RULES,
  worldCountryCode,
  currency = 'PLN',
  depositPaid = false,
  fullPaid = false,
  activeSubTab,
  onChangeSubTab,
  onToggleDepositPaid,
  onToggleFullPaid,
  onOpenAdminPanel,
  onCreateOrder,
  onRemoveOrder,
  onAssignCourierToErx,
  onNotify,
}) => {
  const [internalTab, setInternalTab] = useState<MarketplaceTabId>('katalog');
  const currentTab = activeSubTab ?? internalTab;
  const setTab = (next: MarketplaceTabId) => {
    setInternalTab(next);
    onChangeSubTab?.(next);
  };

  const [selectedMtcCategory, setSelectedMtcCategory] = useState<'ALL' | MtcCategoryId>('ALL');
  const [venueStockFilter, setVenueStockFilter] = useState<'ALL' | 'WITH_STOCK' | 'WITHOUT_STOCK'>('ALL');
  const [venueCountryFilter, setVenueCountryFilter] = useState<string>('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'ALLOWED' | 'BLOCKED'>(
    'ALL'
  );
  const [showLiveMap, setShowLiveMap] = useState<boolean>(true);
  const [selectedPharmacyName, setSelectedPharmacyName] = useState<string>('');
  const [infoModalItem, setInfoModalItem] = useState<MarketplaceItem | null>(null);
  const [stockModalItem, setStockModalItem] = useState<MarketplaceItem | null>(null);
  const [showSocialStudio, setShowSocialStudio] = useState<boolean>(false);

  const effectiveWorldCode = (worldCountryCode || activeCountry.code).toUpperCase();

  const pricedVenues = useMemo(
    () => licensedVenues.map((v) => applyPricingRulesToVenue(v, pricingRules)),
    [licensedVenues, pricingRules]
  );

  const pricedPackageItems = useMemo<ExtendedMarketplaceItem[]>(() => {
    return LICENSE_PACKAGE_CATALOG_ITEMS.map((pkg) => {
      const venueMatch = pricedVenues.find(
        (v) => pkg.id === `lic-pkg-${v.venueCode.toLowerCase()}`
      );
      if (!venueMatch || typeof venueMatch.licenseFeePln !== 'number') return pkg;
      return {
        ...pkg,
        pricePln: venueMatch.deposit20Pln ?? Math.round(venueMatch.licenseFeePln * 0.2),
        unitLabel: `Licencja: ${venueMatch.licenseFeePln.toLocaleString('pl-PL')} PLN · Wstępna: ${(venueMatch.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN · Mies.: ${(venueMatch.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN · Obrót: ${(venueMatch.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%`,
      };
    });
  }, [pricedVenues]);

  const worldMedicalRates = useMemo(
    () => getWorldMedicalServiceRates(effectiveWorldCode),
    [effectiveWorldCode]
  );

  const nearbyPoints = useMemo(
    () => getNearbyPointsForCountry(activeCountry.code),
    [activeCountry.code]
  );

  const allCatalogItems = useMemo(
    () => [
      ...customCatalogItems,
      ...pricedPackageItems,
      ...MARKETPLACE_CATALOG,
      ...EXTRA_MTC_CATALOG_ITEMS,
    ],
    [customCatalogItems, pricedPackageItems]
  );

  const handleReserveVenuePackage = (venue: PublishedLicensedVenue) => {
    const priced = applyPricingRulesToVenue(venue, pricingRules);
    const pkgItem =
      pricedPackageItems.find((p) => p.id === `lic-pkg-${priced.venueCode.toLowerCase()}`) ?? {
        id: `lic-pkg-${priced.venueCode.toLowerCase()}-${priced.id}`,
        name: `${priced.title} — Rezerwacja licencji (zaliczka 20%)`,
        category: 'MEDICAL_SUPPLY' as const,
        categoryLabel: 'Pakiet Licencyjny',
        requiresPrescription: false,
        minAge: 18,
        pricePln: priced.deposit20Pln ?? Math.round((priced.licenseFeePln ?? 100000) * 0.2),
        coldChainRequired: false,
        unitLabel: `Licencja: ${(priced.licenseFeePln ?? 100000).toLocaleString('pl-PL')} PLN · ~${priced.estimatedAreaM2} m²`,
        imageUrl: priced.gallery[0] ?? '',
        imageAlt: priced.title,
      };
    onCreateOrder(pkgItem, `MTC Grupa — Pakiet ${priced.venueCode} (${priced.countryCode})`);
  };

  const checkItemEligibility = (item: MarketplaceItem) => {
    const reasons: string[] = [];
    const mtcCat = resolveMtcCategoryForItem(item);
    const minReqAge =
      activeCountry.code === 'US' && (mtcCat === 'akcesoria-palaczy' || mtcCat === 'waporyzatory')
        ? Math.max(item.minAge, 21)
        : item.minAge;
    if (userAge < minReqAge) {
      reasons.push(`Wymagany wiek: ${minReqAge}+ lat`);
    }
    const override = findShippingOverride(effectiveWorldCode, mtcCat, shippingOverrides);
    if (override) {
      if (override.blocked) {
        reasons.push(`Blokada administracyjna wysyłki (${effectiveWorldCode})`);
      }
    } else if (activeCountry.shippingRestrictedProducts.includes(item.category)) {
      reasons.push(`Blokada wysyłkowa w kraju ${activeCountry.code}`);
    }
    if (item.requiresPrescription && !hasValidPrescription) {
      reasons.push('Brak zweryfikowanej e-recepty');
    }
    return {
      allowed: reasons.length === 0,
      reasons,
      mtcCat,
    };
  };

  const catalogWithEligibility = useMemo(() => {
    return allCatalogItems.map((item) => ({
      item,
      eligibility: checkItemEligibility(item),
    }));
  }, [allCatalogItems, activeCountry, userAge, hasValidPrescription, shippingOverrides, effectiveWorldCode]);

  const displayedCatalog = useMemo(() => {
    return catalogWithEligibility.filter((x) => {
      if (selectedMtcCategory !== 'ALL' && x.eligibility.mtcCat !== selectedMtcCategory) {
        return false;
      }
      if (availabilityFilter === 'ALLOWED' && !x.eligibility.allowed) return false;
      if (availabilityFilter === 'BLOCKED' && x.eligibility.allowed) return false;
      return true;
    });
  }, [catalogWithEligibility, selectedMtcCategory, availabilityFilter]);

  const filteredVenues = useMemo(() => {
    const q = venueCountryFilter.trim().toLowerCase();
    return pricedVenues.filter((v) => {
      if (venueStockFilter !== 'ALL' && v.stockMode !== venueStockFilter) return false;
      if (q && !`${v.countryCode} ${v.venueCode} ${v.title} ${v.formatType}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [pricedVenues, venueStockFilter, venueCountryFilter]);

  const unlockedDocs = useMemo(
    () => getAvailableDocuments({ depositPaid, fullPaid }),
    [depositPaid, fullPaid]
  );
  const unlockedDocIds = useMemo(() => new Set(unlockedDocs.map((d) => d.id)), [unlockedDocs]);

  const allowedCount = catalogWithEligibility.filter((x) => x.eligibility.allowed).length;
  const blockedCount = catalogWithEligibility.length - allowedCount;
  const totalOrdersPln = orders.reduce((acc, o) => acc + o.finalPricePln, 0);

  const countInStockPoints = (itemId: string) =>
    nearbyPoints.filter(
      (p) => p.stock[itemId] === 'IN_STOCK' || p.stock[itemId] === 'LOW'
    ).length;

  const getAllowedCountriesForItem = (item: MarketplaceItem) =>
    ALL_COUNTRIES.filter((c) => !c.shippingRestrictedProducts.includes(item.category));

  const handleSelectPharmacyFromMap = (point: NearbyPoint) => {
    setSelectedPharmacyName(point.name);
    onNotify(`Wybrano punkt realizacji: ${point.name} (${point.distanceKm} km).`);
  };

  const selectedCategoryRule =
    selectedMtcCategory === 'ALL'
      ? null
      : evaluateMtcCategoryRule(selectedMtcCategory, activeCountry, userAge, shippingOverrides);

  return (
    <div className="space-y-6">
      {/* MTC Brand Bar & 3-Tab Switcher */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#DCE3DF] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0F5A38]">
            {MTC_BRAND_CONFIG.brand}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#43544B]">
            <span>
              Operator: <strong className="text-[#0F1B15]">{MTC_BRAND_CONFIG.operator}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${MTC_BRAND_CONFIG.contact}`}
              className="font-mono text-[#0F5A38] hover:underline"
            >
              {MTC_BRAND_CONFIG.contact}
            </a>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Baza: {MTC_BRAND_CONFIG.databaseCountriesCount} krajów</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EFEC] p-1"
            role="tablist"
            aria-label="Zakładki Marketplace MTC"
          >
            {MARKETPLACE_TABS.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0F5A38] text-white shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  {tab.id === 'katalog' && <Package className="h-3.5 w-3.5" aria-hidden="true" />}
                  {tab.id === 'lokale-licencyjne' && (
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {tab.id === 'licencje' && <FileText className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{tab.label}</span>
                  {tab.id === 'lokale-licencyjne' && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white text-[#0F1B15]'
                      }`}
                    >
                      {licensedVenues.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1B15] hover:border-[#0F5A38] hover:text-[#0F5A38] whitespace-nowrap"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Panel Admina</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: KATALOG */}
      {currentTab === 'katalog' && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
                {title} — {activeCountry.countryName}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
                {activeCountry.legalNote} Silnik automatycznie blokuje wysyłkę w krajach z
                ograniczeniami, pozostawiając pełną kartę informacyjną produktu i jego działania
                (system globalny dla rynków medycznych i rekreacyjnych).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setShowLiveMap((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F1B15] hover:border-[#0F5A38] whitespace-nowrap"
              >
                <MapIcon className="h-3.5 w-3.5 text-[#0F5A38]" aria-hidden="true" />
                <span>{showLiveMap ? 'Ukryj mini-mapę' : 'Pokaż mini-mapę'}</span>
              </button>

              <div
                className="flex items-center gap-1 rounded-lg bg-[#E9EFEC] p-1"
                role="group"
                aria-label="Filtruj dostępność produktów"
              >
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter('ALL')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    availabilityFilter === 'ALL'
                      ? 'bg-white text-[#0F1B15] shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  Wszystkie ({catalogWithEligibility.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter('ALLOWED')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    availabilityFilter === 'ALLOWED'
                      ? 'bg-white text-[#0F1B15] shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  Dostępne ({allowedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter('BLOCKED')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    availabilityFilter === 'BLOCKED'
                      ? 'bg-white text-[#0F1B15] shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  Zablokowane ({blockedCount})
                </button>
              </div>
            </div>
          </div>

          {/* 6 MTC Category Pills + Live Jurisdiction Rule Banner */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kategorie katalogu MTC">
              <button
                type="button"
                onClick={() => setSelectedMtcCategory('ALL')}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedMtcCategory === 'ALL'
                    ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                    : 'border-[#DCE3DF] bg-white text-[#43544B] hover:border-[#0F5A38] hover:text-[#0F1B15]'
                }`}
              >
                Wszystkie kategorie ({catalogWithEligibility.length})
              </button>
              {MTC_CATEGORIES.map((cat) => {
                const count = catalogWithEligibility.filter(
                  (x) => x.eligibility.mtcCat === cat.id
                ).length;
                const rule = evaluateMtcCategoryRule(
                  cat.id,
                  activeCountry,
                  userAge,
                  shippingOverrides
                );
                const isSelected = selectedMtcCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedMtcCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                        : 'border-[#DCE3DF] bg-white text-[#43544B] hover:border-[#0F5A38] hover:text-[#0F1B15]'
                    }`}
                    title={`${cat.ruleLabel} (${cat.jurisdiction_rule})`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        rule.status === 'BLOCKED'
                          ? 'bg-red-500'
                          : rule.status === 'LIMITED'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{cat.label}</span>
                    <span className="tabular-nums opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>

            {selectedCategoryRule && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2 text-xs ${
                  selectedCategoryRule.status === 'BLOCKED'
                    ? 'border-[#EBCACA] bg-[#FEF5F5] text-red-900'
                    : selectedCategoryRule.status === 'LIMITED'
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-[#DCE3DF] bg-[#F2F8F5] text-emerald-900'
                }`}
              >
                <div>
                  <strong className="font-semibold">
                    Reguła dla {activeCountry.countryName} ({activeCountry.code}):
                  </strong>{' '}
                  {selectedCategoryRule.note}
                </div>
                <span className="font-mono text-[11px] opacity-80">
                  {MTC_CATEGORIES.find((c) => c.id === selectedMtcCategory)?.jurisdiction_rule}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE3DF] bg-[#F8FAF9] px-4 py-2.5 text-xs text-[#25352D]">
              <span>
                <strong className="font-semibold text-[#0F1B15]">Zasada realizacji:</strong>{' '}
                Leki bez recepty (OTC), wyposażenie medyczno-pielęgniarskie, sprzęt gabinetowy i
                akcesoria wysyłamy bezpośrednio / B2B.{' '}
                <strong className="font-semibold text-[#0F5A38]">
                  Leki receptowe (Rx / THC) realizuje wyłącznie kurier medyczny z systemu MMT
                </strong>{' '}
                poprzez dostęp do udostępnionej e-recepty klienta (brak zwykłej wysyłki paczkowej).
              </span>
            </div>
          </div>

          {/* Live Pharmacy & Courier Mini-Map */}
          {showLiveMap && (
            <LiveMapWidget
              countryCode={activeCountry.code}
              countryName={activeCountry.countryName}
              highlightedProductId={stockModalItem?.id}
              onAssignCourier={onAssignCourierToErx}
              onSelectPharmacy={handleSelectPharmacyFromMap}
              onNotify={onNotify}
            />
          )}

          {/* Selected Pharmacy / Senior Discount Note */}
          {(selectedPharmacyName || seniorDiscountPercent > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE3DF] bg-[#F2F8F5] px-4 py-2.5 text-xs text-[#25352D]">
              <div>
                {selectedPharmacyName ? (
                  <span>
                    Wybrana placówka odbioru:{' '}
                    <strong className="text-[#0F1B15]">{selectedPharmacyName}</strong>
                  </span>
                ) : (
                  <span>Automatyczny wybór najbliższej apteki partnerskiej.</span>
                )}
              </div>
              {seniorDiscountPercent > 0 && (
                <span className="font-semibold text-emerald-800 tabular-nums">
                  Aktywny rabat senioralny: −{seniorDiscountPercent}% na kwalifikowane produkty i
                  dowóz
                </span>
              )}
            </div>
          )}

          {/* Product Grid */}
          {displayedCatalog.length === 0 ? (
            <div className="rounded-lg border border-[#DCE3DF] bg-white px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#0F1B15]">
                Brak pozycji w wybranym filtrze dla kraju {activeCountry.countryName}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAvailabilityFilter('ALL');
                  setSelectedMtcCategory('ALL');
                }}
                className="mt-3 rounded-lg bg-[#0F5A38] px-4 py-2 text-xs font-medium text-white hover:bg-[#0B452B]"
              >
                Pokaż cały katalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {displayedCatalog.map(({ item, eligibility }) => {
                const stockPts = countInStockPoints(item.id);
                const info = PRODUCT_CLINICAL_INFO[item.id];
                const profileSnippet = info
                  ? info.thcRange.split('(')[0].trim()
                  : MTC_CATEGORIES.find((c) => c.id === eligibility.mtcCat)?.ruleLabel ??
                    'Weryfikacja lokalna';
                const discountedPrice =
                  seniorDiscountPercent > 0
                    ? Math.round(item.pricePln * (1 - seniorDiscountPercent / 100))
                    : item.pricePln;

                  const fulfillment = getCategoryFulfillmentInfo(
                    eligibility.mtcCat,
                    item.requiresPrescription
                  );

                return (
                  <article
                    key={item.id}
                    className={`group flex flex-col overflow-hidden rounded-lg border transition-colors ${
                      eligibility.allowed
                        ? 'border-[#DCE3DF] bg-white hover:border-[#9EB2A7]'
                        : 'border-[#EBCACA] bg-[#FEF9F9]'
                    }`}
                  >
                    <ProductImage item={item} blocked={!eligibility.allowed} />

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64756C]">
                        <span>{item.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Wiek {item.minAge}+</span>
                        {item.requiresPrescription && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#0F1B15]">e-Recepta (Rx)</span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-1.5 text-base font-semibold text-[#0F1B15]">{item.name}</h2>
                      <p className="mt-1 text-xs text-[#43544B]">
                        {item.unitLabel} · {profileSnippet}
                      </p>

                      <div className="mt-2 rounded-md border border-[#E7ECE9] bg-[#F8FAF9] px-2.5 py-1.5 text-[11px] text-[#25352D]">
                        <strong
                          className={
                            fulfillment.mode === 'MEDICAL_COURIER_ERX'
                              ? 'text-[#0F5A38]'
                              : 'text-[#0F1B15]'
                          }
                        >
                          {fulfillment.badgeLabel}:
                        </strong>{' '}
                        {fulfillment.mode === 'MEDICAL_COURIER_ERX'
                          ? 'odbiór przez kuriera medycznego na podstawie udostępnionej e-recepty klienta.'
                          : fulfillment.mode === 'B2B_LOGISTICS'
                            ? 'spedycja B2B dla gabinetów, pielęgniarek i aptek.'
                            : 'standardowa wysyłka sprzedażowa (bez e-recepty).'}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#43544B]">
                        <span className="inline-flex items-center gap-1">
                          {item.coldChainRequired ? (
                            <>
                              <Snowflake className="h-3.5 w-3.5 text-[#0F5A38]" aria-hidden="true" />
                              <span>Chłodnia 2–8°C</span>
                            </>
                          ) : (
                            <>
                              <Truck className="h-3.5 w-3.5 text-[#64756C]" aria-hidden="true" />
                              <span>
                                {fulfillment.mode === 'MEDICAL_COURIER_ERX'
                                  ? 'Kurier medyczny'
                                  : fulfillment.mode === 'B2B_LOGISTICS'
                                    ? 'Logistyka B2B'
                                    : 'Wysyłka standard'}
                              </span>
                            </>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Building2 className="h-3.5 w-3.5 text-[#64756C]" aria-hidden="true" />
                          <span>W {stockPts} placówkach</span>
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setInfoModalItem(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#DCE3DF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1B15] hover:border-[#0F5A38] hover:text-[#0F5A38]"
                        >
                          <Info className="h-3 w-3" aria-hidden="true" />
                          <span>Działanie i skład</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStockModalItem(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#DCE3DF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1B15] hover:border-[#0F5A38] hover:text-[#0F5A38]"
                        >
                          <Building2 className="h-3 w-3" aria-hidden="true" />
                          <span>Sprawdź w aptekach</span>
                        </button>
                      </div>

                      <div className="mt-auto pt-4">
                        <div className="flex items-baseline justify-between border-t border-[#E7ECE9] pt-4">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-lg font-semibold text-[#0F1B15] tabular-nums">
                              {discountedPrice} PLN
                            </span>
                            {seniorDiscountPercent > 0 && (
                              <span className="font-mono text-xs text-[#64756C] line-through tabular-nums">
                                {item.pricePln} PLN
                              </span>
                            )}
                          </div>
                          {eligibility.allowed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Dostępne ({activeCountry.code})</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-800">
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Wysyłka zablokowana</span>
                            </span>
                          )}
                        </div>

                        {eligibility.allowed ? (
                          <button
                            type="button"
                            onClick={() => onCreateOrder(item, selectedPharmacyName || undefined)}
                            className="mt-3 w-full rounded-lg bg-[#0F5A38] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B]"
                          >
                            {fulfillment.mode === 'MEDICAL_COURIER_ERX'
                              ? 'Zleć kurierowi medycznemu (udostępnij e-receptę)'
                              : fulfillment.mode === 'B2B_LOGISTICS'
                                ? 'Zamów wyposażenie / wysyłkę B2B'
                                : 'Zleć wysyłkę bezpośrednią'}
                          </button>
                        ) : (
                          <div className="mt-3 rounded-md border border-[#EBCACA] bg-white px-3 py-2 text-xs leading-relaxed text-red-800">
                            <span className="font-semibold">Zamówienie zablokowane: </span>
                            {eligibility.reasons.join('; ')}.{' '}
                            <button
                              type="button"
                              onClick={() => setInfoModalItem(item)}
                              className="font-semibold underline hover:text-red-950"
                            >
                              Zobacz kartę informacyjną
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Active Dispatch Orders Register */}
          <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
            <div className="flex flex-col gap-1 border-b border-[#DCE3DF] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#0F1B15]">
                  Zarejestrowane zlecenia realizacji
                </h2>
                <p className="text-xs text-[#64756C]">
                  Kierowane do licencjonowanych aptek partnerskich i zweryfikowanych kurierów EV.
                </p>
              </div>
              {orders.length > 0 && (
                <div className="font-mono text-sm font-semibold text-[#0F1B15] tabular-nums">
                  Suma: {totalOrdersPln} PLN ({orders.length})
                </div>
              )}
            </div>

            {orders.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-[#64756C]">
                Brak aktywnych zleceń w bieżącej sesji. Wybierz dostępny produkt powyżej i kliknij
                „Zleć realizację / dostawę”.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] text-xs font-semibold text-[#43544B]">
                      <th className="px-5 py-3">Nr zlecenia</th>
                      <th className="px-5 py-3">Produkt</th>
                      <th className="px-5 py-3">Placówka / Kraj</th>
                      <th className="px-5 py-3">Transport</th>
                      <th className="px-5 py-3 text-right">Kwota</th>
                      <th className="px-5 py-3 text-right">Godzina</th>
                      <th className="px-5 py-3 text-right">Akcja</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7ECE9]">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAFBFB]">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0F5A38] tabular-nums">
                          {order.id}
                        </td>
                        <td className="px-5 py-3 font-medium text-[#0F1B15]">{order.itemName}</td>
                        <td className="px-5 py-3 text-xs text-[#43544B]">
                          <div>{order.pharmacyName || 'Najbliższa apteka partnerska'}</div>
                          <div className="text-[#64756C]">
                            {order.countryName} ({order.jurisdictionCode})
                          </div>
                        </td>
                        <td className="px-5 py-3 text-[#43544B]">
                          {order.coldChainRequired ? 'Chłodnia 2–8°C' : 'Standard'}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-medium text-[#0F1B15] tabular-nums">
                          {order.finalPricePln} PLN
                          {order.discountPercent > 0 && (
                            <span className="ml-1 text-[11px] text-emerald-800">
                              (−{order.discountPercent}%)
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-[#64756C] tabular-nums">
                          {order.createdAt}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveOrder(order.id)}
                            aria-label={`Anuluj zlecenie ${order.id}`}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Anuluj</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: LOKALE LICENCYJNE */}
      {currentTab === 'lokale-licencyjne' && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
                Lokale Licencyjne — Galeria i Koncepty
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
                Model zero własnych lokali: {MTC_BRAND_CONFIG.brand} dostarcza dokumentację,
                projekty wnętrz, spisy umeblowania i wyposażenia (BOM) oraz opcjonalne zaopatrzenie
                startowe. Nowe obiekty możesz dodać z analizą Gemini Vision AI w Panelu Admina.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={venueCountryFilter}
                onChange={(e) => setVenueCountryFilter(e.target.value)}
                placeholder="Szukaj kraju lub kodu (np. NL, A2)"
                className="rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs text-[#0F1B15] placeholder:text-[#64756C] focus:border-[#0F5A38] focus:outline-none"
              />
              <div className="flex items-center gap-1 rounded-lg bg-[#E9EFEC] p-1">
                {(['ALL', 'WITH_STOCK', 'WITHOUT_STOCK'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setVenueStockFilter(mode)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      venueStockFilter === mode
                        ? 'bg-white text-[#0F1B15] shadow-xs'
                        : 'text-[#43544B] hover:text-[#0F1B15]'
                    }`}
                  >
                    {mode === 'ALL'
                      ? 'Wszystkie'
                      : mode === 'WITH_STOCK'
                        ? 'Z towarem'
                        : 'Bez towaru'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Responsibility Model Banner */}
          <div className="rounded-lg border border-[#CFE0D6] bg-[#F2F8F5] px-4 py-3 text-xs text-[#25352D]">
            <div className="font-semibold text-[#0F1B15]">
              Model odpowiedzialności i zakupu licencji ({MTC_BRAND_CONFIG.brand})
            </div>
            <ul className="mt-1.5 grid grid-cols-1 gap-1 md:grid-cols-2">
              {RESPONSIBILITY_MODEL_CLAUSES.map((clause) => (
                <li key={clause} className="leading-relaxed">
                  • {clause}
                </li>
              ))}
            </ul>
          </div>

          {filteredVenues.length === 0 ? (
            <div className="rounded-lg border border-[#DCE3DF] bg-white px-6 py-12 text-center text-xs text-[#64756C]">
              Brak opublikowanych lokali spełniających wybrane kryteria.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredVenues.map((venue) => (
                <article
                  key={venue.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#DCE3DF] bg-white"
                >
                  {venue.gallery.length > 0 && (
                    <div className="grid grid-cols-2 gap-1 bg-[#EBF1ED]">
                      {venue.gallery.slice(0, 2).map((src, idx) => (
                        <div
                          key={`${venue.id}-img-${idx}`}
                          className={`relative aspect-[16/10] overflow-hidden ${
                            venue.gallery.length === 1 ? 'col-span-2' : ''
                          }`}
                        >
                          <img
                            src={src}
                            alt={`${venue.title} — zdjęcie ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded bg-[#0F5A38] px-2 py-0.5 font-mono font-semibold text-white">
                          {venue.venueCode}
                        </span>
                        <span className="rounded border border-[#DCE3DF] bg-[#F5F7F6] px-2 py-0.5 font-mono font-semibold text-[#0F1B15]">
                          {venue.countryCode}
                        </span>
                        <span className="rounded border border-[#DCE3DF] bg-white px-2 py-0.5 text-[#43544B]">
                          {VENUE_FORMAT_LABELS[venue.formatType]}
                        </span>
                        <span className="tabular-nums text-[#64756C]">
                          ~{venue.estimatedAreaM2} m²
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {venue.aiAnalyzed && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#E9F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#0F5A38]">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            AI Vision
                          </span>
                        )}
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            venue.stockMode === 'WITH_STOCK'
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-[#F5F7F6] text-[#43544B]'
                          }`}
                        >
                          {venue.stockMode === 'WITH_STOCK' ? 'Z asortymentem' : 'Bez asortymentu'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h2 className="text-base font-semibold text-[#0F1B15]">{venue.title}</h2>
                      <p className="mt-1 text-xs leading-relaxed text-[#43544B]">
                        {venue.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-[#E7ECE9] pt-3 text-xs sm:grid-cols-2">
                      <div>
                        <div className="font-semibold text-[#0F1B15]">Umeblowanie</div>
                        <ul className="mt-1 space-y-0.5 text-[#43544B]">
                          {venue.furnitureList.slice(0, 5).map((item, i) => (
                            <li key={i}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-[#0F1B15]">Wyposażenie techniczne</div>
                        <ul className="mt-1 space-y-0.5 text-[#43544B]">
                          {venue.equipmentList.slice(0, 5).map((item, i) => (
                            <li key={i}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-md border border-[#DCE3DF] bg-[#F5F7F6] px-3 py-2 text-[11px] leading-relaxed text-[#43544B]">
                      <strong className="text-[#0F1B15]">Zgodność ({venue.countryCode}):</strong>{' '}
                      {venue.complianceNotes}
                    </div>

                    {typeof venue.licenseFeePln === 'number' && (
                      <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#CFE0D6] bg-[#F2F8F5] p-3 text-[11px] sm:grid-cols-3">
                        <div>
                          <div className="text-[#43544B]">Licencja (100%)</div>
                          <div className="font-mono font-bold text-[#0F1B15] tabular-nums">
                            {venue.licenseFeePln.toLocaleString('pl-PL')} PLN
                          </div>
                        </div>
                        <div>
                          <div className="text-[#43544B]">Zaliczka 20%</div>
                          <div className="font-mono font-bold text-[#0F5A38] tabular-nums">
                            {(venue.deposit20Pln ?? Math.round(venue.licenseFeePln * 0.2)).toLocaleString('pl-PL')} PLN
                          </div>
                        </div>
                        <div>
                          <div className="text-[#43544B]">Opłata wstępna</div>
                          <div className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                            {(venue.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN
                          </div>
                        </div>
                        <div>
                          <div className="text-[#43544B]">Opłata miesięczna</div>
                          <div className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                            {(venue.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN/mies.
                          </div>
                        </div>
                        <div>
                          <div className="text-[#43544B]">Procent od obrotu</div>
                          <div className="font-mono font-bold text-[#0F5A38] tabular-nums">
                            {(venue.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[#43544B]">Adaptacja / BOM</div>
                          <div className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                            ~{(venue.fitoutEstimatePln ?? 0).toLocaleString('pl-PL')} PLN
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                      <span className="font-mono text-[11px] text-[#64756C]">
                        Dodano: {venue.createdAt}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReserveVenuePackage(venue)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5A38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B452B]"
                        >
                          <span>Zarezerwuj pakiet (20%)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('licencje')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1B15] hover:border-[#0F5A38]"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Dokumenty</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LICENCJE */}
      {currentTab === 'licencje' && (
        <div className="space-y-6">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
              Regulamin Licencyjny i Dokumenty (3 Poziomy)
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
              Operator: <strong>{MTC_BRAND_CONFIG.operator}</strong> · Kontakt:{' '}
              <a
                href={`mailto:${MTC_BRAND_CONFIG.contact}`}
                className="font-mono text-[#0F5A38] hover:underline"
              >
                {MTC_BRAND_CONFIG.contact}
              </a>{' '}
              · Baza regulacyjna: {MTC_BRAND_CONFIG.databaseCountriesCount} krajów.
            </p>
          </div>

          {/* Pricing Comparison Table for 6 License Packages */}
          <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
            <div className="border-b border-[#DCE3DF] px-5 py-4">
              <h2 className="text-base font-semibold text-[#0F1B15]">
                Wycena pakietów licencyjnych — Galeria 6 formatów
              </h2>
              <p className="mt-0.5 text-xs text-[#64756C]">
                Wszystkie ceny netto. Płatność w 2 transzach: 20% zaliczki (Umowa Przedumowna) + 80%
                przy odbiorze dokumentacji i projektu (Umowa Końcowa).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] font-semibold text-[#43544B]">
                    <th className="px-4 py-3">Format / Galeria</th>
                    <th className="px-3 py-3">Metraż</th>
                    <th className="px-3 py-3 text-right">Licencja (100%)</th>
                    <th className="px-3 py-3 text-right">Zaliczka 20%</th>
                    <th className="px-3 py-3 text-right">Opł. wstępna</th>
                    <th className="px-3 py-3 text-right">Opł. miesięczna</th>
                    <th className="px-3 py-3 text-right">% od obrotu</th>
                    <th className="px-3 py-3 text-right">Adaptacja / BOM</th>
                    <th className="px-4 py-3 text-right">Akcja</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECE9]">
                  {pricedVenues
                    .filter((v) => typeof v.licenseFeePln === 'number')
                    .map((v) => (
                      <tr key={`price-${v.id}`} className="hover:bg-[#FAFBFB]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {v.gallery[0] && (
                              <img
                                src={v.gallery[0]}
                                alt={v.title}
                                className="h-10 w-16 shrink-0 rounded object-cover"
                              />
                            )}
                            <div>
                              <div className="font-semibold text-[#0F1B15]">
                                <span className="mr-1.5 rounded bg-[#0F5A38] px-1.5 py-0.5 font-mono text-[10px] text-white">
                                  {v.venueCode}
                                </span>
                                {VENUE_FORMAT_LABELS[v.formatType]}
                              </div>
                              <div className="text-[11px] text-[#64756C]">
                                {v.countryCode} · {v.leadTimeWeeks ?? '6–10 tyg.'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#43544B]">
                          ~{v.estimatedAreaM2} m²
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-[#0F1B15]">
                          {(v.licenseFeePln ?? 0).toLocaleString('pl-PL')} PLN
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0F5A38]">
                          {(v.deposit20Pln ?? 0).toLocaleString('pl-PL')} PLN
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0F1B15]">
                          {(v.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#0F1B15]">
                          {(v.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN/m
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-[#0F5A38]">
                          {(v.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#43544B]">
                          ~{(v.fitoutEstimatePln ?? 0).toLocaleString('pl-PL')} PLN
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleReserveVenuePackage(v)}
                            className="rounded-md bg-[#0F5A38] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B452B] whitespace-nowrap"
                          >
                            Zarezerwuj 20%
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Exclusive Stationary Partner Pharmacy Announcement (Global e-Rx System) */}
          <section className="overflow-hidden rounded-lg border-2 border-[#0F5A38] bg-[#F2F8F5] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded bg-[#0F5A38] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide text-white uppercase">
                  Ogłoszenie na wyłączność · Globalny system e-Recept
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-[#0F1B15]">
                  Partnerstwo Wyłączne — Apteki Stacjonarne (Obsługa Kurierów Medycznych i e-Recept)
                </h2>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#25352D]">
                  Zbieramy partnerów aptecznych na <strong>wyłączność terytorialną</strong> do obsługi
                  aptek stacjonarnych w globalnym systemie e-recept MMT (rozliczenia escrow: karta
                  natychmiast lub termin B2B). <strong>Koszty wejścia początkowego są istotnie wyższe</strong>{' '}
                  niż przy zwykłych licencjach lokalnych ze względu na ochronę strefy i stały napływ
                  recept z platformy.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {EXCLUSIVE_PHARMACY_OFFERS.map((offer) => (
                <article
                  key={offer.id}
                  className="flex flex-col rounded-lg border border-[#CFE0D6] bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-[#0F5A38] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      {offer.tierCode}
                    </span>
                    <span className="text-[11px] font-semibold text-[#0F5A38]">
                      Obrót: {offer.turnoverPercent}%
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#0F1B15]">{offer.title}</h3>
                  <p className="mt-0.5 text-[11px] text-[#64756C]">{offer.regionLabel}</p>

                  <div className="mt-3 space-y-1 rounded-md border border-[#E7ECE9] bg-[#FAFBFB] p-3 font-mono text-[11px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#64756C]">Opłata wstępna:</span>
                      <strong className="text-[#0F1B15]">
                        {formatMoneyFromPln(offer.entryFeePln, currency)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64756C]">Pakiet wyłączności:</span>
                      <strong className="text-[#0F5A38]">
                        {formatMoneyFromPln(offer.licenseFeePln, currency)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64756C]">Zaliczka 20%:</span>
                      <span className="font-semibold text-[#0F1B15]">
                        {formatMoneyFromPln(offer.deposit20Pln, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-amber-800">
                      <span>vs zwykły lokal (wst.):</span>
                      <span>{formatMoneyFromPln(offer.compareLocalEntryPln, currency)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onCreateOrder(
                        {
                          id: `excl-${offer.tierCode.toLowerCase()}`,
                          name: `${offer.title} — Rezerwacja wyłączności (zaliczka 20%)`,
                          category: 'MEDICAL_SUPPLY',
                          categoryLabel: 'Wyłączność Apteczna',
                          requiresPrescription: false,
                          minAge: 18,
                          pricePln: offer.deposit20Pln,
                          coldChainRequired: false,
                          unitLabel: `Wyłączność: ${offer.licenseFeePln.toLocaleString('pl-PL')} PLN · Wstępna: ${offer.entryFeePln.toLocaleString('pl-PL')} PLN · Obrót: ${offer.turnoverPercent}%`,
                          imageUrl: '',
                          imageAlt: offer.title,
                        },
                        `MTC Grupa — Wyłączność Aptek Stacjonarnych (${offer.tierCode})`
                      )
                    }
                    className="mt-auto w-full rounded-md bg-[#0F5A38] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B452B]"
                  >
                    Zarezerwuj wyłączność (zaliczka 20%)
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* 5-point Regulation */}
          <section className="rounded-lg border border-[#DCE3DF] bg-white p-5">
            <h2 className="text-base font-semibold text-[#0F1B15]">
              Regulamin Licencyjny MMT / MTC Grupa (Dokument bezpłatny)
            </h2>
            <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#25352D]">
              {LICENSING_REGULATION_POINTS.map((point) => (
                <li
                  key={point}
                  className="rounded-md border border-[#E7ECE9] bg-[#FAFBFB] px-3.5 py-2.5"
                >
                  {point}
                </li>
              ))}
            </ol>

            <div className="mt-4 rounded-lg border border-[#CFE0D6] bg-[#F2F8F5] p-3.5 text-xs text-[#25352D]">
              <div className="font-semibold text-[#0F1B15]">
                Podział odpowiedzialności: hurtownie / licencjobiorca / MTC Grupa
              </div>
              <ul className="mt-1.5 space-y-1">
                {RESPONSIBILITY_MODEL_CLAUSES.map((clause) => (
                  <li key={clause}>• {clause}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* World Medical & Pharmacy Visit Price List */}
          <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3DF] px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#0F1B15]">
                  Cennik usług i wizyt medyczno-aptekarskich — {worldMedicalRates.country.name} ({worldMedicalRates.country.code})
                </h2>
                <p className="mt-0.5 text-xs text-[#64756C]">
                  Stawki skalowane dla wybranego kraju w bazie 192 jurysdykcji · wskaźnik rynku:{' '}
                  <span className="font-mono font-semibold text-[#0F1B15]">
                    ×{worldMedicalRates.country.rateMultiplier.toFixed(2)}
                  </span>
                </p>
              </div>
              <span className="rounded bg-[#E9F5EE] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F5A38]">
                {worldMedicalRates.country.region}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] font-semibold text-[#43544B]">
                    <th className="px-4 py-2.5">Usługa</th>
                    <th className="px-3 py-2.5">Kategoria</th>
                    <th className="px-3 py-2.5">Opis</th>
                    <th className="px-4 py-2.5 text-right">Stawka ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECE9]">
                  {worldMedicalRates.rates.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFBFB]">
                      <td className="px-4 py-2.5 font-medium text-[#0F1B15]">{r.serviceName}</td>
                      <td className="px-3 py-2.5 text-[#43544B]">{r.category}</td>
                      <td className="px-3 py-2.5 text-[#64756C]">{r.note}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#0F5A38] tabular-nums">
                        {formatMoneyFromPln(r.pricePln, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Toggleable Social Media Offer Studio */}
          <section className="rounded-lg border border-[#DCE3DF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F1B15]">
                  Udostępnianie ofert w social media i auto-tłumaczenie (192 kraje)
                </h2>
                <p className="mt-0.5 text-xs text-[#64756C]">
                  Generuj posty dopasowane do prawa kraju docelowego z listą rekomendowanych licencji i wymaganymi oznaczeniami.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSocialStudio((v) => !v)}
                className="rounded-lg bg-[#0F5A38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B452B]"
              >
                {showSocialStudio ? 'Ukryj generator social media' : 'Otwórz generator social media'}
              </button>
            </div>
            {showSocialStudio && (
              <div className="mt-4 rounded-xl bg-[#041418] p-4">
                <SocialOfferStudio
                  licensedVenues={pricedVenues}
                  initialCountryCode={effectiveWorldCode}
                  onNotify={onNotify}
                />
              </div>
            )}
          </section>

          {/* Interactive Payment Stage Toggles */}
          <section className="rounded-lg border border-[#DCE3DF] bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#0F1B15]">
                  Status odblokowania pakietu dokumentów
                </h2>
                <p className="text-xs text-[#64756C]">
                  Przełącz etapy płatności (podgląd testowy), aby sprawdzić udostępniane pliki z
                  manifestami i checklistami.
                </p>
              </div>
              <div className="font-mono text-xs font-semibold text-[#0F5A38] tabular-nums">
                Odblokowane: {unlockedDocs.length} /{' '}
                {DOCUMENT_TIERS.FREE.length +
                  DOCUMENT_TIERS.DEPOSIT_20.length +
                  DOCUMENT_TIERS.FULL_100.length}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DCE3DF] bg-[#FAFBFB] p-3.5 text-xs">
                <input
                  type="checkbox"
                  checked={depositPaid}
                  onChange={(e) => {
                    const next = e.target.checked;
                    onToggleDepositPaid?.(next);
                    if (!next && fullPaid) onToggleFullPaid?.(false);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
                />
                <span>
                  <span className="block font-semibold text-[#0F1B15]">
                    Zaliczka 20% opłacona (Umowa Partnerska Przedumowna)
                  </span>
                  <span className="text-[#64756C]">
                    Odblokowuje pakiet przedumowny i harmonogram adaptacji.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DCE3DF] bg-[#FAFBFB] p-3.5 text-xs">
                <input
                  type="checkbox"
                  checked={fullPaid}
                  onChange={(e) => {
                    const next = e.target.checked;
                    onToggleFullPaid?.(next);
                    if (next && !depositPaid) onToggleDepositPaid?.(true);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
                />
                <span>
                  <span className="block font-semibold text-[#0F1B15]">
                    Dopłata 80% / 100% opłacona (Umowa Końcowa)
                  </span>
                  <span className="text-[#64756C]">
                    Odblokowuje umowę końcową, protokół odbioru oraz spis umeblowania (BOM).
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* 3-Tier Document Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[
              {
                key: 'FREE' as const,
                heading: 'Poziom 1: Bezpłatne (FREE)',
                subtitle: 'Dostępne dla każdego przed umową',
                items: DOCUMENT_TIERS.FREE,
              },
              {
                key: 'DEPOSIT_20' as const,
                heading: 'Poziom 2: Zaliczka 20%',
                subtitle: 'Wymaga opłacenia Umowy Przedumownej',
                items: DOCUMENT_TIERS.DEPOSIT_20,
              },
              {
                key: 'FULL_100' as const,
                heading: 'Poziom 3: Pełna płatność (100%)',
                subtitle: 'Wymaga dopłaty 80% przy odbiorze',
                items: DOCUMENT_TIERS.FULL_100,
              },
            ].map((group) => (
              <section
                key={group.key}
                className="flex flex-col rounded-lg border border-[#DCE3DF] bg-white p-5"
              >
                <h3 className="text-sm font-semibold text-[#0F1B15]">{group.heading}</h3>
                <p className="mt-0.5 text-xs text-[#64756C]">{group.subtitle}</p>

                <ul className="mt-4 space-y-2.5">
                  {group.items.map((doc) => {
                    const isUnlocked = unlockedDocIds.has(doc.id);
                    return (
                      <li
                        key={doc.id}
                        className={`flex flex-col gap-2 rounded-lg border p-3 text-xs ${
                          isUnlocked
                            ? 'border-[#CFE0D6] bg-[#F2F8F5]'
                            : 'border-[#E7ECE9] bg-[#FAFBFB] opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#0F1B15]">{doc.title}</span>
                          {isUnlocked ? (
                            <Unlock
                              className="h-3.5 w-3.5 shrink-0 text-[#0F5A38]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Lock
                              className="h-3.5 w-3.5 shrink-0 text-[#64756C]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[10px] text-[#64756C]">
                            {doc.path}
                          </span>
                          {isUnlocked ? (
                            <a
                              href={publicAsset(doc.path)}
                              download
                              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#0F5A38] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0B452B]"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>Pobierz</span>
                            </a>
                          ) : (
                            <span className="shrink-0 text-[10px] font-semibold text-[#64756C]">
                              Zablokowane
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* Global Product Clinical Info Modal (Always accessible, even for shipping-blocked products!) */}
      {infoModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Informacje o produkcie: ${infoModalItem.name}`}
          onClick={() => setInfoModalItem(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#DCE3DF] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE3DF] bg-[#F2F8F5] px-6 py-4">
              <div>
                <div className="text-xs text-[#43544B]">
                  Globalna karta informacyjna MMT · {infoModalItem.categoryLabel}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-[#0F1B15]">
                  {infoModalItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInfoModalItem(null)}
                aria-label="Zamknij okno"
                className="rounded p-1 text-[#43544B] hover:bg-white hover:text-[#0F1B15]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const eligibility = checkItemEligibility(infoModalItem);
              const details = PRODUCT_CLINICAL_INFO[infoModalItem.id] ?? {
                thcRange: 'Wg etykiety partii / prawa kraju docelowego',
                cbdRange: 'Wg certyfikatu analizy (CoA)',
                form: infoModalItem.unitLabel,
                qualityStandard: 'Standard MTC Grupa / weryfikacja lokalna',
                terpenes: [] as string[],
                effects: [
                  'Pozycja katalogowa dodana w panelu licencyjnym MTC Grupa.',
                  'Parametry szczegółowe podlegają specyfikacji producenta.',
                ],
                indications: [
                  `Kategoria: ${infoModalItem.categoryLabel}`,
                  'Weryfikacja dostępności odbywa się automatycznie wg kraju docelowego.',
                ],
                contraindications: [
                  'Nie stosować w jurysdykcjach, gdzie dany produkt jest prawnie zablokowany.',
                  `Wymagany minimalny wiek nabywcy: ${infoModalItem.minAge}+ lat.`,
                ],
                dosageNote: 'Stosować wyłącznie zgodnie z etykietą produktu oraz prawem kraju docelowego.',
                globalInfoNote:
                  'Model zero własnych lokali: 100% odpowiedzialności koncesyjnej i podatkowej ponosi Nabywca licencji.',
              };
              const allowedCountries = getAllowedCountriesForItem(infoModalItem);
              return (
                <div className="divide-y divide-[#E7ECE9] text-sm">
                  {!eligibility.allowed && (
                    <div className="bg-[#FEF5F5] px-6 py-3.5 text-xs leading-relaxed text-red-900">
                      <strong>
                        Zamówienie wysyłkowe zablokowane w kraju {activeCountry.countryName} (
                        {activeCountry.code}):
                      </strong>{' '}
                      {eligibility.reasons.join('; ')}. Poniższe informacje naukowe i edukacyjne
                      pozostają dostępne ze względu na globalny charakter systemu MMT.
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 px-6 py-4 sm:grid-cols-2 text-xs">
                    <div>
                      <div className="text-[#64756C]">Profil THC</div>
                      <div className="mt-0.5 font-semibold text-[#0F1B15]">{details.thcRange}</div>
                    </div>
                    <div>
                      <div className="text-[#64756C]">Profil CBD</div>
                      <div className="mt-0.5 font-semibold text-[#0F1B15]">{details.cbdRange}</div>
                    </div>
                    <div>
                      <div className="text-[#64756C]">Postać / forma</div>
                      <div className="mt-0.5 text-[#0F1B15]">{details.form}</div>
                    </div>
                    <div>
                      <div className="text-[#64756C]">Standard jakości</div>
                      <div className="mt-0.5 text-[#0F1B15]">{details.qualityStandard}</div>
                    </div>
                    {details.terpenes.length > 0 && (
                      <div className="sm:col-span-2">
                        <div className="text-[#64756C]">Dominujące terpeny</div>
                        <div className="mt-0.5 font-medium text-[#0F1B15]">
                          {details.terpenes.join(' · ')}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-5 px-6 py-4 sm:grid-cols-2 text-xs">
                    <div>
                      <h3 className="font-semibold text-[#0F1B15]">Działanie</h3>
                      <ul className="mt-1.5 space-y-1 leading-relaxed text-[#43544B]">
                        {details.effects.map((e) => (
                          <li key={e}>• {e}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#0F1B15]">Wskazania / zastosowanie</h3>
                      <ul className="mt-1.5 space-y-1 leading-relaxed text-[#43544B]">
                        {details.indications.map((ind) => (
                          <li key={ind}>• {ind}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-6 py-4 text-xs">
                    <h3 className="font-semibold text-red-800">
                      Przeciwwskazania i interakcje lekowe
                    </h3>
                    <ul className="mt-1.5 space-y-1 leading-relaxed text-[#25352D]">
                      {details.contraindications.map((c) => (
                        <li key={c}>• {c}</li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[#43544B]">
                      <strong className="text-[#0F1B15]">Zalecenia stosowania: </strong>
                      {details.dosageNote}
                    </p>
                  </div>

                  <div className="bg-[#FAFBFB] px-6 py-4 text-xs">
                    <div className="font-semibold text-[#0F1B15]">
                      Status wysyłki w globalnej sieci MMT ({allowedCountries.length} /{' '}
                      {ALL_COUNTRIES.length} krajów bez blokady kategorii)
                    </div>
                    <p className="mt-1 font-mono text-[11px] leading-relaxed text-[#43544B]">
                      {allowedCountries.map((c) => `${c.countryName} (${c.code})`).join(' · ')}
                    </p>
                    <p className="mt-2 leading-relaxed text-[#64756C]">{details.globalInfoNote}</p>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Nearby Pharmacy Stock Availability Modal */}
      {stockModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Dostępność w aptekach: ${stockModalItem.name}`}
          onClick={() => setStockModalItem(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#DCE3DF] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE3DF] bg-[#F2F8F5] px-6 py-4">
              <div>
                <div className="text-xs text-[#43544B]">
                  Dostępność stacjonarna · {activeCountry.countryName} ({activeCountry.code})
                </div>
                <h2 className="mt-1 text-lg font-semibold text-[#0F1B15]">
                  {stockModalItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStockModalItem(null)}
                aria-label="Zamknij okno"
                className="rounded p-1 text-[#43544B] hover:bg-white hover:text-[#0F1B15]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="divide-y divide-[#E7ECE9]">
              {nearbyPoints.map((pt) => {
                const st = pt.stock[stockModalItem.id] ?? 'OUT';
                const canReserve = st === 'IN_STOCK' || st === 'LOW';
                return (
                  <div
                    key={pt.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="text-xs text-[#64756C]">
                        {pt.typeLabel} ·{' '}
                        <span className="font-mono tabular-nums">{pt.distanceKm} km</span> · do{' '}
                        {pt.openUntil}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-[#0F1B15]">{pt.name}</div>
                      <div className="text-xs text-[#43544B]">{pt.address}</div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          st === 'IN_STOCK'
                            ? 'text-emerald-800'
                            : st === 'LOW'
                              ? 'text-amber-800'
                              : 'text-red-800'
                        }`}
                      >
                        {st === 'IN_STOCK'
                          ? 'Na stanie'
                          : st === 'LOW'
                            ? 'Ostatnie sztuki'
                            : st === 'RESTRICTED'
                              ? 'Ograniczenie prawne'
                              : 'Brak na stanie'}
                      </span>

                      {canReserve && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPharmacyName(pt.name);
                            setStockModalItem(null);
                            onNotify(
                              `Zarezerwowano podgląd odbioru w: ${pt.name} (${stockModalItem.name}).`
                            );
                          }}
                          className="rounded-md border border-[#0F5A38] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F5A38] hover:bg-[#0F5A38] hover:text-white"
                        >
                          Wybierz punkt
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
