import React, { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Compass,
  CreditCard,
  FileKey2,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  calculateCourierQuote,
  calculateSeniorDiscountedPrice,
  generateContractHash,
  MMT_V3_CONFIG,
  PRICING_TABLE,
  SERVICE_CATEGORY_LABELS,
  type ServiceCategory,
} from '../data/mmtV3Engine';

interface MmtV3OperationsPanelProps {
  countryCode: string;
  onNotify: (msg: string) => void;
}

interface OwnerPaymentLogEntry {
  transactionId: string;
  amountPLN: number;
  targetAccount: 'DOMESTIC_PLN' | 'REVOLT_IBAN';
  purpose: string;
  approved: boolean;
  reason?: string;
  checkedAt: string;
}

interface SealedContractRecord {
  contractId: string;
  operatorName: string;
  counterpartyName: string;
  licenseCategory: string;
  jurisdictionCode: string;
  concessionsResponsibility: string;
  noBookAnnexes: boolean;
  issuedAtISO: string;
  sha256Hash: string;
}

interface ScoutResult {
  countryCode: string;
  city: string;
  areaM2: number;
  bufferSchoolsM: number;
  zoningStatus: string;
  estimatedFitoutPln: number;
  estimatedCustomsSavedPercent: number;
  brandingSeal: string;
  checklist: string[];
}

