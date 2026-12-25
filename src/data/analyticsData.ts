import type {
  CountryCannabisProfile,
  JurisdictionCode,
  LeaseReferralRecord,
  MarketplaceOrder,
  ProductCategory,
  RegionName,
  SanctionCase,
  TeleconsultEntry,
} from '../types/mmt';
import {
  ALL_COUNTRIES,
  CATEGORY_LABELS,
  COUNTRY_CANNABIS_PROFILES,
  SANCTION_STEPS,
} from './mmtData';

export type AnalyticsTimeframe = '7D' | '14D' | '30D';
export type AnalyticsRegionFilter = 'ALL' | 'Europa' | 'Ameryka Północna' | 'Inne regiony';

export interface DailyTeleconsultPoint {
  isoDate: string;
  shortLabel: string;
  weekdayLabel: string;
  videoCount: number;
  homeVisitCount: number;
  seniorTransportCount: number;
  agencyCareCount: number;
  totalCount: number;
  avgDurationMin: number;
}

export interface OrderCategoryMetric {
  category: ProductCategory;
  label: string;
  registeredCount: number;
  inPrepCount: number;
  inDeliveryCount: number;
  dispensedCount: number;
  totalActiveCount: number;
  coldChainCount: number;
  gmvPln: number;
}

export interface OrderStatusStage {
  id: 'REGISTERED' | 'PREPARING' | 'IN_TRANSIT' | 'DISPENSED';
  label: string;
  count: number;
  gmvPln: number;
  colorHex: string;
}

export interface ActiveOrderRow {
  id: string;
  itemName: string;
  category: ProductCategory;
  categoryLabel: string;
  jurisdictionCode: JurisdictionCode;
  countryName: string;
  statusLabel: string;
  stageId: OrderStatusStage['id'];
  coldChainRequired: boolean;
  finalPricePln: number;
  createdAt: string;
  isLiveSessionOrder: boolean;
}

export interface JurisdictionFleetMetric {
  code: JurisdictionCode;
  countryName: string;
  region: RegionName;
  bevCount: number;
  hybridCount: number;
  coldChainCount: number;
  priorityUnmarkedCount: number;
  totalVehicles: number;
  zeroEmissionSharePct: number;
  activeCouriersCount: number;
  leasePipelineCount: number;
  avgEtaMin: number;
}

// Deterministic 30-day baseline telemetry (anchored backward from current date)
const TELECONSULT_BASELINE_30D: Array<{
  video: number;
  homeVisit: number;
  seniorTransport: number;
  agencyCare: number;
  avgDurationMin: number;
}> = [
  { video: 48, homeVisit: 19, seniorTransport: 11, agencyCare: 9, avgDurationMin: 17 },
  { video: 52, homeVisit: 21, seniorTransport: 12, agencyCare: 10, avgDurationMin: 18 },
  { video: 44, homeVisit: 17, seniorTransport: 9, agencyCare: 8, avgDurationMin: 16 },
  { video: 36, homeVisit: 15, seniorTransport: 8, agencyCare: 6, avgDurationMin: 15 },
  { video: 31, homeVisit: 14, seniorTransport: 7, agencyCare: 6, avgDurationMin: 16 },
  { video: 55, homeVisit: 22, seniorTransport: 13, agencyCare: 11, avgDurationMin: 18 },
  { video: 58, homeVisit: 24, seniorTransport: 14, agencyCare: 11, avgDurationMin: 19 },
  { video: 61, homeVisit: 23, seniorTransport: 15, agencyCare: 12, avgDurationMin: 18 },
  { video: 54, homeVisit: 20, seniorTransport: 12, agencyCare: 10, avgDurationMin: 17 },
  { video: 59, homeVisit: 22, seniorTransport: 13, agencyCare: 11, avgDurationMin: 18 },
  { video: 41, homeVisit: 16, seniorTransport: 10, agencyCare: 7, avgDurationMin: 16 },
  { video: 35, homeVisit: 14, seniorTransport: 8, agencyCare: 6, avgDurationMin: 15 },
  { video: 64, homeVisit: 25, seniorTransport: 15, agencyCare: 13, avgDurationMin: 19 },
  { video: 67, homeVisit: 27, seniorTransport: 16, agencyCare: 14, avgDurationMin: 18 },
  { video: 63, homeVisit: 24, seniorTransport: 14, agencyCare: 12, avgDurationMin: 18 },
  { video: 69, homeVisit: 26, seniorTransport: 15, agencyCare: 13, avgDurationMin: 19 },
  { video: 72, homeVisit: 28, seniorTransport: 17, agencyCare: 14, avgDurationMin: 19 },
  { video: 49, homeVisit: 19, seniorTransport: 11, agencyCare: 9, avgDurationMin: 17 },
  { video: 42, homeVisit: 17, seniorTransport: 9, agencyCare: 8, avgDurationMin: 16 },
  { video: 74, homeVisit: 29, seniorTransport: 18, agencyCare: 15, avgDurationMin: 19 },
  { video: 78, homeVisit: 31, seniorTransport: 19, agencyCare: 16, avgDurationMin: 20 },
  { video: 75, homeVisit: 30, seniorTransport: 17, agencyCare: 15, avgDurationMin: 19 },
  { video: 81, homeVisit: 32, seniorTransport: 19, agencyCare: 16, avgDurationMin: 20 },
  { video: 84, homeVisit: 34, seniorTransport: 21, agencyCare: 17, avgDurationMin: 19 },
  { video: 56, homeVisit: 22, seniorTransport: 13, agencyCare: 11, avgDurationMin: 17 },
  { video: 47, homeVisit: 18, seniorTransport: 10, agencyCare: 9, avgDurationMin: 16 },
  { video: 86, homeVisit: 35, seniorTransport: 20, agencyCare: 18, avgDurationMin: 20 },
  { video: 91, homeVisit: 37, seniorTransport: 22, agencyCare: 19, avgDurationMin: 20 },
  { video: 88, homeVisit: 36, seniorTransport: 21, agencyCare: 18, avgDurationMin: 19 },
  { video: 93, homeVisit: 38, seniorTransport: 23, agencyCare: 20, avgDurationMin: 21 },
];

