import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Factory,
  Landmark,
  Megaphone,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import type { PartnerStockItem } from '../data/adminAccess';

export type PartnerLeadSegment =
  | 'PRODUCER'
  | 'CAPITAL_COMPANY'
  | 'VEHICLE_MANUFACTURER'
  | 'LEASING_SIMPLIFIED'
  | 'AD_BUSINESS_PARTNER'
  | 'EXCLUSIVE_WHOLESALER';

export type PartnerLeadStatus = 'NOWY' | 'W_ROZMOWIE' | 'OFERTA_WYSLANA' | 'ZATWIERDZONY';

export interface AdminPartnerLead {
  id: string;
  companyName: string;
  segment: PartnerLeadSegment;
  countryCode: string;
  contactEmail: string;
  contactPhone: string;
  scopeNote: string;
  estimatedValuePln: number;
  status: PartnerLeadStatus;
  createdAt: string;
}

const SEGMENT_META: Record<
  PartnerLeadSegment,
  {
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  PRODUCER: {
    label: 'Producenci (MTO / marka własna MMT)',
    shortLabel: 'Producenci',
    icon: Factory,
  },
  CAPITAL_COMPANY: {
    label: 'Spółki kapitałowe / inwestorzy',
    shortLabel: 'Spółki kapitałowe',
    icon: Landmark,
  },
  VEHICLE_MANUFACTURER: {
    label: 'Producenci pojazdów i zabudowy EV',
    shortLabel: 'Producenci pojazdów',
    icon: Car,
  },
  LEASING_SIMPLIFIED: {
    label: 'Formy leasingowe (uproszczone & przystosowanie)',
    shortLabel: 'Leasingi uproszcz.',
    icon: Briefcase,
  },
  AD_BUSINESS_PARTNER: {
    label: 'Partnerzy biznesowo-reklamowi',
    shortLabel: 'Biznes & Reklama',
    icon: Megaphone,
  },
  EXCLUSIVE_WHOLESALER: {
    label: 'Sprzedaż na wyłączność / hurtownie medyczne i lekarskie',
    shortLabel: 'Hurtownie wyłączne',
    icon: ShoppingBag,
  },
};

