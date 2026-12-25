import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Lock,
  MessageSquare,
  PackageCheck,
  Send,
  ShoppingBag,
  Stethoscope,
  Truck,
} from 'lucide-react';
import type { MmtUserSession, PartnerStockItem } from '../data/adminAccess';
import { formatMoneyFromPln } from '../data/globalizationData';
import { getWorldMedicalServiceRates } from '../data/world192Countries';
import type { CurrencyCode } from '../types/mmt';
import type { EphemeralMessage, EphemeralPartner } from './AdminOperationsHub';

interface PortalGateProps {
  panelTitle: string;
  description: string;
  onGoLogin: () => void;
}

const LoginRequiredGate: React.FC<PortalGateProps> = ({ panelTitle, description, onGoLogin }) => (
  <section className="mmt-panel mx-auto max-w-lg rounded-xl p-8 text-center">
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0F393F] text-[#2EE6A6]">
      <Lock className="h-6 w-6" aria-hidden={true} />
    </span>
    <h2 className="mt-4 font-display text-xl font-bold text-[#ECF9F6]">{panelTitle}</h2>
    <p className="mt-2 text-xs leading-relaxed text-[#8EB6B1]">{description}</p>
    <button
      type="button"
      onClick={onGoLogin}
      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-5 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
    >
      <span>Przejdź do logowania / rejestracji</span>
    </button>
  </section>
);

interface SharedPortalProps {
  userSession: MmtUserSession | null;
  authToken: string | null;
  worldCountryCode: string;
  currency: CurrencyCode;
  stockItems: PartnerStockItem[];
  onGoLogin: () => void;
  onNotify: (msg: string) => void;
}