export function buildDailyTeleconsultSeries(
  timeframe: AnalyticsTimeframe,
  regionFilter: AnalyticsRegionFilter,
  liveEntries: TeleconsultEntry[]
): DailyTeleconsultPoint[] {
  const days = timeframe === '7D' ? 7 : timeframe === '14D' ? 14 : 30;
  const regionScale =
    regionFilter === 'ALL' ? 1 : regionFilter === 'Europa' ? 0.62 : regionFilter === 'Ameryka Północna' ? 0.26 : 0.12;

  const filteredLive = liveEntries.filter((entry) => {
    if (regionFilter === 'ALL') return true;
    const region = COUNTRY_CANNABIS_PROFILES[entry.jurisdictionCode]?.region;
    if (regionFilter === 'Europa') return region === 'Europa';
    if (regionFilter === 'Ameryka Północna') return region === 'Ameryka Północna';
    return region !== 'Europa' && region !== 'Ameryka Północna';
  });

  const liveVideo = filteredLive.filter((e) => e.serviceType === 'VIDEO').length;
  const liveHome = filteredLive.filter((e) => e.serviceType === 'HOME_VISIT').length;
  const liveSenior = filteredLive.filter((e) => e.serviceType === 'SENIOR_TRANSPORT').length;
  const liveAgency = filteredLive.filter((e) => e.serviceType === 'AGENCY_CARE').length;

  const slice = TELECONSULT_BASELINE_30D.slice(TELECONSULT_BASELINE_30D.length - days);
  const anchor = new Date('2026-12-14T12:00:00Z');

  return slice.map((item, idx) => {
    const d = new Date(anchor);
    d.setUTCDate(anchor.getUTCDate() - (days - 1 - idx));
    const isToday = idx === slice.length - 1;

    const videoCount =
      Math.max(1, Math.round(item.video * regionScale)) + (isToday ? liveVideo : 0);
    const homeVisitCount =
      Math.max(1, Math.round(item.homeVisit * regionScale)) + (isToday ? liveHome : 0);
    const seniorTransportCount =
      Math.max(1, Math.round(item.seniorTransport * regionScale)) + (isToday ? liveSenior : 0);
    const agencyCareCount =
      Math.max(1, Math.round(item.agencyCare * regionScale)) + (isToday ? liveAgency : 0);

    const totalCount =
      videoCount + homeVisitCount + seniorTransportCount + agencyCareCount;

    const dayNum = String(d.getUTCDate()).padStart(2, '0');
    const monthNum = String(d.getUTCMonth() + 1).padStart(2, '0');
    const weekdays = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'];

    return {
      isoDate: d.toISOString().slice(0, 10),
      shortLabel: `${dayNum}.${monthNum}`,
      weekdayLabel: weekdays[d.getUTCDay()],
      videoCount,
      homeVisitCount,
      seniorTransportCount,
      agencyCareCount,
      totalCount,
      avgDurationMin: item.avgDurationMin,
    };
  });
}