const STATUS_STYLE: Record<PartnerLeadStatus, { label: string; cls: string }> = {
  NOWY: { label: 'Nowy', cls: 'border-sky-400/50 bg-sky-500/15 text-sky-200' },
  W_ROZMOWIE: { label: 'W rozmowie', cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200' },
  OFERTA_WYSLANA: {
    label: 'Oferta wysłana',
    cls: 'border-teal-400/50 bg-teal-500/15 text-teal-200',
  },
  ZATWIERDZONY: {
    label: 'Zatwierdzony',
    cls: 'border-[#2EE6A6]/60 bg-[#2EE6A6]/15 text-[#2EE6A6]',
  },
};

interface AdminExecutiveSummariesProps {
  authToken: string | null;
  stockItems: PartnerStockItem[];
  defaultCountryCode: string;
  onRestockItem: (itemId: string) => void;
  onRestockAllLow: () => void;
  onNotify: (msg: string) => void;
}

export const AdminExecutiveSummaries: React.FC<AdminExecutiveSummariesProps> = ({
  authToken,
  stockItems,
  defaultCountryCode,
  onRestockItem,
  onRestockAllLow,
  onNotify,
}) => {
  const [leads, setLeads] = useState<AdminPartnerLead[]>([]);
  const [segmentFilter, setSegmentFilter] = useState<PartnerLeadSegment | 'ALL'>('ALL');
  const [busy, setBusy] = useState(false);

  // Add new potential partner form
  const [companyName, setCompanyName] = useState('');
  const [segment, setSegment] = useState<PartnerLeadSegment>('EXCLUSIVE_WHOLESALER');
  const [countryCode, setCountryCode] = useState(defaultCountryCode || 'PL');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [estimatedValuePln, setEstimatedValuePln] = useState<number>(150000);
  const [scopeNote, setScopeNote] = useState('');

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  const loadLeads = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/admin/leads', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { leads?: AdminPartnerLead[] };
        if (Array.isArray(data.leads)) setLeads(data.leads);
      }
    } catch {
      // ignore transient error
    }
  }, [authToken]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const lowStockList = useMemo(
    () =>
      stockItems
        .map((it) => ({
          ...it,
          shortage: Math.max(0, it.targetQty - it.currentQty),
          isUrgent: it.currentQty <= it.minThreshold,
        }))
        .sort((a, b) => Number(b.isUrgent) - Number(a.isUrgent) || b.shortage - a.shortage),
    [stockItems]
  );

  const urgentCount = lowStockList.filter((i) => i.isUrgent).length;
  const totalMissingUnits = lowStockList.reduce((sum, i) => sum + i.shortage, 0);

  const filteredLeads = useMemo(
    () => (segmentFilter === 'ALL' ? leads : leads.filter((l) => l.segment === segmentFilter)),
    [leads, segmentFilter]
  );

  const totalPipelineValue = useMemo(
    () => filteredLeads.reduce((sum, l) => sum + (l.estimatedValuePln || 0), 0),
    [filteredLeads]
  );

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !authToken) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          companyName: companyName.trim(),
          segment,
          countryCode: countryCode.trim().toUpperCase() || 'PL',
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim(),
          estimatedValuePln: Number(estimatedValuePln) || 0,
          scopeNote: scopeNote.trim(),
        }),
      });
      const data = (await res.json()) as { leads?: AdminPartnerLead[]; error?: string };
      if (!res.ok) {
        onNotify(data.error || 'Nie udało się dodać potencjalnego partnera.');
        return;
      }
      if (data.leads) setLeads(data.leads);
      setCompanyName('');
      setContactEmail('');
      setContactPhone('');
      setScopeNote('');
      onNotify(`Dodano nowego potencjalnego partnera (${SEGMENT_META[segment].shortLabel}).`);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLeadStatus = async (id: string, nextStatus: PartnerLeadStatus) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { leads?: AdminPartnerLead[] };
      if (res.ok && data.leads) {
        setLeads(data.leads);
        onNotify(`Zaktualizowano status partnera ${id} → ${STATUS_STYLE[nextStatus].label}.`);
      }
    } catch {
      onNotify('Błąd aktualizacji statusu partnera.');
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = (await res.json()) as { leads?: AdminPartnerLead[] };
      if (res.ok && data.leads) {
        setLeads(data.leads);
        onNotify(`Usunięto wpis partnera ${id}.`);
      }
    } catch {
      onNotify('Błąd usuwania wpisu.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Gotowe zestawienia zaopatrzenia do zrealizowania */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
              <PackageCheck className="h-4.5 w-4.5 text-[#2EE6A6]" aria-hidden={true} />
              <span>Gotowe zestawienia zaopatrzenia do zrealizowania</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8EB6B1]">
              Bieżące braki na półkach u partnerów — gotowe do jednego kliknięcia i wysyłki zlecenia uzupełnienia.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 tabular-nums">
              Pilne: {urgentCount} · Brak: {totalMissingUnits} szt.
            </span>
            <button
              type="button"
              onClick={onRestockAllLow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-1.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Zrealizuj wszystkie pilne dostawy</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1A4B51] text-[#8EB6B1]">
                <th className="py-2 pr-3">SKU / Produkt</th>
                <th className="py-2 pr-3">Punkt partnerski</th>
                <th className="py-2 pr-3 text-right">Stan / Cel</th>
                <th className="py-2 pr-3 text-right">Do zamówienia</th>
                <th className="py-2 pr-3 text-right">Czas dostawy</th>
                <th className="py-2 text-right">Akcja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#163F44]">
              {lowStockList.map((item) => (
                <tr key={item.id} className={item.isUrgent ? 'bg-amber-500/5' : ''}>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-[#ECF9F6]">{item.name}</div>
                    <div className="font-mono text-[10px] text-[#7DA8A3]">
                      {item.sku} · {item.category}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-[#C6E2DE]">
                    <span className="mr-1.5 rounded bg-[#14474E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34E8B4]">
                      {item.partnerCode}
                    </span>
                    {item.partnerName} ({item.countryCode})
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#C6E2DE]">
                    {item.currentQty} / {item.targetQty} {item.unit}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">
                    <span className={item.isUrgent ? 'text-amber-300' : 'text-[#34E8B4]'}>
                      {item.shortage} {item.unit}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-[#8EB6B1] tabular-nums">
                    {item.supplierLeadDays} dni
                  </td>
                  <td className="py-2.5 text-right">
                    {item.shortage > 0 ? (
                      <button
                        type="button"
                        onClick={() => onRestockItem(item.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#2EE6A6]/60 bg-[#2EE6A6]/15 px-2.5 py-1 text-[11px] font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden={true} />
                        <span>Zrealizuj</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#2EE6A6]">Pełna półka</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Nowi potencjalni partnerzy — wszystkie 6 segmentów */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
              <Building2 className="h-4.5 w-4.5 text-[#2EE6A6]" aria-hidden={true} />
              <span>Nowi potencjalni partnerzy — wszystkie opcje B2B ({leads.length})</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8EB6B1]">
              Producenci, spółki kapitałowe, producenci pojazdów, uproszczone leasingi i przystosowanie, partnerzy biznesowo-reklamowi oraz hurtownie medyczne / wyłączność.
            </p>
          </div>
          <div className="rounded-lg border border-[#2EE6A6]/40 bg-[#0A3430] px-3 py-1.5 font-mono text-xs font-bold text-[#34E8B4] tabular-nums">
            Wartość pipeline: {totalPipelineValue.toLocaleString('pl-PL')} PLN
          </div>
        </div>

        {/* Segment Filter Chips */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSegmentFilter('ALL')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              segmentFilter === 'ALL'
                ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                : 'border-[#1C4D53] bg-[#061B1F] text-[#B8DDD7] hover:border-[#2EE6A6]/60'
            }`}
          >
            Wszystkie ({leads.length})
          </button>
          {(Object.keys(SEGMENT_META) as PartnerLeadSegment[]).map((seg) => {
            const meta = SEGMENT_META[seg];
            const Icon = meta.icon;
            const count = leads.filter((l) => l.segment === seg).length;
            return (
              <button
                key={seg}
                type="button"
                onClick={() => setSegmentFilter(seg)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  segmentFilter === seg
                    ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                    : 'border-[#1C4D53] bg-[#061B1F] text-[#B8DDD7] hover:border-[#2EE6A6]/60'
                }`}
              >
                <Icon className="h-3 w-3" aria-hidden={true} />
                <span>
                  {meta.shortLabel} ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Leads Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredLeads.map((lead) => {
            const meta = SEGMENT_META[lead.segment];
            const Icon = meta.icon;
            const st = STATUS_STYLE[lead.status];
            return (
              <article
                key={lead.id}
                className="flex flex-col gap-2 rounded-xl border border-[#194D53] bg-[#05181C] p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
                      <span className="truncate font-bold text-[#ECF9F6]">{lead.companyName}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#34E8B4]">
                      {lead.id} · {meta.shortLabel} · {lead.countryCode}
                    </div>
                  </div>
                  <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                    {st.label}
                  </span>
                </div>

                <p className="text-[11px] leading-relaxed text-[#B8DDD7]">{lead.scopeNote}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#143D42] pt-2.5 text-[11px]">
                  <div className="text-[#8EB6B1]">
                    <span className="font-mono font-bold text-[#ECF9F6]">
                      {lead.estimatedValuePln.toLocaleString('pl-PL')} PLN
                    </span>
                    {lead.contactEmail ? ` · ${lead.contactEmail}` : ''}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={lead.status}
                      onChange={(e) =>
                        handleUpdateLeadStatus(lead.id, e.target.value as PartnerLeadStatus)
                      }
                      aria-label={`Status partnera ${lead.companyName}`}
                      className="rounded border border-[#225F66] bg-[#041418] px-2 py-1 text-[10.5px] text-[#ECF9F6]"
                    >
                      <option value="NOWY">Nowy</option>
                      <option value="W_ROZMOWIE">W rozmowie</option>
                      <option value="OFERTA_WYSLANA">Oferta wysłana</option>
                      <option value="ZATWIERDZONY">Zatwierdzony</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(lead.id)}
                      aria-label={`Usuń ${lead.companyName}`}
                      className="rounded p-1 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden={true} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Add New Potential Partner Form */}
        <form
          onSubmit={handleAddLead}
          className="mt-5 grid grid-cols-1 gap-2.5 rounded-xl border border-[#1A4B51] bg-[#061B1F] p-4 text-xs sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="sm:col-span-2 lg:col-span-3 font-semibold text-[#ECF9F6]">
            Dodaj nowego potencjalnego partnera do zestawienia
          </div>
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Nazwa firmy / spółki / hurtowni"
            className="rounded-lg border border-[#225F66] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          />
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value as PartnerLeadSegment)}
            className="rounded-lg border border-[#225F66] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {(Object.keys(SEGMENT_META) as PartnerLeadSegment[]).map((k) => (
              <option key={k} value={k}>
                {SEGMENT_META[k].label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              placeholder="PL"
              className="w-20 rounded-lg border border-[#225F66] bg-[#041418] px-2.5 py-2 font-mono text-[#ECF9F6]"
            />
            <input
              type="number"
              min={0}
              value={estimatedValuePln}
              onChange={(e) => setEstimatedValuePln(Number(e.target.value) || 0)}
              placeholder="Wartość PLN"
              className="flex-1 rounded-lg border border-[#225F66] bg-[#041418] px-2.5 py-2 font-mono text-[#ECF9F6]"
            />
          </div>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="E-mail kontaktowy"
            className="rounded-lg border border-[#225F66] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
          />
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Telefon (opcjonalnie)"
            className="rounded-lg border border-[#225F66] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
          />
          <input
            type="text"
            value={scopeNote}
            onChange={(e) => setScopeNote(e.target.value)}
            placeholder="Zakres współpracy (np. wyłączność, leasing, zabudowa EV)"
            className="rounded-lg border border-[#225F66] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex sm:col-span-2 lg:col-span-3 items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden={true} />
            <span>Dodaj partnera do zestawienia zarządczego</span>
          </button>
        </form>
      </section>
    </div>
  );
};
