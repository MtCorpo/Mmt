import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  EXCLUSIVE_PHARMACY_OFFERS,
  EXPANSION_ROADMAP_STAGES,
  PLATFORM_COMMISSION_RATES,
  TELEMED_PROVIDER_PROFILES,
} from '../data/escrowBillingConfig';
import { formatMoneyFromPln } from '../data/globalizationData';
import type { CurrencyCode } from '../types/mmt';
import { MmtV3OperationsPanel } from './MmtV3OperationsPanel';

type SubView =
  | 'ESCROW'
  | 'TELEMED_SPLIT'
  | 'EXCLUSIVE_PHARMACY'
  | 'PROFIT_ROADMAP'
  | 'V3_DEPLOYMENTS';
type EscrowPaymentMethod = 'QUICK_TRANSFER' | 'CARD' | 'BLIK';
type PharmacySettlementMode = 'CARD_INSTANT' | 'PARTNER_TERMS';
type EscrowOrderStatus =
  | 'FUNDED_ESCROW'
  | 'PHARMACY_ORDERED'
  | 'IN_DELIVERY'
  | 'CONFIRMED_SETTLED';

interface EscrowOrderRecord {
  id: string;
  rxCode: string;
  countryCode: string;
  pharmacyName: string;
  courierName: string;
  medicationPln: number;
  courierFeePln: number;
  totalFundedPln: number;
  fundingMethod: EscrowPaymentMethod;
  pharmacySettlementMode: PharmacySettlementMode;
  status: EscrowOrderStatus;
  platformPharmacyCommissionPln: number;
  platformCourierCommissionPln: number;
  pharmacyPayoutPln: number;
  courierPayoutPln: number;
  platformTotalCommissionPln: number;
  createdAt: string;
  updatedAt: string;
}

interface TelemedSplitBookingRecord {
  id: string;
  providerRole: 'DOCTOR' | 'NURSE_CAREGIVER' | 'PHARMACIST';
  providerName: string;
  serviceLabel: string;
  scheduledSlot: string;
  patientPricePln: number;
  platformFeePercent: number;
  platformFeePln: number;
  medicPayoutPln: number;
  paymentMethod: EscrowPaymentMethod;
  createdAt: string;
}

interface ExclusivePharmacyInquiryRecord {
  id: string;
  tierCode: string;
  companyName: string;
  countryCode: string;
  cityOrRegion: string;
  contactEmail: string;
  pharmacyCount: number;
  entryFeePln: number;
  licenseFeePln: number;
  createdAt: string;
}

interface SubAccountsSummary {
  platformEscrowHoldPln: number;
  pharmacySettledPln: number;
  courierSettledPln: number;
  medicSettledPln: number;
  platformCommissionTotalPln: number;
  platformEscrowCommissionPln: number;
  platformTelemedCommissionPln: number;
}

interface EscrowSettlementsViewProps {
  countryCode: string;
  currency: CurrencyCode;
  initialSection?: SubView;
  onNotify: (msg: string) => void;
}

const PAYMENT_LABELS: Record<EscrowPaymentMethod, string> = {
  BLIK: 'BLIK',
  CARD: 'Karta płatnicza',
  QUICK_TRANSFER: 'Szybki przelew',
};

const SETTLEMENT_LABELS: Record<PharmacySettlementMode, string> = {
  CARD_INSTANT: 'Karta (natychmiast)',
  PARTNER_TERMS: 'Rozliczenie terminowe B2B (umowa partnerska)',
};