// Active baseline marketplace orders across EU / North America / APAC hubs
const BASELINE_ACTIVE_ORDERS: ActiveOrderRow[] = [
  {
    id: 'ORD-88412',
    itemName: 'Susz medyczny Aurora 20% THC (10 g)',
    category: 'THC_FLOWER',
    categoryLabel: CATEGORY_LABELS.THC_FLOWER,
    jurisdictionCode: 'PL',
    countryName: 'Polska',
    statusLabel: 'W dostawie EV (2–8°C)',
    stageId: 'IN_TRANSIT',
    coldChainRequired: true,
    finalPricePln: 540,
    createdAt: '11:42:10',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88409',
    itemName: 'Zestaw do wizyty domowej / iniekcji (Chłodnia)',
    category: 'MEDICAL_SUPPLY',
    categoryLabel: CATEGORY_LABELS.MEDICAL_SUPPLY,
    jurisdictionCode: 'DE',
    countryName: 'Niemcy',
    statusLabel: 'W przygotowaniu',
    stageId: 'PREPARING',
    coldChainRequired: true,
    finalPricePln: 160,
    createdAt: '11:28:04',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88403',
    itemName: 'Olejek CBD Full Spectrum 10% (10 ml)',
    category: 'CBD_OIL',
    categoryLabel: CATEGORY_LABELS.CBD_OIL,
    jurisdictionCode: 'NL',
    countryName: 'Holandia',
    statusLabel: 'Wydane w aptece',
    stageId: 'DISPENSED',
    coldChainRequired: false,
    finalPricePln: 189,
    createdAt: '10:55:19',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88397',
    itemName: 'Susz medyczny Canopy 22% THC (10 g)',
    category: 'THC_FLOWER',
    categoryLabel: CATEGORY_LABELS.THC_FLOWER,
    jurisdictionCode: 'CZ',
    countryName: 'Czechy',
    statusLabel: 'Zarejestrowane',
    stageId: 'REGISTERED',
    coldChainRequired: true,
    finalPricePln: 515,
    createdAt: '10:31:45',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88391',
    itemName: 'Żelki konopne (Edibles)',
    category: 'EDIBLE',
    categoryLabel: CATEGORY_LABELS.EDIBLE,
    jurisdictionCode: 'US',
    countryName: 'Stany Zjednoczone · CA',
    statusLabel: 'W dostawie EV (2–8°C)',
    stageId: 'IN_TRANSIT',
    coldChainRequired: false,
    finalPricePln: 95,
    createdAt: '09:50:12',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88388',
    itemName: 'Balsam regenerujący z konopi',
    category: 'COSMETIC',
    categoryLabel: CATEGORY_LABELS.COSMETIC,
    jurisdictionCode: 'NO',
    countryName: 'Norwegia',
    statusLabel: 'Wydane w aptece',
    stageId: 'DISPENSED',
    coldChainRequired: false,
    finalPricePln: 85,
    createdAt: '09:18:33',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88382',
    itemName: 'Susz medyczny MedCan 19% THC (15 g)',
    category: 'THC_FLOWER',
    categoryLabel: CATEGORY_LABELS.THC_FLOWER,
    jurisdictionCode: 'CA',
    countryName: 'Kanada · ON',
    statusLabel: 'W przygotowaniu',
    stageId: 'PREPARING',
    coldChainRequired: true,
    finalPricePln: 680,
    createdAt: '08:44:02',
    isLiveSessionOrder: false,
  },
  {
    id: 'ORD-88376',
    itemName: 'Bluza MMT Cannabis Wear',
    category: 'CANNABIS_WEAR',
    categoryLabel: CATEGORY_LABELS.CANNABIS_WEAR,
    jurisdictionCode: 'UK',
    countryName: 'Wielka Brytania',
    statusLabel: 'Zarejestrowane',
    stageId: 'REGISTERED',
    coldChainRequired: false,
    finalPricePln: 249,
    createdAt: '08:12:51',
    isLiveSessionOrder: false,
  },
];

const CATEGORY_SEED_COUNTS: Record<
  ProductCategory,
  { registered: number; prep: number; transit: number; dispensed: number; avgPln: number; cold: boolean }
> = {
  THC_FLOWER: { registered: 18, prep: 24, transit: 31, dispensed: 46, avgPln: 540, cold: true },
  CBD_OIL: { registered: 14, prep: 16, transit: 19, dispensed: 38, avgPln: 189, cold: false },
  MEDICAL_SUPPLY: { registered: 11, prep: 15, transit: 18, dispensed: 29, avgPln: 160, cold: true },
  COSMETIC: { registered: 7, prep: 9, transit: 11, dispensed: 22, avgPln: 85, cold: false },
  EDIBLE: { registered: 6, prep: 8, transit: 12, dispensed: 19, avgPln: 95, cold: false },
  CANNABIS_WEAR: { registered: 4, prep: 5, transit: 7, dispensed: 14, avgPln: 249, cold: false },
};

function matchesRegionFilter(code: JurisdictionCode, filter: AnalyticsRegionFilter): boolean {
  if (filter === 'ALL') return true;
  const region = COUNTRY_CANNABIS_PROFILES[code]?.region;
  if (filter === 'Europa') return region === 'Europa';
  if (filter === 'Ameryka Północna') return region === 'Ameryka Północna';
  return region !== 'Europa' && region !== 'Ameryka Północna';
}

