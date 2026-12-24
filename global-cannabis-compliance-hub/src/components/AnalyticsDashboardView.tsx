import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Car,
  Download,
  FileCheck2,
  Globe2,
  PieChart,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShoppingBag,
  ThermometerSnowflake,
  TrendingUp,
  Video,
} from 'lucide-react';
import {
  buildDailyTeleconsultSeries,
  buildJurisdictionFleetDistribution,
  buildLeaseRequestsAnalytics,
  buildMarketplaceAnalytics,
  buildRegionalRegulationDistribution,
  buildSystemSanctionAnalytics,
  buildTeleconsultRealtimeSummary,
  type AnalyticsRegionFilter,
  type AnalyticsTimeframe,
  type OrderStatusStage,
  type SanctionCategoryKey,
} from '../data/analyticsData';
import { formatMoneyFromPln } from '../data/globalizationData';
import type {
  AppTab,
  CountryCannabisProfile,
  CurrencyCode,
  JurisdictionCode,
  LeaseReferralRecord,
  MarketplaceOrder,
  MedicalStatus,
  ProductCategory,
  RegionName,
  SanctionCase,
  TeleconsultEntry,
} from '../types/mmt';

interface AnalyticsDashboardViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  currency: CurrencyCode;
  teleconsultLog: TeleconsultEntry[];
  orders: MarketplaceOrder[];
  leaseReferrals: LeaseReferralRecord[];
  sanctions: SanctionCase[];
  digitalLicensesCount: number;
  onSelectCountry: (code: JurisdictionCode) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

type TeleconsultSeriesFilter = 'ALL' | 'VIDEO' | 'FIELD_CARE';
type FleetSortKey = 'TOTAL' | 'BEV_PCT' | 'COLD' | 'COURIERS';

function escapeCsvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export const AnalyticsDashboardView: React.FC<AnalyticsDashboardViewProps> = ({
  title,
  activeCountry,
  currency,
  teleconsultLog,
  orders,
  leaseReferrals,
  sanctions,
  digitalLicensesCount,
  onSelectCountry,
  onNavigate,
  onNotify,
}) => {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('14D');
  const [regionFilter, setRegionFilter] = useState<AnalyticsRegionFilter>('ALL');
  const [lastSyncTime, setLastSyncTime] = useState<string>(() =>
    new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  // Real-time synchronization ticker (updates clock every 15s and on live prop updates)
  useEffect(() => {
    setLastSyncTime(
      new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
  }, [teleconsultLog.length, orders.length, leaseReferrals.length, sanctions.length]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLastSyncTime(
        new Date().toLocaleTimeString('pl-PL', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Teleconsultation chart & status state
  const [teleSeriesFilter, setTeleSeriesFilter] = useState<TeleconsultSeriesFilter>('ALL');
  const [teleStatusFilter, setTeleStatusFilter] = useState<
    'ALL' | TeleconsultEntry['status']
  >('ALL');
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  // Fleet lease & jurisdiction fleet distribution state
  const [inspectedCountryCode, setInspectedCountryCode] = useState<JurisdictionCode>(
    activeCountry.code
  );
  const [fleetSortKey, setFleetSortKey] = useState<FleetSortKey>('TOTAL');
  const [hoveredDonutSlice, setHoveredDonutSlice] = useState<'BEV' | 'HYBRID' | null>(null);
  const [leaseSearch, setLeaseSearch] = useState<string>('');

  // Regional medical cannabis regulations state
  const [selectedRegulationRegion, setSelectedRegulationRegion] = useState<'ALL' | RegionName>(
    'ALL'
  );
  const [selectedMedicalStatus, setSelectedMedicalStatus] = useState<'ALL' | MedicalStatus>(
    'ALL'
  );
  const [hoveredRegSlice, setHoveredRegSlice] = useState<MedicalStatus | null>(null);

  // System sanction logs state
  const [sanctionCategoryFilter, setSanctionCategoryFilter] = useState<
    'ALL' | SanctionCategoryKey
  >('ALL');
  const [sanctionSearch, setSanctionSearch] = useState<string>('');

  // Marketplace orders chart & drill-down state
  const [selectedStageFilter, setSelectedStageFilter] = useState<'ALL' | OrderStatusStage['id']>(
    'ALL'
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'ALL' | ProductCategory>(
    'ALL'
  );
  const [orderSearch, setOrderSearch] = useState<string>('');

  // 1. Daily Teleconsultation Series & Real-Time Active Status
  const teleSeries = useMemo(
    () => buildDailyTeleconsultSeries(timeframe, regionFilter, teleconsultLog),
    [timeframe, regionFilter, teleconsultLog]
  );

  const teleRealtime = useMemo(
    () => buildTeleconsultRealtimeSummary(teleconsultLog, regionFilter),
    [teleconsultLog, regionFilter]
  );

  const filteredTeleSessions = useMemo(() => {
    if (teleStatusFilter === 'ALL') return teleRealtime.liveEntries;
    return teleRealtime.liveEntries.filter((e) => e.status === teleStatusFilter);
  }, [teleRealtime.liveEntries, teleStatusFilter]);

  const teleSummary = useMemo(() => {
    const getPointValue = (p: (typeof teleSeries)[number]) => {
      if (teleSeriesFilter === 'VIDEO') return p.videoCount;
      if (teleSeriesFilter === 'FIELD_CARE') {
        return p.homeVisitCount + p.seniorTransportCount + p.agencyCareCount;
      }
      return p.totalCount;
    };

    const values = teleSeries.map(getPointValue);
    const total = values.reduce((a, b) => a + b, 0);
    const avg = teleSeries.length > 0 ? Math.round(total / teleSeries.length) : 0;
    const peak = values.length > 0 ? Math.max(...values) : 0;
    const latest = values.length > 0 ? values[values.length - 1] : 0;
    const prev = values.length > 1 ? values[values.length - 2] : latest;
    const deltaPct = prev > 0 ? Math.round(((latest - prev) / prev) * 100) : 0;

    return { values, total, avg, peak, latest, deltaPct };
  }, [teleSeries, teleSeriesFilter]);

  const activeDayIdx =
    hoveredDayIdx !== null && hoveredDayIdx < teleSeries.length
      ? hoveredDayIdx
      : Math.max(0, teleSeries.length - 1);
  const inspectedDay = teleSeries[activeDayIdx];

  // 2. Fleet Lease Requests & Jurisdiction Distribution
  const leaseAnalytics = useMemo(
    () => buildLeaseRequestsAnalytics(leaseReferrals, regionFilter),
    [leaseReferrals, regionFilter]
  );

  const filteredLeaseRows = useMemo(() => {
    const q = leaseSearch.trim().toLowerCase();
    if (!q) return leaseAnalytics.rows;
    return leaseAnalytics.rows.filter((r) =>
      `${r.id} ${r.vehicleType} ${r.entitySegment} ${r.countryName} ${r.countryCode} ${r.taxId}`
        .toLowerCase()
        .includes(q)
    );
  }, [leaseAnalytics.rows, leaseSearch]);

  const fleetRows = useMemo(() => {
    const raw = buildJurisdictionFleetDistribution(regionFilter, leaseReferrals);
    return [...raw].sort((a, b) => {
      if (fleetSortKey === 'BEV_PCT') return b.zeroEmissionSharePct - a.zeroEmissionSharePct;
      if (fleetSortKey === 'COLD') return b.coldChainCount - a.coldChainCount;
      if (fleetSortKey === 'COURIERS') return b.activeCouriersCount - a.activeCouriersCount;
      return b.totalVehicles - a.totalVehicles;
    });
  }, [regionFilter, leaseReferrals, fleetSortKey]);

  const fleetSummary = useMemo(() => {
    const totalVehicles = fleetRows.reduce((s, r) => s + r.totalVehicles, 0);
    const totalBev = fleetRows.reduce((s, r) => s + r.bevCount, 0);
    const totalHybrid = fleetRows.reduce((s, r) => s + r.hybridCount, 0);
    const totalColdChain = fleetRows.reduce((s, r) => s + r.coldChainCount, 0);
    const totalPriority = fleetRows.reduce((s, r) => s + r.priorityUnmarkedCount, 0);
    const totalCouriers = fleetRows.reduce((s, r) => s + r.activeCouriersCount, 0);
    const zeroEmissionPct = totalVehicles > 0 ? Math.round((totalBev / totalVehicles) * 100) : 0;
    const coldChainPct = totalVehicles > 0 ? Math.round((totalColdChain / totalVehicles) * 100) : 0;
    const maxJurisdictionTotal = Math.max(1, ...fleetRows.map((r) => r.totalVehicles));
    return {
      totalVehicles,
      totalBev,
      totalHybrid,
      totalColdChain,
      totalPriority,
      totalCouriers,
      zeroEmissionPct,
      coldChainPct,
      maxJurisdictionTotal,
    };
  }, [fleetRows]);

  const inspectedJurisdiction = useMemo(
    () =>
      fleetRows.find((r) => r.code === inspectedCountryCode) ??
      fleetRows[0] ??
      null,
    [fleetRows, inspectedCountryCode]
  );

  // 3. Regional Distribution of Medical Cannabis Regulations
  const regulationData = useMemo(() => buildRegionalRegulationDistribution(), []);

  const filteredRegulationCountries = useMemo(() => {
    return regulationData.regions
      .filter(
        (bucket) =>
          selectedRegulationRegion === 'ALL' || bucket.region === selectedRegulationRegion
      )
      .flatMap((bucket) => bucket.countries)
      .filter(
        (c) => selectedMedicalStatus === 'ALL' || c.medicalStatus === selectedMedicalStatus
      );
  }, [regulationData.regions, selectedRegulationRegion, selectedMedicalStatus]);

  // 4. System Sanction Logs
  const sanctionData = useMemo(
    () => buildSystemSanctionAnalytics(sanctions, regionFilter),
    [sanctions, regionFilter]
  );

  const filteredSanctionLogs = useMemo(() => {
    const q = sanctionSearch.trim().toLowerCase();
    return sanctionData.logs.filter((log) => {
      if (sanctionCategoryFilter !== 'ALL' && log.categoryKey !== sanctionCategoryFilter) {
        return false;
      }
      if (
        q &&
        !`${log.id} ${log.entityName} ${log.violationReason} ${log.jurisdictionCode} ${log.categoryLabel}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sanctionData.logs, sanctionCategoryFilter, sanctionSearch]);

  // 5. Active Marketplace Orders Analytics
  const marketplaceData = useMemo(
    () => buildMarketplaceAnalytics(timeframe, regionFilter, orders),
    [timeframe, regionFilter, orders]
  );

  const filteredOrderRows = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return marketplaceData.rows.filter((row) => {
      if (selectedStageFilter !== 'ALL' && row.stageId !== selectedStageFilter) return false;
      if (selectedCategoryFilter !== 'ALL' && row.category !== selectedCategoryFilter) return false;
      if (
        q &&
        !`${row.id} ${row.itemName} ${row.countryName} ${row.jurisdictionCode} ${row.statusLabel}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [marketplaceData.rows, selectedStageFilter, selectedCategoryFilter, orderSearch]);

  // SVG Fleet Donut Geometry (r = 52, circumference = 2 * PI * 52)
  const donutRadius = 52;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const bevArcLen =
    fleetSummary.totalVehicles > 0
      ? (fleetSummary.totalBev / fleetSummary.totalVehicles) * donutCircumference
      : donutCircumference;
  const hybridArcLen = Math.max(0, donutCircumference - bevArcLen);

  // SVG Regulation Status Donut Geometry (r = 52)
  const regLegalArc =
    regulationData.totalCountries > 0
      ? (regulationData.totalLegalMedical / regulationData.totalCountries) * donutCircumference
      : 0;
  const regPilotArc =
    regulationData.totalCountries > 0
      ? (regulationData.totalRestrictedPilot / regulationData.totalCountries) * donutCircumference
      : 0;
  const regBannedArc = Math.max(0, donutCircumference - regLegalArc - regPilotArc);

  // SVG Teleconsult Chart Geometry (680 x 210 coordinate system)
  const chartW = 680;
  const chartH = 210;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const yMax = Math.max(10, Math.ceil((teleSummary.peak * 1.15) / 10) * 10);

  const stepX = teleSeries.length > 1 ? innerW / (teleSeries.length - 1) : innerW;
  const linePoints = teleSummary.values.map((val, idx) => {
    const x = teleSeries.length === 1 ? padL + innerW / 2 : padL + idx * stepX;
    const y = padT + innerH - (val / yMax) * innerH;
    return { x, y, val };
  });

  const linePathD = linePoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPathD =
    linePoints.length > 0
      ? `${linePathD} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(
          1
        )} L ${linePoints[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const maxCategoryCount = Math.max(
    1,
    ...marketplaceData.categories.map((c) => c.totalActiveCount)
  );
  const maxSanctionCatCount = Math.max(1, ...sanctionData.categories.map((c) => c.count));

  const handleManualSync = () => {
    setLastSyncTime(
      new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    onNotify('Zsynchronizowano telemetrię na żywo MMT (teleporady, leasing, regulacje i sankcje).');
  };

  const handleExportAnalyticsCsv = () => {
    const sections: string[] = [
      'SEKCJA;KLUCZ;METRYKA_1;METRYKA_2;METRYKA_3;METRYKA_4',
      ...teleSeries.map((d) =>
        [
          'TELEPORADY_DZIENNE',
          d.isoDate,
          `Razem=${d.totalCount}`,
          `Video=${d.videoCount}`,
          `WizytyDomowe=${d.homeVisitCount}`,
          `SeniorIOpieka=${d.seniorTransportCount + d.agencyCareCount}`,
        ]
          .map(escapeCsvCell)
          .join(';')
      ),
      ...leaseAnalytics.rows.map((l) =>
        [
          'WNIOSKI_LEASINGOWE',
          l.id,
          `${l.countryCode} · ${l.vehicleType}`,
          l.entitySegment,
          `Rata_PLN=${l.monthlyEstimatePln}`,
          `Chlodnia=${l.codedColdCompartment ? 'TAK' : 'NIE'}`,
        ]
          .map(escapeCsvCell)
          .join(';')
      ),
      ...regulationData.regions.map((reg) =>
        [
          'REGULACJE_REGIONALNE',
          reg.region,
          `Kraje=${reg.totalCountries}`,
          `Medyczna_Legalna=${reg.legalMedicalCount}`,
          `Pilotaz=${reg.restrictedPilotCount}`,
          `Zakaz=${reg.prohibitedCount}`,
        ]
          .map(escapeCsvCell)
          .join(';')
      ),
      ...sanctionData.logs.map((s) =>
        [
          'SANKCJE_SYSTEMOWE',
          s.id,
          s.entityName,
          s.jurisdictionCode,
          s.categoryLabel,
          s.triggeredAt,
        ]
          .map(escapeCsvCell)
          .join(';')
      ),
      ...marketplaceData.categories.map((c) =>
        [
          'ZAMOWIENIA_MARKETPLACE',
          c.label,
          `Aktywne=${c.totalActiveCount}`,
          `W_dostawie=${c.inDeliveryCount}`,
          `Zimny_lancuch=${c.coldChainCount}`,
          `GMV_PLN=${c.gmvPln}`,
        ]
          .map(escapeCsvCell)
          .join(';')
      ),
    ];

    const blob = new Blob([`\uFEFF${sections.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmt-analityka-${timeframe.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(`Wyeksportowano pełny raport analityczny MMT (${timeframe} · ${regionFilter}) do CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Workspace Control Bar (Title + Real-Time Sync + Timeframe + Region + CSV Export) */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8EB6B1]">
              <BarChart3 className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
              <span>Analityka Miro Med Therapeticus (MMT)</span>
              <span aria-hidden="true">·</span>
              <span>Okres {timeframe}</span>
              <span aria-hidden="true">·</span>
              <span>Waluta {currency}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#34E8B4] tabular-nums">
                Synchronizacja {lastSyncTime}
              </span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#ECF9F6] sm:text-2xl">
              {title}
            </h1>
            <p className="text-xs leading-relaxed text-[#9EC2BD]">
              Statystyki w czasie rzeczywistym: aktywne telekonsultacje medyczne, wnioski
              leasingowe floty EV i chłodni 2–8°C, rozkład regulacji medycznej konopi według
              regionów świata oraz rejestr sankcji systemowych.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe segmented selector */}
            <div
              className="flex items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Zakres czasu"
            >
              {(['7D', '14D', '30D'] as AnalyticsTimeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    timeframe === tf
                      ? 'bg-[#2EE6A6] text-[#031915]'
                      : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>

            {/* Region segmented selector */}
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Filtr regionu"
            >
              {(['ALL', 'Europa', 'Ameryka Północna', 'Inne regiony'] as AnalyticsRegionFilter[]).map(
                (reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      regionFilter === reg
                        ? 'bg-[#0D3D38] text-[#34E8B4]'
                        : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                    }`}
                  >
                    {reg === 'ALL' ? 'Wszystkie regiony' : reg}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E565D] bg-[#05181C] px-3 py-2 text-xs font-medium text-[#C6E2DE] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Odśwież</span>
            </button>

            <button
              type="button"
              onClick={handleExportAnalyticsCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/50 bg-[#08262B] px-3.5 py-2 text-xs font-semibold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Eksportuj CSV</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Executive Summary Cards (Teleconsultations, Lease Requests, Regional Regulations, System Sanctions) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="mmt-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#8EB6B1]">
            <span>Aktywne telekonsultacje</span>
            <Video className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-[#ECF9F6]">{teleSummary.latest}</span>
            <span
              className={`text-xs font-semibold ${
                teleSummary.deltaPct >= 0 ? 'text-[#34E8B4]' : 'text-amber-300'
              }`}
            >
              {teleSummary.deltaPct >= 0 ? `+${teleSummary.deltaPct}%` : `${teleSummary.deltaPct}%`}{' '}
              d/d
            </span>
          </div>
          <div className="mt-2 border-t border-[#143D42] pt-2 font-mono text-[11.5px] text-[#8EB6B1] tabular-nums">
            Na żywo: {teleRealtime.activeNowCount} · W kolejce: {teleRealtime.scheduledCount} · Śr.{' '}
            {teleSummary.avg}/d
          </div>
        </div>

        <div className="mmt-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#8EB6B1]">
            <span>Wnioski leasingowe floty</span>
            <Car className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-[#ECF9F6]">
              {leaseAnalytics.totalRequests}
            </span>
            <span className="text-xs font-semibold text-[#34E8B4]">
              {leaseAnalytics.bevRatioPct}% BEV (0 g CO₂)
            </span>
          </div>
          <div className="mt-2 border-t border-[#143D42] pt-2 font-mono text-[11.5px] text-[#8EB6B1] tabular-nums">
            Wolumen/mies.: {formatMoneyFromPln(leaseAnalytics.totalMonthlyVolumePln, currency)} ·
            Nowe: {leaseAnalytics.liveSessionRequests}
          </div>
        </div>

        <div className="mmt-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#8EB6B1]">
            <span>Regulacje konopne ({regulationData.regions.length} regionów)</span>
            <Scale className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-[#ECF9F6]">
              {regulationData.totalLegalMedical}/{regulationData.totalCountries}
            </span>
            <span className="text-xs font-semibold text-[#34E8B4]">
              {Math.round((regulationData.totalLegalMedical / regulationData.totalCountries) * 100)}
              % medyczna
            </span>
          </div>
          <div className="mt-2 border-t border-[#143D42] pt-2 font-mono text-[11.5px] text-[#8EB6B1] tabular-nums">
            Pilotaż: {regulationData.totalRestrictedPilot} · Zakaz/Zero tol.:{' '}
            {regulationData.totalProhibited}
          </div>
        </div>

        <div className="mmt-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#8EB6B1]">
            <span>Logi sankcji systemowych</span>
            <ShieldAlert className="h-4 w-4 text-rose-400" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-[#ECF9F6]">{sanctionData.totalCount}</span>
            <span className="text-xs font-semibold text-amber-300">
              {sanctionData.liveSessionCount > 0
                ? `+${sanctionData.liveSessionCount} w sesji`
                : 'Protokół 5/5 aktywny'}
            </span>
          </div>
          <div className="mt-2 border-t border-[#143D42] pt-2 font-mono text-[11.5px] text-[#8EB6B1] tabular-nums">
            Kraje: {sanctionData.uniqueJurisdictionsAffected} · Licencje cyfrowe:{' '}
            {digitalLicensesCount}
          </div>
        </div>
      </section>

      {/* SECTION 1: Active Teleconsultations & Daily Activity Trend */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-4">
          <div>
            <div className="text-xs text-[#8EB6B1]">
              Telemedycyna i wizyty domowe · Aktywne sesje i trend dzienny ({timeframe})
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
              Aktywne telekonsultacje i wolumen dzienny
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Typ konsultacji"
            >
              {(
                [
                  { id: 'ALL', label: 'Wszystkie usługi' },
                  { id: 'VIDEO', label: 'Video Live' },
                  { id: 'FIELD_CARE', label: 'Wizyty domowe i seniorzy' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTeleSeriesFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    teleSeriesFilter === tab.id
                      ? 'bg-[#2EE6A6] text-[#031915] font-semibold'
                      : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('OVERVIEW_TELEMED')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E565D] bg-[#05181C] px-3 py-1.5 text-xs font-medium text-[#34E8B4] hover:border-[#2EE6A6] whitespace-nowrap shrink-0"
            >
              <span>Teleporady</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive SVG Area + Column Chart */}
          <div className="lg:col-span-8">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              role="img"
              aria-label={`Wykres dziennej liczby telekonsultacji za okres ${timeframe}`}
              className="h-60 w-full overflow-visible select-none"
            >
              <defs>
                <linearGradient id="mmtTeleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2EE6A6" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#2EE6A6" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = padT + innerH - frac * innerH;
                const tickVal = Math.round(frac * yMax);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#133B40"
                      strokeDasharray={frac === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#739E99"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {areaPathD && <path d={areaPathD} fill="url(#mmtTeleAreaGrad)" />}
              {linePathD && (
                <path
                  d={linePathD}
                  fill="none"
                  stroke="#34E8B4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {teleSeries.map((day, idx) => {
                const pt = linePoints[idx];
                const isSelected = idx === activeDayIdx;
                const barWidth = Math.max(8, Math.min(22, innerW / teleSeries.length - 4));
                const colHeight = Math.max(3, (pt.val / yMax) * innerH);
                const labelStep = timeframe === '30D' ? 5 : timeframe === '14D' ? 2 : 1;
                const showXLabel = idx % labelStep === 0 || idx === teleSeries.length - 1;

                return (
                  <g
                    key={day.isoDate}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onClick={() => setHoveredDayIdx(idx)}
                  >
                    <rect
                      x={pt.x - Math.max(10, stepX / 2)}
                      y={padT}
                      width={Math.max(20, stepX)}
                      height={innerH + padB}
                      fill="transparent"
                    />
                    <rect
                      x={pt.x - barWidth / 2}
                      y={padT + innerH - colHeight}
                      width={barWidth}
                      height={colHeight}
                      rx="3"
                      fill={isSelected ? '#2EE6A6' : '#185952'}
                      fillOpacity={isSelected ? 0.55 : 0.35}
                    />
                    {isSelected && (
                      <line
                        x1={pt.x}
                        y1={padT}
                        x2={pt.x}
                        y2={padT + innerH}
                        stroke="#34E8B4"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5.5 : 3.2}
                      fill={isSelected ? '#ECF9F6' : '#2EE6A6'}
                      stroke="#05181C"
                      strokeWidth="1.5"
                    />
                    {showXLabel && (
                      <text
                        x={pt.x}
                        y={chartH - 8}
                        textAnchor="middle"
                        fill={isSelected ? '#34E8B4' : '#739E99'}
                        fontSize="10"
                        fontWeight={isSelected ? 700 : 400}
                        fontFamily="var(--font-mono)"
                      >
                        {day.shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Inspection Panel */}
          <div className="flex flex-col justify-between border-t border-[#143D42] pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            {inspectedDay && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs text-[#8EB6B1]">
                    <span className="font-mono font-semibold text-[#34E8B4]">
                      {inspectedDay.weekdayLabel} · {inspectedDay.isoDate}
                    </span>
                    <span className="font-mono text-[#7BA5A0] tabular-nums">
                      Śr. czas {inspectedDay.avgDurationMin} min
                    </span>
                  </div>

                  <div className="mt-2 font-mono text-3xl font-bold text-[#ECF9F6] tabular-nums">
                    {teleSeriesFilter === 'VIDEO'
                      ? inspectedDay.videoCount
                      : teleSeriesFilter === 'FIELD_CARE'
                        ? inspectedDay.homeVisitCount +
                          inspectedDay.seniorTransportCount +
                          inspectedDay.agencyCareCount
                        : inspectedDay.totalCount}{' '}
                    <span className="font-sans text-xs font-normal text-[#8EB6B1]">
                      konsultacji tego dnia
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 border-t border-[#143D42] pt-3 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8CBC6]">Teleporady Video Live</dt>
                      <dd className="font-mono font-semibold text-[#34E8B4] tabular-nums">
                        {inspectedDay.videoCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8CBC6]">Wizyty domowe pielęgniarskie</dt>
                      <dd className="font-mono font-semibold text-[#ECF9F6] tabular-nums">
                        {inspectedDay.homeVisitCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8CBC6]">Transport seniorów / e-Recepty</dt>
                      <dd className="font-mono font-semibold text-[#ECF9F6] tabular-nums">
                        {inspectedDay.seniorTransportCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8CBC6]">Opiekunowie medyczni (agencje)</dt>
                      <dd className="font-mono font-semibold text-[#ECF9F6] tabular-nums">
                        {inspectedDay.agencyCareCount}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#143D42] pt-3 font-mono text-xs text-[#8EB6B1] tabular-nums">
                  <span>Suma ({timeframe}): {teleSummary.total}</span>
                  <span>Szczyt: {teleSummary.peak}/dzień</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live Session Status Filter & Stream Table */}
        <div className="mt-5 border-t border-[#143D42] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#ECF9F6]">
              Bieżąca kolejka telekonsultacji w sesji ({filteredTeleSessions.length})
            </div>
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Filtr statusu telekonsultacji"
            >
              {(
                [
                  { id: 'ALL', label: `Wszystkie (${teleRealtime.totalSessions})` },
                  { id: 'Aktywna', label: `Aktywne (${teleRealtime.activeNowCount})` },
                  { id: 'Zaplanowana', label: `Zaplanowane (${teleRealtime.scheduledCount})` },
                  { id: 'Zakończona', label: `Zakończone (${teleRealtime.completedCount})` },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setTeleStatusFilter(st.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    teleStatusFilter === st.id
                      ? 'bg-[#2EE6A6] text-[#031915] font-semibold'
                      : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTeleSessions.length === 0 ? (
            <div className="mt-3 flex flex-col items-center justify-center rounded-lg border border-[#164448] bg-[#05181C] px-4 py-6 text-center">
              <p className="text-xs text-[#8EB6B1]">
                Brak sesji o wybranym statusie w bieżącym filtrze regionu.
              </p>
              <button
                type="button"
                onClick={() => setTeleStatusFilter('ALL')}
                className="mt-2.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                Pokaż wszystkie sesje
              </button>
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#164448]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-[#143D42] bg-[#05181C] text-[11px] font-semibold text-[#7BA5A0]">
                  <tr>
                    <th className="px-3.5 py-2.5">Sesja</th>
                    <th className="px-3.5 py-2.5">Zakres konsultacji / wizyty</th>
                    <th className="px-3.5 py-2.5">Jurysdykcja</th>
                    <th className="px-3.5 py-2.5">Godzina</th>
                    <th className="px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12383D]">
                  {filteredTeleSessions.slice(0, 6).map((session) => (
                    <tr key={session.id} className="hover:bg-[#09262B]/65">
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-[#34E8B4] tabular-nums whitespace-nowrap">
                        {session.id}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="font-medium text-[#ECF9F6]">{session.topic}</div>
                        <div className="text-[11px] text-[#8EB6B1]">{session.roleLabel}</div>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#C6E2DE] whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#ECF9F6]">
                          {session.jurisdictionCode}
                        </span>{' '}
                        <span className="text-[#8EB6B1]">· {session.countryName}</span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[#8EB6B1] tabular-nums whitespace-nowrap">
                        {session.timestamp}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-medium whitespace-nowrap">
                        <span
                          className={
                            session.status === 'Aktywna'
                              ? 'text-[#34E8B4]'
                              : session.status === 'Zaplanowana'
                                ? 'text-sky-300'
                                : 'text-[#8EB6B1]'
                          }
                        >
                          {session.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: Fleet Lease Requests & Jurisdiction Fleet Distribution */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-4">
          <div>
            <div className="text-xs text-[#8EB6B1]">
              Leasing bezpośredni klient ↔ leasingodawca · {leaseAnalytics.totalRequests} wniosków ·{' '}
              {fleetSummary.totalVehicles} pojazdów w {fleetRows.length} jurysdykcjach
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
              Wnioski leasingowe floty i rozkład pojazdów według jurysdykcji
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Sortowanie jurysdykcji"
            >
              {(
                [
                  { id: 'TOTAL', label: 'Wg wielkości' },
                  { id: 'BEV_PCT', label: 'Wg % BEV' },
                  { id: 'COLD', label: 'Wg chłodni 2–8°C' },
                  { id: 'COURIERS', label: 'Wg kurierów' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFleetSortKey(s.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    fleetSortKey === s.id
                      ? 'bg-[#2EE6A6] text-[#031915] font-semibold'
                      : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('LEASING_COMPLIANCE')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E565D] bg-[#05181C] px-3 py-1.5 text-xs font-medium text-[#34E8B4] hover:border-[#2EE6A6] whitespace-nowrap shrink-0"
            >
              <span>Leasing i BYOV</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive Jurisdiction Bars + BEV/Hybrid Donut */}
        <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-2 xl:col-span-7">
            <div className="mb-2 flex items-center justify-between text-xs text-[#8EB6B1]">
              <span>Kliknij jurysdykcję, aby wyświetlić profil operacyjny i chłodni</span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#2EE6A6]" />
                  BEV (0 g)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-sky-400" />
                  Hybrydy PHEV/HEV
                </span>
              </div>
            </div>

            {fleetRows.map((row) => {
              const isInspected = inspectedJurisdiction?.code === row.code;
              const isAppCountry = activeCountry.code === row.code;
              const scaleW = (row.totalVehicles / fleetSummary.maxJurisdictionTotal) * 100;
              const bevW = (row.bevCount / Math.max(1, row.totalVehicles)) * scaleW;
              const hybW = Math.max(0, scaleW - bevW);

              return (
                <button
                  key={row.code}
                  type="button"
                  onClick={() => setInspectedCountryCode(row.code)}
                  className={`grid w-full grid-cols-12 items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                    isInspected
                      ? 'border-[#2EE6A6] bg-[#0B3530]'
                      : 'border-[#153F44] bg-[#05181C] hover:border-[#2EE6A6]/50'
                  }`}
                >
                  <div className="col-span-4 flex min-w-0 items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#34E8B4] shrink-0">
                      {row.code}
                    </span>
                    <span className="truncate font-medium text-[#ECF9F6]">
                      {row.countryName}
                      {isAppCountry ? ' · Aktywny' : ''}
                    </span>
                  </div>

                  <div className="col-span-5">
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D2B30]"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width={bevW} height="6" fill="#2EE6A6" />
                      <rect x={bevW} y="0" width={hybW} height="6" fill="#38BDF8" />
                    </svg>
                  </div>

                  <div className="col-span-3 flex items-center justify-end gap-2 font-mono text-xs tabular-nums">
                    <span className="font-bold text-[#ECF9F6]">{row.totalVehicles}</span>
                    <span className="text-[11px] text-[#34E8B4]">
                      ({row.zeroEmissionSharePct}%)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between border-t border-[#143D42] pt-5 xl:col-span-5 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative flex shrink-0 items-center justify-center">
                <svg
                  width="148"
                  height="148"
                  viewBox="0 0 148 148"
                  role="img"
                  aria-label="Udział pojazdów bezemisyjnych BEV i hybrydowych we flocie"
                  className="-rotate-90"
                >
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#0F353A"
                    strokeWidth="18"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#2EE6A6"
                    strokeWidth={hoveredDonutSlice === 'BEV' ? '21' : '18'}
                    strokeDasharray={`${bevArcLen} ${donutCircumference}`}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredDonutSlice('BEV')}
                    onMouseLeave={() => setHoveredDonutSlice(null)}
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={hoveredDonutSlice === 'HYBRID' ? '21' : '18'}
                    strokeDasharray={`${hybridArcLen} ${donutCircumference}`}
                    strokeDashoffset={-bevArcLen}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredDonutSlice('HYBRID')}
                    onMouseLeave={() => setHoveredDonutSlice(null)}
                  />
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center font-mono tabular-nums">
                  <span className="text-2xl font-bold text-[#ECF9F6]">
                    {hoveredDonutSlice === 'HYBRID'
                      ? `${100 - fleetSummary.zeroEmissionPct}%`
                      : `${fleetSummary.zeroEmissionPct}%`}
                  </span>
                  <span className="font-sans text-[10px] text-[#8EB6B1]">
                    {hoveredDonutSlice === 'HYBRID' ? 'Hybrydy' : 'BEV 0 g CO₂'}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#ECF9F6]">
                  <PieChart className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                  <span>Struktura floty i wniosków ({leaseAnalytics.totalRequests})</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="inline-flex items-center gap-2 text-[#C6E2DE]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#2EE6A6]" />
                    Elektryczne BEV (0 g)
                  </span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    {fleetSummary.totalBev}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="inline-flex items-center gap-2 text-[#C6E2DE]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" />
                    Hybrydy PHEV / HEV
                  </span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {fleetSummary.totalHybrid}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="text-[#8EB6B1]">Wnioski ze schowkiem 2–8°C</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {leaseAnalytics.coldCompartmentCount}/{leaseAnalytics.totalRequests}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8EB6B1]">Oznaczenia szybowe · Biała karoseria</span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    {leaseAnalytics.windshieldMarkedCount} · {leaseAnalytics.whiteBodyCount}
                  </strong>
                </div>
              </div>
            </div>

            {inspectedJurisdiction && (
              <div className="mt-5 border-t border-[#143D42] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#8EB6B1]">
                      Wybrana jurysdykcja · {inspectedJurisdiction.region}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#ECF9F6]">
                      {inspectedJurisdiction.countryName} ({inspectedJurisdiction.code})
                    </h3>
                  </div>

                  {activeCountry.code !== inspectedJurisdiction.code && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCountry(inspectedJurisdiction.code);
                        onNotify(
                          `Przełączono aktywną jurysdykcję systemu na: ${inspectedJurisdiction.countryName} (${inspectedJurisdiction.code}).`
                        );
                      }}
                      className="rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915] whitespace-nowrap shrink-0"
                    >
                      Ustaw jako aktywny kraj
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs tabular-nums sm:grid-cols-4">
                  <div>
                    <div className="font-sans text-[11px] text-[#7BA5A0]">Pojazdy EV</div>
                    <div className="mt-0.5 text-base font-bold text-[#34E8B4]">
                      {inspectedJurisdiction.bevCount}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-[#7BA5A0]">Hybrydy</div>
                    <div className="mt-0.5 text-base font-bold text-[#ECF9F6]">
                      {inspectedJurisdiction.hybridCount}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-[#7BA5A0]">Chłodnia 2–8°C</div>
                    <div className="mt-0.5 text-base font-bold text-[#ECF9F6]">
                      {inspectedJurisdiction.coldChainCount}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-[#7BA5A0]">Śr. ETA kuriera</div>
                    <div className="mt-0.5 text-base font-bold text-[#34E8B4]">
                      {inspectedJurisdiction.avgEtaMin} min
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Fleet Lease Requests Pipeline Table */}
        <div className="mt-6 border-t border-[#143D42] pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#ECF9F6]">
                Bieżąca kolejka wniosków leasingowych ({filteredLeaseRows.length})
              </span>
              <span className="ml-2 text-[11px] text-[#8EB6B1]">
                Bezpośrednie umowy klient ↔ leasingodawca · 0% odpowiedzialności finansowej MMT
              </span>
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="search"
                value={leaseSearch}
                onChange={(e) => setLeaseSearch(e.target.value)}
                placeholder="Szukaj pojazdu, segmentu, kraju..."
                aria-label="Szukaj wniosków leasingowych"
                className="w-full rounded-lg border border-[#194A50] bg-[#05181C] py-1.5 pr-8 pl-3 text-xs text-[#ECF9F6] placeholder-[#658F8A] focus:border-[#2EE6A6] focus:outline-none"
              />
              <Search
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]"
                aria-hidden="true"
              />
            </div>
          </div>

          {filteredLeaseRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#164448] bg-[#05181C] px-4 py-7 text-center">
              <p className="text-xs text-[#8EB6B1]">
                Brak wniosków leasingowych pasujących do zapytania „{leaseSearch}”.
              </p>
              <button
                type="button"
                onClick={() => setLeaseSearch('')}
                className="mt-2.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                Wyczyść wyszukiwanie
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#164448]">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="border-b border-[#143D42] bg-[#05181C] text-[11px] font-semibold text-[#7BA5A0]">
                  <tr>
                    <th className="px-3.5 py-2.5">Wniosek</th>
                    <th className="px-3.5 py-2.5">Pojazd i konfiguracja MMT</th>
                    <th className="px-3.5 py-2.5">Segment / Licencja</th>
                    <th className="px-3.5 py-2.5">Rynek</th>
                    <th className="px-3.5 py-2.5 text-right">Rata miesięczna</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12383D]">
                  {filteredLeaseRows.slice(0, 7).map((row) => (
                    <tr key={row.id} className="hover:bg-[#09262B]/65">
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-[#34E8B4] tabular-nums whitespace-nowrap">
                        {row.id}
                        <div className="text-[10px] font-normal text-[#7BA5A0]">
                          {row.submittedAt}
                          {row.isLiveSubmission ? ' · Nowy w sesji' : ''}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="font-medium text-[#ECF9F6]">{row.vehicleType}</div>
                        <div className="text-[10.5px] text-[#8EB6B1]">
                          {row.powertrainType}
                          {row.codedColdCompartment ? ' · Chłodnia 2–8°C' : ''}
                          {row.windshieldMarking ? ' · Szyba PRZÓD/TYŁ' : ''}
                          {row.lightAndSoundSignals ? ' · Sygnalizacja uprzywilejowana' : ''}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="text-[#C6E2DE]">{row.entitySegment}</div>
                        <div className="font-mono text-[10.5px] text-[#7BA5A0] tabular-nums">
                          {row.licenseId} · {row.taxId}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#C6E2DE] whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#ECF9F6]">
                          {row.countryCode}
                        </span>{' '}
                        <span className="text-[#8EB6B1]">· {row.countryName}</span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-[#ECF9F6] tabular-nums whitespace-nowrap">
                        {formatMoneyFromPln(row.monthlyEstimatePln, currency)}/mies.
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: Regional Distribution of Medical Cannabis Regulations */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-4">
          <div>
            <div className="text-xs text-[#8EB6B1]">
              Globalny rejestr jurysdykcji MMT · {regulationData.totalCountries} krajów w{' '}
              {regulationData.regions.length} regionach świata
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
              Regionalny rozkład regulacji medycznej konopi
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#17464B] bg-[#041418] p-1"
              role="group"
              aria-label="Filtr statusu medycznego"
            >
              {(
                [
                  { id: 'ALL', label: `Wszystkie (${regulationData.totalCountries})` },
                  {
                    id: 'Legalna (na receptę)',
                    label: `Legalna na receptę (${regulationData.totalLegalMedical})`,
                  },
                  {
                    id: 'Ograniczona / Pilotaż',
                    label: `Pilotaż (${regulationData.totalRestrictedPilot})`,
                  },
                  {
                    id: 'Nielegalna / Bardzo restrykcyjna',
                    label: `Zakaz (${regulationData.totalProhibited})`,
                  },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedMedicalStatus(st.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedMedicalStatus === st.id
                      ? 'bg-[#2EE6A6] text-[#031915] font-semibold'
                      : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('CANNABIS_GLOBAL')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E565D] bg-[#05181C] px-3 py-1.5 text-xs font-medium text-[#34E8B4] hover:border-[#2EE6A6] whitespace-nowrap shrink-0"
            >
              <span>Pełny rejestr</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Interactive Stacked Regional Bars */}
          <div className="space-y-2.5 xl:col-span-7">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8EB6B1]">
              <span>Kliknij region, aby odfiltrować kraje i kluczowe ustawy</span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#2EE6A6]" />
                  Legalna na receptę
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-amber-400" />
                  Ograniczona / Pilotaż
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-rose-500" />
                  Zakaz / Zero tolerancji
                </span>
              </div>
            </div>

            {regulationData.regions.map((reg) => {
              const isSelected = selectedRegulationRegion === reg.region;
              const scaleW = (reg.totalCountries / regulationData.maxRegionTotal) * 100;
              const wLegal = (reg.legalMedicalCount / Math.max(1, reg.totalCountries)) * scaleW;
              const wPilot = (reg.restrictedPilotCount / Math.max(1, reg.totalCountries)) * scaleW;
              const wProh = Math.max(0, scaleW - wLegal - wPilot);

              return (
                <button
                  key={reg.region}
                  type="button"
                  onClick={() =>
                    setSelectedRegulationRegion(isSelected ? 'ALL' : reg.region)
                  }
                  className={`grid w-full grid-cols-12 items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#2EE6A6] bg-[#0B3530]'
                      : 'border-[#153F44] bg-[#05181C] hover:border-[#2EE6A6]/50'
                  }`}
                >
                  <div className="col-span-4 min-w-0">
                    <div className="truncate text-xs font-semibold text-[#ECF9F6]">
                      {reg.region}
                    </div>
                    <div className="font-mono text-[10.5px] text-[#8EB6B1] tabular-nums">
                      Rekreacja/dekrym.: {reg.recreationalOrDecrimCount}
                    </div>
                  </div>

                  <div className="col-span-5">
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D2B30]"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width={wLegal} height="6" fill="#2EE6A6" />
                      <rect x={wLegal} y="0" width={wPilot} height="6" fill="#FBBF24" />
                      <rect x={wLegal + wPilot} y="0" width={wProh} height="6" fill="#F43F5E" />
                    </svg>
                  </div>

                  <div className="col-span-3 flex items-center justify-end gap-1.5 font-mono text-xs tabular-nums">
                    <span className="font-bold text-[#34E8B4]">{reg.legalMedicalCount}</span>
                    <span className="text-[#6F9A95]">/</span>
                    <span className="text-amber-300">{reg.restrictedPilotCount}</span>
                    <span className="text-[#6F9A95]">/</span>
                    <span className="text-rose-400">{reg.prohibitedCount}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Medical Status Donut + Global Metrics */}
          <div className="flex flex-col justify-between border-t border-[#143D42] pt-5 xl:col-span-5 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative flex shrink-0 items-center justify-center">
                <svg
                  width="148"
                  height="148"
                  viewBox="0 0 148 148"
                  role="img"
                  aria-label="Globalny udział statusów regulacji medycznej konopi"
                  className="-rotate-90"
                >
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#0F353A"
                    strokeWidth="18"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#2EE6A6"
                    strokeWidth={hoveredRegSlice === 'Legalna (na receptę)' ? '21' : '18'}
                    strokeDasharray={`${regLegalArc} ${donutCircumference}`}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredRegSlice('Legalna (na receptę)')}
                    onMouseLeave={() => setHoveredRegSlice(null)}
                    onClick={() =>
                      setSelectedMedicalStatus(
                        selectedMedicalStatus === 'Legalna (na receptę)'
                          ? 'ALL'
                          : 'Legalna (na receptę)'
                      )
                    }
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth={hoveredRegSlice === 'Ograniczona / Pilotaż' ? '21' : '18'}
                    strokeDasharray={`${regPilotArc} ${donutCircumference}`}
                    strokeDashoffset={-regLegalArc}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredRegSlice('Ograniczona / Pilotaż')}
                    onMouseLeave={() => setHoveredRegSlice(null)}
                    onClick={() =>
                      setSelectedMedicalStatus(
                        selectedMedicalStatus === 'Ograniczona / Pilotaż'
                          ? 'ALL'
                          : 'Ograniczona / Pilotaż'
                      )
                    }
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={donutRadius}
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth={
                      hoveredRegSlice === 'Nielegalna / Bardzo restrykcyjna' ? '21' : '18'
                    }
                    strokeDasharray={`${regBannedArc} ${donutCircumference}`}
                    strokeDashoffset={-(regLegalArc + regPilotArc)}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredRegSlice('Nielegalna / Bardzo restrykcyjna')}
                    onMouseLeave={() => setHoveredRegSlice(null)}
                    onClick={() =>
                      setSelectedMedicalStatus(
                        selectedMedicalStatus === 'Nielegalna / Bardzo restrykcyjna'
                          ? 'ALL'
                          : 'Nielegalna / Bardzo restrykcyjna'
                      )
                    }
                  />
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center font-mono tabular-nums">
                  <span className="text-2xl font-bold text-[#ECF9F6]">
                    {hoveredRegSlice === 'Ograniczona / Pilotaż'
                      ? regulationData.totalRestrictedPilot
                      : hoveredRegSlice === 'Nielegalna / Bardzo restrykcyjna'
                        ? regulationData.totalProhibited
                        : regulationData.totalLegalMedical}
                  </span>
                  <span className="font-sans text-[10px] text-[#8EB6B1]">
                    {hoveredRegSlice === 'Ograniczona / Pilotaż'
                      ? 'Pilotaż'
                      : hoveredRegSlice === 'Nielegalna / Bardzo restrykcyjna'
                        ? 'Zakazane'
                        : 'Na receptę'}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#ECF9F6]">
                  <Globe2 className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                  <span>Podział globalny ({regulationData.totalCountries} krajów)</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="inline-flex items-center gap-2 text-[#C6E2DE]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#2EE6A6]" />
                    Legalna (na receptę)
                  </span>
                  <strong className="font-mono text-[#34E8B4] tabular-nums">
                    {regulationData.totalLegalMedical}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="inline-flex items-center gap-2 text-[#C6E2DE]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
                    Ograniczona / Pilotaż
                  </span>
                  <strong className="font-mono text-amber-300 tabular-nums">
                    {regulationData.totalRestrictedPilot}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-b border-[#143D42] pb-1.5">
                  <span className="inline-flex items-center gap-2 text-[#C6E2DE]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                    Nielegalna / Zero tolerancji
                  </span>
                  <strong className="font-mono text-rose-400 tabular-nums">
                    {regulationData.totalProhibited}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8EB6B1]">Rynek rekreacyjny / dekryminalizacja</span>
                  <strong className="font-mono text-[#ECF9F6] tabular-nums">
                    {regulationData.totalRecreationalOrDecrim}
                  </strong>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#143D42] pt-3 text-xs text-[#8EB6B1]">
              <span>
                Filtr: <strong className="text-[#ECF9F6]">{selectedRegulationRegion === 'ALL' ? 'Cały świat' : selectedRegulationRegion}</strong> ·{' '}
                <strong className="text-[#34E8B4]">{filteredRegulationCountries.length}</strong> jurysdykcji
              </span>
              {(selectedRegulationRegion !== 'ALL' || selectedMedicalStatus !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegulationRegion('ALL');
                    setSelectedMedicalStatus('ALL');
                  }}
                  className="font-medium text-[#34E8B4] hover:underline"
                >
                  Resetuj filtr regulacji
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Drill-Down Country Regulation Matrix */}
        {filteredRegulationCountries.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-lg border border-[#164448] bg-[#05181C] px-4 py-7 text-center">
            <p className="text-xs text-[#8EB6B1]">
              Żaden kraj w wybranym regionie nie odpowiada filtrowi statusu „{selectedMedicalStatus}”.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedRegulationRegion('ALL');
                setSelectedMedicalStatus('ALL');
              }}
              className="mt-2.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
            >
              Pokaż wszystkie jurysdykcje
            </button>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-lg border border-[#164448]">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-[#143D42] bg-[#05181C] text-[11px] font-semibold text-[#7BA5A0]">
                <tr>
                  <th className="px-3.5 py-2.5">Jurysdykcja</th>
                  <th className="px-3.5 py-2.5">Region</th>
                  <th className="px-3.5 py-2.5">Status medyczny</th>
                  <th className="px-3.5 py-2.5">Status rekreacyjny</th>
                  <th className="px-3.5 py-2.5">Kluczowa regulacja</th>
                  <th className="px-3.5 py-2.5 text-right">Akcja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12383D]">
                {filteredRegulationCountries.slice(0, 8).map((country) => {
                  const isCurrent = activeCountry.code === country.code;
                  return (
                    <tr key={country.code} className="hover:bg-[#09262B]/65">
                      <td className="px-3.5 py-2.5 font-medium text-[#ECF9F6] whitespace-nowrap">
                        <span className="font-mono font-bold text-[#34E8B4]">{country.code}</span> ·{' '}
                        {country.countryName}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#8EB6B1] whitespace-nowrap">
                        {country.region}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            country.medicalStatus === 'Legalna (na receptę)'
                              ? 'text-[#34E8B4]'
                              : country.medicalStatus === 'Ograniczona / Pilotaż'
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          {country.medicalStatus}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#C6E2DE] whitespace-nowrap">
                        {country.recreationalStatus}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#9EC2BD] max-w-xs truncate">
                        {country.keyLaws[0] ?? country.legalNote}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {isCurrent ? (
                          <span className="font-mono text-[11px] font-semibold text-[#34E8B4]">
                            Aktywna
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCountry(country.code);
                              onNotify(
                                `Ustawiono aktywną jurysdykcję: ${country.countryName} (${country.code}).`
                              );
                            }}
                            className="text-[11px] font-semibold text-[#34E8B4] hover:underline"
                          >
                            Ustaw kraj
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 4: System Sanction Logs & Compliance Audit */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-4">
          <div>
            <div className="text-xs text-[#8EB6B1]">
              Nadzór compliance i automatyczne wypowiedzenia · {sanctionData.totalCount} spraw w
              rejestrze
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
              Logi sankcji systemowych i egzekwowania zasad MMT
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('SANCTIONS')}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-[#1B0F13] px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400 whitespace-nowrap shrink-0"
          >
            <span>Konsola sankcji</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Violation Category Bars */}
          <div className="space-y-2.5 lg:col-span-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#ECF9F6]">Kategorie naruszeń</span>
              {sanctionCategoryFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSanctionCategoryFilter('ALL')}
                  className="text-[11px] font-medium text-[#34E8B4] hover:underline"
                >
                  Wszystkie
                </button>
              )}
            </div>

            {sanctionData.categories.map((cat) => {
              const isSelected = sanctionCategoryFilter === cat.key;
              const widthPct = (cat.count / maxSanctionCatCount) * 100;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSanctionCategoryFilter(isSelected ? 'ALL' : cat.key)}
                  className={`block w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#2EE6A6] bg-[#0A312D]'
                      : 'border-[#164448] bg-[#05181C] hover:border-[#2EE6A6]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#ECF9F6]">{cat.label}</span>
                    <span className="font-mono font-bold text-[#ECF9F6] tabular-nums">
                      {cat.count}
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 100 5"
                    preserveAspectRatio="none"
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0E2F34]"
                    aria-hidden="true"
                  >
                    <rect x="0" y="0" width={widthPct} height="5" fill={cat.colorHex} />
                  </svg>
                </button>
              );
            })}

            <div className="border-t border-[#143D42] pt-2.5 text-[11px] leading-relaxed text-[#8EB6B1]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#ECF9F6]">
                <FileCheck2 className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                Protokół 5/5 kroków:
              </span>{' '}
              automatyczne odwołanie dostępu, wypowiedzenie umowy i wyłączenie odpowiedzialności MMT
              w sporach klient ↔ leasingodawca.
            </div>
          </div>

          {/* Filterable System Sanction Logs Table */}
          <div className="flex flex-col lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#ECF9F6]">
                Dziennik zdarzeń sankcyjnych ({filteredSanctionLogs.length})
              </span>
              <div className="relative w-full sm:w-64">
                <input
                  type="search"
                  value={sanctionSearch}
                  onChange={(e) => setSanctionSearch(e.target.value)}
                  placeholder="Szukaj ID sprawy, podmiotu, kraju..."
                  aria-label="Szukaj logów sankcji"
                  className="w-full rounded-lg border border-[#194A50] bg-[#05181C] py-1.5 pr-8 pl-3 text-xs text-[#ECF9F6] placeholder-[#658F8A] focus:border-[#2EE6A6] focus:outline-none"
                />
                <Search
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]"
                  aria-hidden="true"
                />
              </div>
            </div>

            {filteredSanctionLogs.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-[#164448] bg-[#05181C] px-4 py-8 text-center">
                <p className="text-xs text-[#8EB6B1]">
                  Brak wpisów sankcji pasujących do wybranych kryteriów.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSanctionCategoryFilter('ALL');
                    setSanctionSearch('');
                  }}
                  className="mt-2.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                >
                  Resetuj filtry sankcji
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#164448]">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-[#143D42] bg-[#05181C] text-[11px] font-semibold text-[#7BA5A0]">
                    <tr>
                      <th className="px-3.5 py-2.5">Sprawa / Czas</th>
                      <th className="px-3.5 py-2.5">Podmiot i naruszenie</th>
                      <th className="px-3.5 py-2.5">Kraj</th>
                      <th className="px-3.5 py-2.5 text-right">Protokół / Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#12383D]">
                    {filteredSanctionLogs.slice(0, 7).map((log) => (
                      <tr key={log.id} className="hover:bg-[#09262B]/65">
                        <td className="px-3.5 py-2.5 font-mono tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-rose-300">{log.id}</div>
                          <div className="text-[10.5px] text-[#7BA5A0]">
                            {log.triggeredAt}
                            {log.isLiveSessionCase ? ' · Nowe' : ''}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-[#ECF9F6]">{log.entityName}</div>
                          <div className="text-[11px] text-[#9EC2BD]">{log.violationReason}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-[#ECF9F6] whitespace-nowrap">
                          {log.jurisdictionCode}
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <div className="font-mono text-[11px] font-semibold text-rose-400 tabular-nums">
                            ZABLOKOWANY ({log.stepsCompleted.length}/5)
                          </div>
                          <div className="text-[10.5px] text-[#8EB6B1]">{log.categoryLabel}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 5: Active Marketplace Orders Pipeline & Cold-Chain 2–8°C */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-4">
          <div>
            <div className="text-xs text-[#8EB6B1]">
              Marketplace i logistyka apteczna · {marketplaceData.totalActiveCount} aktywnych zleceń ·{' '}
              Zimny łańcuch: {marketplaceData.coldChainSharePct}%
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
              Aktywne zamówienia Marketplace i łańcuch zimna 2–8°C
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('MARKETPLACE_LOGISTICS')}
            className="inline-flex items-center gap-1 rounded-lg border border-[#1E565D] bg-[#05181C] px-3 py-1.5 text-xs font-medium text-[#34E8B4] hover:border-[#2EE6A6] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Otwórz Marketplace</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Clickable Stage Pipeline Filter Strip */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => setSelectedStageFilter('ALL')}
            className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
              selectedStageFilter === 'ALL'
                ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                : 'border-[#17464B] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/50'
            }`}
          >
            <div className="text-[11px] text-[#8EB6B1]">Wszystkie etapy</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {marketplaceData.totalActiveCount}
            </div>
            <div className="font-mono text-[10.5px] text-[#34E8B4] tabular-nums">
              {formatMoneyFromPln(marketplaceData.totalGmvPln, currency)}
            </div>
          </button>

          {marketplaceData.stages.map((stage) => {
            const active = selectedStageFilter === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageFilter(active ? 'ALL' : stage.id)}
                className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#2EE6A6] bg-[#0B3530] text-[#ECF9F6]'
                    : 'border-[#17464B] bg-[#05181C] text-[#9EC2BD] hover:border-[#2EE6A6]/50'
                }`}
              >
                <div className="truncate text-[11px] text-[#8EB6B1]">{stage.label}</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
                  {stage.count}
                </div>
                <div className="font-mono text-[10.5px] text-[#8CEFD0] tabular-nums">
                  {formatMoneyFromPln(stage.gmvPln, currency)}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#ECF9F6]">
                Wolumen wg kategorii produktów
              </span>
              {selectedCategoryFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('ALL')}
                  className="text-[11px] font-medium text-[#34E8B4] hover:underline"
                >
                  Pokaż wszystkie
                </button>
              )}
            </div>

            {marketplaceData.categories.map((cat) => {
              const isSelected = selectedCategoryFilter === cat.category;
              const total = Math.max(1, cat.totalActiveCount);
              const barScale = (total / maxCategoryCount) * 100;
              const wReg = (cat.registeredCount / total) * barScale;
              const wPrep = (cat.inPrepCount / total) * barScale;
              const wTransit = (cat.inDeliveryCount / total) * barScale;
              const wDisp = Math.max(0, barScale - wReg - wPrep - wTransit);

              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(isSelected ? 'ALL' : cat.category)
                  }
                  className={`block w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#2EE6A6] bg-[#0A312D]'
                      : 'border-[#164448] bg-[#05181C] hover:border-[#2EE6A6]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-[#ECF9F6] truncate">
                      {cat.coldChainCount > 0 && (
                        <ThermometerSnowflake
                          className="h-3.5 w-3.5 shrink-0 text-[#34E8B4]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span className="font-mono font-bold text-[#34E8B4] tabular-nums shrink-0">
                      {cat.totalActiveCount} · {formatMoneyFromPln(cat.gmvPln, currency)}
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 100 5"
                    preserveAspectRatio="none"
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0E2F34]"
                    aria-hidden="true"
                  >
                    <rect x="0" y="0" width={wReg} height="5" fill="#38BDF8" />
                    <rect x={wReg} y="0" width={wPrep} height="5" fill="#F59E0B" />
                    <rect x={wReg + wPrep} y="0" width={wTransit} height="5" fill="#2EE6A6" />
                    <rect
                      x={wReg + wPrep + wTransit}
                      y="0"
                      width={wDisp}
                      height="5"
                      fill="#10B981"
                    />
                  </svg>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#ECF9F6]">
                Bieżący rejestr zamówień ({filteredOrderRows.length})
              </span>
              <div className="relative w-full sm:w-64">
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Filtruj nr zamówienia, produkt, kraj..."
                  aria-label="Filtruj zamówienia"
                  className="w-full rounded-lg border border-[#194A50] bg-[#05181C] py-1.5 pr-8 pl-3 text-xs text-[#ECF9F6] placeholder-[#658F8A] focus:border-[#2EE6A6] focus:outline-none"
                />
                <Search
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6F9A95]"
                  aria-hidden="true"
                />
              </div>
            </div>

            {filteredOrderRows.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-[#164448] bg-[#05181C] px-5 py-10 text-center">
                <p className="text-xs text-[#8EB6B1]">
                  Brak zamówień pasujących do wybranych filtrów etapu lub kategorii.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStageFilter('ALL');
                    setSelectedCategoryFilter('ALL');
                    setOrderSearch('');
                  }}
                  className="mt-3 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3.5 py-1.5 text-xs font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                >
                  Wyczyść filtry zamówień
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#164448]">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-[#143D42] bg-[#05181C] text-[11px] font-semibold text-[#7BA5A0]">
                    <tr>
                      <th className="px-3.5 py-2.5">Zamówienie</th>
                      <th className="px-3.5 py-2.5">Produkt</th>
                      <th className="px-3.5 py-2.5">Rynek</th>
                      <th className="px-3.5 py-2.5">Status</th>
                      <th className="px-3.5 py-2.5 text-right">Kwota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#12383D]">
                    {filteredOrderRows.slice(0, 7).map((row) => (
                      <tr key={row.id} className="hover:bg-[#09262B]/65">
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-[#34E8B4] tabular-nums whitespace-nowrap">
                          {row.id}
                          <div className="text-[10px] font-normal text-[#7BA5A0]">
                            {row.createdAt}
                            {row.isLiveSessionOrder ? ' · Nowe' : ''}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-[#ECF9F6]">{row.itemName}</div>
                          <div className="text-[10.5px] text-[#8EB6B1]">
                            {row.coldChainRequired ? 'Łańcuch 2–8°C' : 'Standard'}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-[#C6E2DE] whitespace-nowrap">
                          <span className="font-mono font-semibold text-[#ECF9F6]">
                            {row.jurisdictionCode}
                          </span>{' '}
                          <span className="text-[#8EB6B1]">· {row.countryName}</span>
                        </td>
                        <td className="px-3.5 py-2.5 text-[11px] whitespace-nowrap">
                          <span
                            className={
                              row.stageId === 'IN_TRANSIT' || row.stageId === 'DISPENSED'
                                ? 'font-medium text-[#34E8B4]'
                                : row.stageId === 'PREPARING'
                                  ? 'font-medium text-amber-300'
                                  : 'font-medium text-sky-300'
                            }
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-[#ECF9F6] tabular-nums whitespace-nowrap">
                          {formatMoneyFromPln(row.finalPricePln, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Operational Insights Footer Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7BA5A0]">
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
          <span>
            Dane sesji na żywo (telekonsultacje, wnioski leasingowe, sankcje i zamówienia)
            aktualizują dashboard automatycznie.
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
          <Activity className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
          <span>Okres: {timeframe}</span>
        </span>
      </div>
    </div>
  );
};
