import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  CLINICAL_PRESETS,
  CLINICAL_QUICK_TOKENS,
  evaluateDrugInteraction,
} from '../data/mmtData';
import type { ClinicalCheckRecord, CountryCannabisProfile } from '../types/mmt';

interface AiClinicalViewProps {
  title?: string;
  activeCountry: CountryCannabisProfile;
  medicationsInput: string;
  onMedicationsChange: (val: string) => void;
  history: ClinicalCheckRecord[];
  onSaveCheck: (record: ClinicalCheckRecord) => void;
  onNotify: (message: string) => void;
}

export const AiClinicalView: React.FC<AiClinicalViewProps> = ({
  title,
  activeCountry,
  medicationsInput,
  onMedicationsChange,
  history,
  onSaveCheck,
  onNotify,
}) => {
  const [consentConfirmed, setConsentConfirmed] = useState<boolean>(true);

  const result = useMemo(
    () => evaluateDrugInteraction(medicationsInput),
    [medicationsInput]
  );

  const handleToggleToken = (token: string) => {
    const parts = medicationsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const existsIndex = parts.findIndex((p) => p.toLowerCase() === token.toLowerCase());
    if (existsIndex >= 0) {
      parts.splice(existsIndex, 1);
    } else {
      parts.push(token);
    }
    onMedicationsChange(parts.join(', '));
  };

  const isTokenActive = (token: string) =>
    medicationsInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .includes(token.toLowerCase());

  const handleSaveRecord = () => {
    const trimmed = medicationsInput.trim();
    if (!trimmed) {
      onNotify('Wpisz co najmniej jeden lek lub substancję przed zapisaniem weryfikacji.');
      return;
    }
    const id = `CHK-${Date.now().toString().slice(-5)}`;
    onSaveCheck({
      id,
      medications: trimmed,
      riskLevel: result.riskLevel,
      findingsCount: result.matchedCategories.length,
      countryCode: activeCountry.code,
      checkedAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      consentConfirmed,
    });
    onNotify(`Zapisano weryfikację interakcji ${id} (poziom: ${result.riskLevel}).`);
  };

  const riskConfig = {
    WYSOKIE: {
      container: 'border-[#E8B8B8] bg-[#FEF6F6]',
      text: 'text-red-800',
      label: 'WYSOKIE RYZYKO INTERAKCJI',
      description: 'Wymagana pilna konsultacja lekarska i weryfikacja parametrów klinicznych.',
      Icon: ShieldAlert,
    },
    ŚREDNIE: {
      container: 'border-[#EBD6A7] bg-[#FFFCF3]',
      text: 'text-amber-800',
      label: 'ŚREDNIE RYZYKO INTERAKCJI',
      description: 'Zalecana ostrożność, monitorowanie pacjenta i dostosowanie dawkowania.',
      Icon: AlertTriangle,
    },
    NISKIE: {
      container: 'border-[#C4DFCE] bg-[#F3FAF6]',
      text: 'text-emerald-800',
      label: 'NISKIE RYZYKO (BRAK ALERTÓW W BAZIE)',
      description: 'Nie wykryto krytycznych alertów w bazie testowej MMT.',
      Icon: ShieldCheck,
    },
  }[result.riskLevel];

  const RiskIcon = riskConfig.Icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
          {title || 'AI kliniczne — weryfikacja przeciwwskazań i interakcji lekowych'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
          Integracja z poradniami i kartą pacjenta (wyłącznie za zgodą pacjenta). Narzędzie pełni
          funkcję wsparcia informacyjno-edukacyjnego — ostateczną decyzję terapeutyczną podejmuje
          lekarz lub farmaceuta.
        </p>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Input & Presets */}
        <section className="rounded-lg border border-[#DCE3DF] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="medications-input" className="text-sm font-semibold text-[#0F1B15]">
              Przyjmowane leki i substancje czynne
            </label>
            <button
              type="button"
              onClick={() => onMedicationsChange('')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64756C] hover:text-[#0F1B15]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wyczyść</span>
            </button>
          </div>

          <input
            id="medications-input"
            type="text"
            value={medicationsInput}
            onChange={(e) => onMedicationsChange(e.target.value)}
            placeholder="Wpisz przyjmowane leki oddzielone przecinkiem (np. warfarin, sertralina, ssri, cyp3a4)..."
            className="mt-2 w-full rounded-lg border border-[#C4D0CA] bg-white px-3.5 py-2.5 text-sm text-[#0F1B15] placeholder:text-[#64756C] focus:border-[#0F5A38] focus:outline-none"
          />

          {/* Quick-Add Substance Buttons */}
          <div className="mt-4">
            <div className="text-xs font-medium text-[#43544B]">
              Dodaj lub usuń substancję testową
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CLINICAL_QUICK_TOKENS.map((token) => {
                const active = isTokenActive(token);
                return (
                  <button
                    key={token}
                    type="button"
                    onClick={() => handleToggleToken(token)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                        : 'border-[#DCE3DF] bg-[#F5F7F6] text-[#25352D] hover:border-[#9EB2A7]'
                    }`}
                  >
                    {active ? `− ${token}` : `+ ${token}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scenario Presets */}
          <div className="mt-5 border-t border-[#E7ECE9] pt-4">
            <div className="text-xs font-medium text-[#43544B]">Zestawy przykładowe</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {CLINICAL_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onMedicationsChange(preset.value)}
                  className="rounded-md border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F1B15] transition-colors hover:border-[#0F5A38] hover:text-[#0F5A38] whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Consent & Log Action */}
          <div className="mt-5 flex flex-col gap-3 border-t border-[#E7ECE9] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-start gap-2 text-xs text-[#25352D]">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#C4D0CA] accent-[#0F5A38]"
              />
              <span>Zgoda pacjenta na wgląd do karty lekowej</span>
            </label>

            <button
              type="button"
              onClick={handleSaveRecord}
              disabled={!consentConfirmed}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5A38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B] disabled:cursor-not-allowed disabled:bg-[#9EB2A7] whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Zapisz weryfikację</span>
            </button>
          </div>
        </section>

        {/* Live Evaluation Result */}
        <section
          className={`rounded-lg border p-6 lg:col-span-5 ${riskConfig.container}`}
          aria-live="polite"
        >
          <div className="text-xs text-[#43544B]">
            Poziom alertu · {activeCountry.countryName} ({activeCountry.code})
          </div>
          <div className={`mt-2 flex items-center gap-2.5 ${riskConfig.text}`}>
            <RiskIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight">
              {result.riskLevel}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#25352D]">
            {riskConfig.description}
          </p>

          {result.matchedCategories.length > 0 && (
            <div className="mt-4 border-t border-black/10 pt-3 text-xs text-[#43544B]">
              <span className="font-semibold text-[#0F1B15]">Wykryte obszary: </span>
              {result.matchedCategories.join(' · ')}
            </div>
          )}

          <div className="mt-4 border-t border-black/10 pt-4">
            <h2 className="text-xs font-semibold text-[#0F1B15]">Wyniki analizy</h2>
            <ul className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-[#0F1B15]">
              {result.findings.map((finding, idx) => (
                <li key={finding} className="flex gap-2.5">
                  <span className="font-mono text-xs leading-6 text-[#64756C] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{finding}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-5 border-t border-black/10 pt-3 text-[11px] leading-relaxed text-[#43544B]">
            Uwaga prawna: moduł informacyjno-edukacyjny. Nie stanowi diagnozy medycznej ani nie
            zastępuje decyzji lekarza lub farmaceuty.
          </p>
        </section>
      </div>

      {/* Reference Rules Table */}
      <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
        <div className="border-b border-[#DCE3DF] px-6 py-4">
          <h2 className="text-base font-semibold text-[#0F1B15]">
            Zakres reguł w bazie weryfikacyjnej MMT
          </h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-[#E7ECE9] md:grid-cols-3 md:divide-x md:divide-y-0 text-xs">
          <div className="p-5">
            <div className="font-semibold text-red-800">Leki przeciwzakrzepowe</div>
            <div className="mt-1 font-mono text-[#64756C]">warfarin · acenokumarol · antykoagulant</div>
            <p className="mt-2 leading-relaxed text-[#43544B]">
              Ryzyko modulacji działania przeciwzakrzepowego; wymagana konsultacja lekarska i
              kontrola wskaźnika INR.
            </p>
          </div>
          <div className="p-5">
            <div className="font-semibold text-amber-800">Leki działające na OUN / SSRI</div>
            <div className="mt-1 font-mono text-[#64756C]">ssri · sertralina · fluoksetyna · sedacja</div>
            <p className="mt-2 leading-relaxed text-[#43544B]">
              Możliwe nasilenie działania uspokajającego oraz senności przy jednoczesnym stosowaniu
              z kannabinoidami.
            </p>
          </div>
          <div className="p-5">
            <div className="font-semibold text-[#0F1B15]">Szlak metaboliczny CYP3A4</div>
            <div className="mt-1 font-mono text-[#64756C]">cyp3a4 · klarytromycyna · ketokonazol</div>
            <p className="mt-2 leading-relaxed text-[#43544B]">
              Potencjalna zmiana tempa metabolizmu wątrobowego kannabinoidów przez inhibitory lub
              induktory CYP3A4.
            </p>
          </div>
        </div>
      </section>

      {/* Saved Verification History */}
      <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE3DF] px-6 py-4">
          <h2 className="text-base font-semibold text-[#0F1B15]">
            Historia zapisanych weryfikacji
          </h2>
          <span className="font-mono text-xs text-[#64756C] tabular-nums">
            {history.length} wpisów
          </span>
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#64756C]">
            Brak zapisanych analiz w tej sesji. Kliknij „Zapisz weryfikację”, aby odnotować wynik w
            rejestrze konsultacyjnym.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] text-xs font-semibold text-[#43544B]">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Wprowadzone leki</th>
                  <th className="px-5 py-3">Poziom alertu</th>
                  <th className="px-5 py-3 text-right">Obszary</th>
                  <th className="px-5 py-3 text-right">Kraj</th>
                  <th className="px-5 py-3 text-right">Godzina</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECE9]">
                {history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FAFBFB]">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0F5A38] tabular-nums">
                      {rec.id}
                    </td>
                    <td className="px-5 py-3 text-[#0F1B15]">{rec.medications}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`font-semibold ${
                          rec.riskLevel === 'WYSOKIE'
                            ? 'text-red-800'
                            : rec.riskLevel === 'ŚREDNIE'
                              ? 'text-amber-800'
                              : 'text-emerald-800'
                        }`}
                      >
                        {rec.riskLevel}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#43544B]">
                      {rec.findingsCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#43544B]">
                      {rec.countryCode}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-[#64756C]">
                      {rec.checkedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