export function buildMarketplaceAnalytics(
  timeframe: AnalyticsTimeframe,
  regionFilter: AnalyticsRegionFilter,
  liveOrders: MarketplaceOrder[]
): {
  categories: OrderCategoryMetric[];
  stages: OrderStatusStage[];
  rows: ActiveOrderRow[];
  totalActiveCount: number;
  totalGmvPln: number;
  coldChainSharePct: number;
} {
  const tfMultiplier = timeframe === '7D' ? 0.45 : timeframe === '14D' ? 1 : 2.1;
  const regionScale =
    regionFilter === 'ALL' ? 1 : regionFilter === 'Europa' ? 0.64 : regionFilter === 'Ameryka Północna' ? 0.25 : 0.11;
  const scale = tfMultiplier * regionScale;

  const liveRows: ActiveOrderRow[] = liveOrders
    .filter((o) => matchesRegionFilter(o.jurisdictionCode, regionFilter))
    .map((o) => ({
      id: o.id,
      itemName: o.itemName,
      category:
        o.itemId === 'item-1'
          ? 'THC_FLOWER'
          : o.itemId === 'item-2'
            ? 'CBD_OIL'
            : o.itemId === 'item-3'
              ? 'EDIBLE'
              : o.itemId === 'item-4'
                ? 'COSMETIC'
                : o.itemId === 'item-5'
                  ? 'CANNABIS_WEAR'
                  : 'MEDICAL_SUPPLY',
      categoryLabel: o.coldChainRequired ? 'Łańcuch zimna 2–8°C' : 'Standard',
      jurisdictionCode: o.jurisdictionCode,
      countryName: o.countryName,
      statusLabel: o.status,
      stageId: o.status === 'W przygotowaniu' ? 'PREPARING' : 'REGISTERED',
      coldChainRequired: o.coldChainRequired,
      finalPricePln: o.finalPricePln,
      createdAt: o.createdAt,
      isLiveSessionOrder: true,
    }));

  const categories: OrderCategoryMetric[] = (Object.keys(CATEGORY_SEED_COUNTS) as ProductCategory[]).map(
    (category) => {
      const seed = CATEGORY_SEED_COUNTS[category];
      const liveCatOrders = liveRows.filter((r) => r.category === category);
      const liveReg = liveCatOrders.filter((r) => r.stageId === 'REGISTERED').length;
      const livePrep = liveCatOrders.filter((r) => r.stageId === 'PREPARING').length;
      const liveGmv = liveCatOrders.reduce((s, r) => s + r.finalPricePln, 0);

      const registeredCount = Math.max(1, Math.round(seed.registered * scale)) + liveReg;
      const inPrepCount = Math.max(1, Math.round(seed.prep * scale)) + livePrep;
      const inDeliveryCount = Math.max(1, Math.round(seed.transit * scale));
      const dispensedCount = Math.max(1, Math.round(seed.dispensed * scale));
      const totalActiveCount = registeredCount + inPrepCount + inDeliveryCount + dispensedCount;
      const coldChainCount = seed.cold ? totalActiveCount : 0;
      const gmvPln =
        (registeredCount + inPrepCount + inDeliveryCount + dispensedCount - liveReg - livePrep) *
          seed.avgPln +
        liveGmv;

      return {
        category,
        label: CATEGORY_LABELS[category],
        registeredCount,
        inPrepCount,
        inDeliveryCount,
        dispensedCount,
        totalActiveCount,
        coldChainCount,
        gmvPln,
      };
    }
  );

  const stageTotals = categories.reduce(
    (acc, c) => {
      const avgUnit = c.totalActiveCount > 0 ? c.gmvPln / c.totalActiveCount : 0;
      acc.reg += c.registeredCount;
      acc.regGmv += Math.round(c.registeredCount * avgUnit);
      acc.prep += c.inPrepCount;
      acc.prepGmv += Math.round(c.inPrepCount * avgUnit);
      acc.transit += c.inDeliveryCount;
      acc.transitGmv += Math.round(c.inDeliveryCount * avgUnit);
      acc.disp += c.dispensedCount;
      acc.dispGmv += Math.round(c.dispensedCount * avgUnit);
      acc.cold += c.coldChainCount;
      return acc;
    },
    { reg: 0, regGmv: 0, prep: 0, prepGmv: 0, transit: 0, transitGmv: 0, disp: 0, dispGmv: 0, cold: 0 }
  );

  const stages: OrderStatusStage[] = [
    {
      id: 'REGISTERED',
      label: 'Zarejestrowane (e-Recepta)',
      count: stageTotals.reg,
      gmvPln: stageTotals.regGmv,
      colorHex: '#38BDF8',
    },
    {
      id: 'PREPARING',
      label: 'W przygotowaniu (Apteka)',
      count: stageTotals.prep,
      gmvPln: stageTotals.prepGmv,
      colorHex: '#F59E0B',
    },
    {
      id: 'IN_TRANSIT',
      label: 'W dostawie EV (2–8°C)',
      count: stageTotals.transit,
      gmvPln: stageTotals.transitGmv,
      colorHex: '#2EE6A6',
    },
    {
      id: 'DISPENSED',
      label: 'Wydane / Zrealizowane',
      count: stageTotals.disp,
      gmvPln: stageTotals.dispGmv,
      colorHex: '#10B981',
    },
  ];

  const totalActiveCount = stageTotals.reg + stageTotals.prep + stageTotals.transit + stageTotals.disp;
  const totalGmvPln = stageTotals.regGmv + stageTotals.prepGmv + stageTotals.transitGmv + stageTotals.dispGmv;
  const coldChainSharePct =
    totalActiveCount > 0 ? Math.round((stageTotals.cold / totalActiveCount) * 100) : 0;

  const filteredBaseline = BASELINE_ACTIVE_ORDERS.filter((r) =>
    matchesRegionFilter(r.jurisdictionCode, regionFilter)
  );
  const rows = [...liveRows, ...filteredBaseline];

  return {
    categories,
    stages,
    rows,
    totalActiveCount,
    totalGmvPln,
    coldChainSharePct,
  };
}

