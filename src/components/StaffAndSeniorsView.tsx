import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  HeartHandshake,
  UserPlus,
} from 'lucide-react';
import {
  AVAILABLE_CERTIFICATES,
  calculateSeniorDiscount,
  INITIAL_STAFF_CANDIDATES,
  SENIOR_SERVICES_CATALOG,
} from '../data/extendedData';
import type {
  CountryCannabisProfile,
  SeniorServiceItem,
  SeniorStatus,
  StaffCandidate,
} from '../types/mmt';

interface StaffAndSeniorsViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  userAge: number;
  seniorStatus: SeniorStatus;
  onChangeAge: (age: number) => void;
  onChangeSeniorStatus: (status: SeniorStatus) => void;
  onBookService: (service: SeniorServiceItem, finalPricePln: number, discountPercent: number) => void;
  onNotify: (message: string) => void;
}

const POSITIONS: StaffCandidate['position'][] = [
  'Lekarz',
  'Pielęgniarz / Pielęgniarka',
  'Opiekun medyczny',
  'Ratownik / Zabiegi domowe',
  'Kurier medyczny licencjonowany',
];

export const StaffAndSeniorsView: React.FC<StaffAndSeniorsViewProps> = ({
  title,
  activeCountry,
  userAge,
  seniorStatus,
  onChangeAge,
  onChangeSeniorStatus,
  onBookService,
  onNotify,
}) => {
  const [candidates, setCandidates] = useState<StaffCandidate[]>(INITIAL_STAFF_CANDIDATES);
  const [positionFilter, setPositionFilter] = useState<'ALL' | StaffCandidate['position']>('ALL');

  // New staff credential onboarding form
  const [fullName, setFullName] = useState<string>('');
  const [position, setPosition] = useState<StaffCandidate['position']>('Pielęgniarz / Pielęgniarka');
  const [licenseNumber, setLicenseNumber] = useState<string>('');
  const [licenseExpiry, setLicenseExpiry] = useState<string>('2029-12-31');
  const [selectedCerts, setSelectedCerts] = useState<string[]>([
    'BLS / ALS (resuscytacja)',
    'Obsługa e-recept i RODO',
  ]);

  const discount = useMemo(
    () => calculateSeniorDiscount(userAge, seniorStatus),
    [userAge, seniorStatus]
  );

  const filteredStaff = useMemo(() => {
    if (positionFilter === 'ALL') return candidates;
    return candidates.filter((c) => c.position === positionFilter);
  }, [candidates, positionFilter]);

  const handleToggleCert = (cert: string) => {
    setSelectedCerts((prev) =>
      prev.includes(cert) ? prev.filter((c) => c !== cert) : [...prev, cert]
    );
  };

  const handleSubmitCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !licenseNumber.trim()) {
      onNotify('Podaj imię i nazwisko oraz numer licencji / PWZ / certyfikatu.');
      return;
    }
    const id = `STF-${Date.now().toString().slice(-4)}`;
    const autoVerified = selectedCerts.length >= 2 && licenseNumber.trim().length >= 5;
    const newStaff: StaffCandidate = {
      id,
      fullName: fullName.trim(),
      position,
      licenseNumber: licenseNumber.trim().toUpperCase(),
      countryCode: activeCountry.code,
      certificates: selectedCerts.length > 0 ? selectedCerts : ['Podstawowe przeszkolenie MMT'],
      licenseExpiry,
      verificationStatus: autoVerified ? 'Zweryfikowany' : 'W weryfikacji',
      hired: false,
    };
    setCandidates((prev) => [newStaff, ...prev]);
    setFullName('');
    setLicenseNumber('');
    onNotify(
      `Dodano kandydata ${newStaff.fullName} (${newStaff.licenseNumber}) — status: ${newStaff.verificationStatus}.`
    );
  };

  const handleVerifyCandidate = (id: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, verificationStatus: 'Zweryfikowany' } : c))
    );
    onNotify(`Potwierdzono uprawnienia i certyfikaty (${id}).`);
  };

  const handleToggleHire = (id: string) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextHired = !c.hired;
        onNotify(
          nextHired
            ? `Aktywowano współpracę w sieci MMT: ${c.fullName}.`
            : `Zawieszono aktywność w grafiku MMT: ${c.fullName}.`
        );
        return { ...c, hired: nextHired, verificationStatus: 'Zweryfikowany' };
      })
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
          Globalny program zniżek adekwatnych do wieku dla seniorów, emerytów i rencistów (dowóz
          leków, zabiegi domowe, telemedycyna) oraz system zatrudniania i weryfikacji licencji,
          szkoleń i certyfikatów personelu medyczno-pielęgniarskiego.
        </p>
      </div>

      {/* SECTION A: Age-Based Senior / Retiree / Pensioner Promotions */}
      <section className="overflow-hidden rounded-lg border border-[#C4D0CA] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#DCE3DF] bg-[#F2F8F5] px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1B15]">
              <HeartHandshake className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
              <h2>01. Program rabatowy dla seniorów, emerytów i rencistów (globalny)</h2>
            </div>
            <p className="mt-1 text-xs text-[#43544B]">{discount.reason}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1 rounded-md bg-white p-1 border border-[#DCE3DF]">
              {[32, 62, 70, 78, 86].map((agePreset) => (
                <button
                  key={agePreset}
                  type="button"
                  onClick={() => onChangeAge(agePreset)}
                  className={`rounded px-2 py-1 font-mono tabular-nums transition-colors ${
                    userAge === agePreset
                      ? 'bg-[#0F5A38] text-white font-semibold'
                      : 'text-[#43544B] hover:bg-[#F0F4F1]'
                  }`}
                >
                  {agePreset} l.
                </button>
              ))}
            </div>

            <select
              value={seniorStatus}
              onChange={(e) => onChangeSeniorStatus(e.target.value as SeniorStatus)}
              aria-label="Status seniora"
              className="rounded-md border border-[#C4D0CA] bg-white px-2.5 py-1.5 font-medium text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
            >
              <option value="NONE">Standard (wg wieku)</option>
              <option value="EMERYT">Emeryt (+5% / min. 15%)</option>
              <option value="RENCISTA">Rencista (+10% / min. 20%)</option>
              <option value="KARTA_SENIORA">Karta Seniora (+5% / min. 15%)</option>
            </select>

            <div className="font-mono text-base font-bold text-emerald-800 tabular-nums whitespace-nowrap">
              −{discount.percent}% ({discount.tierLabel})
            </div>
          </div>
        </div>

        {/* Tier Scale Bar */}
        <div className="grid grid-cols-2 divide-y divide-[#E7ECE9] border-b border-[#DCE3DF] bg-[#FAFBFB] text-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3">
            <div className="text-[#64756C]">60–64 lata</div>
            <div className="mt-0.5 font-mono font-semibold text-[#0F1B15] tabular-nums">−15%</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[#64756C]">65–74 lata</div>
            <div className="mt-0.5 font-mono font-semibold text-[#0F1B15] tabular-nums">−25%</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[#64756C]">75–84 lata</div>
            <div className="mt-0.5 font-mono font-semibold text-[#0F1B15] tabular-nums">−35%</div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[#64756C]">85+ lat (maks. z rentą −55%)</div>
            <div className="mt-0.5 font-mono font-semibold text-emerald-800 tabular-nums">−50%</div>
          </div>
        </div>

        {/* Global Services Table with Live Calculated Prices */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#DCE3DF] bg-[#F5F7F6] text-xs font-semibold text-[#43544B]">
                <th className="px-5 py-3">Usługa medyczno-pielęgniarska</th>
                <th className="px-5 py-3">Zakres globalny</th>
                <th className="px-5 py-3 text-right">Cena bazowa</th>
                <th className="px-5 py-3 text-right">Po rabacie (−{discount.percent}%)</th>
                <th className="px-5 py-3 text-right">Rezerwacja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7ECE9]">
              {SENIOR_SERVICES_CATALOG.map((srv) => {
                const finalPrice = Math.round(srv.basePricePln * (1 - discount.percent / 100));
                return (
                  <tr key={srv.id} className="hover:bg-[#FAFBFB]">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F1B15]">{srv.name}</div>
                      <div className="mt-0.5 text-xs text-[#43544B]">
                        {srv.description} · {srv.durationOrUnit}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#43544B]">{srv.globalScope}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-[#64756C] tabular-nums">
                      {discount.percent > 0 ? (
                        <span className="line-through">{srv.basePricePln} PLN</span>
                      ) : (
                        <span>{srv.basePricePln} PLN</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-emerald-800 tabular-nums">
                      {finalPrice} PLN
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onBookService(srv, finalPrice, discount.percent)}
                        className="rounded-md bg-[#0F5A38] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B] whitespace-nowrap"
                      >
                        Zamów ({activeCountry.code})
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION B: Staff Hiring & License / Certificate Verification */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Verification & Onboarding Form */}
        <section className="rounded-lg border border-[#DCE3DF] bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0F1B15]">
              02. Zatrudnienie i weryfikacja licencji
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#64756C]">
            Zgłoś lekarza, pielęgniarkę, opiekuna medycznego, ratownika lub kuriera. System
            weryfikuje numer PWZ/licencji, szkolenia i certyfikaty.
          </p>

          <form onSubmit={handleSubmitCandidate} className="mt-4 space-y-4">
            <div>
              <label htmlFor="stf-name" className="block text-xs font-medium text-[#25352D]">
                Imię, nazwisko i tytuł zawodowy
              </label>
              <input
                id="stf-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="np. mgr Agnieszka Mazur"
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="stf-pos" className="block text-xs font-medium text-[#25352D]">
                Funkcja w platformie MMT
              </label>
              <select
                id="stf-pos"
                value={position}
                onChange={(e) => setPosition(e.target.value as StaffCandidate['position'])}
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="stf-lic" className="block text-xs font-medium text-[#25352D]">
                  Nr PWZ / NPWZ / licencji
                </label>
                <input
                  id="stf-lic"
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="np. NPWZ-8834210"
                  className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 font-mono text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="stf-exp" className="block text-xs font-medium text-[#25352D]">
                  Ważność uprawnień
                </label>
                <input
                  id="stf-exp"
                  type="date"
                  value={licenseExpiry}
                  onChange={(e) => setLicenseExpiry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 font-mono text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#25352D]">
                Szkolenia i certyfikaty medyczne (zaznacz posiadane)
              </div>
              <div className="mt-2 space-y-1.5 rounded-lg border border-[#E7ECE9] bg-[#FAFBFB] p-3 text-xs text-[#25352D]">
                {AVAILABLE_CERTIFICATES.map((cert) => (
                  <label key={cert} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedCerts.includes(cert)}
                      onChange={() => handleToggleCert(cert)}
                      className="h-3.5 w-3.5 accent-[#0F5A38]"
                    />
                    <span>{cert}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F5A38] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B]"
            >
              Zweryfikuj uprawnienia i dodaj do rejestru ({activeCountry.code})
            </button>
          </form>
        </section>

        {/* Staff Directory */}
        <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#DCE3DF] px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#0F1B15]">
                  Rejestr zweryfikowanego personelu i kandydatów
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64756C] tabular-nums">
                {candidates.filter((c) => c.hired).length} aktywnych / {candidates.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg bg-[#E9EFEC] p-1">
              <button
                type="button"
                onClick={() => setPositionFilter('ALL')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  positionFilter === 'ALL'
                    ? 'bg-white text-[#0F1B15] shadow-xs'
                    : 'text-[#43544B] hover:text-[#0F1B15]'
                }`}
              >
                Wszyscy
              </button>
              {POSITIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPositionFilter(p)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    positionFilter === p
                      ? 'bg-white text-[#0F1B15] shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  {p.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <ul className="divide-y divide-[#E7ECE9]">
            {filteredStaff.map((person) => (
              <li key={person.id} className="px-6 py-4 hover:bg-[#FAFBFB]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64756C]">
                      <span className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                        {person.licenseNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{person.position}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">ISO {person.countryCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">ważna do {person.licenseExpiry}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F1B15]">
                      {person.fullName}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-[#43544B]">
                      Certyfikaty: {person.certificates.join(' · ')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:flex-col sm:items-end">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        person.verificationStatus === 'Zweryfikowany'
                          ? 'text-emerald-800'
                          : 'text-amber-800'
                      }`}
                    >
                      {person.verificationStatus === 'Zweryfikowany' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {person.hired ? 'Zatrudniony (aktywny)' : person.verificationStatus}
                      </span>
                    </span>

                    <div className="flex gap-1.5">
                      {person.verificationStatus !== 'Zweryfikowany' && (
                        <button
                          type="button"
                          onClick={() => handleVerifyCandidate(person.id)}
                          className="rounded border border-[#C4D0CA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1B15] hover:border-[#0F5A38]"
                        >
                          Zatwierdź cert.
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleHire(person.id)}
                        className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          person.hired
                            ? 'border-[#DCE3DF] bg-white text-[#43544B] hover:border-red-300 hover:text-red-700'
                            : 'border-[#0F5A38] bg-[#0F5A38] text-white hover:bg-[#0B452B]'
                        }`}
                      >
                        {person.hired ? 'Wstrzymaj' : 'Aktywuj w sieci'}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
