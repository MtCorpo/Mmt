import { ASSET_PHARMACY_INTERIOR, ASSET_WHITE_EV_VAN } from './extendedData';
import { publicAsset } from '../pagesAsset';
import type { CountryCannabisProfile, MarketplaceItem, ProductCategory } from '../types/mmt';

export const MTC_BRAND_CONFIG = {
  brand: 'MTC Grupa / Micro Med Therapeutics',
  operator: 'Daniel Leśniak',
  contact: 'mtcgrupa@hotmail.com',
  // Numer kontaktowy MTC (PL), decyzja Mikro 2026-12-27.
  phone: '663551361',
  phoneHref: 'tel:+48663551361',
  databaseCountriesCount: 192,
} as const;

export type MarketplaceTabId = 'katalog' | 'lokale-licencyjne' | 'licencje';

export const MARKETPLACE_TABS: Array<{ id: MarketplaceTabId; label: string }> = [
  { id: 'katalog', label: 'Katalog' },
  { id: 'lokale-licencyjne', label: 'Lokale Licencyjne' },
  { id: 'licencje', label: 'Licencje' },
];

export interface ShippingOverrideRule {
  key: string;
  countryCode: string;
  categoryId: string;
  blocked: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface PricingRuleSet {
  globalMultiplier: number;
  promoDiscountPercent: number;
  overrides: Record<
    string,
    {
      licenseFeePln?: number;
      entryFeePln?: number;
      monthlyFeePln?: number;
      turnoverPercent?: number;
    }
  >;
  updatedBy: string;
  updatedAt: string;
}

export const DEFAULT_PRICING_RULES: PricingRuleSet = {
  globalMultiplier: 1.0,
  promoDiscountPercent: 0,
  overrides: {},
  updatedBy: 'system',
  updatedAt: '',
};

export type MtcCategoryId =
  | 'susz-cbd'
  | 'susz-thc'
  | 'spozywka-cbd'
  | 'spozywka-thc'
  | 'waporyzatory'
  | 'olejki-cbd'
  | 'olejki-thc'
  | 'wyroby-thc-cbd'
  | 'kosmetyki'
  | 'akcesoria-palaczy'
  | 'wyposazenie-medyczno-pielegniarskie'
  | 'wyposazenie-gabinetow'
  | 'sprzet-medyczno-pielegniarski'
  | 'akcesoria-medyczne'
  | 'wysylka-i-obsluga-erecept'
  | 'leki-otc-bez-recepty'
  | 'leki-receptowe-rx'
  | 'pakiety-licencyjne'
  | 'leasing-i-odziez';

export type MtcJurisdictionRule =
  | 'check_cbd_limit'
  | 'strict_license_or_block'
  | 'novel_food_and_local_law'
  | 'age_18_21_plus'
  | 'cosmetics_compliance'
  | 'medical_device_ce'
  | 'otc_shipping_ok'
  | 'rx_courier_only'
  | 'b2b_licensing';

export type MtcFulfillmentMode =
  | 'DIRECT_SHIPPING'
  | 'MEDICAL_COURIER_ERX'
  | 'B2B_LOGISTICS';

export interface MtcCategorySpec {
  id: MtcCategoryId;
  label: string;
  jurisdiction_rule: MtcJurisdictionRule;
  ruleLabel: string;
  fulfillmentMode: MtcFulfillmentMode;
  mappedProductCategories: ProductCategory[];
}

export const MTC_CATEGORIES: MtcCategorySpec[] = [
  {
    id: 'susz-cbd',
    label: 'Susz CBD',
    jurisdiction_rule: 'check_cbd_limit',
    ruleLabel: 'Limit THC / CBD wg kraju',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['CBD_OIL'],
  },
  {
    id: 'susz-thc',
    label: 'Susz THC',
    jurisdiction_rule: 'strict_license_or_block',
    ruleLabel: 'Ścisła licencja / kurier medyczny (e-recepta)',
    fulfillmentMode: 'MEDICAL_COURIER_ERX',
    mappedProductCategories: ['THC_FLOWER'],
  },
  {
    id: 'spozywka-cbd',
    label: 'Spożywcze CBD',
    jurisdiction_rule: 'novel_food_and_local_law',
    ruleLabel: 'Novel Food & prawo lokalne',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['EDIBLE'],
  },
  {
    id: 'spozywka-thc',
    label: 'Spożywcze THC',
    jurisdiction_rule: 'strict_license_or_block',
    ruleLabel: 'Ścisła licencja / kurier medyczny',
    fulfillmentMode: 'MEDICAL_COURIER_ERX',
    mappedProductCategories: ['EDIBLE', 'THC_FLOWER'],
  },
  {
    id: 'waporyzatory',
    label: 'Waporyzatory',
    jurisdiction_rule: 'age_18_21_plus',
    ruleLabel: 'Wymagany wiek 18+ / 21+',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'olejki-cbd',
    label: 'Olejki CBD',
    jurisdiction_rule: 'check_cbd_limit',
    ruleLabel: 'Limit THC / CBD wg kraju',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['CBD_OIL'],
  },
  {
    id: 'olejki-thc',
    label: 'Olejki THC',
    jurisdiction_rule: 'strict_license_or_block',
    ruleLabel: 'Ścisła licencja / kurier medyczny (e-recepta)',
    fulfillmentMode: 'MEDICAL_COURIER_ERX',
    mappedProductCategories: ['THC_FLOWER'],
  },
  {
    id: 'wyroby-thc-cbd',
    label: 'Wyroby THC / CBD',
    jurisdiction_rule: 'strict_license_or_block',
    ruleLabel: 'Weryfikacja stężenia / kurier medyczny',
    fulfillmentMode: 'MEDICAL_COURIER_ERX',
    mappedProductCategories: ['THC_FLOWER', 'CBD_OIL'],
  },
  {
    id: 'kosmetyki',
    label: 'Kosmetyki',
    jurisdiction_rule: 'cosmetics_compliance',
    ruleLabel: 'Zgodność kosmetyczna (CPNP)',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['COSMETIC'],
  },
  {
    id: 'akcesoria-palaczy',
    label: 'Akcesoria dla palaczy',
    jurisdiction_rule: 'age_18_21_plus',
    ruleLabel: 'Wymagany wiek 18+ / 21+',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['CANNABIS_WEAR'],
  },
  {
    id: 'wyposazenie-medyczno-pielegniarskie',
    label: 'Wyposażenie medyczno-pielęgniarskie',
    jurisdiction_rule: 'medical_device_ce',
    ruleLabel: 'Wyposażenie medyczne & pielęgniarskie (CE)',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'wyposazenie-gabinetow',
    label: 'Wyposażenie gabinetów lekarskich',
    jurisdiction_rule: 'medical_device_ce',
    ruleLabel: 'Meble, stoły, lampy i zabudowa gabinetowa (CE)',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'sprzet-medyczno-pielegniarski',
    label: 'Sprzęt medyczno-pielęgniarski',
    jurisdiction_rule: 'medical_device_ce',
    ruleLabel: 'Diagnostyka, KTG, EKG, autoklawy i pompy (CE)',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'akcesoria-medyczne',
    label: 'Wyposażenie i akcesoria medyczne',
    jurisdiction_rule: 'medical_device_ce',
    ruleLabel: 'Materiały zużywalne, opatrunki i środki dezynfekcji',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'wysylka-i-obsluga-erecept',
    label: 'Wysyłka i obsługa e-recept',
    jurisdiction_rule: 'b2b_licensing',
    ruleLabel: 'Zestawy do plombowania QR, chłodnie 2–8°C i obsługa e-recept',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'leki-otc-bez-recepty',
    label: 'Leki bez recepty (OTC) — wysyłka',
    jurisdiction_rule: 'otc_shipping_ok',
    ruleLabel: 'Wysyłka bezpośrednia z hurtowni/apteki (bez e-recepty)',
    fulfillmentMode: 'DIRECT_SHIPPING',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'leki-receptowe-rx',
    label: 'Leki receptowe (Rx) — kurier medyczny',
    jurisdiction_rule: 'rx_courier_only',
    ruleLabel: 'Brak zwykłej wysyłki — realizacja kurierem medycznym z systemu (udostępniona e-recepta)',
    fulfillmentMode: 'MEDICAL_COURIER_ERX',
    mappedProductCategories: ['THC_FLOWER'],
  },
  {
    id: 'pakiety-licencyjne',
    label: 'Pakiety licencyjne i lokale',
    jurisdiction_rule: 'b2b_licensing',
    ruleLabel: 'Lokale, wyposażenie i dokumentacja B2B',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['MEDICAL_SUPPLY'],
  },
  {
    id: 'leasing-i-odziez',
    label: 'Leasing pojazdów i odzież',
    jurisdiction_rule: 'b2b_licensing',
    ruleLabel: 'Flota farma/licencje oraz odzież konopna',
    fulfillmentMode: 'B2B_LOGISTICS',
    mappedProductCategories: ['CANNABIS_WEAR'],
  },
];

export function getCategoryFulfillmentInfo(
  categoryId: MtcCategoryId,
  requiresPrescription?: boolean
): {
  mode: MtcFulfillmentMode;
  badgeLabel: string;
  detailText: string;
} {
  const spec = MTC_CATEGORIES.find((c) => c.id === categoryId);
  const mode: MtcFulfillmentMode = requiresPrescription
    ? 'MEDICAL_COURIER_ERX'
    : (spec?.fulfillmentMode ?? 'DIRECT_SHIPPING');

  if (mode === 'MEDICAL_COURIER_ERX') {
    return {
      mode,
      badgeLabel: 'Kurier medyczny (e-recepta)',
      detailText:
        'Lek receptowy — brak zwykłej wysyłki paczkowej. Realizacja wyłącznie przez kuriera medycznego z systemu MMT po udostępnieniu e-recepty przez klienta.',
    };
  }
  if (mode === 'B2B_LOGISTICS') {
    return {
      mode,
      badgeLabel: 'Dostawa B2B / gabinet',
      detailText:
        'Wysyłka hurtowa i spedycja specjalistyczna dla placówek medycznych, aptek, gabinetów i licencjobiorców.',
    };
  }
  return {
    mode,
    badgeLabel: 'Wysyłka bezpośrednia (OTC / Non-Rx)',
    detailText:
      'Asortyment bez recepty (OTC) lub akcesoria — kwalifikuje się do standardowej wysyłki sprzedażowej zgodnie z prawem kraju.',
  };
}

export const LICENSING_REGULATION_POINTS: string[] = [
  '1. Model zero własnych lokali: MMT / MTC Grupa nie prowadzi własnych aptek, klubów ani punktów sprzedaży.',
  '2. Przedmiot oferty: dokumentacja, projekty, dostęp do narzędzi cyfrowych oraz opcjonalne zaopatrzenie.',
  '3. Płatności: 20% zaliczki (Umowa Partnerska Przedumowna) oraz 80% dopłaty przy odbiorze (Umowa Końcowa).',
  '4. Odpowiedzialność: 100% odpowiedzialności prawnej, koncesyjnej, urzędowej i podatkowej ponosi Nabywca licencji.',
  '5. Blokada SKU: asortyment (w tym THC/CBD/spożywka) jest filtrowany pod prawo kraju docelowego.',
];

export interface DocumentTierItem {
  id: string;
  title: string;
  path: string;
  tier: 'FREE' | 'DEPOSIT_20' | 'FULL_100';
}

export const DOCUMENT_TIERS = {
  FREE: [
    {
      id: 'reg-mmt',
      title: 'Regulamin Licencyjny MMT',
      path: '/docs/free/regulamin-licencyjny-mmt.md',
      tier: 'FREE' as const,
    },
    {
      id: 'pre-tpl',
      title: 'Wzór Umowy Przedwstępnej',
      path: '/docs/free/wzor-umowy-przedwstepnej.md',
      tier: 'FREE' as const,
    },
    {
      id: 'end-tpl',
      title: 'Wzór Umowy Końcowej',
      path: '/docs/free/wzor-umowy-koncowej.md',
      tier: 'FREE' as const,
    },
  ],
  DEPOSIT_20: [
    {
      id: 'pre-signed',
      title: 'Umowa Partnerska Przedumowna (20%)',
      path: '/docs/deposit-20/pakiet-przedumowny-manifest.json',
      tier: 'DEPOSIT_20' as const,
    },
    {
      id: 'schedule',
      title: 'Harmonogram Adaptacji i Checklisty',
      path: '/docs/deposit-20/harmonogram.md',
      tier: 'DEPOSIT_20' as const,
    },
  ],
  FULL_100: [
    {
      id: 'end-signed',
      title: 'Umowa Końcowa Licencyjna (80% dopłaty)',
      path: '/docs/full-80/pakiet-koncowy-manifest.json',
      tier: 'FULL_100' as const,
    },
    {
      id: 'handover',
      title: 'Protokół Odbioru Lokalu',
      path: '/docs/full-80/protokol-odbioru.md',
      tier: 'FULL_100' as const,
    },
    {
      id: 'fitout',
      title: 'Spis Umeblowania i Wyposażenia (BOM)',
      path: '/docs/full-80/spis-wyposazenia.json',
      tier: 'FULL_100' as const,
    },
  ],
};

export function getAvailableDocuments({
  depositPaid,
  fullPaid,
}: {
  depositPaid: boolean;
  fullPaid: boolean;
}): DocumentTierItem[] {
  const docs: DocumentTierItem[] = [...DOCUMENT_TIERS.FREE];
  if (depositPaid) docs.push(...DOCUMENT_TIERS.DEPOSIT_20);
  if (fullPaid) docs.push(...DOCUMENT_TIERS.FULL_100);
  return docs;
}

export type VenueFormatType =
  | 'pharmacy'
  | 'coffeeshop'
  | 'csc'
  | 'smartshop'
  | 'kiosk'
  | 'passage';

export type VenueStockMode = 'WITH_STOCK' | 'WITHOUT_STOCK';

export interface PublishedLicensedVenue {
  id: string;
  venueCode: string;
  countryCode: string;
  stockMode: VenueStockMode;
  title: string;
  formatType: VenueFormatType;
  estimatedAreaM2: number;
  description: string;
  furnitureList: string[];
  equipmentList: string[];
  complianceNotes: string;
  gallery: string[];
  publishedTo: string[];
  createdAt: string;
  aiAnalyzed?: boolean;
  licenseFeePln?: number;
  deposit20Pln?: number;
  balance80Pln?: number;
  entryFeePln?: number;
  monthlyFeePln?: number;
  turnoverPercent?: number;
  fitoutEstimatePln?: number;
  starterStockPln?: number;
  leadTimeWeeks?: string;
}

export const VENUE_FORMAT_LABELS: Record<VenueFormatType, string> = {
  pharmacy: 'Apteka / Medyczna',
  coffeeshop: 'Coffeeshop',
  csc: 'Cannabis Social Club (CSC)',
  smartshop: 'Smartshop',
  kiosk: 'Kiosk CBD',
  passage: 'Stoisko / Pasaż',
};

export interface ExtendedMarketplaceItem extends MarketplaceItem {
  mtcCategoryId: MtcCategoryId;
}

export const EXTRA_MTC_CATALOG_ITEMS: ExtendedMarketplaceItem[] = [
  {
    id: 'mtc-cbd-flower-1',
    name: 'Susz CBD Premium Indoor (<0.2% / <0.3% THC)',
    category: 'CBD_OIL',
    mtcCategoryId: 'susz-cbd',
    categoryLabel: 'Susz CBD',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 129,
    coldChainRequired: false,
    unitLabel: 'Słoik plombowany 5 g · analiza partii',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Susz CBD w plombowanym opakowaniu',
  },
  {
    id: 'mtc-cbd-oil-1',
    name: 'Olejek CBD Full Spectrum 10% (10 ml)',
    category: 'CBD_OIL',
    mtcCategoryId: 'olejki-cbd',
    categoryLabel: 'Olejki CBD',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 189,
    coldChainRequired: false,
    unitLabel: 'Butelka z pipetą · certyfikat CoA',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Olejek CBD 10%',
  },
  {
    id: 'mtc-thc-oil-1',
    name: 'Ekstrakt / Olejek THC 5% + CBD 5% (e-Recepta)',
    category: 'THC_FLOWER',
    mtcCategoryId: 'olejki-thc',
    categoryLabel: 'Olejki THC',
    requiresPrescription: true,
    minAge: 18,
    pricePln: 420,
    coldChainRequired: true,
    unitLabel: 'Ekstrakt medyczny 10 ml · chłodnia 2–8°C',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Ekstrakt THC/CBD medyczny',
  },
  {
    id: 'mtc-edible-cbd-1',
    name: 'Żelki i napary spożywcze CBD (Novel Food)',
    category: 'EDIBLE',
    mtcCategoryId: 'spozywka-cbd',
    categoryLabel: 'Spożywcze CBD',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 99,
    coldChainRequired: false,
    unitLabel: 'Opakowanie 30 szt. · bez THC',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Artykuły spożywcze CBD',
  },
  {
    id: 'mtc-edible-thc-1',
    name: 'Artykuły spożywcze THC (wyłącznie rynki licencjonowane)',
    category: 'EDIBLE',
    mtcCategoryId: 'spozywka-thc',
    categoryLabel: 'Spożywcze THC',
    requiresPrescription: true,
    minAge: 21,
    pricePln: 159,
    coldChainRequired: true,
    unitLabel: 'Kontrolowana dawka · blokada wg kraju',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Artykuły spożywcze THC',
  },
  {
    id: 'mtc-extract-mix-1',
    name: 'Wyroby standaryzowane THC / CBD (kapsułki i pasty)',
    category: 'THC_FLOWER',
    mtcCategoryId: 'wyroby-thc-cbd',
    categoryLabel: 'Wyroby THC / CBD',
    requiresPrescription: true,
    minAge: 18,
    pricePln: 310,
    coldChainRequired: true,
    unitLabel: 'Zestaw apteczny · kod partii',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Standaryzowane wyroby THC i CBD',
  },
  {
    id: 'mtc-smoking-1',
    name: 'Akcesoria dla palaczy (bibułki, filtry, młynek)',
    category: 'CANNABIS_WEAR',
    mtcCategoryId: 'akcesoria-palaczy',
    categoryLabel: 'Akcesoria dla palaczy',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 79,
    coldChainRequired: false,
    unitLabel: 'Pakiet startowy · bez THC/CBD',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Akcesoria i artykuły dla palaczy',
  },
  {
    id: 'mtc-vap-1',
    name: 'Waporyzator medyczny konwekcyjny (CE)',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'waporyzatory',
    categoryLabel: 'Waporyzatory',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 690,
    coldChainRequired: false,
    unitLabel: 'Urządzenie certyfikowane · regulacja temp.',
    imageUrl: ASSET_WHITE_EV_VAN,
    imageAlt: 'Waporyzator konwekcyjny CE',
  },
  {
    id: 'mtc-cosmetic-1',
    name: 'Balsam i krem konopny CBD (rejestracja CPNP)',
    category: 'COSMETIC',
    mtcCategoryId: 'kosmetyki',
    categoryLabel: 'Kosmetyki',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 89,
    coldChainRequired: false,
    unitLabel: 'Opakowanie 100 ml · kosmetyk UE',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Kosmetyk konopny CBD',
  },
  {
    id: 'mtc-lease-van-1',
    name: 'Leasing pojazdu EV / chłodnia 2–8°C (farma i licencjobiorcy)',
    category: 'CANNABIS_WEAR',
    mtcCategoryId: 'leasing-i-odziez',
    categoryLabel: 'Leasing pojazdów i odzież',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 2490,
    coldChainRequired: false,
    unitLabel: 'Rata orientacyjna / mies. · partnerzy leasingowi',
    imageUrl: ASSET_WHITE_EV_VAN,
    imageAlt: 'Biały samochód dostawczy EV do leasingu',
  },
  {
    id: 'mtc-hemp-wear-1',
    name: 'Odzież konopna MTC Uniform / Kolekcja eko',
    category: 'CANNABIS_WEAR',
    mtcCategoryId: 'leasing-i-odziez',
    categoryLabel: 'Leasing pojazdów i odzież',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 249,
    coldChainRequired: false,
    unitLabel: '100% włókno konopne · wysyłka globalna',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Odzież konopna MTC',
  },
  {
    id: 'mtc-med-nursing-1',
    name: 'Wózek zabiegowo-pielęgniarski INOX + zestaw opatrunkowy',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wyposazenie-medyczno-pielegniarskie',
    categoryLabel: 'Wyposażenie medyczno-pielęgniarskie',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 2890,
    coldChainRequired: false,
    unitLabel: 'Stal nierdzewna 304 · szuflady z blokadą · CE',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Wózek zabiegowo-pielęgniarski do gabinetu',
  },
  {
    id: 'mtc-med-nursing-2',
    name: 'Pakiet pielęgniarski do wizyt domowych (torba, termometr IR, ciśnieniomierz)',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wyposazenie-medyczno-pielegniarskie',
    categoryLabel: 'Wyposażenie medyczno-pielęgniarskie',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 1190,
    coldChainRequired: false,
    unitLabel: 'Zestaw mobilny pielęgniarki / ratownika · CE',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Mobilny zestaw pielęgniarski',
  },
  {
    id: 'mtc-clinic-fitout-1',
    name: 'Fotel / Kozetka zabiegowa elektryczna do gabinetu lekarskiego',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wyposazenie-gabinetow',
    categoryLabel: 'Wyposażenie gabinetów lekarskich',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 5490,
    coldChainRequired: false,
    unitLabel: '3 siłowniki · tapicerka antybakteryjna · wyrób kl. I',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Elektryczna kozetka do gabinetu lekarskiego',
  },
  {
    id: 'mtc-clinic-fitout-2',
    name: 'Zestaw oświetlenia i stacji telemedycznej gabinetu (lampa LED + kamera 4K)',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wyposazenie-gabinetow',
    categoryLabel: 'Wyposażenie gabinetów lekarskich',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 4250,
    coldChainRequired: false,
    unitLabel: 'Lampa zabiegowa bezcieniowa + terminal HD teleporad',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Wyposażenie gabinetu telemedycznego',
  },
  {
    id: 'mtc-med-device-1',
    name: 'Aparat EKG 12-odprowadzeniowy / Pulsoksymetr kliniczny + drukarka',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'sprzet-medyczno-pielegniarski',
    categoryLabel: 'Sprzęt medyczno-pielęgniarski',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 6890,
    coldChainRequired: false,
    unitLabel: 'Certyfikat medyczny CE · integracja PDF z kartą pacjenta',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Sprzęt diagnostyczny EKG i pulsoksymetr',
  },
  {
    id: 'mtc-med-device-2',
    name: 'Autoklaw parowy klasa B (18L) + pakiet testów biologicznych',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'sprzet-medyczno-pielegniarski',
    categoryLabel: 'Sprzęt medyczno-pielęgniarski',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 8900,
    coldChainRequired: false,
    unitLabel: 'Sterylizacja narzędzi medycznych i pielęgniarskich · EN 13060',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Autoklaw medyczny klasy B',
  },
  {
    id: 'mtc-med-acc-1',
    name: 'Zestaw akcesoriów medycznych (rękawice nitrylowe, maseczki FFP2, dezynfekcja 5L)',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'akcesoria-medyczne',
    categoryLabel: 'Wyposażenie i akcesoria medyczne',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 349,
    coldChainRequired: false,
    unitLabel: 'Pakiet miesięczny dla gabinetu / apteki · wysyłka bezpośrednia',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Akcesoria medyczne i środki dezynfekcji',
  },
  {
    id: 'mtc-med-acc-2',
    name: 'Pojemniki na odpady medyczne + jednorazowe wzierniki i opatrunki jałowe',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'akcesoria-medyczne',
    categoryLabel: 'Wyposażenie i akcesoria medyczne',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 219,
    coldChainRequired: false,
    unitLabel: 'Zgodne z wymogami sanitarnymi · klasa CE',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Opatrunki jałowe i pojemniki medyczne',
  },
  {
    id: 'mtc-erx-dispatch-1',
    name: 'Zestaw wysyłkowy do obsługi e-recept (torby z plombą QR + termopaki 2–8°C)',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wysylka-i-obsluga-erecept',
    categoryLabel: 'Wysyłka i obsługa e-recept',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 480,
    coldChainRequired: false,
    unitLabel: '100 toreb plombowanych tamper-evident + 25 wkładów żelowych + etykiety QR',
    imageUrl: ASSET_WHITE_EV_VAN,
    imageAlt: 'Zestaw plomb QR do obsługi e-recept',
  },
  {
    id: 'mtc-erx-dispatch-2',
    name: 'Chłodziarka transportowa farmaceutyczna 2–8°C z rejestratorem temperatury',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'wysylka-i-obsluga-erecept',
    categoryLabel: 'Wysyłka i obsługa e-recept',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 1950,
    coldChainRequired: false,
    unitLabel: 'Dla kurierów medycznych i aptek partnerskich · wydruk logów',
    imageUrl: ASSET_WHITE_EV_VAN,
    imageAlt: 'Chłodziarka transportowa farmaceutyczna 2-8 stopni',
  },
  {
    id: 'mtc-otc-1',
    name: 'Leki bez recepty (OTC) — pakiet przeciwbólowy i przeciwgorączkowy',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'leki-otc-bez-recepty',
    categoryLabel: 'Leki bez recepty (OTC) — wysyłka',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 59,
    coldChainRequired: false,
    unitLabel: 'Wysyłka bezpośrednia z apteki/hurtowni · bez e-recepty',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Leki bez recepty OTC z wysyłką',
  },
  {
    id: 'mtc-otc-2',
    name: 'Preparaty OTC — elektrolity, witamina D3 4000 IU i zestaw na odporność',
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'leki-otc-bez-recepty',
    categoryLabel: 'Leki bez recepty (OTC) — wysyłka',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 84,
    coldChainRequired: false,
    unitLabel: 'Bez recepty · standardowa wysyłka sprzedażowa',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Suplementy i preparaty OTC',
  },
  {
    id: 'mtc-rx-only-1',
    name: 'Lek receptowy (Rx) — odbiór przez kuriera medycznego z udostępnioną e-receptą',
    category: 'THC_FLOWER',
    mtcCategoryId: 'leki-receptowe-rx',
    categoryLabel: 'Leki receptowe (Rx) — kurier medyczny',
    requiresPrescription: true,
    minAge: 18,
    pricePln: 260,
    coldChainRequired: true,
    unitLabel: 'Brak zwykłej wysyłki · realizacja wyłącznie kurierem medycznym MMT (e-recepta)',
    imageUrl: ASSET_PHARMACY_INTERIOR,
    imageAlt: 'Lek receptowy realizowany przez kuriera medycznego',
  },
];

export function resolveMtcCategoryForItem(item: MarketplaceItem): MtcCategoryId {
  if ('mtcCategoryId' in item && typeof (item as ExtendedMarketplaceItem).mtcCategoryId === 'string') {
    return (item as ExtendedMarketplaceItem).mtcCategoryId;
  }
  switch (item.category) {
    case 'CBD_OIL':
      return 'olejki-cbd';
    case 'THC_FLOWER':
      return 'susz-thc';
    case 'EDIBLE':
      return 'spozywka-cbd';
    case 'COSMETIC':
      return 'kosmetyki';
    case 'CANNABIS_WEAR':
      return 'akcesoria-palaczy';
    case 'MEDICAL_SUPPLY':
      return 'waporyzatory';
  }
}

export function findShippingOverride(
  countryCode: string,
  categoryId: MtcCategoryId,
  overrides?: ShippingOverrideRule[]
): ShippingOverrideRule | undefined {
  if (!overrides || overrides.length === 0) return undefined;
  const code = countryCode.toUpperCase();
  return (
    overrides.find((o) => o.countryCode.toUpperCase() === code && o.categoryId === categoryId) ??
    overrides.find((o) => o.countryCode.toUpperCase() === 'ALL' && o.categoryId === categoryId)
  );
}

export function evaluateMtcCategoryRule(
  categoryId: MtcCategoryId,
  country: CountryCannabisProfile,
  userAge: number,
  overrides?: ShippingOverrideRule[]
): { status: 'ALLOWED' | 'LIMITED' | 'BLOCKED'; note: string; overridden?: boolean } {
  const ov = findShippingOverride(country.code, categoryId, overrides);
  if (ov) {
    return {
      status: ov.blocked ? 'BLOCKED' : 'ALLOWED',
      overridden: true,
      note: ov.blocked
        ? `Ręczna blokada wysyłki WŁĄCZONA przez administratora (${ov.countryCode}:${categoryId}).`
        : `Blokada wysyłki WYŁĄCZONA przez administratora (${ov.countryCode}:${categoryId}) — dopuszczone tymczasowo wg nowych regulacji.`,
    };
  }

  const zeroTol = new Set(['AE', 'SA', 'QA', 'EG', 'JP', 'SG']);
  switch (categoryId) {
    case 'susz-cbd':
    case 'olejki-cbd':
      if (zeroTol.has(country.code) || country.shippingRestrictedProducts.includes('CBD_OIL')) {
        return {
          status: 'BLOCKED',
          note: `Zablokowane w ${country.code} (check_cbd_limit — restrykcja THC/CBD).`,
        };
      }
      return {
        status: 'LIMITED',
        note: `Dopuszczone w ${country.code} pod warunkiem limitu THC z etykiety (check_cbd_limit).`,
      };
    case 'susz-thc':
    case 'olejki-thc':
    case 'wyroby-thc-cbd':
      if (country.shippingRestrictedProducts.includes('THC_FLOWER') || zeroTol.has(country.code)) {
        return {
          status: 'BLOCKED',
          note: `Blokada wysyłkowa w ${country.code} (strict_license_or_block).`,
        };
      }
      return {
        status: 'LIMITED',
        note: `Wymagana ścisła licencja / e-recepta w ${country.code} (strict_license_or_block).`,
      };
    case 'spozywka-cbd':
      if (country.shippingRestrictedProducts.includes('EDIBLE') || zeroTol.has(country.code)) {
        return {
          status: 'BLOCKED',
          note: `Zablokowane w ${country.code} (novel_food_and_local_law).`,
        };
      }
      return {
        status: 'LIMITED',
        note: `Wymaga zgodności Novel Food i lokalnych norm w ${country.code}.`,
      };
    case 'spozywka-thc':
      if (country.shippingRestrictedProducts.includes('THC_FLOWER') || country.shippingRestrictedProducts.includes('EDIBLE') || zeroTol.has(country.code)) {
        return {
          status: 'BLOCKED',
          note: `Blokada wysyłkowa spożywki THC w ${country.code} (strict_license_or_block).`,
        };
      }
      return {
        status: 'LIMITED',
        note: `Dozwolone wyłącznie w licencjonowanych strefach ${country.code}.`,
      };
    case 'akcesoria-palaczy':
    case 'waporyzatory': {
      const reqAge = country.code === 'US' ? 21 : 18;
      if (userAge < reqAge) {
        return {
          status: 'BLOCKED',
          note: `Wymagany wiek ${reqAge}+ w ${country.code} (age_18_21_plus).`,
        };
      }
      return {
        status: 'ALLOWED',
        note: `Weryfikacja wieku ${reqAge}+ spełniona (age_18_21_plus).`,
      };
    }
    case 'kosmetyki':
      if (zeroTol.has(country.code) || country.shippingRestrictedProducts.includes('COSMETIC')) {
        return {
          status: 'BLOCKED',
          note: `Ograniczenie prawne w ${country.code} (cosmetics_compliance).`,
        };
      }
      return {
        status: 'ALLOWED',
        note: `Dozwolone po weryfikacji CPNP / etykiety w ${country.code} (cosmetics_compliance).`,
      };
    case 'wyposazenie-medyczno-pielegniarskie':
    case 'wyposazenie-gabinetow':
    case 'sprzet-medyczno-pielegniarski':
    case 'akcesoria-medyczne':
      return {
        status: 'ALLOWED',
        note: `Dozwolone w ${country.code} (wyposażenie / sprzęt medyczno-pielęgniarski z oznaczeniem CE, dostawa B2B lub sprzedażowa).`,
      };
    case 'wysylka-i-obsluga-erecept':
      return {
        status: 'ALLOWED',
        note: `Dostępne w ${country.code} — asortyment sprzedażowy i opakowania QR/chłodnicze do obsługi oraz realizacji e-recept.`,
      };
    case 'leki-otc-bez-recepty':
      return {
        status: 'ALLOWED',
        note: `Wysyłka bezpośrednia dozwolona w ${country.code} (leki bez recepty OTC — zgodność z lokalnym wykazem dopuszczonych preparatów).`,
      };
    case 'leki-receptowe-rx':
      if (zeroTol.has(country.code) || country.shippingRestrictedProducts.includes('THC_FLOWER')) {
        return {
          status: 'BLOCKED',
          note: `Brak wysyłki pocztowej i ścisła kontrola w ${country.code}. Realizacja wyłącznie stacjonarnie lub przez licencjonowanego kuriera medycznego po lokalnej e-recepcie.`,
        };
      }
      return {
        status: 'LIMITED',
        note: `Wyłącznie kurier medyczny w ${country.code}: brak zwykłej wysyłki paczkowej — odbiór i dowóz realizuje kurier medyczny z systemu MMT po udostępnieniu e-recepty przez klienta.`,
      };
    case 'pakiety-licencyjne':
    case 'leasing-i-odziez':
      return {
        status: 'ALLOWED',
        note: `Dostępne globalnie w modelu B2B / licencyjnym (${country.code}).`,
      };
  }
}

export function applyPricingRulesToVenue(
  venue: PublishedLicensedVenue,
  pricingRules?: PricingRuleSet
): PublishedLicensedVenue {
  if (!pricingRules) return venue;
  const mult = pricingRules.globalMultiplier || 1;
  const discFactor = 1 - (pricingRules.promoDiscountPercent || 0) / 100;
  const factor = Math.max(0.2, mult * discFactor);
  const manual = pricingRules.overrides?.[venue.venueCode.toUpperCase()];

  const baseLicense = venue.licenseFeePln ?? 0;
  const baseEntry = venue.entryFeePln ?? 0;
  const baseMonthly = venue.monthlyFeePln ?? 0;
  const baseTurnover = venue.turnoverPercent ?? 3;

  const licenseFeePln =
    typeof manual?.licenseFeePln === 'number'
      ? manual.licenseFeePln
      : baseLicense > 0
        ? Math.round((baseLicense * factor) / 100) * 100
        : undefined;
  const entryFeePln =
    typeof manual?.entryFeePln === 'number'
      ? manual.entryFeePln
      : baseEntry > 0
        ? Math.round((baseEntry * factor) / 50) * 50
        : undefined;
  const monthlyFeePln =
    typeof manual?.monthlyFeePln === 'number'
      ? manual.monthlyFeePln
      : baseMonthly > 0
        ? Math.round((baseMonthly * factor) / 50) * 50
        : undefined;
  const turnoverPercent =
    typeof manual?.turnoverPercent === 'number' ? manual.turnoverPercent : baseTurnover;

  return {
    ...venue,
    licenseFeePln,
    deposit20Pln: licenseFeePln !== undefined ? Math.round(licenseFeePln * 0.2) : venue.deposit20Pln,
    balance80Pln: licenseFeePln !== undefined ? Math.round(licenseFeePln * 0.8) : venue.balance80Pln,
    entryFeePln,
    monthlyFeePln,
    turnoverPercent,
  };
}

export const INITIAL_LICENSED_VENUES: PublishedLicensedVenue[] = [
  {
    id: 'venue-p1-pharmacy-hub',
    venueCode: 'P1',
    countryCode: 'PL',
    stockMode: 'WITH_STOCK',
    title: 'Pakiet P1 — Apteka & Telemedicine Hub',
    formatType: 'pharmacy',
    estimatedAreaM2: 95,
    description:
      'Flagowa apteka partnerska ze szklaną strefą telekonsultacji lekarskich wideo, pancernym sejfem dwuzamkowym na leki kontrolowane, samoobsługowym kioskiem rejestracji oraz strefą oczekiwania z zieloną ścianą.',
    furnitureList: [
      'Zaokrąglona lada recepturowa z podświetleniem LED i stalą szczotkowaną',
      'Wbudowany sejf klasy S2/RC2 na surowce kontrolowane',
      'Zabudowa ścienna apteczna z podświetlanymi półkami',
      'Przeszklona kabina telemedyczna z leżanką i biurkiem lekarskim',
      'Poczekalnia dla pacjentów z żywą zieloną ścianą',
    ],
    equipmentList: [
      'Dwa terminale POS + skanery e-recepty i QR partii',
      'System wideo-konsultacji HD w kabinie lekarskiej',
      'Kiosk samoobsługowy check-in (NFC / dowód)',
      'Klimatyzacja, monitoring i kontrola dostępu zaplecza',
    ],
    complianceNotes:
      'Model zero własnych lokali MMT. Wymagane zezwolenie farmaceutyczne GIF / odpowiednik krajowy po stronie Nabywcy. Automatyczne filtrowanie SKU wg kraju.',
    gallery: [publicAsset('assets/venues/pharmacy_hub.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 185000,
    deposit20Pln: 37000,
    balance80Pln: 148000,
    entryFeePln: 18500,
    monthlyFeePln: 3900,
    turnoverPercent: 3.5,
    fitoutEstimatePln: 240000,
    starterStockPln: 95000,
    leadTimeWeeks: '10–12 tyg.',
  },
  {
    id: 'venue-c1-coffeeshop-lounge',
    venueCode: 'C1',
    countryCode: 'NL',
    stockMode: 'WITH_STOCK',
    title: 'Pakiet C1 — Coffeeshop Lounge & Kawiarnia Konopna',
    formatType: 'coffeeshop',
    estimatedAreaM2: 140,
    description:
      'Nowoczesny loftowy coffeeshop łączący funkcję kawiarni śniadaniowej i tolerancyjnej strefy lounge. Industrialna wentylacja, bar orzechowy z witrynami na susze i olejki, cyfrowe menu boardy oraz strefa relaksu z waporyzatorami stołowymi.',
    furnitureList: [
      'Lada barowa orzechowa z ryflowanym frontem i przeszklonymi gablotami',
      'Fotele boucle, klubowe welurowe (butelkowa zieleń) i skórzane koniakowe',
      'Stoliki kawowe z litego drewna orzechowego i dywany jutowe',
      'Zabudowa ścienna na ekspresy, herbaty i słoiki ekspozycyjne',
    ],
    equipmentList: [
      'Przemysłowa wentylacja mechaniczna z filtracją węglową (spiralne kanały)',
      'Trzy podświetlane cyfrowe tablice menu',
      'Stanowiska waporyzatorów stołowych dla strefy konsumpcji',
      'Terminal POS 18+ i monitoring sali sprzedaży',
    ],
    complianceNotes:
      'Wymagana lokalna koncesja gminna (np. Gedoogbeleid / regulacje NL/DE/CH). Zakaz sprzedaży alkoholu w strefie medycznej. 100% odpowiedzialności po stronie Nabywcy.',
    gallery: [publicAsset('assets/venues/coffeeshop_lounge.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 165000,
    deposit20Pln: 33000,
    balance80Pln: 132000,
    entryFeePln: 16500,
    monthlyFeePln: 3400,
    turnoverPercent: 4.0,
    fitoutEstimatePln: 290000,
    starterStockPln: 85000,
    leadTimeWeeks: '8–10 tyg.',
  },
  {
    id: 'venue-s1-mall-island',
    venueCode: 'S1',
    countryCode: 'PL',
    stockMode: 'WITH_STOCK',
    title: 'Pakiet S1 — Stoisko / Wyspa Pasażowa CBD',
    formatType: 'passage',
    estimatedAreaM2: 18,
    description:
      'Elegancka wyspa handlowa do galerii i pasaży miejskich w jasnym dębie i bieli z mosiężnym cokołem LED. Otwarta pergola z reflektorami, zamykane gięte gabloty na olejki CBD, kosmetyki i waporyzatory.',
    furnitureList: [
      'Modułowa wyspa sprzedażowa (biały lakier + lamele dębowe)',
      'Gięte przeszklone gabloty ekspozycyjne z zamkami',
      'Dębowe donice narożne z zielenią stabilizowaną / żywą',
      'Zamykane szafki podblatowe na zapas roboczy JIT',
    ],
    equipmentList: [
      'Podwójny terminal POS z blokadą wieku 18+/21+',
      'Oświetlenie LED witryn i punktowe reflektory na pergoli',
      'Skaner QR do potwierdzania certyfikatów analizy (CoA)',
      'Oznaczenia brandingowe MTC',
    ],
    complianceNotes:
      'Najem powierzchni w galerii i lokalne zgody po stronie Nabywcy. Automatyczna blokada SKU THC — w sprzedaży legalne CBD, kosmetyki i akcesoria.',
    gallery: [publicAsset('assets/venues/mall_island.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 68000,
    deposit20Pln: 13600,
    balance80Pln: 54400,
    entryFeePln: 6800,
    monthlyFeePln: 1650,
    turnoverPercent: 3.0,
    fitoutEstimatePln: 82000,
    starterStockPln: 32000,
    leadTimeWeeks: '4–6 tyg.',
  },
  {
    id: 'venue-k1-outdoor-kiosk',
    venueCode: 'K1',
    countryCode: 'EU',
    stockMode: 'WITH_STOCK',
    title: 'Pakiet K1 — Kiosk Zewnętrzny Modułowy MTC Micro Med',
    formatType: 'kiosk',
    estimatedAreaM2: 14,
    description:
      'Całoroczny modułowy pawilon uliczny z czarnej stali i poziomych desek cedrowych z panelami fotowoltaicznymi na dachu, okienkiem walk-up, wysoką narożną witryną ekspozycyjną oraz totemem cyfrowym.',
    furnitureList: [
      'Konstrukcja stalowa modułowa (czarny mat + drewno cedrowe)',
      'Pełnowymiarowa przeszklona gablota narożna z półkami LED',
      'Zewnętrzny blat konsumpcyjny / wydawczy ze stali i drewna',
      'Wewnętrzna zabudowa magazynowa z chłodzeniem',
    ],
    equipmentList: [
      'Instalacja solarna PV na dachu + kompaktowy klimatyzator',
      'Podświetlany kaseton szyldowy MTC MICRO MED',
      'Terminal POS + ekran menu w oknie wydawczym',
      'Zewnętrzny totem cyfrowy LCD z kodem QR rejestracji',
    ],
    complianceNotes:
      'Zgoda na posadowienie modułu / pas drogowy i media leżą po stronie Nabywcy. Asortyment automatycznie filtrowany pod prawo kraju docelowego.',
    gallery: [publicAsset('assets/venues/outdoor_kiosk.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 79000,
    deposit20Pln: 15800,
    balance80Pln: 63200,
    entryFeePln: 7900,
    monthlyFeePln: 1900,
    turnoverPercent: 3.5,
    fitoutEstimatePln: 118000,
    starterStockPln: 28000,
    leadTimeWeeks: '5–7 tyg.',
  },
  {
    id: 'venue-a2-csc-club',
    venueCode: 'A2',
    countryCode: 'DE',
    stockMode: 'WITHOUT_STOCK',
    title: 'Pakiet A2 — Cannabis Social Club (CSC) z bramkami NFC',
    formatType: 'csc',
    estimatedAreaM2: 160,
    description:
      'Dyskretny klub członkowski z ciemnego betonu i orzechowych lameli. Przeszklona śluza wejściowa z bramkami weryfikacji dowodu NFC/18+, wydajna wentylacja dachowa, strefa wypoczynkowa oraz wydzielona lada wydawcza.',
    furnitureList: [
      'Przeszklona śluza recepcyjna z punktem kontroli członków',
      'Sofy welurowe (oliwkowa zieleń / antracyt) i dębowe stoliki',
      'Zabudowa wydawcza z podświetlanym zapleczem magazynowym',
      'Dekoracyjne lamele pionowe z orzecha i akustyczne panele',
    ],
    equipmentList: [
      'Bramki obrotowe z czytnikiem dowodu NFC / kart członkowskich 18+',
      'Czarne kanały wentylacji i filtracji HEPA + filtr węglowy',
      'Cyfrowe ekrany menu w strefie wydawczej',
      'Waporyzatory stołowe, monitoring wejścia i alkomat w kasie',
    ],
    complianceNotes:
      'Projekt dostosowany pod KCanG (DE) / modele CSC (ES/MT/NL). Wariant BEZ towaru — 100% odpowiedzialności prawnej i stowarzyszeniowej po stronie Nabywcy.',
    gallery: [publicAsset('assets/venues/csc_club.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 149000,
    deposit20Pln: 29800,
    balance80Pln: 119200,
    entryFeePln: 14900,
    monthlyFeePln: 2900,
    turnoverPercent: 3.0,
    fitoutEstimatePln: 265000,
    starterStockPln: 70000,
    leadTimeWeeks: '9–11 tyg.',
  },
  {
    id: 'venue-p2-medical-dispensary',
    venueCode: 'P2',
    countryCode: 'PL',
    stockMode: 'WITH_STOCK',
    title: 'Pakiet P2 — Apteka / Medical Dispensary Boutique',
    formatType: 'pharmacy',
    estimatedAreaM2: 62,
    description:
      'Kompaktowa butikowa apteka konopna w bieli i szałwiowej zieleni. Zamykane szklane witryny z podświetleniem, przeszklona lodówka medyczna cold-chain 2–8°C, waga precyzyjna oraz lada dębowa z osłonami ochronnymi.',
    furnitureList: [
      'Lada apteczna biało-szałwiowa z blatem dębowym i szybami ochronnymi',
      'Zabudowane wysokie witryny zamykane na klucz na susze i olejki',
      'Minimalistyczna ławka dla pacjentów przy witrynie',
      'Zabudowa socjalno-magazynowa na zapleczu',
    ],
    equipmentList: [
      'Przeszklona chłodziarka farmaceutyczna 2–8°C z rejestratorem temp.',
      'Waga precyzyjna do konfekcjonowania i terminal POS',
      'Szyld wewnętrzny APTEKA / MEDICAL DISPENSARY',
      'Oświetlenie liniowe LED i kontrola wilgotności witryn',
    ],
    complianceNotes:
      'Model zero własnych lokali MMT. Wymagane odpowiednie pozwolenia apteczne i farmaceuta odpowiedzialny po stronie Nabywcy licencji.',
    gallery: [publicAsset('assets/venues/medical_dispensary.jpg')],
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne', 'licensing_packages'],
    createdAt: '2026-12-24',
    licenseFeePln: 129000,
    deposit20Pln: 25800,
    balance80Pln: 103200,
    entryFeePln: 12900,
    monthlyFeePln: 2600,
    turnoverPercent: 3.0,
    fitoutEstimatePln: 145000,
    starterStockPln: 58000,
    leadTimeWeeks: '6–8 tyg.',
  },
];

/** Turnkey licensing packages exposed directly inside Marketplace -> Katalog (pricePln = 20% deposit reservation) */
export const LICENSE_PACKAGE_CATALOG_ITEMS: ExtendedMarketplaceItem[] =
  INITIAL_LICENSED_VENUES.map((v) => ({
    id: `lic-pkg-${v.venueCode.toLowerCase()}`,
    name: `${v.title} — Rezerwacja licencji (zaliczka 20%)`,
    category: 'MEDICAL_SUPPLY',
    mtcCategoryId: 'pakiety-licencyjne',
    categoryLabel: 'Pakiety licencyjne i lokale',
    requiresPrescription: false,
    minAge: 18,
    pricePln: v.deposit20Pln ?? Math.round((v.licenseFeePln ?? 100000) * 0.2),
    coldChainRequired: false,
    unitLabel: `Licencja: ${(v.licenseFeePln ?? 0).toLocaleString('pl-PL')} PLN · Opł. wstępna: ${(v.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN · Mies.: ${(v.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN · Obrót: ${v.turnoverPercent ?? 3}%`,
    imageUrl: v.gallery[0] ?? ASSET_PHARMACY_INTERIOR,
    imageAlt: v.title,
  }));