const STATUS_LABELS: Record<EscrowOrderStatus, { label: string; color: string }> = {
  FUNDED_ESCROW: {
    label: '1. Zasilone subkonto Escrow',
    color: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  },
  PHARMACY_ORDERED: {
    label: '2. Zamówione w aptece przez kuriera',
    color: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
  IN_DELIVERY: {
    label: '3. W drodze do pacjenta (kurier medyczny)',
    color: 'border-teal-400/50 bg-teal-500/15 text-teal-200',
  },
  CONFIRMED_SETTLED: {
    label: '4. Odbiór potwierdzony · wypłaty rozdzielone',
    color: 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#2EE6A6]',
  },
};

export const EscrowSettlementsView: React.FC<EscrowSettlementsViewProps> = ({
  countryCode,
  currency,
  initialSection = 'ESCROW',
  onNotify,
}) => {
  const [section, setSection] = useState<SubView>(initialSection);
  const [loading, setLoading] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orders, setOrders] = useState<EscrowOrderRecord[]>([]);
  const [telemedSplits, setTelemedSplits] = useState<TelemedSplitBookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<ExclusivePharmacyInquiryRecord[]>([]);
  const [subAccounts, setSubAccounts] = useState<SubAccountsSummary>({
    platformEscrowHoldPln: 0,
    pharmacySettledPln: 0,
    courierSettledPln: 0,
    medicSettledPln: 0,
    platformCommissionTotalPln: 0,
    platformEscrowCommissionPln: 0,
    platformTelemedCommissionPln: 0,
  });

  // New escrow order form
  const [rxCode, setRxCode] = useState<string>('ERX-509241');
  const [pharmacyName, setPharmacyName] = useState<string>(`Apteka Partnerska (${countryCode})`);
  const [medicationPln, setMedicationPln] = useState<number>(420);
  const [courierFeePln, setCourierFeePln] = useState<number>(48);
  const [fundingMethod, setFundingMethod] = useState<EscrowPaymentMethod>('BLIK');
  const [pharmacySettlementMode, setPharmacySettlementMode] =
    useState<PharmacySettlementMode>('PARTNER_TERMS');

  // Telemed split form
  const [selectedRole, setSelectedRole] = useState<'DOCTOR' | 'NURSE_CAREGIVER' | 'PHARMACIST'>(
    'DOCTOR'
  );
  const [providerName, setProviderName] = useState<string>('');
  const [scheduledSlot, setScheduledSlot] = useState<string>('Dziś · za 30 min (dyżur elastyczny)');
  const [visitPricePln, setVisitPricePln] = useState<number>(199);
  const [visitPayment, setVisitPayment] = useState<EscrowPaymentMethod>('BLIK');
  const [providerOnline, setProviderOnline] = useState<Record<string, boolean>>({
    'prov-doc': true,
    'prov-nurse': true,
    'prov-pharm': true,
  });

  // Exclusive pharmacy inquiry form
  const [exclTierCode, setExclTierCode] = useState<string>('RX-EXCL-CITY');
  const [exclCompany, setExclCompany] = useState<string>('');
  const [exclCity, setExclCity] = useState<string>('');
  const [exclEmail, setExclEmail] = useState<string>('');
  const [exclCount, setExclCount] = useState<number>(1);

  // Profit engine & expansion simulator
  const [monthlyTelemedCount, setMonthlyTelemedCount] = useState<number>(400);
  const [monthlyRxOrdersCount, setMonthlyRxOrdersCount] = useState<number>(350);
  const [monthlyLeasingVolumePln, setMonthlyLeasingVolumePln] = useState<number>(180000);
  const [monthlyEquipmentWholesalePln, setMonthlyEquipmentWholesalePln] = useState<number>(120000);
  const [monthlyMarketplacePln, setMonthlyMarketplacePln] = useState<number>(95000);
  const [monthlyVenueTurnoverPln, setMonthlyVenueTurnoverPln] = useState<number>(600000);

  const applySnapshot = useCallback(
    (data: {
      orders?: EscrowOrderRecord[];
      telemedSplits?: TelemedSplitBookingRecord[];
      inquiries?: ExclusivePharmacyInquiryRecord[];
      subAccounts?: SubAccountsSummary;
    }) => {
      if (data.orders) setOrders(data.orders);
      if (data.telemedSplits) setTelemedSplits(data.telemedSplits);
      if (data.inquiries) setInquiries(data.inquiries);
      if (data.subAccounts) setSubAccounts(data.subAccounts);
    },
    []
  );

  const loadLedger = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/escrow/ledger');
      if (res.ok) {
        applySnapshot((await res.json()) as Parameters<typeof applySnapshot>[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  useEffect(() => {
    setPharmacyName(`Apteka Partnerska (${countryCode})`);
  }, [countryCode]);

  const handleCreateEscrowOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('NEW_ESCROW');
    try {
      const res = await fetch('/api/escrow/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rxCode,
          countryCode,
          pharmacyName,
          medicationPln,
          courierFeePln,
          fundingMethod,
          pharmacySettlementMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Nie udało się utworzyć zlecenia escrow.');
        return;
      }
      applySnapshot(data);
      setRxCode(`ERX-${Math.floor(100000 + Math.random() * 899999)}`);
      onNotify(
        `Zasilone subkonto Escrow (${PAYMENT_LABELS[fundingMethod]}): ${formatMoneyFromPln(
          medicationPln + courierFeePln,
          currency
        )}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceEscrow = async (
    order: EscrowOrderRecord,
    modeOverride?: PharmacySettlementMode
  ) => {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/escrow/orders/${encodeURIComponent(order.id)}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pharmacySettlementMode: modeOverride ?? order.pharmacySettlementMode,
          courierName:
            order.status === 'FUNDED_ESCROW'
              ? `Kurier Medyczny #K-${Math.floor(10 + Math.random() * 80)} (${countryCode})`
              : order.courierName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Nie udało się zaktualizować statusu zlecenia.');
        return;
      }
      applySnapshot(data);
      if (data.order?.status === 'CONFIRMED_SETTLED') {
        onNotify(
          `Klient potwierdził odbiór! Wypłacono: apteka ${formatMoneyFromPln(
            data.order.pharmacyPayoutPln,
            currency
          )}, kurier ${formatMoneyFromPln(
            data.order.courierPayoutPln,
            currency
          )}, prowizja MMT ${formatMoneyFromPln(data.order.platformTotalCommissionPln, currency)}.`
        );
      } else {
        onNotify(`Zaktualizowano status zlecenia ${order.id}.`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const activeProviderProfile = useMemo(
    () => TELEMED_PROVIDER_PROFILES.find((p) => p.roleType === selectedRole) ?? TELEMED_PROVIDER_PROFILES[0],
    [selectedRole]
  );

  const previewPlatformCut = Math.round(
    (visitPricePln * activeProviderProfile.platformFeePercent) / 100
  );
  const previewMedicCut = Math.max(0, visitPricePln - previewPlatformCut);

  const handleBookTelemedSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('NEW_TELEMED');
    try {
      const res = await fetch('/api/escrow/telemed-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerRole: selectedRole,
          providerName: providerName.trim() || `${activeProviderProfile.roleLabel} (dyżur)`,
          serviceLabel: activeProviderProfile.serviceLabel,
          scheduledSlot,
          patientPricePln: visitPricePln,
          paymentMethod: visitPayment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Błąd rezerwacji usługi.');
        return;
      }
      applySnapshot(data);
      setProviderName('');
      onNotify(
        `Opłacono i rozdzielono automatycznie: medyk ${formatMoneyFromPln(
          data.booking.medicPayoutPln,
          currency
        )}, platforma MMT ${formatMoneyFromPln(data.booking.platformFeePln, currency)}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExclusiveInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('NEW_EXCL');
    try {
      const res = await fetch('/api/escrow/exclusive-pharmacy-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierCode: exclTierCode,
          companyName: exclCompany,
          countryCode,
          cityOrRegion: exclCity,
          contactEmail: exclEmail,
          pharmacyCount: exclCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Uzupełnij dane apteki i poprawny e-mail.');
        return;
      }
      applySnapshot(data);
      setExclCompany('');
      setExclCity('');
      setExclEmail('');
      onNotify(
        `Przyjęto zgłoszenie na wyłączność apteczną ${exclTierCode} (${data.inquiry.id}).`
      );
    } finally {
      setBusyId(null);
    }
  };

  // Monthly profit engine calculation across all 5 revenue streams
  const profitStreams = useMemo(() => {
    const telemedAvg = 185;
    const telemed = Math.round(monthlyTelemedCount * telemedAvg * 0.22);
    const rxEscrow = Math.round(
      monthlyRxOrdersCount * (390 * (PLATFORM_COMMISSION_RATES.pharmacyOrderPercent / 100) + 45 * (PLATFORM_COMMISSION_RATES.courierFeePercent / 100))
    );
    const leasing = Math.round(
      monthlyLeasingVolumePln * (PLATFORM_COMMISSION_RATES.leasingMarginPercent / 100)
    );
    const equipment = Math.round(
      monthlyEquipmentWholesalePln *
        (PLATFORM_COMMISSION_RATES.wholesaleEquipmentMarginPercent / 100)
    );
    const marketplace = Math.round(
      monthlyMarketplacePln * (PLATFORM_COMMISSION_RATES.marketplaceServicePercent / 100)
    );
    const venues = Math.round(
      monthlyVenueTurnoverPln * (PLATFORM_COMMISSION_RATES.venueTurnoverDefaultPercent / 100)
    );
    const totalMonthly = telemed + rxEscrow + leasing + equipment + marketplace + venues;
    const annualReserve = totalMonthly * 12;
    return { telemed, rxEscrow, leasing, equipment, marketplace, venues, totalMonthly, annualReserve };
  }, [
    monthlyTelemedCount,
    monthlyRxOrdersCount,
    monthlyLeasingVolumePln,
    monthlyEquipmentWholesalePln,
    monthlyMarketplacePln,
    monthlyVenueTurnoverPln,
  ]);

  return (
    <div className="space-y-5">
      {/* Header & Sub-Account Live KPI Strip */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display flex items-center gap-2 text-lg font-bold text-[#ECF9F6]">
              <Wallet className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
              <span>Rozliczenia Escrow, Auto-Podział Teleporad i Wyłączność Aptek</span>
            </h1>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#8EB6B1]">
              Klient zasila subkonto platformy (BLIK, karta, szybki przelew) → kurier zamawia lek
              w aptece (karta lub termin B2B) → po potwierdzeniu odbioru w aplikacji system
              automatycznie wypłaca należność kurierowi i aptece, zachowując prowizję MMT.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'ESCROW', label: 'Subkonta & Kurierzy' },
                { id: 'TELEMED_SPLIT', label: 'Auto-Podział Medyków' },
                { id: 'EXCLUSIVE_PHARMACY', label: 'Wyłączność Aptek' },
                { id: 'PROFIT_ROADMAP', label: 'Model Zysków & Etaty' },
                { id: 'V3_DEPLOYMENTS', label: 'v3.0 · Konta & D1–D3' },
              ] as Array<{ id: SubView; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  section === t.id
                    ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                    : 'border-[#1C4D53] bg-[#061B1F] text-[#B8DDD7] hover:border-[#2EE6A6]/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-amber-400/35 bg-[#061B1F] p-3">
            <div className="text-[10px] font-medium text-amber-300 uppercase">
              Subkonto Escrow (w trakcie)
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {formatMoneyFromPln(subAccounts.platformEscrowHoldPln, currency)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3">
            <div className="text-[10px] font-medium text-[#7DA8A3] uppercase">
              Wypłacono aptekom partnerskim
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {formatMoneyFromPln(subAccounts.pharmacySettledPln, currency)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3">
            <div className="text-[10px] font-medium text-[#7DA8A3] uppercase">
              Subkonta kurierów i medyków
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {formatMoneyFromPln(
                subAccounts.courierSettledPln + subAccounts.medicSettledPln,
                currency
              )}
            </div>
          </div>
          <div className="rounded-lg border border-[#2EE6A6]/45 bg-[#0A342C]/60 p-3">
            <div className="text-[10px] font-medium text-[#2EE6A6] uppercase">
              Prowizje platformy MMT
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[#2EE6A6] tabular-nums">
              {formatMoneyFromPln(subAccounts.platformCommissionTotalPln, currency)}
            </div>
          </div>
        </div>
      </section>

      {loading && orders.length === 0 && (
        <div className="flex items-center justify-center py-8 text-xs text-[#8EB6B1]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2EE6A6]" />
          Ładowanie rozliczeń escrow...
        </div>
      )}

      {/* TAB 1: ESCROW SUB-ACCOUNT FLOW */}
      {section === 'ESCROW' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form
            onSubmit={handleCreateEscrowOrder}
            className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5"
          >
            <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
              Nowe zamówienie e-Recepty (zasilenie subkonta)
            </h2>
            <p className="text-[11px] text-[#8EB6B1]">
              Prowizje serwerowe: <strong>8%</strong> od wartości leku (apteka) +{' '}
              <strong>12%</strong> od stawki kuriera medycznego. Środki czekają w Escrow do
              potwierdzenia odbioru przez pacjenta.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[#A4C7C2]">
                Kod udostępnionej e-recepty
                <input
                  type="text"
                  value={rxCode}
                  onChange={(e) => setRxCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
                  required
                />
              </label>
              <label className="text-[11px] text-[#A4C7C2]">
                Apteka partnerska ({countryCode})
                <input
                  type="text"
                  value={pharmacyName}
                  onChange={(e) => setPharmacyName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
                  required
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[#A4C7C2]">
                Kwota leku (PLN)
                <input
                  type="number"
                  min={20}
                  max={25000}
                  value={medicationPln}
                  onChange={(e) => setMedicationPln(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#A4C7C2]">
                Stawka kuriera medycznego (PLN)
                <input
                  type="number"
                  min={15}
                  max={1500}
                  value={courierFeePln}
                  onChange={(e) => setCourierFeePln(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[#A4C7C2]">Metoda zasilenia subkonta przez klienta</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'BLIK', label: 'BLIK', icon: Smartphone },
                    { id: 'CARD', label: 'Karta', icon: CreditCard },
                    { id: 'QUICK_TRANSFER', label: 'Przelew', icon: ArrowRight },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFundingMethod(m.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        fundingMethod === m.id
                          ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#2EE6A6]'
                          : 'border-[#1B4B51] bg-[#041417] text-[#A4C7C2]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[#A4C7C2]">
                Rozliczenie kuriera z apteką partnerską
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['PARTNER_TERMS', 'CARD_INSTANT'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPharmacySettlementMode(mode)}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                      pharmacySettlementMode === mode
                        ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#2EE6A6]'
                        : 'border-[#1B4B51] bg-[#041417] text-[#A4C7C2]'
                    }`}
                  >
                    {SETTLEMENT_LABELS[mode]}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#1B4B51] bg-[#041417] p-3 text-[11px] text-[#B8DDD7]">
              <div className="flex justify-between">
                <span>Klient zasila subkonto Escrow:</span>
                <strong className="font-mono text-[#ECF9F6]">
                  {formatMoneyFromPln(medicationPln + courierFeePln, currency)}
                </strong>
              </div>
              <div className="mt-1 flex justify-between text-[#7DA8A3]">
                <span>Do apteki (po prowizji 8%):</span>
                <span className="font-mono">
                  {formatMoneyFromPln(medicationPln - Math.round(medicationPln * 0.08), currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#7DA8A3]">
                <span>Na subkonto kuriera (po prowizji 12%):</span>
                <span className="font-mono">
                  {formatMoneyFromPln(courierFeePln - Math.round(courierFeePln * 0.12), currency)}
                </span>
              </div>
              <div className="mt-1 flex justify-between border-t border-[#1B4B51] pt-1 font-semibold text-[#2EE6A6]">
                <span>Zostaje jako prowizja MMT:</span>
                <span className="font-mono">
                  {formatMoneyFromPln(
                    Math.round(medicationPln * 0.08) + Math.round(courierFeePln * 0.12),
                    currency
                  )}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyId === 'NEW_ESCROW'}
              className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-60"
            >
              {busyId === 'NEW_ESCROW'
                ? 'Zasilanie subkonta...'
                : `Zasil subkonto Escrow (${PAYMENT_LABELS[fundingMethod]})`}
            </button>
          </form>

          <div className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-7">
            <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
              Aktywne rozliczenia kuriersko-apteczne ({orders.length})
            </h2>
            <div className="space-y-3">
              {orders.map((order) => {
                const st = STATUS_LABELS[order.status];
                return (
                  <article
                    key={order.id}
                    className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#2EE6A6]">
                          {order.id}
                        </span>
                        <span className="mx-1.5 text-[#537A76]">·</span>
                        <span className="font-mono text-xs text-[#ECF9F6]">{order.rxCode}</span>
                        <div className="mt-0.5 text-[11px] text-[#8EB6B1]">
                          {order.pharmacyName} · {order.courierName}
                        </div>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.color}`}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div className="rounded bg-[#041417] p-2">
                        <div className="text-[#6F9A95]">Escrow ({PAYMENT_LABELS[order.fundingMethod]})</div>
                        <div className="font-mono font-bold text-[#ECF9F6]">
                          {formatMoneyFromPln(order.totalFundedPln, currency)}
                        </div>
                      </div>
                      <div className="rounded bg-[#041417] p-2">
                        <div className="text-[#6F9A95]">Apteka (netto)</div>
                        <div className="font-mono font-semibold text-[#ECF9F6]">
                          {formatMoneyFromPln(order.pharmacyPayoutPln, currency)}
                        </div>
                      </div>
                      <div className="rounded bg-[#041417] p-2">
                        <div className="text-[#6F9A95]">Kurier (subkonto)</div>
                        <div className="font-mono font-semibold text-[#ECF9F6]">
                          {formatMoneyFromPln(order.courierPayoutPln, currency)}
                        </div>
                      </div>
                      <div className="rounded bg-[#0A342C]/50 p-2">
                        <div className="text-[#7ED9B8]">Prowizja MMT</div>
                        <div className="font-mono font-bold text-[#2EE6A6]">
                          {formatMoneyFromPln(order.platformTotalCommissionPln, currency)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7DA8A3]">
                      <span>
                        Rozliczenie z apteką: <strong>{SETTLEMENT_LABELS[order.pharmacySettlementMode]}</strong>
                      </span>

                      {order.status === 'FUNDED_ESCROW' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleAdvanceEscrow(order, 'CARD_INSTANT')}
                            className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30"
                          >
                            Kurier zamawia (karta)
                          </button>
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleAdvanceEscrow(order, 'PARTNER_TERMS')}
                            className="rounded-lg border border-[#2EE6A6]/50 bg-[#2EE6A6]/15 px-3 py-1.5 text-[11px] font-semibold text-[#2EE6A6] hover:bg-[#2EE6A6]/25"
                          >
                            Kurier zamawia (termin B2B)
                          </button>
                        </div>
                      )}

                      {order.status === 'PHARMACY_ORDERED' && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAdvanceEscrow(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-3 py-1.5 text-[11px] font-bold text-[#031915] hover:bg-teal-300"
                        >
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Odbierz z apteki i jedź do pacjenta</span>
                        </button>
                      )}

                      {order.status === 'IN_DELIVERY' && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAdvanceEscrow(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3 py-1.5 text-[11px] font-bold text-[#031915] hover:bg-[#49F0B6]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Potwierdzam odbiór leku (uwolnij wypłaty)</span>
                        </button>
                      )}

                      {order.status === 'CONFIRMED_SETTLED' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2EE6A6]">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Rozliczone automatycznie
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUTOMATIC TELEMED & NURSING CARE SPLIT */}
      {section === 'TELEMED_SPLIT' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-7">
            <section className="mmt-panel rounded-xl p-5">
              <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                Elastyczny system pracy medyków (każdy pracuje kiedy chce)
              </h2>
              <p className="mt-1 text-xs text-[#8EB6B1]">
                Lekarze, pielęgniarki, opiekunowie medyczni i farmaceuci sami włączają swoją
                dostępność i ustalają terminy. Opłata pacjenta dzieli się automatycznie pomiędzy
                platformę MMT i subkonto uprawnionego medyka.
              </p>

              <div className="mt-4 space-y-3">
                {TELEMED_PROVIDER_PROFILES.map((p) => {
                  const online = providerOnline[p.id];
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-2 rounded-lg border border-[#1B4B51] bg-[#061B1F] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {p.roleType === 'DOCTOR' ? (
                            <Stethoscope className="h-4 w-4 text-[#2EE6A6]" />
                          ) : (
                            <HeartPulse className="h-4 w-4 text-[#2EE6A6]" />
                          )}
                          <span className="text-sm font-semibold text-[#ECF9F6]">
                            {p.roleLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#8EB6B1]">{p.serviceLabel}</p>
                        <p className="mt-1 text-[11px] text-[#6F9A95]">{p.scheduleNote}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <div className="font-mono text-xs text-[#ECF9F6]">
                          <strong className="text-[#2EE6A6]">{p.medicSharePercent}%</strong> medyk ·{' '}
                          <strong>{p.platformFeePercent}%</strong> MMT
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setProviderOnline((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                            online
                              ? 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#2EE6A6]'
                              : 'border-[#335C61] bg-[#041417] text-[#7DA8A3]'
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          <span>{online ? 'Aktywny grafik (przyjmuję)' : 'Poza dyżurem'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mmt-panel rounded-xl p-5">
              <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
                Ostatnie automatyczne podziały opłat ({telemedSplits.length})
              </h3>
              <div className="mt-3 space-y-2">
                {telemedSplits.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1B4B51] bg-[#061B1F] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#2EE6A6]">{b.id}</span>
                      <span className="mx-1.5 text-[#537A76]">·</span>
                      <strong className="text-[#ECF9F6]">{b.providerName}</strong>
                      <div className="text-[11px] text-[#7DA8A3]">
                        {b.serviceLabel} · {b.scheduledSlot}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] tabular-nums">
                      <div className="text-[#ECF9F6]">
                        Wpłata: {formatMoneyFromPln(b.patientPricePln, currency)} (
                        {PAYMENT_LABELS[b.paymentMethod]})
                      </div>
                      <div className="text-[#2EE6A6]">
                        Medyk: {formatMoneyFromPln(b.medicPayoutPln, currency)} · MMT:{' '}
                        {formatMoneyFromPln(b.platformFeePln, currency)} ({b.platformFeePercent}%)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <form
            onSubmit={handleBookTelemedSplit}
            className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5"
          >
            <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
              Zamów teleporadę lub opiekę medyczno-pielęgniarską
            </h2>
            <div className="space-y-2">
              {TELEMED_PROVIDER_PROFILES.map((p) => (
                <button
                  key={`sel-${p.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedRole(p.roleType);
                    setVisitPricePln(p.defaultPricePln);
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    selectedRole === p.roleType
                      ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                      : 'border-[#1B4B51] bg-[#041417] text-[#A4C7C2]'
                  }`}
                >
                  <div className="flex justify-between font-semibold">
                    <span>{p.roleLabel}</span>
                    <span className="font-mono text-[#2EE6A6]">
                      {formatMoneyFromPln(p.defaultPricePln, currency)}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <label className="block text-[11px] text-[#A4C7C2]">
              Specjalista / nazwa (opcjonalnie)
              <input
                type="text"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="np. Dr Anna Nowak lub Pielęgniarka Maria"
                className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[#A4C7C2]">
                Wybrany termin
                <input
                  type="text"
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#A4C7C2]">
                Kwota wizyty (PLN)
                <input
                  type="number"
                  min={40}
                  max={2500}
                  value={visitPricePln}
                  onChange={(e) => setVisitPricePln(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['BLIK', 'CARD', 'QUICK_TRANSFER'] as const).map((m) => (
                <button
                  key={`vp-${m}`}
                  type="button"
                  onClick={() => setVisitPayment(m)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                    visitPayment === m
                      ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#2EE6A6]'
                      : 'border-[#1B4B51] bg-[#041417] text-[#A4C7C2]'
                  }`}
                >
                  {PAYMENT_LABELS[m]}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[#1B4B51] bg-[#041417] p-3 text-xs">
              <div className="flex justify-between text-[#B8DDD7]">
                <span>Subkonto medyka ({activeProviderProfile.medicSharePercent}%):</span>
                <strong className="font-mono text-[#ECF9F6]">
                  {formatMoneyFromPln(previewMedicCut, currency)}
                </strong>
              </div>
              <div className="mt-1 flex justify-between font-semibold text-[#2EE6A6]">
                <span>Prowizja platformy MMT ({activeProviderProfile.platformFeePercent}%):</span>
                <span className="font-mono">
                  {formatMoneyFromPln(previewPlatformCut, currency)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyId === 'NEW_TELEMED'}
              className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              {busyId === 'NEW_TELEMED'
                ? 'Rozliczanie...'
                : 'Opłać i automatycznie podziel honorarium'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: EXCLUSIVE GLOBAL PARTNER PHARMACY TERRITORY */}
      {section === 'EXCLUSIVE_PHARMACY' && (
        <div className="space-y-5">
          <section className="mmt-panel rounded-xl border-[#2EE6A6]/45 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-[#2EE6A6] px-2 py-0.5 text-[10px] font-bold text-[#031915] uppercase">
                <Sparkles className="h-3 w-3" /> Ogłoszenie sprzedaży wyłączności
              </span>
              <span className="text-xs text-[#A4C7C2]">
                Globalny system realizacji e-Recept · apteki stacjonarne
              </span>
            </div>
            <h2 className="font-display mt-2 text-lg font-bold text-[#ECF9F6]">
              Wyłączność dla aptek stacjonarnych (Hub e-Recept MMT)
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#8EB6B1]">
              Ze względu na ochronę terytorialną i gwarantowany przepływ e-recept od lekarzy oraz
              kurierów medycznych MMT, <strong>koszty wejścia początkowego są znacząco wyższe</strong>{' '}
              niż przy zwykłych licencjach lokali CBD/kiosków. Płatność realizowana jest w modelu
              20% zaliczki (Umowa Przedumowna) + 80% (Umowa Końcowa) oraz opłat miesięcznych i % od
              obrotu.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {EXCLUSIVE_PHARMACY_OFFERS.map((offer) => (
                <article
                  key={offer.id}
                  className={`flex flex-col rounded-xl border p-4 ${
                    exclTierCode === offer.tierCode
                      ? 'border-[#2EE6A6] bg-[#0A342C]/35'
                      : 'border-[#1B4B51] bg-[#061B1F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#041417] px-2 py-0.5 font-mono text-[10px] font-bold text-[#2EE6A6]">
                      {offer.tierCode}
                    </span>
                    <Building2 className="h-4 w-4 text-[#2EE6A6]" />
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#ECF9F6]">{offer.title}</h3>
                  <p className="mt-1 text-[11px] text-[#7DA8A3]">{offer.regionLabel}</p>

                  <div className="mt-3 space-y-1 rounded-lg bg-[#041417] p-3 font-mono text-[11px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#7DA8A3]">Opłata wstępna:</span>
                      <strong className="text-[#ECF9F6]">
                        {formatMoneyFromPln(offer.entryFeePln, currency)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7DA8A3]">Pakiet wyłączności:</span>
                      <strong className="text-[#2EE6A6]">
                        {formatMoneyFromPln(offer.licenseFeePln, currency)}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[10px] text-amber-300">
                      <span>vs zwykła licencja lokalna:</span>
                      <span>
                        wst. {formatMoneyFromPln(offer.compareLocalEntryPln, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#1B4B51] pt-1">
                      <span className="text-[#7DA8A3]">Mies. / % od obrotu:</span>
                      <span className="text-[#ECF9F6]">
                        {formatMoneyFromPln(offer.monthlyFeePln, currency)} · {offer.turnoverPercent}%
                      </span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-[11px] text-[#B8DDD7]">
                    {offer.includedBenefits.slice(0, 3).map((b) => (
                      <li key={b} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#2EE6A6]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => setExclTierCode(offer.tierCode)}
                    className={`mt-auto w-full rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                      exclTierCode === offer.tierCode
                        ? 'bg-[#2EE6A6] text-[#031915]'
                        : 'border border-[#2EE6A6]/50 text-[#2EE6A6] hover:bg-[#2EE6A6]/15'
                    }`}
                  >
                    {exclTierCode === offer.tierCode
                      ? 'Wybrano do zgłoszenia'
                      : 'Wybierz wyłączność'}
                  </button>
                </article>
              ))}
            </div>
          </section>

          <form
            onSubmit={handleExclusiveInquiry}
            className="mmt-panel grid grid-cols-1 gap-3 rounded-xl p-5 md:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              required
              value={exclCompany}
              onChange={(e) => setExclCompany(e.target.value)}
              placeholder="Nazwa apteki / spółki"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
            <input
              type="text"
              required
              value={exclCity}
              onChange={(e) => setExclCity(e.target.value)}
              placeholder="Miasto / region wyłączności"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
            <input
              type="email"
              required
              value={exclEmail}
              onChange={(e) => setExclEmail(e.target.value)}
              placeholder="E-mail kontaktowy"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
            <input
              type="number"
              min={1}
              max={500}
              value={exclCount}
              onChange={(e) => setExclCount(Number(e.target.value) || 1)}
              placeholder="Liczba aptek"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
            />
            <button
              type="submit"
              disabled={busyId === 'NEW_EXCL'}
              className="rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              {busyId === 'NEW_EXCL' ? 'Wysyłanie...' : `Zgłoś (${exclTierCode})`}
            </button>
          </form>

          {inquiries.length > 0 && (
            <section className="mmt-panel rounded-xl p-4">
              <h3 className="text-xs font-bold text-[#ECF9F6] uppercase">
                Zgłoszenia aptek na wyłączność ({inquiries.length})
              </h3>
              <div className="mt-2 space-y-2">
                {inquiries.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1B4B51] bg-[#061B1F] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#2EE6A6]">{q.id}</span> ·{' '}
                      <strong className="text-[#ECF9F6]">{q.companyName}</strong> ({q.cityOrRegion},{' '}
                      {q.countryCode}) · {q.pharmacyCount} apt.
                    </div>
                    <div className="font-mono text-[#2EE6A6]">
                      {q.tierCode} · wst. {formatMoneyFromPln(q.entryFeePln, currency)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: PLATFORM PROFIT ENGINE & GLOBAL EXPANSION ROADMAP */}
      {section === 'PROFIT_ROADMAP' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <TrendingUp className="h-4 w-4 text-[#2EE6A6]" />
              <span>Kalkulator zysków platformy MMT (wszystkie strumienie)</span>
            </h2>
            <p className="text-[11px] text-[#8EB6B1]">
              Symulacja miesięcznych przychodów platformy z teleporad, marż leasingowych, hurtowni
              wyposażeniowo-sprzętowych, obsługi Marketplace/kurierów oraz % z obrotów lokali.
            </p>

            {[
              {
                label: `Teleporady i opieka / mies.: ${monthlyTelemedCount}`,
                min: 20,
                max: 5000,
                step: 20,
                val: monthlyTelemedCount,
                set: setMonthlyTelemedCount,
                profit: profitStreams.telemed,
              },
              {
                label: `Zamówienia e-Rx (kurierzy + apteki) / mies.: ${monthlyRxOrdersCount}`,
                min: 20,
                max: 5000,
                step: 20,
                val: monthlyRxOrdersCount,
                set: setMonthlyRxOrdersCount,
                profit: profitStreams.rxEscrow,
              },
              {
                label: `Wolumen leasingu EV/chłodni (PLN/m): ${monthlyLeasingVolumePln.toLocaleString('pl-PL')}`,
                min: 0,
                max: 2000000,
                step: 25000,
                val: monthlyLeasingVolumePln,
                set: setMonthlyLeasingVolumePln,
                profit: profitStreams.leasing,
              },
              {
                label: `Hurtownia sprzętu i wyposażenia (PLN/m): ${monthlyEquipmentWholesalePln.toLocaleString('pl-PL')}`,
                min: 0,
                max: 1500000,
                step: 25000,
                val: monthlyEquipmentWholesalePln,
                set: setMonthlyEquipmentWholesalePln,
                profit: profitStreams.equipment,
              },
              {
                label: `Obrót Marketplace OTC / CBD (PLN/m): ${monthlyMarketplacePln.toLocaleString('pl-PL')}`,
                min: 0,
                max: 1500000,
                step: 25000,
                val: monthlyMarketplacePln,
                set: setMonthlyMarketplacePln,
                profit: profitStreams.marketplace,
              },
              {
                label: `Obroty lokali licencyjnych (PLN/m): ${monthlyVenueTurnoverPln.toLocaleString('pl-PL')}`,
                min: 0,
                max: 8000000,
                step: 100000,
                val: monthlyVenueTurnoverPln,
                set: setMonthlyVenueTurnoverPln,
                profit: profitStreams.venues,
              },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3">
                <div className="flex justify-between text-[11px] text-[#B8DDD7]">
                  <span>{s.label}</span>
                  <strong className="font-mono text-[#2EE6A6]">
                    +{formatMoneyFromPln(s.profit, currency)}/m
                  </strong>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2EE6A6]"
                />
              </div>
            ))}

            <div className="rounded-xl border border-[#2EE6A6]/60 bg-[#0A342C]/55 p-4 font-mono">
              <div className="flex justify-between text-xs text-[#B8DDD7]">
                <span>Miesięczny profit platformy:</span>
                <strong className="text-base text-[#2EE6A6]">
                  {formatMoneyFromPln(profitStreams.totalMonthly, currency)}
                </strong>
              </div>
              <div className="mt-1 flex justify-between text-xs text-[#ECF9F6]">
                <span>Roczny fundusz rozwoju MMT:</span>
                <strong>{formatMoneyFromPln(profitStreams.annualReserve, currency)}</strong>
              </div>
            </div>
          </section>

          <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6">
            <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
              Plan rozwoju: od pierwszych klientów do własnych aptek na świecie
            </h2>
            <p className="text-xs text-[#8EB6B1]">
              Wzrost finansowany z bieżących prowizji i wyłączności aptek pozwala stopniowo
              zatrudniać na stałe najlepszych medyków oraz uruchamiać własne legalne apteki konopne
              zgodne z prawem każdego kraju.
            </p>
            <div className="space-y-3">
              {EXPANSION_ROADMAP_STAGES.map((stage) => {
                const pct = Math.min(
                  100,
                  Math.round((profitStreams.annualReserve / stage.targetReservePln) * 100)
                );
                const unlocked = pct >= 100;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-lg border p-3.5 ${
                      unlocked
                        ? 'border-[#2EE6A6]/60 bg-[#0A342C]/45'
                        : 'border-[#1B4B51] bg-[#061B1F]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <strong className="text-[#ECF9F6]">{stage.title}</strong>
                      <span
                        className={`font-mono font-bold ${
                          unlocked ? 'text-[#2EE6A6]' : 'text-[#8EB6B1]'
                        }`}
                      >
                        {pct}% ({formatMoneyFromPln(stage.targetReservePln, currency)})
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#8EB6B1]">
                      {stage.description}
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#041417]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          unlocked ? 'bg-[#2EE6A6]' : 'bg-teal-400/70'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {section === 'V3_DEPLOYMENTS' && (
        <MmtV3OperationsPanel countryCode={countryCode} onNotify={onNotify} />
      )}
    </div>
  );
};
