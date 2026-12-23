import React, { useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  Info,
  Map as MapIcon,
  Package,
  Snowflake,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  getNearbyPointsForCountry,
  PRODUCT_CLINICAL_INFO,
} from '../data/extendedData';
import { ALL_COUNTRIES, MARKETPLACE_CATALOG } from '../data/mmtData';
import type {
  CountryCannabisProfile,
  LiveCourier,
  MarketplaceItem,
  MarketplaceOrder,
  NearbyPoint,
  UserRole,
} from '../types/mmt';
import { LiveMapWidget } from './LiveMapWidget';

interface MarketplaceViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  role: UserRole;
  userAge: number;
  hasValidPrescription: boolean;
  seniorDiscountPercent: number;
  orders: MarketplaceOrder[];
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
  onCreateOrder,
  onRemoveOrder,
  onAssignCourierToErx,
  onNotify,
}) => {
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'ALLOWED' | 'BLOCKED'>(
    'ALL'
  );
  const [showLiveMap, setShowLiveMap] = useState<boolean>(true);
  const [selectedPharmacyName, setSelectedPharmacyName] = useState<string>('');
  const [infoModalItem, setInfoModalItem] = useState<MarketplaceItem | null>(null);
  const [stockModalItem, setStockModalItem] = useState<MarketplaceItem | null>(null);

  const nearbyPoints = useMemo(
    () => getNearbyPointsForCountry(activeCountry.code),
    [activeCountry.code]
  );

  const checkItemEligibility = (item: MarketplaceItem) => {
    const reasons: string[] = [];
    if (userAge < item.minAge) {
      reasons.push(`Wymagany wiek: ${item.minAge}+ lat`);
    }
    if (activeCountry.shippingRestrictedProducts.includes(item.category)) {
      reasons.push(`Blokada wysyłkowa w kraju ${activeCountry.code}`);
    }
    if (item.requiresPrescription && !hasValidPrescription) {
      reasons.push('Brak zweryfikowanej e-recepty');
    }
    return {
      allowed: reasons.length === 0,
      reasons,
    };
  };

  const catalogWithEligibility = useMemo(() => {
    return MARKETPLACE_CATALOG.map((item) => ({
      item,
      eligibility: checkItemEligibility(item),
    }));
  }, [activeCountry, userAge, hasValidPrescription]);

  const displayedCatalog = useMemo(() => {
    if (availabilityFilter === 'ALLOWED') {
      return catalogWithEligibility.filter((x) => x.eligibility.allowed);
    }
    if (availabilityFilter === 'BLOCKED') {
      return catalogWithEligibility.filter((x) => !x.eligibility.allowed);
    }
    return catalogWithEligibility;
  }, [catalogWithEligibility, availabilityFilter]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
            {title} — {activeCountry.countryName}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
            {activeCountry.legalNote} Silnik automatycznie blokuje wysyłkę w krajach z
            ograniczeniami, pozostawiając pełną kartę informacyjną produktu i jego działania (system
            globalny dla rynków medycznych i rekreacyjnych).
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
              Aktywny rabat senioralny: −{seniorDiscountPercent}% na kwalifikowane produkty i dowóz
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
            onClick={() => setAvailabilityFilter('ALL')}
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
            const discountedPrice =
              seniorDiscountPercent > 0
                ? Math.round(item.pricePln * (1 - seniorDiscountPercent / 100))
                : item.pricePln;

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
                        <span className="font-medium text-[#0F1B15]">e-Recepta</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-1.5 text-base font-semibold text-[#0F1B15]">{item.name}</h2>
                  <p className="mt-1 text-xs text-[#43544B]">
                    {item.unitLabel} · {info.thcRange.split('(')[0].trim()}
                  </p>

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
                          <span>Transport standard</span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Building2 className="h-3.5 w-3.5 text-[#64756C]" aria-hidden="true" />
                      <span>W {stockPts} placówkach</span>
                    </span>
                  </div>

                  {/* Secondary utility links: Info + Nearby Pharmacy Stock (ALWAYS available even when blocked!) */}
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
                        Zleć realizację / dostawę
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
              const details = PRODUCT_CLINICAL_INFO[infoModalItem.id];
              const eligibility = checkItemEligibility(infoModalItem);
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
