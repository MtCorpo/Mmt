import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Factory,
  Handshake,
  Leaf,
  Loader2,
  PackageCheck,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { formatMoneyFromPln } from '../data/globalizationData';
import type { CurrencyCode } from '../types/mmt';

interface MedicalSimplifiedLeaseRecord {
  id: string;
  entityName: string;
  countryCode: string;
  fundingTrack: 'MANUFACTURER_DIRECT' | 'PARTNER_LEASING';
  assetCategory: string;
  assetValuePln: number;
  downPaymentPercent: number;
  termMonths: number;
  estimatedMonthlyPln: number;
  contactEmail: string;
  status: 'FAST_TRACK_APPROVED' | 'PRODUCER_REVIEW';
  createdAt: string;
}

interface EcoMtoOrderRecord {
  id: string;
  partnerOrProducerName: string;
  roleType: 'PRODUCER' | 'PARTNER_BUYER';
  countryCode: string;
  productLine: string;
  quantityUnits: number;
  targetLeadTimeWeeks: number;
  ecoPackaging: boolean;
  zeroSurplusMode: boolean;
  directDeliveryNoWarehouse: boolean;
  contactEmail: string;
  notes: string;
  createdAt: string;
}

interface MedicalLeasingMtoPanelProps {
  mode: 'MEDICAL_SIMPLIFIED' | 'ECO_MTO';
  countryCode: string;
  currency: CurrencyCode;
  onNotify: (msg: string) => void;
}

const MEDICAL_ASSET_CATEGORIES = [
  'Wyposażenie gabinetów lekarskich (kozetki, lampy, zabudowa)',
  'Sprzęt medyczno-pielęgniarski (EKG, KTG, autoklawy, pompy)',
  'Zestawy do obsługi e-recept i chłodnie transportowe 2–8°C',
  'Wózki pielęgniarskie i wyposażenie mobilne do wizyt domowych',
  'Stacje telemedyczne 4K i terminale diagnostyczne',
];

const MMT_PRODUCT_LINES = [
  'Wyposażenie i akcesoria medyczno-pielęgniarskie (marka MMT)',
  'Opakowania ekologiczne i torby plombowane QR do e-recept (MMT Eco)',
  'Kosmetyki konopne i olejki CBD marki własnej MMT (zgodne z CPNP)',
  'Odzież medyczna i konopna MMT Uniform (100% włókna eko)',
  'Waporyzatory i akcesoria certyfikowane CE pod marką MMT',
];