export const MmtV3OperationsPanel: React.FC<MmtV3OperationsPanelProps> = ({
  countryCode,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'GUARD' | 'D1' | 'D2' | 'D3'>('GUARD');

  // Payment guard & settlement accounts
  const [km, setKm] = useState(8);
  const [highRisk, setHighRisk] = useState(false);
  const [targetAccount, setTargetAccount] = useState<'DOMESTIC_PLN' | 'REVOLT_IBAN'>('DOMESTIC_PLN');
  const [purpose, setPurpose] = useState<'SUPPLY_OFFER_ANALYSIS' | 'LICENSE_ADVANCE' | 'PARTNER_SETTLEMENT'>('SUPPLY_OFFER_ANALYSIS');
  const [verifyCode, setVerifyCode] = useState('');
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [payStatus, setPayStatus] = useState('Oczekuje na ręczną weryfikację właściciela');
  const [payLogs, setPayLogs] = useState<OwnerPaymentLogEntry[]>([]);

  // D1 Senior 60+ discount calculator
  const [seniorCat, setSeniorCat] = useState<'TELECONSULTATION' | 'HOME_DOCTOR' | 'NURSING_PROCEDURE'>('TELECONSULTATION');
  const [seniorAge, setSeniorAge] = useState(64);
  const [seniorRate, setSeniorRate] = useState<0 | 0.15 | 0.3 | 0.5>(0.3);

  // D2 Digital contracts SHA-256
  const [counterpartyName, setCounterpartyName] = useState('');
  const [licenseCategory, setLicenseCategory] = useState('Pakiety licencyjne i lokale');
  const [contractJurisdiction, setContractJurisdiction] = useState(countryCode);
  const [localHash, setLocalHash] = useState('');
  const [contracts, setContracts] = useState<SealedContractRecord[]>([]);

  // D3 Developer / Construction & Radiolocation
  const [scoutCity, setScoutCity] = useState('Warszawa');
  const [scoutArea, setScoutArea] = useState(65);
  const [scoutBuffer, setScoutBuffer] = useState(250);
  const [preferLocal, setPreferLocal] = useState(true);
  const [scoutResult, setScoutResult] = useState<ScoutResult | null>(null);

  const quote = calculateCourierQuote(km, highRisk);
  const seniorQuote = calculateSeniorDiscountedPrice(seniorCat, seniorAge, seniorRate);

  const loadRegistries = useCallback(async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('/api/payments/manual-log'),
        fetch('/api/contracts/sha256'),
      ]);
      if (pRes.ok) {
        const d = (await pRes.json()) as { logs?: OwnerPaymentLogEntry[] };
        setPayLogs(d.logs ?? []);
      }
      if (cRes.ok) {
        const d = (await cRes.json()) as { contracts?: SealedContractRecord[] };
        setContracts(d.contracts ?? []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    void loadRegistries();
  }, [loadRegistries]);

  useEffect(() => {
    setContractJurisdiction(countryCode);
  }, [countryCode]);

  const handleRequestOtp = async () => {
    const res = await fetch('/api/payments/request-otp', { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.ownerOtpPreview) {
      setOtpPreview(data.ownerOtpPreview);
      onNotify(`Wygenerowano jednorazowy kod OTP właściciela (ważny ${data.expiresInMinutes} min).`);
    }
  };

  const handleConfirmPayment = async () => {
    const res = await fetch('/api/payments/authorize-manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transactionId: `TX-${Date.now()}`,
        amountPLN: quote.total,
        targetAccount,
        purpose,
        personalVerificationCode: verifyCode,
      }),
    });
    const data = (await res.json()) as OwnerPaymentLogEntry;
    if (res.ok && data.approved) {
      setPayStatus(`Zatwierdzono ręcznie: ${data.transactionId} (${data.amountPLN} zł → ${data.targetAccount})`);
      setVerifyCode('');
      setOtpPreview(null);
      onNotify(`Zatwierdzono płatność ręczną ${data.transactionId}.`);
    } else {
      setPayStatus(`Zablokowano: ${data.reason || 'AUTO_PAYMENT_BLOCKED_MISSING_OR_INVALID_PERSONAL_VERIFICATION'}`);
      onNotify('Auto-płatność zablokowana: brak lub błędny kod weryfikacji osobistej właściciela.');
    }
    void loadRegistries();
  };

  const handleSealContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterpartyName.trim()) return;
    const clientPreviewHash = await generateContractHash({
      contractId: `MMT-PREVIEW-${Date.now()}`,
      operatorName: 'Daniel Leśniak',
      counterpartyName: counterpartyName.trim(),
      licenseCategory,
      jurisdictionCode: contractJurisdiction,
      concessionsResponsibility: 'COUNTERPARTY_100_PERCENT',
      noBookAnnexes: true,
      issuedAtISO: new Date().toISOString(),
    });
    setLocalHash(clientPreviewHash);

    const res = await fetch('/api/contracts/sha256', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        counterpartyName: counterpartyName.trim(),
        licenseCategory,
        jurisdictionCode: contractJurisdiction,
      }),
    });
    const data = await res.json();
    if (res.ok && data.contract) {
      setContracts(data.contracts ?? []);
      setCounterpartyName('');
      onNotify(`Zapieczętowano umowę cyfrową SHA-256: ${data.contract.contractId}.`);
    }
  };

  const handleRunScout = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/d3/construction-scout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        countryCode,
        city: scoutCity,
        areaM2: scoutArea,
        bufferSchoolsM: scoutBuffer,
        preferLocalFactories: preferLocal,
      }),
    });
    if (res.ok) {
      setScoutResult((await res.json()) as ScoutResult);
      onNotify('Wygenerowano analizę radiolokacji D3 i kosztorys lokalnej produkcji.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Operator Banner */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#2EE6A6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#031915]">
                v{MMT_V3_CONFIG.version}
              </span>
              <span className="text-xs font-semibold text-[#2EE6A6]">
                {MMT_V3_CONFIG.operator.brand}
              </span>
            </div>
            <h2 className="font-display mt-1 text-base font-bold text-[#ECF9F6]">
              Operator: {MMT_V3_CONFIG.operator.fullName} · {MMT_V3_CONFIG.operator.contactEmail}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#8EB6B1]">
              Auto-płatności: <strong className="text-amber-300">WYŁĄCZONE</strong> (wymagany
              ręczny OTP/PIN) · Sejf ENV: <span className="font-mono">{MMT_V3_CONFIG.operator.peselVaultRef}</span> ·{' '}
              Karta: <span className="font-mono">{MMT_V3_CONFIG.paymentGuard.cardReference.maskedPan}</span> (CVV nie przechowywane)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'GUARD', label: 'Konta & Blokada Płatności' },
                { id: 'D1', label: 'D1 · Cennik & Zniżki 60+' },
                { id: 'D2', label: 'D2 · Umowy SHA-256' },
                { id: 'D3', label: 'D3 · Radiolokacja & Fabryki' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  subTab === t.id
                    ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                    : 'border-[#1B4B51] bg-[#061B1F] text-[#B8DDD7]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* TAB: SETTLEMENT ACCOUNTS & MANUAL PAYMENT GUARD */}
      {subTab === 'GUARD' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="mmt-panel space-y-4 rounded-xl p-5 xl:col-span-6">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <CreditCard className="h-4 w-4 text-[#2EE6A6]" />
              <span>Rachunki rozliczeniowe operatora</span>
            </h3>
            <div className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3.5 text-xs">
              <div className="font-semibold text-[#2EE6A6]">Konto krajowe PLN (UniCredit)</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                {MMT_V3_CONFIG.settlementAccounts.domesticPLN.accountNumber}
              </div>
              <div className="mt-0.5 text-[11px] text-[#8EB6B1]">
                {MMT_V3_CONFIG.settlementAccounts.domesticPLN.recipient} ·{' '}
                {MMT_V3_CONFIG.settlementAccounts.domesticPLN.bank}
              </div>
            </div>
            <div className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3.5 text-xs">
              <div className="font-semibold text-[#2EE6A6]">Konto międzynarodowe Revolut IBAN</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                {MMT_V3_CONFIG.settlementAccounts.ibanRevolut.iban}
              </div>
              <div className="mt-0.5 text-[11px] text-[#8EB6B1]">
                BIC/SWIFT: <span className="font-mono text-[#ECF9F6]">{MMT_V3_CONFIG.settlementAccounts.ibanRevolut.bicSwift}</span> · Korespondent:{' '}
                <span className="font-mono text-[#ECF9F6]">{MMT_V3_CONFIG.settlementAccounts.ibanRevolut.correspondentBic}</span>
              </div>
              <div className="mt-0.5 text-[10.5px] text-[#6F9A95]">
                {MMT_V3_CONFIG.settlementAccounts.ibanRevolut.bank}
              </div>
            </div>
          </div>

          <div className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <Lock className="h-4 w-4 text-[#2EE6A6]" />
              <span>Weryfikacja ręczna płatności (blokada auto-płatności)</span>
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="text-[#A4C7C2]">
                Dystans (km)
                <input
                  type="number"
                  min={0}
                  value={km}
                  onChange={(e) => setKm(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-[#ECF9F6]"
                />
              </label>
              <label className="text-[#A4C7C2]">
                Rachunek docelowy
                <select
                  value={targetAccount}
                  onChange={(e) => setTargetAccount(e.target.value as 'DOMESTIC_PLN' | 'REVOLT_IBAN')}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-[#ECF9F6]"
                >
                  <option value="DOMESTIC_PLN">UniCredit PLN</option>
                  <option value="REVOLT_IBAN">Revolut IBAN</option>
                </select>
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#B8DDD7]">
              <input
                type="checkbox"
                checked={highRisk}
                onChange={(e) => setHighRisk(e.target.checked)}
                className="accent-[#2EE6A6]"
              />
              <span>Kurier medyczny / uprzywilejowany (49 zł + 3,00 zł/km)</span>
            </label>
            <div className="rounded-lg bg-[#041417] p-3 font-mono text-xs text-[#ECF9F6]">
              Wycena: <strong className="text-[#2EE6A6]">{quote.total} zł</strong> · MMT:{' '}
              {quote.platformFee} zł · Kurier: {quote.courierShare} zł · Rezerwa:{' '}
              {quote.reserveFund} zł
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as typeof purpose)}
                className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
              >
                <option value="SUPPLY_OFFER_ANALYSIS">Analiza oferty zaopatrzeniowej</option>
                <option value="LICENSE_ADVANCE">Zaliczka licencyjna 20%</option>
                <option value="PARTNER_SETTLEMENT">Rozliczenie partnerskie</option>
              </select>
              <button
                type="button"
                onClick={handleRequestOtp}
                className="rounded-lg border border-[#2EE6A6]/60 bg-[#0B3530] px-3 py-2 text-xs font-semibold text-[#2EE6A6]"
              >
                Wygeneruj OTP właściciela
              </button>
            </div>

            {otpPreview && (
              <div className="rounded-lg border border-amber-400/45 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Jednorazowy kod OTP (tylko serwerowy podgląd testowy):{' '}
                <strong className="font-mono">{otpPreview}</strong>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="password"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Kod OTP lub MMT_OWNER_PAYMENT_PIN"
                className="flex-1 rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
              />
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915]"
              >
                Potwierdź ręcznie
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#B8DDD7]">
              {payStatus.startsWith('Zatwierdzono') ? (
                <ShieldCheck className="h-3.5 w-3.5 text-[#2EE6A6]" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>{payStatus}</span>
            </div>

            {payLogs.length > 0 && (
              <div className="max-h-28 space-y-1 overflow-y-auto border-t border-[#1B4B51] pt-2 font-mono text-[10px] text-[#8EB6B1]">
                {payLogs.slice(0, 5).map((l) => (
                  <div key={`${l.transactionId}-${l.checkedAt}`} className="flex justify-between">
                    <span>
                      {l.transactionId} · {l.amountPLN} zł
                    </span>
                    <span className={l.approved ? 'text-[#2EE6A6]' : 'text-rose-300'}>
                      {l.approved ? 'APPROVED' : 'BLOCKED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: D1 PRICING TABLE & SENIOR 60+ CALCULATOR */}
      {subTab === 'D1' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <section className="mmt-panel overflow-hidden rounded-xl p-5 xl:col-span-7">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <Calculator className="h-4 w-4 text-[#2EE6A6]" />
              <span>D1 · Tabela podziału stawek i abonamentów 60+</span>
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1B4B51] text-[#7DA8A3]">
                    <th className="py-2 pr-3">Usługa / Pakiet</th>
                    <th className="py-2 px-2 text-right">Baza</th>
                    <th className="py-2 px-2 text-right">MMT</th>
                    <th className="py-2 px-2 text-right">Wykonawca</th>
                    <th className="py-2 pl-2 text-right">Rezerwa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#153B40] font-mono text-[11px]">
                  {(Object.keys(PRICING_TABLE) as ServiceCategory[]).map((key) => {
                    const row = PRICING_TABLE[key];
                    return (
                      <tr key={key}>
                        <td className="py-2 pr-3 font-sans text-[#ECF9F6]">
                          {SERVICE_CATEGORY_LABELS[key]}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-[#2EE6A6]">
                          {row.base} zł
                        </td>
                        <td className="py-2 px-2 text-right">{Math.round(row.platformPct * 100)}%</td>
                        <td className="py-2 px-2 text-right">{Math.round(row.providerPct * 100)}%</td>
                        <td className="py-2 pl-2 text-right text-amber-300">
                          {Math.round(row.reservePct * 100)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5">
            <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
              Kalkulator zniżki 60+ (blokada nadużyć &lt;60 lat)
            </h3>
            <select
              value={seniorCat}
              onChange={(e) => setSeniorCat(e.target.value as typeof seniorCat)}
              className="w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            >
              <option value="TELECONSULTATION">Teleporada (120 zł)</option>
              <option value="HOME_DOCTOR">Wizyta domowa (220 zł)</option>
              <option value="NURSING_PROCEDURE">Zabieg pielęgniarski (70 zł)</option>
            </select>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="text-[#A4C7C2]">
                Wiek pacjenta
                <input
                  type="number"
                  min={18}
                  max={110}
                  value={seniorAge}
                  onChange={(e) => setSeniorAge(Number(e.target.value) || 18)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-[#ECF9F6]"
                />
              </label>
              <label className="text-[#A4C7C2]">
                Próg zniżki
                <select
                  value={seniorRate}
                  onChange={(e) => setSeniorRate(Number(e.target.value) as 0 | 0.15 | 0.3 | 0.5)}
                  className="mt-1 w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-[#ECF9F6]"
                >
                  <option value={0}>0%</option>
                  <option value={0.15}>15%</option>
                  <option value={0.3}>30%</option>
                  <option value={0.5}>50%</option>
                </select>
              </label>
            </div>
            <div className="rounded-lg border border-[#1B4B51] bg-[#041417] p-3.5 font-mono text-xs space-y-1">
              <div className="flex justify-between">
                <span>Cena bazowa:</span>
                <span>{seniorQuote.base} zł</span>
              </div>
              <div className="flex justify-between">
                <span>Efektywna zniżka:</span>
                <span className={seniorAge >= 60 ? 'text-[#2EE6A6]' : 'text-amber-300'}>
                  {Math.round(seniorQuote.effectiveDiscount * 100)}%
                  {seniorAge < 60 ? ' (blokada <60 lat)' : ''}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#1B4B51] pt-1 font-bold text-[#2EE6A6]">
                <span>Do zapłaty:</span>
                <span>{seniorQuote.finalPrice} zł</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#8EB6B1]">
                <span>Dopłata z rezerwy 60+:</span>
                <span>{seniorQuote.subsidyCovered} zł</span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB: D2 DIGITAL CONTRACTS SHA-256 */}
      {subTab === 'D2' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form onSubmit={handleSealContract} className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <FileKey2 className="h-4 w-4 text-[#2EE6A6]" />
              <span>D2 · Umowy cyfrowe SHA-256 (anti-fraud)</span>
            </h3>
            <p className="text-[11px] text-[#8EB6B1]">
              Koncesje i pozwolenia w 100% po stronie kontrahenta (noBookAnnexes: true). Operator:{' '}
              <strong>Daniel Leśniak</strong>.
            </p>
            <input
              type="text"
              required
              value={counterpartyName}
              onChange={(e) => setCounterpartyName(e.target.value)}
              placeholder="Nazwa kontrahenta / licencjobiorcy"
              className="w-full rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={licenseCategory}
                onChange={(e) => setLicenseCategory(e.target.value)}
                className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-xs text-[#ECF9F6]"
              />
              <input
                type="text"
                value={contractJurisdiction}
                onChange={(e) => setContractJurisdiction(e.target.value.toUpperCase())}
                className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-xs text-[#ECF9F6]"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915]"
            >
              Podpisz cyfrowo i wygeneruj hash SHA-256
            </button>
            {localHash && (
              <div className="break-all rounded-lg bg-[#041417] p-2.5 font-mono text-[10px] text-[#2EE6A6]">
                SHA-256 (client preview): {localHash}
              </div>
            )}
          </form>

          <section className="mmt-panel space-y-2 rounded-xl p-5 xl:col-span-7">
            <h3 className="font-display text-sm font-bold text-[#ECF9F6]">
              Rejestr zapieczętowanych umów ({contracts.length})
            </h3>
            {contracts.map((c) => (
              <div key={c.contractId} className="rounded-lg border border-[#1B4B51] bg-[#061B1F] p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <strong className="text-[#ECF9F6]">
                    {c.contractId} · {c.counterpartyName} ({c.jurisdictionCode})
                  </strong>
                  <span className="font-mono text-[10px] text-[#2EE6A6]">100% KONTRAHENT</span>
                </div>
                <div className="mt-1 break-all font-mono text-[10px] text-[#8EB6B1]">
                  SHA-256: {c.sha256Hash}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB: D3 DEVELOPER / CONSTRUCTION & RADIOLOCATION */}
      {subTab === 'D3' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form onSubmit={handleRunScout} className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-5">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <Compass className="h-4 w-4 text-[#2EE6A6]" />
              <span>D3 · Agent deweloperski i radiolokacja (192 kraje)</span>
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                value={scoutCity}
                onChange={(e) => setScoutCity(e.target.value)}
                placeholder="Miasto / lokalizacja"
                className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 text-[#ECF9F6]"
              />
              <input
                type="number"
                min={12}
                max={2000}
                value={scoutArea}
                onChange={(e) => setScoutArea(Number(e.target.value) || 65)}
                placeholder="Metraż m²"
                className="rounded-lg border border-[#1B4B51] bg-[#041417] px-3 py-2 font-mono text-[#ECF9F6]"
              />
            </div>
            <label className="block text-[11px] text-[#A4C7C2]">
              Bufor od szkół / placówek (m): {scoutBuffer} m
              <input
                type="range"
                min={50}
                max={600}
                step={25}
                value={scoutBuffer}
                onChange={(e) => setScoutBuffer(Number(e.target.value))}
                className="mt-1 w-full accent-[#2EE6A6]"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#B8DDD7]">
              <input
                type="checkbox"
                checked={preferLocal}
                onChange={(e) => setPreferLocal(e.target.checked)}
                className="accent-[#2EE6A6]"
              />
              <span>Preferuj lokalne fabryki w {countryCode} (unikaj ceł i nadprodukcji)</span>
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915]"
            >
              Analizuj strefę i lokalną produkcję
            </button>
          </form>

          <section className="mmt-panel space-y-2.5 rounded-xl p-5 xl:col-span-7">
            <h3 className="font-display flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
              <MapPin className="h-4 w-4 text-[#2EE6A6]" />
              <span>Wynik radiolokacji D3 i brandingu QR</span>
            </h3>
            {scoutResult ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 font-mono">
                  <div className="rounded-lg bg-[#061B1F] p-2.5">
                    <div className="text-[10px] text-[#7DA8A3]">Strefa</div>
                    <div className="font-bold text-[#2EE6A6]">{scoutResult.zoningStatus}</div>
                  </div>
                  <div className="rounded-lg bg-[#061B1F] p-2.5">
                    <div className="text-[10px] text-[#7DA8A3]">Fit-out (szac.)</div>
                    <div className="font-bold text-[#ECF9F6]">
                      {scoutResult.estimatedFitoutPln.toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#061B1F] p-2.5">
                    <div className="text-[10px] text-[#7DA8A3]">Oszcz. ceł</div>
                    <div className="font-bold text-[#2EE6A6]">
                      −{scoutResult.estimatedCustomsSavedPercent}%
                    </div>
                  </div>
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#B8DDD7]">
                  {scoutResult.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-[#8EB6B1]">
                Uruchom analizę obok, aby sprawdzić strefę buforową, szacunkowy koszt adaptacji
                lokalnej oraz oszczędności celne dla kraju <strong>{countryCode}</strong>.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