const BASELINE_JURISDICTION_FLEET: Array<{
  code: JurisdictionCode;
  bevCount: number;
  hybridCount: number;
  coldChainCount: number;
  priorityUnmarkedCount: number;
  activeCouriersCount: number;
  avgEtaMin: number;
}> = [
  { code: 'PL', bevCount: 46, hybridCount: 14, coldChainCount: 38, priorityUnmarkedCount: 6, activeCouriersCount: 52, avgEtaMin: 12 },
  { code: 'DE', bevCount: 64, hybridCount: 18, coldChainCount: 51, priorityUnmarkedCount: 9, activeCouriersCount: 74, avgEtaMin: 11 },
  { code: 'NL', bevCount: 52, hybridCount: 7, coldChainCount: 42, priorityUnmarkedCount: 4, activeCouriersCount: 54, avgEtaMin: 9 },
  { code: 'NO', bevCount: 41, hybridCount: 3, coldChainCount: 35, priorityUnmarkedCount: 5, activeCouriersCount: 40, avgEtaMin: 13 },
  { code: 'US', bevCount: 78, hybridCount: 24, coldChainCount: 61, priorityUnmarkedCount: 11, activeCouriersCount: 92, avgEtaMin: 14 },
  { code: 'CA', bevCount: 39, hybridCount: 12, coldChainCount: 31, priorityUnmarkedCount: 5, activeCouriersCount: 46, avgEtaMin: 15 },
  { code: 'CZ', bevCount: 28, hybridCount: 9, coldChainCount: 22, priorityUnmarkedCount: 3, activeCouriersCount: 33, avgEtaMin: 11 },
  { code: 'UK', bevCount: 34, hybridCount: 8, coldChainCount: 26, priorityUnmarkedCount: 4, activeCouriersCount: 37, avgEtaMin: 13 },
  { code: 'FR', bevCount: 31, hybridCount: 10, coldChainCount: 23, priorityUnmarkedCount: 3, activeCouriersCount: 36, avgEtaMin: 14 },
  { code: 'ES', bevCount: 26, hybridCount: 11, coldChainCount: 19, priorityUnmarkedCount: 2, activeCouriersCount: 32, avgEtaMin: 13 },
  { code: 'CH', bevCount: 22, hybridCount: 5, coldChainCount: 18, priorityUnmarkedCount: 3, activeCouriersCount: 24, avgEtaMin: 10 },
  { code: 'AU', bevCount: 19, hybridCount: 7, coldChainCount: 15, priorityUnmarkedCount: 2, activeCouriersCount: 23, avgEtaMin: 16 },
];

export function buildJurisdictionFleetDistribution(
  regionFilter: AnalyticsRegionFilter,
  leaseReferrals: LeaseReferralRecord[]
): JurisdictionFleetMetric[] {
  return BASELINE_JURISDICTION_FLEET.filter((item) =>
    matchesRegionFilter(item.code, regionFilter)
  ).map((item) => {
    const profile = COUNTRY_CANNABIS_PROFILES[item.code];
    const refsForCountry = leaseReferrals.filter((r) => r.countryCode === item.code);
    const addedEv = refsForCountry.filter((r) => r.isWhiteMedicalBody).length;
    const addedHybrid = refsForCountry.length - addedEv;
    const addedCold = refsForCountry.filter((r) => r.codedColdCompartment).length;
    const addedPriority = refsForCountry.filter((r) => r.lightAndSoundSignals).length;

    const bevCount = item.bevCount + addedEv;
    const hybridCount = item.hybridCount + addedHybrid;
    const totalVehicles = bevCount + hybridCount;
    const zeroEmissionSharePct =
      totalVehicles > 0 ? Math.round((bevCount / totalVehicles) * 100) : 0;

    return {
      code: item.code,
      countryName: profile.countryName,
      region: profile.region,
      bevCount,
      hybridCount,
      coldChainCount: item.coldChainCount + addedCold,
      priorityUnmarkedCount: item.priorityUnmarkedCount + addedPriority,
      totalVehicles,
      zeroEmissionSharePct,
      activeCouriersCount: item.activeCouriersCount + refsForCountry.length,
      leasePipelineCount: refsForCountry.length,
      avgEtaMin: item.avgEtaMin,
    };
  });
}

// 4. Real-Time Active Teleconsultations Summary
export interface TeleconsultRealtimeSummary {
  totalSessions: number;
  activeNowCount: number;
  scheduledCount: number;
  completedCount: number;
  videoCount: number;
  homeVisitCount: number;
  seniorTransportCount: number;
  agencyCareCount: number;
  liveEntries: TeleconsultEntry[];
}

export function buildTeleconsultRealtimeSummary(
  liveEntries: TeleconsultEntry[],
  regionFilter: AnalyticsRegionFilter
): TeleconsultRealtimeSummary {
  const filtered = liveEntries.filter((e) => matchesRegionFilter(e.jurisdictionCode, regionFilter));
  return {
    totalSessions: filtered.length,
    activeNowCount: filtered.filter((e) => e.status === 'Aktywna').length,
    scheduledCount: filtered.filter((e) => e.status === 'Zaplanowana').length,
    completedCount: filtered.filter((e) => e.status === 'Zakończona').length,
    videoCount: filtered.filter((e) => e.serviceType === 'VIDEO').length,
    homeVisitCount: filtered.filter((e) => e.serviceType === 'HOME_VISIT').length,
    seniorTransportCount: filtered.filter((e) => e.serviceType === 'SENIOR_TRANSPORT').length,
    agencyCareCount: filtered.filter((e) => e.serviceType === 'AGENCY_CARE').length,
    liveEntries: filtered,
  };
}

// 5. Fleet Lease Requests Pipeline Analytics
export interface LeaseRequestAnalyticsRow extends LeaseReferralRecord {
  isLiveSubmission: boolean;
  powertrainType: 'BEV' | 'HYBRID';
}

export interface LeaseSegmentBreakdown {
  segment: string;
  count: number;
  monthlyTotalPln: number;
  bevCount: number;
  coldChainCount: number;
}