export const MedicalLeasingMtoPanel: React.FC<MedicalLeasingMtoPanelProps> = ({
  mode,
  countryCode,
  currency,
  onNotify,
}) => {
  const [leases, setLeases] = useState<MedicalSimplifiedLeaseRecord[]>([]);
  const [mtoOrders, setMtoOrders] = useState<EcoMtoOrderRecord[]>([]);
  const [busy, setBusy] = useState(false);

  // Simplified medical / producer leasing form
  const [fundingTrack, setFundingTrack] = useState<'MANUFACTURER_DIRECT' | 'PARTNER_LEASING'>(
    'MANUFACTURER_DIRECT'
  );
  const [entityName, setEntityName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [assetCategory, setAssetCategory] = useState(MEDICAL_ASSET_CATEGORIES[0]);
  const [assetValuePln, setAssetValuePln] = useState(95000);
  const [downPaymentPercent, setDownPaymentPercent] = useState(5);
  const [termMonths, setTermMonths] = useState(36);

  // Eco MTO wholesale form
  const [mtoRole, setMtoRole] = useState<'PRODUCER' | 'PARTNER_BUYER'>('PRODUCER');
  const [mtoName, setMtoName] = useState('');
  const [mtoEmail, setMtoEmail] = useState('');
  const [mtoLine, setMtoLine] = useState(MMT_PRODUCT_LINES[0]);
  const [mtoQty, setMtoQty] = useState(500);
  const [mtoWeeks, setMtoWeeks] = useState(4);
  const [mtoEcoPack, setMtoEcoPack] = useState(true);
  const [mtoNotes, setMtoNotes] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [lRes, mRes] = await Promise.all([
        fetch('/api/leasing/medical-simplified'),
        fetch('/api/partnerships/mto-orders'),
      ]);
      if (lRes.ok) {
        const d = (await lRes.json()) as { requests?: MedicalSimplifiedLeaseRecord[] };
        setLeases(d.requests ?? []);
      }
      if (mRes.ok) {
        const d = (await mRes.json()) as { orders?: EcoMtoOrderRecord[] };
        setMtoOrders(d.orders ?? []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const leasePreview = useMemo(() => {
    const discountRate = fundingTrack === 'MANUFACTURER_DIRECT' ? 0.08 : 0.0;
    const annualRate = fundingTrack === 'MANUFACTURER_DIRECT' ? 0.039 : 0.062;
    const netValue = assetValuePln * (1 - discountRate);
    const financed = netValue * (1 - downPaymentPercent / 100);
    const r = annualRate / 12;
    const monthly = Math.round((financed * r) / (1 - Math.pow(1 + r, -termMonths)));
    return {
      discountPct: Math.round(discountRate * 100),
      annualPct: (annualRate * 100).toFixed(1),
      monthly,
      downPln: Math.round(netValue * (downPaymentPercent / 100)),
    };
  }, [fundingTrack, assetValuePln, downPaymentPercent, termMonths]);

  const handleSubmitLease = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/leasing/medical-simplified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityName,
          contactEmail,
          countryCode,
          fundingTrack,
          assetCategory,
          assetValuePln,
          downPaymentPercent,
          termMonths,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Nie udało się wysłać wniosku leasingowego.');
        return;
      }
      setLeases(data.requests ?? []);
      setEntityName('');
      setContactEmail('');
      onNotify(
        `Wysłano uproszczony wniosek leasingowy ${data.request.id} (rata szac.: ${formatMoneyFromPln(
          data.request.estimatedMonthlyPln,
          currency
        )}/mies.).`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitMto = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/partnerships/mto-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerOrProducerName: mtoName,
          roleType: mtoRole,
          countryCode,
          productLine: mtoLine,
          quantityUnits: mtoQty,
          targetLeadTimeWeeks: mtoWeeks,
          ecoPackaging: mtoEcoPack,
          contactEmail: mtoEmail,
          notes: mtoNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Nie udało się zapisać zgłoszenia MTO.');
        return;
      }
      setMtoOrders(data.orders ?? []);
      setMtoName('');
      setMtoEmail('');
      setMtoNotes('');
      onNotify(
        `Przyjęto zgłoszenie produkcji na zamówienie MMT (Zero Nadwyżek): ${data.order.id}.`
      );
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'MEDICAL_SIMPLIFIED') {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <form
          onSubmit={handleSubmitLease}
          className="mmt-panel space-y-4 rounded-xl p-5 xl:col-span-6"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 rounded bg-[#2EE6A6]/15 px-2 py-0.5 text-[10px] font-bold text-[#2EE6A6] uppercase">
              <Stethoscope className="h-3 w-3" /> Ułatwiony leasing dla branży medycznej
            </div>
            <h2 className="font-display mt-2 text-base font-bold text-[#ECF9F6]">
              Partnerstwa producentów (priorytet) lub leasing partnerski B2B
            </h2>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              Uproszczona procedura dla lekarzy, pielęgniarek, gabinetów, aptek oraz działów
              medycznych producentów. Stawiamy na bezpośrednie partnerstwa producentów (−8% rabatu i
              niższe oprocentowanie 3,9% r/r), a w rezerwie działa sieć partnerskich leasingodawców.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFundingTrack('MANUFACTURER_DIRECT')}
              className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                fundingTrack === 'MANUFACTURER_DIRECT'
                  ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                  : 'border-[#1B4B51] bg-[#041417] text-[#9EC2BD]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <Factory className="h-3.5 w-3.5 text-[#2EE6A6]" />
                <span>Bezpośrednio od producenta</span>
              </div>
              <div className="mt-1 text-[10.5px] text-[#8EB6B1]">
                PRIORYTET MMT · rabat −8% · 3,9% r/r
              </div>
            </button>
            <button
              type="button"
              onClick={() => setFundingTrack('PARTNER_LEASING')}
              className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                fundingTrack === 'PARTNER_LEASING'
                  ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                  : 'border-[#1B4B51] bg-[#041417] text-[#9EC2BD]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <Handshake className="h-3.5 w-3.5 text-[#2EE6A6]" />
                <span>Partnerski system leasingowy</span>
              </div>
              <div className="mt-1 text-[10.5px] text-[#8EB6B1]">
                Szybka ścieżka · finansowanie wielu marek
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={entityName}
              onChange={(e) => setEntityName(e.target.value)}
              placeholder="Nazwa gabinetu / apteki / firmy"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="E-mail kontaktowy"
              className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
          </div>

          <label className="block text-[11px] text-[#A4C7C2]">
            Przedmiot finansowania
            <select
              value={assetCategory}
              onChange={(e) => setAssetCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            >
              {MEDICAL_ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="text-[11px] text-[#A4C7C2]">
              Wartość (PLN)
              <input
                type="number"
                min={5000}
                max={5000000}
                step={5000}
                value={assetValuePln}
                onChange={(e) => setAssetValuePln(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
              />
            </label>
            <label className="text-[11px] text-[#A4C7C2]">
              Wpłata własna (%)
              <input
                type="number"
                min={0}
                max={40}
                value={downPaymentPercent}
                onChange={(e) => setDownPaymentPercent(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
              />
            </label>
            <label className="text-[11px] text-[#A4C7C2]">
              Okres (mies.)
              <select
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
              >
                {[12, 24, 36, 48, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} mies.
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-lg border border-[#2EE6A6]/45 bg-[#0A342C]/50 p-3 font-mono text-xs">
            <div className="flex justify-between text-[#B8DDD7]">
              <span>Rabat producencki / stawka:</span>
              <span>
                −{leasePreview.discountPct}% · {leasePreview.annualPct}% r/r
              </span>
            </div>
            <div className="mt-1 flex justify-between text-[#B8DDD7]">
              <span>Wpłata początkowa ({downPaymentPercent}%):</span>
              <span>{formatMoneyFromPln(leasePreview.downPln, currency)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-[#1C5C50] pt-1 font-bold text-[#2EE6A6]">
              <span>Szacowana rata miesięczna:</span>
              <span>{formatMoneyFromPln(leasePreview.monthly, currency)}/m</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Wyślij uproszczony wniosek ({countryCode})</span>
          </button>
        </form>

        <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6">
          <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
            Wnioski leasingu medycznego i producenckiego ({leases.length})
          </h3>
          {leases.length === 0 ? (
            <div className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-6 text-center text-xs text-[#7DA8A3]">
              Brak złożonych wniosków w bieżącej sesji. Wybierz ścieżkę producenta lub partnera
              leasingowego obok.
            </div>
          ) : (
            <div className="space-y-2.5">
              {leases.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#2EE6A6]">{r.id}</span> ·{' '}
                      <strong className="text-[#ECF9F6]">{r.entityName}</strong>
                    </div>
                    <span className="rounded bg-[#2EE6A6]/15 px-2 py-0.5 text-[10px] font-semibold text-[#2EE6A6]">
                      {r.fundingTrack === 'MANUFACTURER_DIRECT'
                        ? 'Partnerstwo Producenta'
                        : 'Leasing Partnerski'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#8EB6B1]">{r.assetCategory}</div>
                  <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-[#B8DDD7]">
                    <span>Kwota: {formatMoneyFromPln(r.assetValuePln, currency)}</span>
                    <span>
                      Rata: <strong className="text-[#2EE6A6]">{formatMoneyFromPln(r.estimatedMonthlyPln, currency)}/m</strong>
                    </span>
                    <span>{r.termMonths} mies.</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <form
        onSubmit={handleSubmitMto}
        className="mmt-panel space-y-4 rounded-xl p-5 xl:col-span-6"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 rounded bg-[#2EE6A6]/15 px-2 py-0.5 text-[10px] font-bold text-[#2EE6A6] uppercase">
            <Leaf className="h-3 w-3" /> Hurtownia marki MMT · Ekologia & Zero Nadwyżek
          </div>
          <h2 className="font-display mt-2 text-base font-bold text-[#ECF9F6]">
            Produkcja pod zamówienie partnerskie (bez magazynowania i strat)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1]">
            Budujemy bazę producentów wytwarzających asortyment pod marką{' '}
            <strong>MTC Grupa / MMT</strong> dokładnie pod spływające zamówienia zaopatrzeniowe
            partnerów: <strong>zero nadwyżek produkcyjnych</strong>,{' '}
            <strong>zero zbędnego magazynowania</strong> i ekologiczna dostawa bezpośrednio do
            placówki.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMtoRole('PRODUCER')}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              mtoRole === 'PRODUCER'
                ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#2EE6A6]'
                : 'border-[#1B4B51] bg-[#041417] text-[#9EC2BD]'
            }`}
          >
            Jestem producentem (oferta dla MMT)
          </button>
          <button
            type="button"
            onClick={() => setMtoRole('PARTNER_BUYER')}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              mtoRole === 'PARTNER_BUYER'
                ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#2EE6A6]'
                : 'border-[#1B4B51] bg-[#041417] text-[#9EC2BD]'
            }`}
          >
            Zamówienie hurtowe (partner MMT)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={mtoName}
            onChange={(e) => setMtoName(e.target.value)}
            placeholder="Nazwa producenta / apteki / partnera"
            className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
          />
          <input
            type="email"
            required
            value={mtoEmail}
            onChange={(e) => setMtoEmail(e.target.value)}
            placeholder="E-mail kontaktowy"
            className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
          />
        </div>

        <label className="block text-[11px] text-[#A4C7C2]">
          Linia asortymentu marki MMT
          <select
            value={mtoLine}
            onChange={(e) => setMtoLine(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
          >
            {MMT_PRODUCT_LINES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-[11px] text-[#A4C7C2]">
            Partia produkcyjna (szt.)
            <input
              type="number"
              min={10}
              max={500000}
              value={mtoQty}
              onChange={(e) => setMtoQty(Number(e.target.value) || 0)}
              className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
            />
          </label>
          <label className="text-[11px] text-[#A4C7C2]">
            Czas realizacji (tyg.)
            <input
              type="number"
              min={1}
              max={24}
              value={mtoWeeks}
              onChange={(e) => setMtoWeeks(Number(e.target.value) || 1)}
              className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
            />
          </label>
        </div>

        <textarea
          rows={2}
          value={mtoNotes}
          onChange={(e) => setMtoNotes(e.target.value)}
          placeholder="Certyfikaty (CE/ISO/GMP/CPNP), materiały eko, wymagania dostawy bezpośredniej..."
          className="w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
        />

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#B8DDD7]">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={mtoEcoPack}
              onChange={(e) => setMtoEcoPack(e.target.checked)}
              className="accent-[#2EE6A6]"
            />
            <span>Opakowania ekologiczne</span>
          </label>
          <span className="inline-flex items-center gap-1 text-[#2EE6A6]">
            <ShieldCheck className="h-3.5 w-3.5" /> Zero nadwyżek (MTO)
          </span>
          <span className="inline-flex items-center gap-1 text-[#2EE6A6]">
            <PackageCheck className="h-3.5 w-3.5" /> Bez magazynowania
          </span>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {mtoRole === 'PRODUCER'
              ? 'Zgłoś zdolności produkcyjne dla marki MMT'
              : 'Złóż zamówienie hurtowe pod produkcję (MTO)'}
          </span>
        </button>
      </form>

      <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6">
        <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
          Zasady ekosystemu hurtowego MMT & zgłoszenia ({mtoOrders.length})
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
          {[
            { t: 'Zero nadwyżek', d: 'Produkcja startuje wyłącznie po zebraniu realnych zamówień partnerskich.' },
            { t: 'Brak magazynów', d: 'Wysyłka bezpośrednio z linii producenta do aptek, gabinetów i kiosków.' },
            { t: 'Marka własna MMT', d: 'Ujednolicone standardy CE/GMP/CPNP i ekologiczne opakowania.' },
          ].map((item) => (
            <div key={item.t} className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3">
              <div className="flex items-center gap-1 font-bold text-[#2EE6A6]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{item.t}</span>
              </div>
              <p className="mt-1 text-[#8EB6B1]">{item.d}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2.5 pt-2">
          {mtoOrders.map((o) => (
            <div key={o.id} className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-[#2EE6A6]">{o.id}</span> ·{' '}
                  <strong className="text-[#ECF9F6]">{o.partnerOrProducerName}</strong>
                </div>
                <span className="rounded bg-[#2EE6A6]/15 px-2 py-0.5 text-[10px] font-semibold text-[#2EE6A6]">
                  {o.roleType === 'PRODUCER' ? 'Producent Eko' : 'Zamówienie MTO'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#8EB6B1]">{o.productLine}</div>
              <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px] text-[#B8DDD7]">
                <span>{o.quantityUnits} szt.</span>
                <span>~{o.targetLeadTimeWeeks} tyg.</span>
                <span>{o.ecoPackaging ? 'Eko-opakowanie' : 'Standard'}</span>
                <span className="text-[#2EE6A6]">Zero nadwyżek · bez magazynu</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
