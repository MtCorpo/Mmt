import React, { useState } from 'react';
import { Check, Copy, Gavel, ShieldOff } from 'lucide-react';
import { SANCTION_STEPS, SANCTION_VIOLATION_PRESETS } from '../data/mmtData';
import type { CountryCannabisProfile, SanctionCase } from '../types/mmt';

interface SanctionsViewProps {
  title?: string;
  activeCountry: CountryCannabisProfile;
  sanctions: SanctionCase[];
  onTriggerSanction: (entityName: string, violationReason: string) => void;
  onNotify: (message: string) => void;
}

export const SanctionsView: React.FC<SanctionsViewProps> = ({
  title,
  activeCountry,
  sanctions,
  onTriggerSanction,
  onNotify,
}) => {
  const [targetEntity, setTargetEntity] = useState<string>('Partner Kurierski #14');
  const [violationReason, setViolationReason] = useState<string>(SANCTION_VIOLATION_PRESETS[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEntity.trim() || !violationReason.trim()) {
      setValidationError('Wskaż nazwę podmiotu oraz powód naruszenia.');
      return;
    }
    setValidationError('');
    onTriggerSanction(targetEntity.trim(), violationReason.trim());
  };

  const handleCopyProtocol = async (s: SanctionCase) => {
    const text = [
      `PROTOKÓŁ SANKCYJNY MMT [${s.id}]`,
      `Podmiot: ${s.entityName}`,
      `Jurysdykcja: ${s.jurisdictionCode}`,
      `Data uruchomienia: ${s.triggeredAt}`,
      `Status: ${s.status} (Zablokowano i rozwiązano umowy)`,
      `Przyczyna: ${s.violationReason}`,
      '',
      'Wykonane kroki procedury:',
      ...s.stepsCompleted,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(s.id);
      onNotify(`Skopiowano protokół sankcyjny ${s.id} do schowka.`);
      setTimeout(() => setCopiedId((prev) => (prev === s.id ? null : prev)), 2000);
    } catch {
      onNotify(`Protokół ${s.id} jest gotowy do odczytu w rejestrze.`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">
          {title || 'System sankcji, automatycznej blokady i odpowiedzialności'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
          Standaryzowana 5-stopniowa procedura egzekucyjna uruchamiana w przypadku naruszenia
          licencji, zasad transportu medycznego lub wykorzystania pojazdu niezgodnie z prawem
          lokalnym.
        </p>
      </div>

      {/* 5-Step Protocol Blueprint */}
      <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white">
        <div className="border-b border-[#DCE3DF] px-6 py-3.5 text-xs font-semibold text-[#43544B]">
          Sekwencja automatycznej egzekucji (5 kroków)
        </div>
        <ol className="grid grid-cols-1 divide-y divide-[#E7ECE9] md:grid-cols-5 md:divide-x md:divide-y-0">
          {SANCTION_STEPS.map((step, idx) => (
            <li key={step} className="p-4">
              <div className="font-mono text-xs font-semibold text-red-800 tabular-nums">
                {String(idx + 1).padStart(2, '0')}.
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#25352D]">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Trigger Form */}
      <section className="rounded-lg border border-[#DCE3DF] bg-white p-6">
        <h2 className="text-base font-semibold text-[#0F1B15]">Uruchom procedurę sankcyjną</h2>
        <p className="mt-1 text-xs text-[#64756C]">
          Aktywna jurysdykcja postępowania: {activeCountry.countryName} ({activeCountry.code})
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label htmlFor="sanction-entity" className="block text-xs font-medium text-[#25352D]">
                Podmiot / użytkownik
              </label>
              <input
                id="sanction-entity"
                type="text"
                value={targetEntity}
                onChange={(e) => setTargetEntity(e.target.value)}
                placeholder="np. Partner Kurierski #14"
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3.5 py-2.5 text-sm text-[#0F1B15] placeholder:text-[#64756C] focus:border-red-700 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-8">
              <label htmlFor="sanction-reason" className="block text-xs font-medium text-[#25352D]">
                Powód naruszenia
              </label>
              <input
                id="sanction-reason"
                type="text"
                value={violationReason}
                onChange={(e) => setViolationReason(e.target.value)}
                placeholder="Opisz stwierdzone naruszenie regulaminu lub licencji..."
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3.5 py-2.5 text-sm text-[#0F1B15] placeholder:text-[#64756C] focus:border-red-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SANCTION_VIOLATION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setViolationReason(preset)}
                className="rounded-md border border-[#DCE3DF] bg-[#F5F7F6] px-2.5 py-1 text-xs text-[#43544B] transition-colors hover:border-[#9EB2A7] hover:text-[#0F1B15]"
              >
                {preset}
              </button>
            ))}
          </div>

          {validationError && (
            <p className="text-xs font-medium text-red-700" role="alert">
              {validationError}
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B91C1C] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#991B1B]"
            >
              <Gavel className="h-4 w-4" aria-hidden="true" />
              <span>Uruchom procedurę sankcyjną (5 kroków)</span>
            </button>
          </div>
        </form>
      </section>

      {/* Executed Sanction Cases */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F1B15]">
            Rejestr wykonanych blokad i wypowiedzeń
          </h2>
          <span className="font-mono text-xs text-[#64756C] tabular-nums">
            {sanctions.length} spraw
          </span>
        </div>

        {sanctions.length === 0 ? (
          <div className="rounded-lg border border-[#DCE3DF] bg-white px-6 py-12 text-center">
            <ShieldOff className="mx-auto h-7 w-7 text-[#9EB2A7]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#0F1B15]">
              Brak uruchomionych procedur sankcyjnych w bieżącej sesji.
            </p>
            <p className="mt-1 text-xs text-[#64756C]">
              Po uruchomieniu procedury wszystkie 5 kroków egzekucyjnych zostanie natychmiast
              zarejestrowanych z sygnaturą sprawy.
            </p>
            <button
              type="button"
              onClick={() =>
                onTriggerSanction('Partner Kurierski #14', SANCTION_VIOLATION_PRESETS[0])
              }
              className="mt-4 rounded-lg border border-[#C4D0CA] bg-white px-4 py-2 text-xs font-medium text-[#0F1B15] transition-colors hover:bg-[#F5F7F6]"
            >
              Symuluj sprawę testową
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sanctions.map((s) => (
              <article
                key={s.id}
                className="overflow-hidden rounded-lg border border-[#E5B4B4] bg-white"
              >
                <div className="flex flex-col gap-3 border-b border-[#F1D4D4] bg-[#FEF4F4] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-red-900">
                      <span className="font-mono font-semibold tabular-nums">{s.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{s.triggeredAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>ISO {s.jurisdictionCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold">
                        BLOCKED_AND_TERMINATED (Zablokowano i rozwiązano)
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F1B15]">{s.entityName}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyProtocol(s)}
                    className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#E5B4B4] bg-white px-3 py-1.5 text-xs font-medium text-red-900 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0 sm:self-auto"
                  >
                    {copiedId === s.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Skopiowano</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Kopiuj protokół</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="px-6 py-4">
                  <p className="text-sm text-[#25352D]">
                    <span className="font-semibold text-[#0F1B15]">Przyczyna: </span>
                    {s.violationReason}
                  </p>
                  <ol className="mt-3 space-y-1.5 border-t border-[#F1D4D4] pt-3 text-xs leading-relaxed text-[#25352D]">
                    {s.stepsCompleted.map((step) => (
                      <li key={step} className="font-medium">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