const BASELINE_LEASE_REQUESTS: LeaseRequestAnalyticsRow[] = [
  {
    id: 'LSE-90421',
    taxId: 'PL5252819940',
    licenseId: 'GIF-APT-1192',
    entitySegment: 'Apteka / Dystrybucja leków 2–8°C',
    vehicleType: 'Mercedes-Benz eVito Tourer / Furgon Medyczny (BEV 0 g CO₂)',
    isWhiteMedicalBody: true,
    windshieldMarking: true,
    codedColdCompartment: true,
    lightAndSoundSignals: false,
    monthlyEstimatePln: 3690,
    countryName: 'Polska',
    countryCode: 'PL',
    submittedAt: '14.12 · 11:24',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'BEV',
  },
  {
    id: 'LSE-90418',
    taxId: 'DE309481122',
    licenseId: 'KCanG-CLB-044',
    entitySegment: 'Kurier medyczny licencjonowany (BYOV)',
    vehicleType: 'Volkswagen ID. Buzz Cargo Med (BEV 0 g CO₂)',
    isWhiteMedicalBody: true,
    windshieldMarking: true,
    codedColdCompartment: true,
    lightAndSoundSignals: false,
    monthlyEstimatePln: 3290,
    countryName: 'Niemcy',
    countryCode: 'DE',
    submittedAt: '14.12 · 10:52',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'BEV',
  },
  {
    id: 'LSE-90414',
    taxId: 'NO918442105',
    licenseId: 'NO-MED-7710',
    entitySegment: 'Zespół ratowniczo-medyczny (Uprzywilejowany)',
    vehicleType: 'Volvo XC60 Recharge T8 Med Priority (PHEV)',
    isWhiteMedicalBody: true,
    windshieldMarking: true,
    codedColdCompartment: true,
    lightAndSoundSignals: true,
    monthlyEstimatePln: 4450,
    countryName: 'Norwegia',
    countryCode: 'NO',
    submittedAt: '14.12 · 09:40',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'HYBRID',
  },
  {
    id: 'LSE-90407',
    taxId: 'NL824910442B01',
    licenseId: 'BIG-99041820',
    entitySegment: 'Pielęgniarka / Agencja opieki senioralnej',
    vehicleType: 'Peugeot e-2008 Care Edition (BEV 0 g CO₂)',
    isWhiteMedicalBody: true,
    windshieldMarking: false,
    codedColdCompartment: false,
    lightAndSoundSignals: false,
    monthlyEstimatePln: 2190,
    countryName: 'Holandia',
    countryCode: 'NL',
    submittedAt: '13.12 · 18:15',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'BEV',
  },
  {
    id: 'LSE-90399',
    taxId: 'CZ28940118',
    licenseId: 'SUKL-4412',
    entitySegment: 'Apteka / Dystrybucja leków 2–8°C',
    vehicleType: 'Citroën ë-Berlingo Van Thermo (BEV 0 g CO₂)',
    isWhiteMedicalBody: true,
    windshieldMarking: true,
    codedColdCompartment: true,
    lightAndSoundSignals: false,
    monthlyEstimatePln: 2490,
    countryName: 'Czechy',
    countryCode: 'CZ',
    submittedAt: '13.12 · 15:08',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'BEV',
  },
  {
    id: 'LSE-90391',
    taxId: 'US943812011',
    licenseId: 'CA-DCC-9921',
    entitySegment: 'Klinika i wizyty domowe VIP',
    vehicleType: 'Audi Q4 e-tron MedCare Fleet (BEV 0 g CO₂)',
    isWhiteMedicalBody: false,
    windshieldMarking: true,
    codedColdCompartment: true,
    lightAndSoundSignals: false,
    monthlyEstimatePln: 3980,
    countryName: 'Stany Zjednoczone (USA)',
    countryCode: 'US',
    submittedAt: '13.12 · 12:30',
    directContractAccepted: true,
    isLiveSubmission: false,
    powertrainType: 'BEV',
  },
];

