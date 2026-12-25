import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Copy,
  Download,
  FileSignature,
  Loader2,
  Megaphone,
  PackageCheck,
  RefreshCw,
  Send,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { type PartnerStockItem } from '../data/adminAccess';
import {
  MTC_BRAND_CONFIG,
  type PublishedLicensedVenue,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import type { CountryCannabisProfile } from '../types/mmt';

export type AdminAgentId = 'SALES' | 'CONTRACTS' | 'MARKETING' | 'SUPPLY';

interface AdminAgentsPanelProps {
  authToken?: string | null;
  activeCountry: CountryCannabisProfile;
  licensedVenues: PublishedLicensedVenue[];
  stockItems: PartnerStockItem[];
  onRestockItem: (itemId: string) => void;
  onRestockAllLow: () => void;
  onSimulateSale: (itemId: string) => void;
  onNotify: (msg: string) => void;
}

const AGENT_META: Array<{
  id: AdminAgentId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'SALES',
    label: 'Agent Handlowy',
    shortDesc: 'Informowanie klientów, oferty i wyceny P1–P2',
    icon: ShoppingBag,
  },
  {
    id: 'CONTRACTS',
    label: 'Agent Umów i Licencji',
    shortDesc: 'Przedumowy (20%) i Umowy Końcowe (80%)',
    icon: FileSignature,
  },
  {
    id: 'MARKETING',
    label: 'Agent Marketingowy',
    shortDesc: 'Kampanie zgodne z prawem kraju (18+/21+)',
    icon: Megaphone,
  },
  {
    id: 'SUPPLY',
    label: 'Agent Zaopatrzenia',
    shortDesc: 'Kontrola magazynu i półek partnerów (PO)',
    icon: PackageCheck,
  },
];

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AdminAgentsPanel: React.FC<AdminAgentsPanelProps> = ({
  authToken,
  activeCountry,
  licensedVenues,
  stockItems,
  onRestockItem,
  onRestockAllLow,
  onSimulateSale,
  onNotify,
}) => {
  const [activeAgent, setActiveAgent] = useState<AdminAgentId>('SUPPLY');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<Partial<Record<AdminAgentId, string>>>({});
  const [copiedId, setCopiedId] = useState<AdminAgentId | null>(null);

  // Sales Agent fields
  const [salesPrompt, setSalesPrompt] = useState(
    'Przygotuj odpowiedź ofertową dla inwestora zainteresowanego uruchomieniem lokalu w modelu MTC Grupa z porównaniem czasu wdrożenia i zaliczki 20%.'
  );
  const [selectedVenueCode, setSelectedVenueCode] = useState<string>(
    licensedVenues[0]?.venueCode ?? 'P1'
  );

  // Contracts Agent fields
  const [contractType, setContractType] = useState<'PRE_20' | 'FINAL_80'>('PRE_20');
  const [clientName, setClientName] = useState('Partner Medyczny Sp. z o.o.');
  const [clientTaxId, setClientTaxId] = useState(`${activeCountry.code}5250011223`);
  const [clientCity, setClientCity] = useState('Warszawa');

  // Marketing Agent fields
  const [marketingPrompt, setMarketingPrompt] = useState(
    'Przygotuj kampanię otwarcia punktu partnerskiego (post + komunikat na witrynę + checklistę zgodności 18+ bez zakazanych obietnic medycznych).'
  );

  // Supply Agent fields
  const [supplyPrompt, setSupplyPrompt] = useState(
    'Przeanalizuj pozycje poniżej progu minimalnego i wygeneruj pilne zamówienie uzupełniające (PO) do magazynu centralnego, aby półki partnerów nie były puste.'
  );

  const lowStockItems = useMemo(
    () => stockItems.filter((item) => item.currentQty <= item.minThreshold),
    [stockItems]
  );
  const criticalCount = useMemo(
    () => stockItems.filter((item) => item.currentQty <= Math.round(item.minThreshold * 0.5)).length,
    [stockItems]
  );

  const selectedVenue = useMemo(
    () => licensedVenues.find((v) => v.venueCode === selectedVenueCode) ?? licensedVenues[0],
    [licensedVenues, selectedVenueCode]
  );

  const runAgent = async (agentType: AdminAgentId) => {
    setLoading(true);
    setError(null);

    let prompt = '';
    let context = '';

    if (agentType === 'SALES') {
      prompt = salesPrompt.trim();
      context = selectedVenue
        ? `Pakiet: ${selectedVenue.title} (${selectedVenue.venueCode}), kraj: ${activeCountry.countryName} (${activeCountry.code}), format: ${VENUE_FORMAT_LABELS[selectedVenue.formatType]}, metraż: ${selectedVenue.estimatedAreaM2} m², licencja 100%: ${selectedVenue.licenseFeePln ?? 0} PLN, zaliczka 20%: ${selectedVenue.deposit20Pln ?? 0} PLN, dopłata 80%: ${selectedVenue.balance80Pln ?? 0} PLN, opłata wstępna: ${selectedVenue.entryFeePln ?? 0} PLN, opłata miesięczna: ${selectedVenue.monthlyFeePln ?? 0} PLN/mies., procent od obrotu: ${selectedVenue.turnoverPercent ?? 3}%, adaptacja/BOM: ~${selectedVenue.fitoutEstimatePln ?? 0} PLN, czas: ${selectedVenue.leadTimeWeeks ?? '6–10 tyg.'}.`
        : '';
    } else if (agentType === 'CONTRACTS') {
      const stageLabel =
        contractType === 'PRE_20'
          ? 'Umowa Partnerska Przedumowna (zaliczka 20%)'
          : 'Umowa Końcowa Licencyjna (dopłata 80% przy odbiorze)';
      prompt = `Sporządź kompletny projekt dokumentu: ${stageLabel} dla klienta ${clientName} (NIP/VAT: ${clientTaxId}, miasto: ${clientCity}, kraj: ${activeCountry.countryName} / ${activeCountry.code}).`;
      context = [
        `Operator: ${MTC_BRAND_CONFIG.brand}, ${MTC_BRAND_CONFIG.operator}, ${MTC_BRAND_CONFIG.contact}.`,
        selectedVenue
          ? `Pakiet: ${selectedVenue.title} (${selectedVenue.venueCode}), metraż ~${selectedVenue.estimatedAreaM2} m², cena licencji: ${selectedVenue.licenseFeePln ?? 0} PLN, zaliczka 20%: ${selectedVenue.deposit20Pln ?? 0} PLN, dopłata 80%: ${selectedVenue.balance80Pln ?? 0} PLN, opłata wstępna: ${selectedVenue.entryFeePln ?? 0} PLN, opłata miesięczna: ${selectedVenue.monthlyFeePln ?? 0} PLN/mies., procent od obrotu: ${selectedVenue.turnoverPercent ?? 3}%.`
          : '',
        'Zasady obowiązkowe: model zero własnych lokali MMT, 100% odpowiedzialności prawnej/koncesyjnej/podatkowej Nabywcy, blokada SKU pod prawo kraju docelowego.',
      ]
        .filter(Boolean)
        .join('\n');
    } else if (agentType === 'MARKETING') {
      prompt = marketingPrompt.trim();
      context = `Kraj: ${activeCountry.countryName} (${activeCountry.code}), status prawny: ${activeCountry.medicalStatus}, nota: ${activeCountry.legalNote}. Wybrany format: ${selectedVenue ? selectedVenue.title : 'Punkt partnerski MTC'}.`;
    } else {
      prompt = supplyPrompt.trim();
      context = stockItems
        .map(
          (i) =>
            `${i.sku} | ${i.name} | Partner: ${i.partnerCode} (${i.countryCode}) | Stan: ${i.currentQty}/${i.targetQty} ${i.unit} | Min: ${i.minThreshold} | Czas dostawy: ${i.supplierLeadDays} dni`
        )
        .join('\n');
    }

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const resp = await fetch('/api/admin-agent', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          agentType,
          prompt,
          context,
          countryCode: activeCountry.code,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        output?: string;
        error?: string;
      };
      if (!resp.ok || !data.output) {
        throw new Error(data.error || `Błąd połączenia z agentem AI (HTTP ${resp.status}).`);
      }
      setOutputs((prev) => ({ ...prev, [agentType]: data.output }));
      onNotify(`Agent ${AGENT_META.find((a) => a.id === agentType)?.label} przygotował odpowiedź.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się uruchomić agenta AI.';
      setError(msg);
      onNotify(`Błąd agenta: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: AdminAgentId, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify('Skopiowano treść do schowka.');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify('Nie udało się skopiować automatycznie.');
    }
  };

  const currentOutput = outputs[activeAgent] ?? '';

  return (
    <div className="space-y-5">
      {/* 4 Agent Selector Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {AGENT_META.map((agent) => {
          const Icon = agent.icon;
          const selected = activeAgent === agent.id;
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                setActiveAgent(agent.id);
                setError(null);
              }}
              className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? 'border-[#2EE6A6] bg-[#0B2D32] shadow-[0_0_24px_-12px_rgba(46,230,166,0.45)]'
                  : 'border-[#1C4D54] bg-[#061C20] hover:border-[#2EE6A6]/60'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    selected ? 'bg-[#2EE6A6] text-[#041A15]' : 'bg-[#0F393F] text-[#34E8B4]'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden={true} />
                </span>
                {agent.id === 'SUPPLY' && lowStockItems.length > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    {lowStockItems.length} braków
                  </span>
                )}
              </div>
              <div className="mt-3 text-sm font-bold text-[#ECF9F6]">{agent.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#8EB6B1]">{agent.shortDesc}</div>
            </button>
          );
        })}
      </div>

      {/* Supply Agent Live Inventory Board */}
      {activeAgent === 'SUPPLY' && (
        <section className="mmt-panel overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A4B51] px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
                <PackageCheck className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
                Kontrola magazynu i półek partnerów (na żywo)
              </h2>
              <p className="mt-0.5 text-xs text-[#8EB6B1]">
                Alerty uzupełnień: <strong className="text-amber-300">{lowStockItems.length}</strong>{' '}
                pozycji poniżej minimum (w tym{' '}
                <strong className="text-red-300">{criticalCount} krytycznych</strong>).
              </p>
            </div>
            <button
              type="button"
              onClick={onRestockAllLow}
              disabled={lowStockItems.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto-uzupełnij wszystkie braki</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#1A4B51] bg-[#061C20] font-semibold text-[#8EB6B1]">
                  <th className="px-4 py-3">SKU / Produkt</th>
                  <th className="px-4 py-3">Partner / Kraj</th>
                  <th className="px-4 py-3 text-right">Stan / Cel</th>
                  <th className="px-4 py-3 text-right">Minimum</th>
                  <th className="px-4 py-3">Status półki</th>
                  <th className="px-4 py-3 text-right">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#163F44]">
                {stockItems.map((item) => {
                  const isCrit = item.currentQty <= Math.round(item.minThreshold * 0.5);
                  const isLow = !isCrit && item.currentQty <= item.minThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-[#0B2A2F]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#ECF9F6]">{item.name}</div>
                        <div className="font-mono text-[10px] text-[#7BA5A0]">
                          {item.sku} · {item.category}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#C2DCD8]">
                        <span className="mr-1.5 rounded bg-[#14474E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34E8B4]">
                          {item.partnerCode}
                        </span>
                        {item.partnerName} ({item.countryCode})
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#ECF9F6]">
                        {item.currentQty} / {item.targetQty} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#8EB6B1]">
                        {item.minThreshold} {item.unit}
                      </td>
                      <td className="px-4 py-3">
                        {isCrit ? (
                          <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-0.5 font-semibold text-red-300">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            KRYTYCZNY
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            NISKI STAN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-[#34E8B4]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            PEŁNA PÓŁKA
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSimulateSale(item.id)}
                          className="mr-2 rounded border border-[#225F66] bg-[#061C20] px-2 py-1 text-[11px] text-[#C2DCD8] hover:border-amber-400 hover:text-amber-200"
                        >
                          −5 szt.
                        </button>
                        <button
                          type="button"
                          onClick={() => onRestockItem(item.id)}
                          className="rounded bg-[#175B4B] px-2.5 py-1 text-[11px] font-semibold text-[#ECF9F6] hover:bg-[#2EE6A6] hover:text-[#041A15]"
                        >
                          Uzupełnij
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* AI Prompt & Document Drafting Workspace for active agent */}
      <section className="mmt-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
            <Bot className="h-4 w-4 text-[#34E8B4]" aria-hidden="true" />
            <span>{AGENT_META.find((a) => a.id === activeAgent)?.label} — Generator AI</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#225F66] bg-[#061C20] px-2.5 py-0.5 font-mono text-[10px] text-[#34E8B4]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            /api/admin-agent · {activeCountry.code}
          </span>
        </div>

        {/* Venue Package selector for Sales / Contracts / Marketing */}
        {activeAgent !== 'SUPPLY' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#8EB6B1]">
                Pakiet lokalu
              </label>
              <select
                value={selectedVenueCode}
                onChange={(e) => setSelectedVenueCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              >
                {licensedVenues.map((v) => (
                  <option key={v.id} value={v.venueCode}>
                    {v.venueCode} — {VENUE_FORMAT_LABELS[v.formatType]} ({v.countryCode})
                  </option>
                ))}
              </select>
            </div>

            {activeAgent === 'CONTRACTS' && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8EB6B1]">
                    Rodzaj dokumentu
                  </label>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value as 'PRE_20' | 'FINAL_80')}
                    className="mt-1 w-full rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    <option value="PRE_20">Przedumowa (zaliczka 20%)</option>
                    <option value="FINAL_80">Umowa Końcowa (dopłata 80%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8EB6B1]">
                    Nazwa firmy nabywcy
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8EB6B1]">
                    NIP / VAT & Miasto
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="text"
                      value={clientTaxId}
                      onChange={(e) => setClientTaxId(e.target.value)}
                      className="w-1/2 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={clientCity}
                      onChange={(e) => setClientCity(e.target.value)}
                      className="w-1/2 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeAgent !== 'CONTRACTS' && (
          <div>
            <label className="block text-[11px] font-semibold text-[#8EB6B1]">
              Instrukcja dla agenta
            </label>
            <textarea
              rows={3}
              value={
                activeAgent === 'SALES'
                  ? salesPrompt
                  : activeAgent === 'MARKETING'
                    ? marketingPrompt
                    : supplyPrompt
              }
              onChange={(e) => {
                const v = e.target.value;
                if (activeAgent === 'SALES') setSalesPrompt(v);
                else if (activeAgent === 'MARKETING') setMarketingPrompt(v);
                else setSupplyPrompt(v);
              }}
              className="mt-1 w-full rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => runAgent(activeAgent)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {loading
                ? 'Generowanie...'
                : activeAgent === 'CONTRACTS'
                  ? `Wygeneruj ${contractType === 'PRE_20' ? 'przedumowę (20%)' : 'umowę końcową (80%)'}`
                  : activeAgent === 'SUPPLY'
                    ? 'Wygeneruj plan dostaw i PO (AI)'
                    : 'Uruchom agenta AI'}
            </span>
          </button>

          {error && <span className="text-xs font-medium text-red-300">{error}</span>}
        </div>

        {currentOutput && (
          <div className="rounded-xl border border-[#1E565D] bg-[#05181C] p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#164147] pb-2">
              <span className="font-mono text-[11px] font-semibold text-[#34E8B4]">
                Wygenerowany dokument / raport ({activeAgent})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(activeAgent, currentOutput)}
                  className="inline-flex items-center gap-1 rounded border border-[#225F66] bg-[#082429] px-2.5 py-1 text-[11px] text-[#ECF9F6] hover:border-[#2EE6A6]"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>{copiedId === activeAgent ? 'Skopiowano' : 'Kopiuj'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadMarkdown(
                      `mmt-${activeAgent.toLowerCase()}-${selectedVenueCode.toLowerCase()}-${activeCountry.code.toLowerCase()}.md`,
                      currentOutput
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-[#175B4B] px-2.5 py-1 text-[11px] font-semibold text-[#ECF9F6] hover:bg-[#2EE6A6] hover:text-[#041A15]"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>Pobierz .md</span>
                </button>
              </div>
            </div>
            <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#D7ECE9]">
              {currentOutput}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
};