export const PartnerPortalView: React.FC<SharedPortalProps> = ({
  userSession,
  authToken,
  worldCountryCode,
  stockItems,
  onGoLogin,
  onNotify,
}) => {
  const [partners, setPartners] = useState<EphemeralPartner[]>([]);
  const [messages, setMessages] = useState<EphemeralMessage[]>([]);
  const [msgTo, setMsgTo] = useState<'ADMIN' | 'CLIENTS' | 'ALL'>('ADMIN');
  const [msgBody, setMsgBody] = useState('');

  const loadData = useCallback(async () => {
    try {
      const pRes = await fetch('/api/db/partners');
      if (pRes.ok) {
        const pd = (await pRes.json()) as { partners?: EphemeralPartner[] };
        if (Array.isArray(pd.partners)) setPartners(pd.partners);
      }
      if (authToken) {
        const mRes = await fetch('/api/db/messages', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (mRes.ok) {
          const md = (await mRes.json()) as { messages?: EphemeralMessage[] };
          if (Array.isArray(md.messages)) setMessages(md.messages);
        }
      }
    } catch {
      // ignore
    }
  }, [authToken]);

  useEffect(() => {
    if (userSession) loadData();
  }, [userSession, loadData]);

  if (!userSession || (userSession.panelRole === 'CLIENT' && !userSession.isAdmin)) {
    return (
      <LoginRequiredGate
        panelTitle="Panel Partnera — wymagane logowanie"
        description="Dostęp do zaopatrzenia, listy partnerów leasingowych oraz kanału kontaktu z administracją wymaga konta Partnera lub uprawnień Administratora."
        onGoLogin={onGoLogin}
      />
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim() || !authToken) return;
    try {
      const res = await fetch('/api/db/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          toChannel: msgTo,
          countryCode: worldCountryCode,
          body: msgBody.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      setMsgBody('');
      onNotify('Wiadomość wysłana z Panelu Partnera.');
      await loadData();
    } catch {
      onNotify('Nie udało się wysłać wiadomości.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 font-display text-xl font-bold text-[#ECF9F6]">
              <Building2 className="h-5 w-5 text-[#2EE6A6]" aria-hidden={true} />
              <span>Panel Partnera — {userSession.name}</span>
            </h1>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              Zatwierdzeni partnerzy leasingowi, dostawcy hurtowi oraz bieżący kontakt między Partnerem, Adminem i Klientami.
            </p>
          </div>
          <span className="rounded-full bg-[#2EE6A6]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#34E8B4]">
            {userSession.isAdmin ? 'PODGLĄD ADMINA' : 'KONTO PARTNERA'}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <section className="mmt-panel rounded-xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <Truck className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
              <span>Podpięci partnerzy leasingowi i zaopatrzenie ({partners.length})</span>
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              {partners.map((p) => (
                <div key={p.id} className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
                  <div className="font-bold text-[#ECF9F6]">{p.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#34E8B4]">
                    {p.partnerType} · {p.countryCode} · Rabat −{p.discountPercent}%
                  </div>
                  <div className="mt-1 text-[11px] text-[#9EC2BD]">{p.notes || p.contactEmail}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="mmt-panel rounded-xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <PackageCheck className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
              <span>Stany półek i zapotrzebowanie partnerskie</span>
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1A4B51] text-[#8EB6B1]">
                    <th className="py-2 pr-3">Produkt</th>
                    <th className="py-2 pr-3">Punkt</th>
                    <th className="py-2 text-right">Stan / Cel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#163F44]">
                  {stockItems.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2 pr-3 text-[#ECF9F6]">{it.name}</td>
                      <td className="py-2 pr-3 font-mono text-[#8EB6B1]">
                        {it.partnerCode} ({it.countryCode})
                      </td>
                      <td className="py-2 text-right font-mono text-[#34E8B4] tabular-nums">
                        {it.currentQty} / {it.targetQty} {it.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="mmt-panel flex flex-col rounded-xl p-5 xl:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
            <MessageSquare className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
            <span>Kontakt (Partner ↔ Admin / Klienci)</span>
          </h2>
          <form onSubmit={handleSend} className="mt-3 space-y-2.5 text-xs">
            <select
              value={msgTo}
              onChange={(e) => setMsgTo(e.target.value as 'ADMIN' | 'CLIENTS' | 'ALL')}
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            >
              <option value="ADMIN">Do Administratora</option>
              <option value="CLIENTS">Do Klientów</option>
              <option value="ALL">Ogłoszenie dla wszystkich</option>
            </select>
            <textarea
              rows={2}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Zapytanie o dostawę, leasing lub kontakt..."
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Wyślij</span>
            </button>
          </form>

          <div className="mt-4 space-y-2 max-h-72 overflow-y-auto text-xs">
            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#1E565C] p-4 text-center text-[#7BA5A0]">
                Brak wiadomości w bieżącej sesji bazy.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
                  <div className="font-mono text-[10px] text-[#34E8B4]">
                    {m.fromRole} → {m.toChannel} · {m.countryCode}
                  </div>
                  <p className="mt-1 text-[#D7ECE9]">{m.body}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

interface EphemeralOrderRow {
  id: string;
  itemName: string;
  categoryLabel: string;
  countryCode: string;
  pricePln: number;
  createdByEmail: string;
  createdAt: string;
}

export const ClientPortalView: React.FC<SharedPortalProps> = ({
  userSession,
  authToken,
  worldCountryCode,
  currency,
  onGoLogin,
  onNotify,
}) => {
  const [orders, setOrders] = useState<EphemeralOrderRow[]>([]);
  const [messages, setMessages] = useState<EphemeralMessage[]>([]);
  const [msgBody, setMsgBody] = useState('');
  const { country: rateCountry, rates } = getWorldMedicalServiceRates(worldCountryCode);

  const loadData = useCallback(async () => {
    if (!authToken) return;
    try {
      const [oRes, mRes] = await Promise.all([
        fetch('/api/db/orders', { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch('/api/db/messages', { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      if (oRes.ok) {
        const od = (await oRes.json()) as { orders?: EphemeralOrderRow[] };
        if (Array.isArray(od.orders)) setOrders(od.orders);
      }
      if (mRes.ok) {
        const md = (await mRes.json()) as { messages?: EphemeralMessage[] };
        if (Array.isArray(md.messages)) setMessages(md.messages);
      }
    } catch {
      // ignore
    }
  }, [authToken]);

  useEffect(() => {
    if (userSession) loadData();
  }, [userSession, loadData]);

  if (!userSession) {
    return (
      <LoginRequiredGate
        panelTitle="Panel Klienta — wymagane logowanie"
        description="Aby przeglądać zamówienia, światowe cenniki wizyt dopasowane do Twojego kraju oraz pisać do partnerów lub administratora, zaloguj się na swoje konto."
        onGoLogin={onGoLogin}
      />
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim() || !authToken) return;
    try {
      const res = await fetch('/api/db/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          toChannel: 'ADMIN',
          countryCode: worldCountryCode,
          body: msgBody.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      setMsgBody('');
      onNotify('Wysłano wiadomość z Panelu Klienta.');
      await loadData();
    } catch {
      onNotify('Nie udało się wysłać wiadomości.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 font-display text-xl font-bold text-[#ECF9F6]">
              <ShoppingBag className="h-5 w-5 text-[#2EE6A6]" aria-hidden={true} />
              <span>Panel Klienta — {userSession.name}</span>
            </h1>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              Aktywny kraj: <strong className="text-[#34E8B4]">{rateCountry.name} ({rateCountry.code})</strong> · Brak przechowywania danych medycznych/telemedycznych po czyszczeniu bazy TTL.
            </p>
          </div>
          <span className="rounded-full bg-[#2EE6A6]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#34E8B4]">
            {userSession.isAdmin ? 'PODGLĄD ADMINA' : 'KONTO KLIENTA'}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          {/* Global Medical & Pharmacy Service Rates */}
          <section className="mmt-panel rounded-xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <Stethoscope className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
              <span>
                Cennik usług i wizyt medyczno-aptekarskich — {rateCountry.name} ({rateCountry.code})
              </span>
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1A4B51] text-[#8EB6B1]">
                    <th className="py-2 pr-3">Usługa</th>
                    <th className="py-2 pr-3">Kategoria</th>
                    <th className="py-2 text-right">Stawka orientacyjna</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#163F44]">
                  {rates.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-[#ECF9F6]">{r.serviceName}</div>
                        <div className="text-[11px] text-[#8EB6B1]">{r.note}</div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[10px] text-[#34E8B4]">{r.category}</td>
                      <td className="py-2.5 text-right font-mono font-bold text-[#ECF9F6] tabular-nums whitespace-nowrap">
                        {formatMoneyFromPln(r.pricePln, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Ephemeral Orders */}
          <section className="mmt-panel rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#ECF9F6]">
              Twoje zamówienia w bieżącej sesji ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="mt-2 text-xs text-[#8EB6B1]">
                Brak zapisanych zamówień w aktualnym oknie bazy tymczasowej.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {orders.map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#18484D] bg-[#05181C] px-3 py-2"
                  >
                    <div>
                      <span className="mr-2 font-mono text-[#34E8B4]">{o.id}</span>
                      <span className="font-semibold text-[#ECF9F6]">{o.itemName}</span>
                    </div>
                    <span className="font-mono font-bold text-[#ECF9F6] tabular-nums">
                      {formatMoneyFromPln(o.pricePln, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="mmt-panel flex flex-col rounded-xl p-5 xl:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
            <MessageSquare className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
            <span>Kontakt z Apteką / Administracją</span>
          </h2>
          <form onSubmit={handleSend} className="mt-3 space-y-2.5 text-xs">
            <textarea
              rows={3}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Zadaj pytanie handlowe lub organizacyjne (bez podawania numeru PESEL ani danych choroby)..."
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden={true} />
              <span>Wyślij wiadomość</span>
            </button>
          </form>

          <div className="mt-4 space-y-2 max-h-64 overflow-y-auto text-xs">
            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#1E565C] p-4 text-center text-[#7BA5A0]">
                Brak wiadomości w bieżącej sesji.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
                  <div className="font-mono text-[10px] text-[#34E8B4]">
                    {m.fromRole} → {m.toChannel} · {m.countryCode}
                  </div>
                  <p className="mt-1 text-[#D7ECE9]">{m.body}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