export function buildLeaseRequestsAnalytics(
  liveReferrals: LeaseReferralRecord[],
  regionFilter: AnalyticsRegionFilter
): {
  rows: LeaseRequestAnalyticsRow[];
  segments: LeaseSegmentBreakdown[];
  totalRequests: number;
  liveSessionRequests: number;
  totalMonthlyVolumePln: number;
  whiteBodyCount: number;
  coldCompartmentCount: number;
  windshieldMarkedCount: number;
  prioritySignalsCount: number;
  bevRatioPct: number;
} {
  const liveRows: LeaseRequestAnalyticsRow[] = liveReferrals
    .filter((r) => matchesRegionFilter(r.countryCode, regionFilter))
    .map((r) => ({
      ...r,
      isLiveSubmission: true,
      powertrainType: r.vehicleType.toLowerCase().includes('hybryd') ||
        r.vehicleType.toLowerCase().includes('phev') ||
        r.vehicleType.toLowerCase().includes('hev')
        ? 'HYBRID'
        : 'BEV',
    }));

  const baselineFiltered = BASELINE_LEASE_REQUESTS.filter((r) =>
    matchesRegionFilter(r.countryCode, regionFilter)
  );
  const rows = [...liveRows, ...baselineFiltered];

  const segmentMap = new Map<string, LeaseSegmentBreakdown>();
  for (const row of rows) {
    const cur = segmentMap.get(row.entitySegment) ?? {
      segment: row.entitySegment,
      count: 0,
      monthlyTotalPln: 0,
      bevCount: 0,
      coldChainCount: 0,
    };
    cur.count += 1;
    cur.monthlyTotalPln += row.monthlyEstimatePln;
    if (row.powertrainType === 'BEV') cur.bevCount += 1;
    if (row.codedColdCompartment) cur.coldChainCount += 1;
    segmentMap.set(row.entitySegment, cur);
  }

  const totalRequests = rows.length;
  const bevCount = rows.filter((r) => r.powertrainType === 'BEV').length;

  return {
    rows,
    segments: Array.from(segmentMap.values()).sort((a, b) => b.count - a.count),
    totalRequests,
    liveSessionRequests: liveRows.length,
    totalMonthlyVolumePln: rows.reduce((s, r) => s + r.monthlyEstimatePln, 0),
    whiteBodyCount: rows.filter((r) => r.isWhiteMedicalBody).length,
    coldCompartmentCount: rows.filter((r) => r.codedColdCompartment).length,
    windshieldMarkedCount: rows.filter((r) => r.windshieldMarking).length,
    prioritySignalsCount: rows.filter((r) => r.lightAndSoundSignals).length,
    bevRatioPct: totalRequests > 0 ? Math.round((bevCount / totalRequests) * 100) : 0,
  };
}

// 6. Regional Distribution of Medical Cannabis Regulations (directly from ALL_COUNTRIES)
export interface RegionalRegulationBucket {
  region: RegionName;
  totalCountries: number;
  legalMedicalCount: number;
  restrictedPilotCount: number;
  prohibitedCount: number;
  recreationalOrDecrimCount: number;
  countries: CountryCannabisProfile[];
}

export function buildRegionalRegulationDistribution(): {
  regions: RegionalRegulationBucket[];
  totalCountries: number;
  totalLegalMedical: number;
  totalRestrictedPilot: number;
  totalProhibited: number;
  totalRecreationalOrDecrim: number;
  maxRegionTotal: number;
} {
  const orderedRegions: RegionName[] = [
    'Europa',
    'Ameryka Północna',
    'Azja i Pacyfik',
    'Bliski Wschód',
    'Afryka',
    'Ameryka Południowa',
  ];

  const regions: RegionalRegulationBucket[] = orderedRegions.map((region) => {
    const countries = ALL_COUNTRIES.filter((c) => c.region === region);
    return {
      region,
      totalCountries: countries.length,
      legalMedicalCount: countries.filter((c) => c.medicalStatus === 'Legalna (na receptę)').length,
      restrictedPilotCount: countries.filter((c) => c.medicalStatus === 'Ograniczona / Pilotaż')
        .length,
      prohibitedCount: countries.filter(
        (c) => c.medicalStatus === 'Nielegalna / Bardzo restrykcyjna'
      ).length,
      recreationalOrDecrimCount: countries.filter(
        (c) =>
          c.recreationalStatus === 'Legalna / Kluby / Apteki' ||
          c.recreationalStatus === 'Dekryminalizacja / Częściowa'
      ).length,
      countries,
    };
  });

  const totalCountries = ALL_COUNTRIES.length;
  const totalLegalMedical = regions.reduce((s, r) => s + r.legalMedicalCount, 0);
  const totalRestrictedPilot = regions.reduce((s, r) => s + r.restrictedPilotCount, 0);
  const totalProhibited = regions.reduce((s, r) => s + r.prohibitedCount, 0);
  const totalRecreationalOrDecrim = regions.reduce((s, r) => s + r.recreationalOrDecrimCount, 0);
  const maxRegionTotal = Math.max(1, ...regions.map((r) => r.totalCountries));

  return {
    regions,
    totalCountries,
    totalLegalMedical,
    totalRestrictedPilot,
    totalProhibited,
    totalRecreationalOrDecrim,
    maxRegionTotal,
  };
}

// 7. System Sanction Logs & Compliance Enforcement Analytics
export type SanctionCategoryKey = 'PRIORITY_ABUSE' | 'COLD_CHAIN' | 'SHIPPING_BLOCK' | 'LICENSE_BYOV';

export interface SystemSanctionLogRow extends SanctionCase {
  categoryKey: SanctionCategoryKey;
  categoryLabel: string;
  isLiveSessionCase: boolean;
}

function classifySanctionReason(reason: string): {
  key: SanctionCategoryKey;
  label: string;
} {
  const r = reason.toLowerCase();
  if (r.includes('sygnaliz') || r.includes('uprzywilej') || r.includes('oznacze')) {
    return { key: 'PRIORITY_ABUSE', label: 'Sygnalizacja i oznaczenia' };
  }
  if (r.includes('chłod') || r.includes('2–8') || r.includes('schowk')) {
    return { key: 'COLD_CHAIN', label: 'Łańcuch zimna 2–8°C' };
  }
  if (r.includes('wysyłk') || r.includes('jurysdyk') || r.includes('pwz') || r.includes('konces')) {
    return { key: 'SHIPPING_BLOCK', label: 'Blokada wysyłki / PWZ' };
  }
  return { key: 'LICENSE_BYOV', label: 'Zakres licencji / BYOV' };
}

