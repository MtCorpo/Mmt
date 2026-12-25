import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Database,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  applyPricingRulesToVenue,
  MTC_CATEGORIES,
  type MtcCategoryId,
  type PricingRuleSet,
  type PublishedLicensedVenue,
  type ShippingOverrideRule,
  evaluateMtcCategoryRule,
} from '../data/mtcLicensingConfig';
import type { CountryCannabisProfile } from '../types/mmt';

export interface EphemeralDbStatus {
  ttlMinutes: number;
  lastWipedAt: number;
  nextWipeAt: number;
  wipeCount: number;
  telemedDataStored: number;
  noTelemedDataRetention: boolean;
  counts: {
    partners: number;
    messages: number;
    shippingOverrides: number;
    orders: number;
    users: number;
  };
}

export interface EphemeralPartner {
  id: string;
  name: string;
  partnerType: 'LEASING' | 'SUPPLIER' | 'PHARMACY' | 'COURIER';
  countryCode: string;
  contactEmail: string;
  discountPercent: number;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface EphemeralMessage {
  id: string;
  fromEmail: string;
  fromRole: 'ADMIN' | 'PARTNER' | 'CLIENT';
  toChannel: 'ALL' | 'PARTNERS' | 'CLIENTS' | 'ADMIN';
  countryCode: string;
  body: string;
  createdAt: string;
}

interface AdminOperationsHubProps {
  authToken: string | null;
  activeCountry: CountryCannabisProfile;
  licensedVenues: PublishedLicensedVenue[];
  shippingOverrides: ShippingOverrideRule[];
  pricingRules: PricingRuleSet;
  onOverridesChange: (next: ShippingOverrideRule[]) => void;
  onPricingRulesChange: (next: PricingRuleSet) => void;
  onNotify: (msg: string) => void;
}

const TTL_OPTIONS = [1, 5, 15, 30, 60] as const;

export const AdminOperationsHub: React.FC<AdminOperationsHubProps> = ({
  authToken,
  activeCountry,
  licensedVenues,
  shippingOverrides,
  pricingRules,
  onOverridesChange,
  onPricingRulesChange,
  onNotify,
}) => {
  const [dbStatus, setDbStatus] = useState<EphemeralDbStatus | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [partners, setPartners] = useState<EphemeralPartner[]>([]);
  const [messages, setMessages] = useState<EphemeralMessage[]>([]);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Add Partner form
  const [pName, setPName] = useState('');
  const [pType, setPType] = useState<EphemeralPartner['partnerType']>('LEASING');
  const [pCountry, setPCountry] = useState(activeCountry.code || 'PL');
  const [pEmail, setPEmail] = useState('');
  const [pDiscount, setPDiscount] = useState<number>(5);
  const [pNotes, setPNotes] = useState('');

  // Messaging form
  const [msgTo, setMsgTo] = useState<'ALL' | 'PARTNERS' | 'CLIENTS'>('ALL');
  const [msgBody, setMsgBody] = useState('');

  // Shipping toggle country scope
  const [toggleScopeCountry, setToggleScopeCountry] = useState<string>(activeCountry.code);

  // Pricing regulation draft state
  const [multDraft, setMultDraft] = useState<number>(pricingRules.globalMultiplier || 1);
  const [promoDraft, setPromoDraft] = useState<number>(pricingRules.promoDiscountPercent || 0);
  const [overridesDraft, setOverridesDraft] = useState<PricingRuleSet['overrides']>(
    pricingRules.overrides || {}
  );

  useEffect(() => {
    setToggleScopeCountry(activeCountry.code);
  }, [activeCountry.code]);

  useEffect(() => {
    setMultDraft(pricingRules.globalMultiplier || 1);
    setPromoDraft(pricingRules.promoDiscountPercent || 0);
    setOverridesDraft(pricingRules.overrides || {});
  }, [pricingRules]);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  const refreshAll = useCallback(async () => {
    try {
      const [stRes, ptrRes] = await Promise.all([
        fetch('/api/db/status'),
        fetch('/api/db/partners'),
      ]);
      if (stRes.ok) setDbStatus((await stRes.json()) as EphemeralDbStatus);
      if (ptrRes.ok) {
        const d = (await ptrRes.json()) as { partners?: EphemeralPartner[] };
        if (Array.isArray(d.partners)) setPartners(d.partners);
      }
      if (authToken) {
        const msgRes = await fetch('/api/db/messages', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (msgRes.ok) {
          const md = (await msgRes.json()) as { messages?: EphemeralMessage[] };
          if (Array.isArray(md.messages)) setMessages(md.messages);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, [authToken]);

  useEffect(() => {
    refreshAll();
    const poll = window.setInterval(refreshAll, 15_000);
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [refreshAll]);

  const countdownLabel = useMemo(() => {
    if (!dbStatus) return '--:--';
    const remSec = Math.max(0, Math.floor((dbStatus.nextWipeAt - nowMs) / 1000));
    const m = Math.floor(remSec / 60);
    const s = remSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [dbStatus, nowMs]);

  const handleChangeTtl = async (mins: number) => {
    setBusyAction('ttl');
    try {
      const res = await fetch('/api/db/ttl', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ ttlMinutes: mins }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      onNotify(`Interwał automatycznego kasowania bazy ustawiony na ${mins} min.`);
      await refreshAll();
    } catch {
      onNotify('Nie udało się zmienić interwału czyszczenia bazy (sprawdź sesję admina).');
    } finally {
      setBusyAction(null);
    }
  };

  const handleWipeNow = async () => {
    setBusyAction('wipe');
    try {
      const res = await fetch('/api/db/wipe', {
        method: 'POST',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setMessages([]);
      onNotify('Wyczyszczono tymczasową bazę danych (0 danych telemedycznych).');
      await refreshAll();
    } catch {
      onNotify('Błąd czyszczenia bazy (wymagana aktywna sesja administratora).');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    setBusyAction('partner');
    try {
      const res = await fetch('/api/db/partners', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: pName.trim(),
          partnerType: pType,
          countryCode: pCountry.trim().toUpperCase() || 'PL',
          contactEmail: pEmail.trim(),
          discountPercent: Number(pDiscount) || 0,
          notes: pNotes.trim(),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPName('');
      setPEmail('');
      setPNotes('');
      onNotify('Podpięto nowego partnera leasingowego / dostawczego.');
      await refreshAll();
    } catch {
      onNotify('Nie udało się dodać partnera (wymagany token admina).');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeletePartner = async (id: string) => {
    try {
      const res = await fetch(`/api/db/partners/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPartners((prev) => prev.filter((p) => p.id !== id));
      onNotify('Usunięto partnera z listy.');
    } catch {
      onNotify('Nie udało się usunąć partnera.');
    }
  };

  const handleToggleShippingOverride = async (categoryId: MtcCategoryId, currentlyBlocked: boolean) => {
    const scope = toggleScopeCountry.trim().toUpperCase() || activeCountry.code;
    setBusyAction(`ship-${categoryId}`);
    try {
      const res = await fetch('/api/db/shipping-overrides', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          countryCode: scope,
          categoryId,
          blocked: !currentlyBlocked,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { overrides?: ShippingOverrideRule[] };
      if (Array.isArray(d.overrides)) onOverridesChange(d.overrides);
      onNotify(
        !currentlyBlocked
          ? `WŁĄCZONO blokadę wysyłek: ${scope} / ${categoryId}.`
          : `WYŁĄCZONO blokadę wysyłek: ${scope} / ${categoryId}.`
      );
    } catch {
      onNotify('Nie udało się zaktualizować blokady wysyłek.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSavePricingRules = async () => {
    setBusyAction('pricing');
    try {
      const res = await fetch('/api/db/pricing-rules', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          globalMultiplier: multDraft,
          promoDiscountPercent: promoDraft,
          overrides: overridesDraft,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { pricingRules?: PricingRuleSet };
      if (d.pricingRules) onPricingRulesChange(d.pricingRules);
      onNotify('Zapisano automatyczną regulację cen i korekty ręczne (zsynchronizowano z Marketplace).');
    } catch {
      onNotify('Nie udało się zapisać reguł cenowych.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateManualOverride = (
    venueCode: string,
    field: 'licenseFeePln' | 'entryFeePln' | 'monthlyFeePln' | 'turnoverPercent',
    raw: string
  ) => {
    const code = venueCode.toUpperCase();
    setOverridesDraft((prev) => {
      const next = { ...prev };
      const current = { ...(next[code] ?? {}) };
      if (raw.trim() === '') {
        delete current[field];
      } else {
        const val = Number(raw);
        if (!Number.isNaN(val) && val >= 0) current[field] = val;
      }
      if (Object.keys(current).length === 0) delete next[code];
      else next[code] = current;
      return next;
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setBusyAction('msg');
    try {
      const res = await fetch('/api/db/messages', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          toChannel: msgTo,
          countryCode: activeCountry.code,
          body: msgBody.trim(),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setMsgBody('');
      onNotify('Wysłano wiadomość w kanale operacyjnym.');
      await refreshAll();
    } catch {
      onNotify('Nie udało się wysłać wiadomości.');
    } finally {
      setBusyAction(null);
    }
  };

  const previewPricing: PricingRuleSet = {
    globalMultiplier: multDraft,
    promoDiscountPercent: promoDraft,
    overrides: overridesDraft,
    updatedBy: 'preview',
    updatedAt: '',
  };

  return (
    <div className="space-y-6">
      {/* 1. Ephemeral Auto-Wiping Database Monitor */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
              <Database className="h-4.5 w-4.5 text-[#2EE6A6]" aria-hidden={true} />
              <span>Baza tymczasowa auto-czyszcząca (Zero danych telemedycznych)</span>
            </h2>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              System automatycznie usuwa zamówienia, wiadomości i tymczasowe konta po upływie czasu TTL.
              Dane pacjentów i telemedyczne nie są przechowywane (PESEL/identyfikatory wrażliwe są wycinane).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/40 bg-[#0A3430] px-3 py-1.5 font-mono text-xs font-bold text-[#34E8B4] tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Następny wipe: {countdownLabel}</span>
            </span>
            <button
              type="button"
              onClick={handleWipeNow}
              disabled={busyAction === 'wipe'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Wyczyść bazę teraz</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Dane telemed.</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#34E8B4] tabular-nums">
              {dbStatus?.telemedDataStored ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Czyszczeń</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {dbStatus?.wipeCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Partnerzy</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {dbStatus?.counts.partners ?? partners.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Wiadomości</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {dbStatus?.counts.messages ?? messages.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Zamówienia</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#ECF9F6] tabular-nums">
              {dbStatus?.counts.orders ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="text-[11px] text-[#8EB6B1]">Interwał TTL</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {TTL_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleChangeTtl(m)}
                  disabled={busyAction === 'ttl'}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    dbStatus?.ttlMinutes === m
                      ? 'bg-[#2EE6A6] text-[#031915]'
                      : 'bg-[#0B2D32] text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Auto Price Regulation & Manual Override */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
              <SlidersHorizontal className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
              <span>Automatyczna regulacja cen licencji + korekta ręczna</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8EB6B1]">
              Globalny mnożnik i rabat automatycznie przeliczają opłatę licencyjną, wstępną, miesięczną i zaliczkę 20% w Marketplace.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSavePricingRules}
            disabled={busyAction === 'pricing'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden={true} />
            <span>Zastosuj i zsynchronizuj ceny</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <label className="block rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <span className="font-semibold text-[#C2DCD8]">
              Mnożnik globalny (aktualnie: <strong className="font-mono text-[#34E8B4]">{multDraft.toFixed(2)}×</strong>)
            </span>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.05}
              value={multDraft}
              onChange={(e) => setMultDraft(Number(e.target.value))}
              className="mt-2 w-full accent-[#2EE6A6]"
            />
          </label>
          <label className="block rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <span className="font-semibold text-[#C2DCD8]">
              Rabat promocyjny (aktualnie: <strong className="font-mono text-[#34E8B4]">−{promoDraft}%</strong>)
            </span>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={promoDraft}
              onChange={(e) => setPromoDraft(Number(e.target.value))}
              className="mt-2 w-full accent-[#2EE6A6]"
            />
          </label>
          <div className="flex flex-col justify-between rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <span className="text-[#8EB6B1]">Szybkie przywrócenie</span>
            <button
              type="button"
              onClick={() => {
                setMultDraft(1);
                setPromoDraft(0);
                setOverridesDraft({});
              }}
              className="mt-2 rounded-md border border-[#225F66] bg-[#061C20] px-3 py-1.5 text-xs font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              Resetuj mnożnik i korekty ręczne
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1A4B51] bg-[#061C20] font-semibold text-[#8EB6B1]">
                <th className="px-3 py-2.5">Pakiet</th>
                <th className="px-3 py-2.5 text-right">Licencja 100% (PLN)</th>
                <th className="px-3 py-2.5 text-right">Opł. wstępna (PLN)</th>
                <th className="px-3 py-2.5 text-right">Opł. miesięczna (PLN)</th>
                <th className="px-3 py-2.5 text-right">% od obrotu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#163F44]">
              {licensedVenues.map((baseVenue) => {
                const eff = applyPricingRulesToVenue(baseVenue, previewPricing);
                const man = overridesDraft[baseVenue.venueCode.toUpperCase()] ?? {};
                return (
                  <tr key={baseVenue.id} className="hover:bg-[#0B2A2F]">
                    <td className="px-3 py-2.5">
                      <span className="mr-1.5 rounded bg-[#14474E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34E8B4]">
                        {baseVenue.venueCode}
                      </span>
                      <span className="font-semibold text-[#ECF9F6]">{baseVenue.title.split('—')[1]?.trim() || baseVenue.title}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        placeholder={String(eff.licenseFeePln ?? 0)}
                        value={man.licenseFeePln ?? ''}
                        onChange={(e) => handleUpdateManualOverride(baseVenue.venueCode, 'licenseFeePln', e.target.value)}
                        className="w-28 rounded border border-[#225F66] bg-[#041418] px-2 py-1 text-right font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        placeholder={String(eff.entryFeePln ?? 0)}
                        value={man.entryFeePln ?? ''}
                        onChange={(e) => handleUpdateManualOverride(baseVenue.venueCode, 'entryFeePln', e.target.value)}
                        className="w-24 rounded border border-[#225F66] bg-[#041418] px-2 py-1 text-right font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        placeholder={String(eff.monthlyFeePln ?? 0)}
                        value={man.monthlyFeePln ?? ''}
                        onChange={(e) => handleUpdateManualOverride(baseVenue.venueCode, 'monthlyFeePln', e.target.value)}
                        className="w-24 rounded border border-[#225F66] bg-[#041418] px-2 py-1 text-right font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        step="0.5"
                        placeholder={String(eff.turnoverPercent ?? 3)}
                        value={man.turnoverPercent ?? ''}
                        onChange={(e) => handleUpdateManualOverride(baseVenue.venueCode, 'turnoverPercent', e.target.value)}
                        className="w-20 rounded border border-[#225F66] bg-[#041418] px-2 py-1 text-right font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Shipping Block Overrides ON/OFF (12 Categories) */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164448] pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
              <ShieldAlert className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
              <span>Blokada wysyłek — WŁĄCZ / WYŁĄCZ (12 kategorii)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8EB6B1]">
              Ręczne przełączniki dla zmian ustawodawczych. Wyłączenie lub włączenie blokady natychmiast aktualizuje Marketplace.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#8EB6B1]">Zakres kraju:</span>
            <input
              type="text"
              value={toggleScopeCountry}
              onChange={(e) => setToggleScopeCountry(e.target.value.toUpperCase())}
              className="w-20 rounded-lg border border-[#225F66] bg-[#041418] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              placeholder="PL"
            />
            <button
              type="button"
              onClick={() => setToggleScopeCountry('ALL')}
              className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                toggleScopeCountry === 'ALL'
                  ? 'bg-[#2EE6A6] text-[#031915]'
                  : 'border border-[#225F66] bg-[#061C20] text-[#C2DCD8]'
              }`}
            >
              ALL
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {MTC_CATEGORIES.map((cat) => {
            const evalRule = evaluateMtcCategoryRule(
              cat.id,
              { ...activeCountry, code: (toggleScopeCountry === 'ALL' ? activeCountry.code : toggleScopeCountry) as typeof activeCountry.code },
              25,
              shippingOverrides
            );
            const isBlocked = evalRule.status === 'BLOCKED';
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#18484D] bg-[#05181C] px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#ECF9F6]">{cat.label}</div>
                  <div className="truncate text-[10.5px] text-[#8EB6B1]">
                    {evalRule.overridden ? 'Korekta admina' : cat.ruleLabel}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction === `ship-${cat.id}`}
                  onClick={() => handleToggleShippingOverride(cat.id, isBlocked)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    isBlocked
                      ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                      : 'bg-emerald-500/20 text-[#34E8B4] hover:bg-emerald-500/35'
                  }`}
                >
                  {isBlocked ? (
                    <>
                      <ToggleRight className="h-3.5 w-3.5" aria-hidden={true} />
                      <span>Zablok.</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="h-3.5 w-3.5" aria-hidden={true} />
                      <span>Otwarta</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Leasing Partners & Suppliers CRUD + 5. Shared Messaging */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="mmt-panel rounded-xl p-5 xl:col-span-7">
          <h2 className="flex items-center gap-2 border-b border-[#164448] pb-3 text-base font-bold text-[#ECF9F6]">
            <Truck className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
            <span>Partnerzy leasingowi, dostawcy i zaopatrzenie ({partners.length})</span>
          </h2>

          <form onSubmit={handleAddPartner} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Nazwa firmy partnera"
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <select
              value={pType}
              onChange={(e) => setPType(e.target.value as EphemeralPartner['partnerType'])}
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            >
              <option value="LEASING">Partner Leasingowy (flota EV)</option>
              <option value="SUPPLIER">Dostawca hurtowy / Zaopatrzenie</option>
              <option value="PHARMACY">Apteka partnerska</option>
              <option value="COURIER">Operator kurierski</option>
            </select>
            <input
              type="email"
              value={pEmail}
              onChange={(e) => setPEmail(e.target.value)}
              placeholder="E-mail kontaktowy"
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={pCountry}
                onChange={(e) => setPCountry(e.target.value.toUpperCase() as typeof pCountry)}
                placeholder="Kraj"
                className="w-20 rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                max={50}
                value={pDiscount}
                onChange={(e) => setPDiscount(Number(e.target.value))}
                placeholder="Rabat %"
                className="flex-1 rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={pNotes}
              onChange={(e) => setPNotes(e.target.value)}
              placeholder="Zakres dostaw / warunki (bez danych pacjentów)"
              className="sm:col-span-2 rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyAction === 'partner'}
              className="inline-flex sm:col-span-2 items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Podepnij partnera</span>
            </button>
          </form>

          <ul className="mt-4 space-y-2 text-xs">
            {partners.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#18484D] bg-[#05181C] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#ECF9F6]">{p.name}</span>
                    <span className="rounded bg-[#14474E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34E8B4]">
                      {p.partnerType}
                    </span>
                    <span className="font-mono text-[10px] text-[#8EB6B1]">
                      {p.countryCode} · −{p.discountPercent}%
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9EC2BD]">{p.notes || p.contactEmail}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePartner(p.id)}
                  className="rounded p-1.5 text-rose-300 hover:bg-rose-500/20"
                  aria-label={`Usuń partnera ${p.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden={true} />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Messaging Hub */}
        <section className="mmt-panel flex flex-col rounded-xl p-5 xl:col-span-5">
          <h2 className="flex items-center gap-2 border-b border-[#164448] pb-3 text-base font-bold text-[#ECF9F6]">
            <MessageSquare className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
            <span>Kontakt Admin ↔ Partnerzy ↔ Klienci</span>
          </h2>

          <form onSubmit={handleSendMessage} className="mt-4 space-y-2.5 text-xs">
            <select
              value={msgTo}
              onChange={(e) => setMsgTo(e.target.value as 'ALL' | 'PARTNERS' | 'CLIENTS')}
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            >
              <option value="ALL">Wszyscy (Partnerzy i Klienci)</option>
              <option value="PARTNERS">Wyłącznie Partnerzy / Apteki</option>
              <option value="CLIENTS">Wyłącznie Klienci</option>
            </select>
            <textarea
              rows={2}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Wpisz komunikat handlowy lub informacyjny..."
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyAction === 'msg'}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Wyślij wiadomość</span>
            </button>
          </form>

          <div className="mt-4 flex-1 space-y-2 max-h-64 overflow-y-auto text-xs">
            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#1E565C] p-4 text-center text-[#7BA5A0]">
                Brak wiadomości w bieżącym oknie bazy tymczasowej.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
                  <div className="flex items-center justify-between text-[10.5px] font-mono text-[#34E8B4]">
                    <span>
                      {m.fromRole} ({m.fromEmail}) → {m.toChannel}
                    </span>
                    <span className="text-[#6F9A95]">{m.countryCode}</span>
                  </div>
                  <p className="mt-1 text-[#D7ECE9]">{m.body}</p>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-[10.5px] text-[#7BA5A0]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden={true} />
            <span>Wiadomości są automatycznie usuwane przy każdym czyszczeniu TTL.</span>
          </div>
        </section>
      </div>
    </div>
  );
};
