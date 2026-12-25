import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileKey2,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  getInitialCouriersForCountry,
  getNearbyPointsForCountry,
  INITIAL_E_PRESCRIPTIONS,
  INITIAL_PATIENT_CARDS,
} from '../data/extendedData';
import { evaluateDrugInteraction } from '../data/mmtData';
import type {
  CountryCannabisProfile,
  CourierShareGrant,
  EPrescriptionRecord,
  PatientCardProfile,
} from '../types/mmt';

interface EPrescriptionViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  hasValidPrescription: boolean;
  onSyncPrescriptionValid: (valid: boolean) => void;
  onSyncMedicationsToAi: (meds: string) => void;
  shareGrants: CourierShareGrant[];
  onCreateShareGrant: (grant: CourierShareGrant) => void;
  onRevokeShareGrant: (tokenId: string) => void;
  preselectedCourierId?: string | null;
  onNotify: (message: string) => void;
}

const DEFAULT_SCOPES = [
  'Kod PIN i klucz e-recepty (jednorazowa realizacja w aptece)',
  'Imię, nazwisko i numer telefonu odbiorcy',
  'Adres dostawy i weryfikacja wieku (18+/21+)',
];

export const EPrescriptionView: React.FC<EPrescriptionViewProps> = ({
  title,
  activeCountry,
  hasValidPrescription,
  onSyncPrescriptionValid,
  onSyncMedicationsToAi,
  shareGrants,
  onCreateShareGrant,
  onRevokeShareGrant,
  preselectedCourierId,
  onNotify,
}) => {
  // E-prescription verification state
  const [rxKeyInput, setRxKeyInput] = useState<string>(INITIAL_E_PRESCRIPTIONS[0].key);
  const [rxPinInput, setRxPinInput] = useState<string>(INITIAL_E_PRESCRIPTIONS[0].pin);
  const [verifiedRx, setVerifiedRx] = useState<EPrescriptionRecord | null>(
    INITIAL_E_PRESCRIPTIONS[0]
  );
  const [rxError, setRxError] = useState<string>('');

  // Individual Global Patient Card state
  const [cards, setCards] = useState<PatientCardProfile[]>(INITIAL_PATIENT_CARDS);
  const [selectedCardId, setSelectedCardId] = useState<string>(INITIAL_PATIENT_CARDS[0].cardId);
  const [newMedNote, setNewMedNote] = useState<string>('');
  const [newAllergy, setNewAllergy] = useState<string>('');

  // Courier e-Rx sharing state
  const couriers = useMemo(
    () => getInitialCouriersForCountry(activeCountry.code),
    [activeCountry.code]
  );
  const pharmacies = useMemo(
    () =>
      getNearbyPointsForCountry(activeCountry.code).filter(
        (p) => p.type === 'PHARMACY' || p.type === 'CANNABIS_PHARMACY'
      ),
    [activeCountry.code]
  );

  const [selectedCourierId, setSelectedCourierId] = useState<string>(
    preselectedCourierId || couriers[0]?.id || ''
  );
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string>(pharmacies[0]?.id || '');
  const [validHours, setValidHours] = useState<number>(6);
  const [selectedScopes, setSelectedScopes] = useState<string[]>(DEFAULT_SCOPES);
  const [excludeMedicalHistory, setExcludeMedicalHistory] = useState<boolean>(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const activeCourier =
    couriers.find((c) => c.id === selectedCourierId) ?? couriers[0];
  const activePharmacy =
    pharmacies.find((p) => p.id === selectedPharmacyId) ?? pharmacies[0];

  const activeCard = useMemo(
    () => cards.find((c) => c.cardId === selectedCardId) ?? cards[0],
    [cards, selectedCardId]
  );

  const cardInteraction = useMemo(
    () => evaluateDrugInteraction(activeCard.currentMedications),
    [activeCard.currentMedications]
  );

  const handleVerifyPrescription = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = rxKeyInput.trim().toUpperCase();
    const cleanedPin = rxPinInput.trim();
    const found = INITIAL_E_PRESCRIPTIONS.find(
      (r) => r.key.toUpperCase() === cleanedKey && r.pin === cleanedPin
    );

    if (!found) {
      setVerifiedRx(null);
      setRxError(
        'Nie znaleziono e-recepty dla podanego klucza i kodu PIN. Użyj jednego z kodów testowych poniżej.'
      );
      onSyncPrescriptionValid(false);
      return;
    }

    setRxError('');
    setVerifiedRx(found);
    setSelectedCardId(found.patientCardId);

    if (found.status === 'VALID') {
      onSyncPrescriptionValid(true);
      onNotify(`Zweryfikowano ważną e-receptę ${found.key} (${found.countryCode}).`);
    } else {
      onSyncPrescriptionValid(false);
      onNotify(`E-recepta ${found.key} wygasła (${found.expiresAt}) — realizacja zablokowana.`);
    }
  };

  const loadPresetRx = (rx: EPrescriptionRecord) => {
    setRxKeyInput(rx.key);
    setRxPinInput(rx.pin);
    setVerifiedRx(rx);
    setRxError('');
    setSelectedCardId(rx.patientCardId);
    onSyncPrescriptionValid(rx.status === 'VALID');
  };

  const handleUpdateCardMeds = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedNote.trim() && !newAllergy.trim()) return;
    setCards((prev) =>
      prev.map((c) => {
        if (c.cardId !== activeCard.cardId) return c;
        const updatedMeds = newMedNote.trim()
          ? c.currentMedications
            ? `${c.currentMedications}, ${newMedNote.trim()}`
            : newMedNote.trim()
          : c.currentMedications;
        const updatedAllergies = newAllergy.trim()
          ? [...c.allergies.filter((a) => a !== 'Brak zgłoszonych'), newAllergy.trim()]
          : c.allergies;
        return {
          ...c,
          currentMedications: updatedMeds,
          allergies: updatedAllergies,
        };
      })
    );
    setNewMedNote('');
    setNewAllergy('');
    onNotify(`Zaktualizowano globalną kartę pacjenta ${activeCard.cardId}.`);
  };

  const handleToggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleIssueCourierToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedRx || verifiedRx.status !== 'VALID') {
      onNotify('Udostępnienie wymaga aktywnej, ważnej e-recepty.');
      return;
    }
    if (selectedScopes.length === 0) {
      onNotify('Zaznacz co najmniej jeden zakres danych do udostępnienia.');
      return;
    }
    const tokenId = `MMT-TOK-${Date.now().toString().slice(-6)}`;
    const grant: CourierShareGrant = {
      tokenId,
      prescriptionKey: verifiedRx.key,
      pinMasked: `••${verifiedRx.pin.slice(-2)}`,
      courierId: activeCourier.id,
      courierName: activeCourier.name,
      courierLicense: activeCourier.licenseId,
      pharmacyName: activePharmacy.name,
      countryCode: activeCountry.code,
      scopes: excludeMedicalHistory
        ? [...selectedScopes, 'Blokada wglądu w pełną historię chorób (RODO)']
        : selectedScopes,
      validHours,
      createdAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      status: 'ACTIVE',
    };
    onCreateShareGrant(grant);
    onNotify(
      `Wydano token ${tokenId} dla kuriera ${activeCourier.name} (${activeCourier.licenseId}).`
    );
  };

  const handleCopyToken = async (grant: CourierShareGrant) => {
    const payload = `TOKEN REALIZACJI MMT: ${grant.tokenId} | e-Rx: ${grant.prescriptionKey} | Kurier: ${grant.courierName} (${grant.courierLicense}) | Apteka: ${grant.pharmacyName} | Ważność: ${grant.validHours}h`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedToken(grant.tokenId);
      onNotify(`Skopiowano zaszyfrowany token ${grant.tokenId}.`);
      setTimeout(() => setCopiedToken((p) => (p === grant.tokenId ? null : p)), 2000);
    } catch {
      onNotify(`Token ${grant.tokenId} jest gotowy w tabeli upoważnień.`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
            Indywidualna weryfikacja e-recept i globalnej karty pacjenta (przeciwwskazania oraz
            reakcje konopi z innymi lekami) wraz z bezpiecznym udostępnianiem danych i kodu PIN
            licencjonowanemu kurierowi i aptece wyłącznie na czas realizacji.
          </p>
        </div>
        <div className="text-xs font-medium text-[#43544B] whitespace-nowrap shrink-0">
          Status silnika MMT:{' '}
          <span className={hasValidPrescription ? 'text-emerald-800' : 'text-red-800'}>
            {hasValidPrescription ? 'e-Recepta aktywna' : 'Brak aktywnej e-recepty'}
          </span>
        </div>
      </div>

      {/* Top Row: E-Prescription Verifier + Global Patient Card */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* 1. E-Prescription Verifier */}
        <section className="rounded-lg border border-[#DCE3DF] bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <FileKey2 className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0F1B15]">
              01. Weryfikacja e-recepty (globalnie)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#64756C]">
            Sprawdź ważność klucza e-recepty, 4-cyfrowego kodu PIN i uprawnień lekarza.
          </p>

          <form onSubmit={handleVerifyPrescription} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label htmlFor="rx-key" className="block text-xs font-medium text-[#25352D]">
                  Klucz / numer e-recepty
                </label>
                <input
                  id="rx-key"
                  type="text"
                  value={rxKeyInput}
                  onChange={(e) => setRxKeyInput(e.target.value)}
                  placeholder="np. PL-ERX-2026-88412"
                  className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 font-mono text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="rx-pin" className="block text-xs font-medium text-[#25352D]">
                  Kod dostępu (PIN)
                </label>
                <input
                  id="rx-pin"
                  type="text"
                  maxLength={6}
                  value={rxPinInput}
                  onChange={(e) => setRxPinInput(e.target.value)}
                  placeholder="4829"
                  className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 font-mono text-sm text-[#0F1B15] tabular-nums focus:border-[#0F5A38] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {INITIAL_E_PRESCRIPTIONS.map((rx) => (
                <button
                  key={rx.key}
                  type="button"
                  onClick={() => loadPresetRx(rx)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    rxKeyInput === rx.key
                      ? 'border-[#0F5A38] bg-[#ECF5F0] text-[#0F5A38] font-semibold'
                      : 'border-[#DCE3DF] bg-[#F5F7F6] text-[#43544B] hover:border-[#9EB2A7]'
                  }`}
                >
                  {rx.countryCode} · {rx.key.slice(-5)} (PIN {rx.pin})
                  {rx.status === 'EXPIRED' ? ' · wygasła' : ''}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F5A38] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0B452B]"
            >
              Zweryfikuj e-receptę i zsynchronizuj silnik MMT
            </button>
          </form>

          {rxError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[#EBCACA] bg-[#FEF5F5] p-3.5 text-xs text-red-900"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{rxError}</span>
            </div>
          )}

          {verifiedRx && (
            <div
              className={`mt-4 rounded-lg border p-4 text-xs ${
                verifiedRx.status === 'VALID'
                  ? 'border-[#C4DFCE] bg-[#F3FAF6]'
                  : 'border-[#EBCACA] bg-[#FEF5F5]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    verifiedRx.status === 'VALID' ? 'text-emerald-900' : 'text-red-900'
                  }`}
                >
                  {verifiedRx.status === 'VALID' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                  )}
                  <span>
                    {verifiedRx.status === 'VALID'
                      ? 'WAŻNA E-RECEPTA · DOPUSZCZONA DO REALIZACJI'
                      : 'E-RECEPTA WYGASŁA · REALIZACJA ZABLOKOWANA'}
                  </span>
                </span>
                <span className="font-mono text-[#43544B] tabular-nums">
                  ISO {verifiedRx.countryCode}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-y-1.5 border-t border-black/10 pt-3 sm:grid-cols-2 sm:gap-x-4">
                <div>
                  <span className="text-[#64756C]">Preparat: </span>
                  <span className="font-semibold text-[#0F1B15]">{verifiedRx.productName}</span>
                </div>
                <div>
                  <span className="text-[#64756C]">Ilość: </span>
                  <span className="font-medium text-[#0F1B15]">
                    {verifiedRx.quantityGramsOrUnits}
                  </span>
                </div>
                <div>
                  <span className="text-[#64756C]">Pacjent: </span>
                  <span className="font-medium text-[#0F1B15]">
                    {verifiedRx.patientName} ({verifiedRx.patientCardId})
                  </span>
                </div>
                <div>
                  <span className="text-[#64756C]">Wystawił: </span>
                  <span className="font-medium text-[#0F1B15]">
                    {verifiedRx.prescriberName} · {verifiedRx.prescriberLicense}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#64756C]">Dawkowanie: </span>
                  <span className="text-[#0F1B15]">{verifiedRx.dosage}</span>
                </div>
                <div>
                  <span className="text-[#64756C]">Wystawiona: </span>
                  <span className="font-mono tabular-nums text-[#0F1B15]">
                    {verifiedRx.issuedAt}
                  </span>
                </div>
                <div>
                  <span className="text-[#64756C]">Ważna do: </span>
                  <span className="font-mono tabular-nums text-[#0F1B15]">
                    {verifiedRx.expiresAt}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 2. Individual Global Patient Card + Live Contraindications */}
        <section className="rounded-lg border border-[#DCE3DF] bg-white p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#0F1B15]">
                02. Indywidualna globalna karta pacjenta
              </h2>
            </div>
            <select
              value={selectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              aria-label="Wybierz kartę pacjenta"
              className="rounded-md border border-[#C4D0CA] bg-white px-2.5 py-1 font-mono text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
            >
              {cards.map((c) => (
                <option key={c.cardId} value={c.cardId}>
                  {c.cardId} · {c.fullName} ({c.countryCode})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 divide-y divide-[#E7ECE9] rounded-lg border border-[#DCE3DF] bg-[#FAFBFB] text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-[#0F1B15]">{activeCard.fullName}</div>
                <div className="mt-0.5 text-[#64756C]">
                  {activeCard.nationalIdMasked} · Grupa krwi: {activeCard.bloodGroup}
                </div>
              </div>
              <div className="font-mono text-[#0F5A38] tabular-nums">
                Weryfikacja: {activeCard.verifiedAt}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-2">
              <div>
                <div className="font-semibold text-[#0F1B15]">Rozpoznania / schorzenia</div>
                <div className="mt-1 leading-relaxed text-[#43544B]">
                  {activeCard.conditions.join(' · ')}
                </div>
              </div>
              <div>
                <div className="font-semibold text-[#0F1B15]">Alergie i nadwrażliwości</div>
                <div className="mt-1 leading-relaxed text-[#43544B]">
                  {activeCard.allergies.join(' · ')}
                </div>
              </div>
            </div>

            <div className="px-4 py-3">
              <div className="font-semibold text-[#0F1B15]">Aktualnie przyjmowane leki</div>
              <div className="mt-1 font-mono text-[#0F1B15]">{activeCard.currentMedications}</div>
            </div>

            {/* Live Cannabis Interaction Screening */}
            <div
              className={`px-4 py-3 ${
                cardInteraction.riskLevel === 'WYSOKIE'
                  ? 'bg-[#FEF5F5]'
                  : cardInteraction.riskLevel === 'ŚREDNIE'
                    ? 'bg-[#FFFCF3]'
                    : 'bg-[#F3FAF6]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    cardInteraction.riskLevel === 'WYSOKIE'
                      ? 'text-red-800'
                      : cardInteraction.riskLevel === 'ŚREDNIE'
                        ? 'text-amber-800'
                        : 'text-emerald-800'
                  }`}
                >
                  {cardInteraction.riskLevel === 'WYSOKIE' ? (
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  ) : cardInteraction.riskLevel === 'ŚREDNIE' ? (
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    Reakcja konopi na leki z karty: RYZYKO {cardInteraction.riskLevel}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onSyncMedicationsToAi(activeCard.currentMedications)}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F5A38] hover:underline"
                >
                  <span>Otwórz w AI klinicznym</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <ul className="mt-2 space-y-1 text-[#25352D]">
                {cardInteraction.findings.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quick Update Patient Card */}
          <form onSubmit={handleUpdateCardMeds} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={newMedNote}
              onChange={(e) => setNewMedNote(e.target.value)}
              placeholder="Dodaj lek (np. warfarin, klarytromycyna)..."
              className="rounded-md border border-[#C4D0CA] px-3 py-1.5 text-xs text-[#0F1B15] sm:col-span-5 focus:border-[#0F5A38] focus:outline-none"
            />
            <input
              type="text"
              value={newAllergy}
              onChange={(e) => setNewAllergy(e.target.value)}
              placeholder="Dodaj alergię..."
              className="rounded-md border border-[#C4D0CA] px-3 py-1.5 text-xs text-[#0F1B15] sm:col-span-4 focus:border-[#0F5A38] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md border border-[#0F5A38] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F5A38] hover:bg-[#0F5A38] hover:text-white sm:col-span-3"
            >
              Dopisz do karty
            </button>
          </form>
        </section>
      </div>

      {/* 3. Courier & Licensed Personnel e-Rx Sharing System */}
      <section className="rounded-lg border border-[#DCE3DF] bg-white p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0F1B15]">
              03. Udostępnianie e-recepty licencjonowanemu kurierowi i aptece
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-[#0F5A38]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Minimalizacja danych RODO · Token czasowy</span>
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#43544B]">
          Wygeneruj jednorazowe, czasowe upoważnienie umożliwiające realizację e-recepty przez
          licencjonowany personel apteczny oraz odbiór i transport przez zweryfikowanego kuriera EV
          (bez ujawniania pełnej dokumentacji medycznej pacjenta).
        </p>

        <form onSubmit={handleIssueCourierToken} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="share-courier" className="block text-xs font-medium text-[#25352D]">
                Licencjonowany kurier ({activeCountry.code})
              </label>
              <select
                id="share-courier"
                value={activeCourier?.id ?? ''}
                onChange={(e) => setSelectedCourierId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-xs font-medium text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.licenseId} ({c.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="share-pharmacy" className="block text-xs font-medium text-[#25352D]">
                Placówka apteczna realizująca
              </label>
              <select
                id="share-pharmacy"
                value={activePharmacy?.id ?? ''}
                onChange={(e) => setSelectedPharmacyId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-xs font-medium text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.distanceKm} km)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="share-hours" className="block text-xs font-medium text-[#25352D]">
                Czas ważności tokenu
              </label>
              <select
                id="share-hours"
                value={validHours}
                onChange={(e) => setValidHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-xs font-medium text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                <option value={2}>2 godziny (ekspresowy odbiór)</option>
                <option value={6}>6 godzin (standardowy kurs)</option>
                <option value={12}>12 godzin (zmiana dzienna)</option>
                <option value={24}>24 godziny (zlecenie z wyprzedzeniem)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#DCE3DF] bg-[#F5F7F6] p-4 text-xs text-[#25352D] md:grid-cols-2">
            {DEFAULT_SCOPES.map((scope) => (
              <label key={scope} className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={selectedScopes.includes(scope)}
                  onChange={() => handleToggleScope(scope)}
                  className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
                />
                <span>{scope}</span>
              </label>
            ))}
            <label className="flex items-start gap-2 font-medium text-[#0F5A38]">
              <input
                type="checkbox"
                checked={excludeMedicalHistory}
                onChange={(e) => setExcludeMedicalHistory(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
              />
              <span>Ukryj pełną historię chorób i rozpoznań przed kurierem (RODO)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!verifiedRx || verifiedRx.status !== 'VALID'}
              className="rounded-lg bg-[#0F5A38] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B] disabled:cursor-not-allowed disabled:bg-[#9EB2A7]"
            >
              Wygeneruj i udostępnij token kurierowi
            </button>
            <span className="text-xs text-[#64756C]">
              Wybrany pojazd: {activeCourier?.vehicleLabel}
            </span>
          </div>
        </form>

        {/* Active Grants Ledger */}
        <div className="mt-6 border-t border-[#DCE3DF] pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F1B15]">
              Aktywne i archiwalne upoważnienia kurierskie
            </h3>
            <span className="font-mono text-xs text-[#64756C] tabular-nums">
              {shareGrants.length} tokenów
            </span>
          </div>

          {shareGrants.length === 0 ? (
            <p className="mt-3 text-xs text-[#64756C]">
              Nie udostępniono jeszcze żadnej e-recepty w tej sesji. Wybierz kuriera i wygeneruj
              zaszyfrowany token powyżej.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] font-semibold text-[#43544B]">
                    <th className="px-3 py-2.5">Token</th>
                    <th className="px-3 py-2.5">e-Recepta / PIN</th>
                    <th className="px-3 py-2.5">Kurier licencjonowany</th>
                    <th className="px-3 py-2.5">Apteka</th>
                    <th className="px-3 py-2.5">Ważność</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Akcje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECE9]">
                  {shareGrants.map((g) => (
                    <tr key={g.tokenId} className="hover:bg-[#FAFBFB]">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0F5A38] tabular-nums">
                        {g.tokenId}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#0F1B15] tabular-nums">
                        {g.prescriptionKey} · PIN {g.pinMasked}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[#0F1B15]">{g.courierName}</div>
                        <div className="font-mono text-[11px] text-[#64756C]">
                          {g.courierLicense}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[#43544B]">{g.pharmacyName}</td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-[#43544B]">
                        {g.validHours}h ({g.createdAt})
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`font-semibold ${
                            g.status === 'ACTIVE' ? 'text-emerald-800' : 'text-[#64756C]'
                          }`}
                        >
                          {g.status === 'ACTIVE' ? 'Aktywny' : 'Cofnięty'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopyToken(g)}
                          className="mr-2 inline-flex items-center gap-1 rounded border border-[#DCE3DF] px-2 py-1 text-[11px] font-medium text-[#0F1B15] hover:bg-[#F5F7F6]"
                        >
                          {copiedToken === g.tokenId ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                              <span>Skopiowano</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Kopiuj</span>
                            </>
                          )}
                        </button>
                        {g.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => onRevokeShareGrant(g.tokenId)}
                            className="rounded border border-[#EBCACA] px-2 py-1 text-[11px] font-medium text-red-800 hover:bg-red-50"
                          >
                            Cofnij dostęp
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