const BASELINE_SANCTION_LOGS: SystemSanctionLogRow[] = [
  {
    id: 'SANC-40219',
    entityName: 'Nordic Express Courier AS',
    violationReason:
      'Nieuprawnione użycie ukrytej sygnalizacji uprzywilejowanej lub oznaczeń szybowych PRZÓD/TYŁ bez zezwolenia',
    jurisdictionCode: 'NO',
    triggeredAt: '14.12.2026, 10:18:42',
    stepsCompleted: [...SANCTION_STEPS],
    status: 'BLOCKED_AND_TERMINATED',
    categoryKey: 'PRIORITY_ABUSE',
    categoryLabel: 'Sygnalizacja i oznaczenia',
    isLiveSessionCase: false,
  },
  {
    id: 'SANC-40214',
    entityName: 'MedTrans Sp. z o.o. (Flota BYOV)',
    violationReason:
      'Naruszenie wymogu bezemisyjności (BYOV), procedury schowka 2–8°C lub łańcucha chłodniczego',
    jurisdictionCode: 'PL',
    triggeredAt: '14.12.2026, 08:45:11',
    stepsCompleted: [...SANCTION_STEPS],
    status: 'BLOCKED_AND_TERMINATED',
    categoryKey: 'COLD_CHAIN',
    categoryLabel: 'Łańcuch zimna 2–8°C',
    isLiveSessionCase: false,
  },
  {
    id: 'SANC-40208',
    entityName: 'HerbDirect Logistics B.V.',
    violationReason:
      'Nieuprawniona próba wysyłki produktów z blokadą jurysdykcyjną lub brak aktualnego PWZ / NPWZ / koncesji',
    jurisdictionCode: 'NL',
    triggeredAt: '13.12.2026, 19:22:05',
    stepsCompleted: [...SANCTION_STEPS],
    status: 'BLOCKED_AND_TERMINATED',
    categoryKey: 'SHIPPING_BLOCK',
    categoryLabel: 'Blokada wysyłki / PWZ',
    isLiveSessionCase: false,
  },
  {
    id: 'SANC-40199',
    entityName: 'RheinCare Leasing Partner GmbH',
    violationReason:
      'Użycie pojazdu poza zakresem licencji i naruszenie zasad transportu MMT / MTC',
    jurisdictionCode: 'DE',
    triggeredAt: '13.12.2026, 14:11:38',
    stepsCompleted: [...SANCTION_STEPS],
    status: 'BLOCKED_AND_TERMINATED',
    categoryKey: 'LICENSE_BYOV',
    categoryLabel: 'Zakres licencji / BYOV',
    isLiveSessionCase: false,
  },
  {
    id: 'SANC-40192',
    entityName: 'Vltava MedCare s.r.o.',
    violationReason:
      'Wniosek o odwołanie licencji i rozwiązanie umowy za porozumieniem stron (bez udziału MMT w sporze klient ↔ leasingodawca)',
    jurisdictionCode: 'CZ',
    triggeredAt: '12.12.2026, 16:04:29',
    stepsCompleted: [...SANCTION_STEPS],
    status: 'BLOCKED_AND_TERMINATED',
    categoryKey: 'LICENSE_BYOV',
    categoryLabel: 'Zakres licencji / BYOV',
    isLiveSessionCase: false,
  },
];

export function buildSystemSanctionAnalytics(
  liveSanctions: SanctionCase[],
  regionFilter: AnalyticsRegionFilter
): {
  logs: SystemSanctionLogRow[];
  liveSessionCount: number;
  totalCount: number;
  categories: Array<{ key: SanctionCategoryKey; label: string; count: number; colorHex: string }>;
  uniqueJurisdictionsAffected: number;
} {
  const liveRows: SystemSanctionLogRow[] = liveSanctions
    .filter((s) => matchesRegionFilter(s.jurisdictionCode, regionFilter))
    .map((s) => {
      const cls = classifySanctionReason(s.violationReason);
      return {
        ...s,
        categoryKey: cls.key,
        categoryLabel: cls.label,
        isLiveSessionCase: true,
      };
    });

  const baselineFiltered = BASELINE_SANCTION_LOGS.filter((s) =>
    matchesRegionFilter(s.jurisdictionCode, regionFilter)
  );
  const logs = [...liveRows, ...baselineFiltered];

  const categoriesMeta: Array<{ key: SanctionCategoryKey; label: string; colorHex: string }> = [
    { key: 'LICENSE_BYOV', label: 'Zakres licencji / BYOV', colorHex: '#F59E0B' },
    { key: 'PRIORITY_ABUSE', label: 'Sygnalizacja i oznaczenia', colorHex: '#F43F5E' },
    { key: 'COLD_CHAIN', label: 'Łańcuch zimna 2–8°C', colorHex: '#38BDF8' },
    { key: 'SHIPPING_BLOCK', label: 'Blokada wysyłki / PWZ', colorHex: '#2EE6A6' },
  ];

  const categories = categoriesMeta.map((cat) => ({
    ...cat,
    count: logs.filter((l) => l.categoryKey === cat.key).length,
  }));

  const uniqueJurisdictionsAffected = new Set(logs.map((l) => l.jurisdictionCode)).size;

  return {
    logs,
    liveSessionCount: liveRows.length,
    totalCount: logs.length,
    categories,
    uniqueJurisdictionsAffected,
  };
}

