import React, { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Scale,
  Send,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import {
  ASSET_PHARMACY_INTERIOR,
  GLOBAL_COURIER_TIERS,
  HUB_CITIES,
  LICENSING_FORMATS,
} from '../data/extendedData';
import {
  FREE_GLOBAL_COMPLIANCE_STANDARDS,
  type FreeDigitalLicenseRecord,
  type SubJurisdictionRule,
} from '../data/federalRules';
import {
  INITIAL_LICENSED_VENUES,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import type {
  CountryCannabisProfile,
  LicensingFormatSpec,
  LicensingInquiry,
} from '../types/mmt';

interface LicensingGlobalViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  inquiries: LicensingInquiry[];
  digitalLicenses: FreeDigitalLicenseRecord[];
  onAddInquiry: (inquiry: LicensingInquiry) => void;
  onIssueDigitalLicense: (license: FreeDigitalLicenseRecord) => void;
  onNotify: (message: string) => void;
}

const DIGITAL_ENTITY_TYPES: FreeDigitalLicenseRecord['entityType'][] = [
  'Podmiot medyczny / Lekarz',
  'Pielęgniarka / Opiekun medyczny',
  'Kurier licencjonowany / Transport EV',
  'Apteka / Apteka konopna',
  'Cannabis Club / Coffeeshop',
  'Smartshop / Kiosk CBD',
];

function createVerificationHash(seed: string): string {
  let acc = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    acc ^= seed.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return `SHA-${(acc >>> 0).toString(16).toUpperCase().padStart(8, '0')}-${Date.now()
    .toString(36)
    .slice(-4)
    .toUpperCase()}`;
}

export const LicensingGlobalView: React.FC<LicensingGlobalViewProps> = ({
  title,
  activeCountry,
  activeSubRule,
  inquiries,
  digitalLicenses,
  onAddInquiry,
  onIssueDigitalLicense,
  onNotify,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Free Digital MMT License Issuance state
  const [digEntityName, setDigEntityName] = useState<string>('');
  const [digTaxId, setDigTaxId] = useState<string>(`${activeCountry.code}5210044812`);
  const [digEntityType, setDigEntityType] =
    useState<FreeDigitalLicenseRecord['entityType']>('Apteka / Apteka konopna');
  const [digProfLicense, setDigProfLicense] = useState<string>('PWZ/KONC-2026-8841');
  const [verifiedMedical, setVerifiedMedical] = useState<boolean>(true);
  const [verifiedCourier, setVerifiedCourier] = useState<boolean>(true);
  const [verifiedTax, setVerifiedTax] = useState<boolean>(true);
  const [liabilityAccepted, setLiabilityAccepted] = useState<boolean>(false);
  const [copiedLicCode, setCopiedLicCode] = useState<string | null>(null);

  // Physical Turnkey Format Inquiry state
  const [selectedFormatId, setSelectedFormatId] = useState<string>(LICENSING_FORMATS[0].id);
  const [applicantName, setApplicantName] = useState<string>('');
  const [city, setCity] = useState<string>(HUB_CITIES[activeCountry.code].city);
  const [areaSqm, setAreaSqm] = useState<number>(85);

  const jurisdictionDisplay = activeSubRule
    ? `${activeCountry.countryName} / ${activeSubRule.name} (${activeSubRule.id})`
    : `${activeCountry.countryName} (${activeCountry.code})`;

  const checkFormatCompatibility = (
    fmt: LicensingFormatSpec
  ): { status: 'ALLOWED' | 'CBD_ONLY' | 'RESTRICTED'; text: string } => {
    if (activeSubRule) {
      if (fmt.id === 'fmt-pharmacy') {
        const ok = !activeSubRule.medicalStatus.toLowerCase().includes('nielegalna');
        return ok
          ? { status: 'ALLOWED', text: `Dozwolony (${activeSubRule.abbr}: ${activeSubRule.medicalStatus})` }
          : { status: 'RESTRICTED', text: `Zablokowany w ${activeSubRule.name} (${activeSubRule.medicalStatus})` };
      }
      if (fmt.alwaysAllowedForCbd) {
        const cbdBlocked = activeSubRule.restrictedCategories.includes('CBD_OIL');
        return cbdBlocked
          ? { status: 'RESTRICTED', text: `Restrykcja 0% THC w ${activeSubRule.name} — wyłącznie odzież/kosmetyki` }
          : { status: 'CBD_ONLY', text: `Dozwolony w ${activeSubRule.name} (zgodnie z lokalnym limitem THC)` };
      }
      const recOk = activeSubRule.recreationalStatus.toLowerCase().includes('legalna');
      return recOk
        ? { status: 'ALLOWED', text: `Dozwolony (${activeSubRule.abbr}: ${activeSubRule.recreationalStatus})` }
        : { status: 'RESTRICTED', text: `Niedostępny rekreacyjnie w ${activeSubRule.name}` };
    }

    if (fmt.id === 'fmt-pharmacy') {
      const ok = fmt.compatibleMedical?.includes(activeCountry.medicalStatus);
      return ok
        ? {
            status: 'ALLOWED',
            text: `Dozwolony model medyczny (${activeCountry.medicalStatus})`,
          }
        : { status: 'RESTRICTED', text: 'Wymaga odrębnego zezwolenia resortu zdrowia' };
    }
    if (fmt.alwaysAllowedForCbd) {
      const hasRec = activeCountry.recreationalStatus === 'Legalna / Kluby / Apteki';
      return hasRec
        ? { status: 'ALLOWED', text: 'Pełny asortyment CBD + lokalnie dozwolony detal THC' }
        : {
            status: 'CBD_ONLY',
            text: 'Dozwolony w trybie CBD / kosmetyki / akcesoria (blokada THC)',
          };
    }
    if (fmt.compatibleRecreational.includes(activeCountry.recreationalStatus)) {
      return {
        status: 'ALLOWED',
        text: `Zgodny z reżimem: ${activeCountry.recreationalStatus}`,
      };
    }
    return {
      status: 'RESTRICTED',
      text: `Niedostępny dla rynku rekreacyjnego w ${activeCountry.code} (${activeCountry.recreationalStatus})`,
    };
  };

  const selectedFormat =
    LICENSING_FORMATS.find((f) => f.id === selectedFormatId) ?? LICENSING_FORMATS[0];
  const selectedCompat = checkFormatCompatibility(selectedFormat);

  const handleIssueFreeLicense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!digEntityName.trim() || !digTaxId.trim() || !digProfLicense.trim()) {
      onNotify('Uzupełnij nazwę podmiotu, Tax ID / NIP oraz numer licencji zawodowej.');
      return;
    }
    if (!verifiedMedical || !verifiedCourier || !verifiedTax) {
      onNotify('Wymagane ukończenie wszystkich 3 etapów weryfikacji (medyczna, kurierska/GDP, podatkowa).');
      return;
    }
    if (!liabilityAccepted) {
      onNotify(
        'Wymagana akceptacja pełnej odpowiedzialności licencyjnej, prawnej i finansowej podmiotu zarejestrowanego.'
      );
      return;
    }
    const licenseCode = `MMT-DIG-${activeSubRule ? activeSubRule.id : activeCountry.code}-${Date.now()
      .toString()
      .slice(-5)}`;
    const record: FreeDigitalLicenseRecord = {
      licenseCode,
      entityName: digEntityName.trim(),
      taxId: digTaxId.trim().toUpperCase(),
      entityType: digEntityType,
      professionalLicenseNo: digProfLicense.trim().toUpperCase(),
      jurisdictionLabel: jurisdictionDisplay,
      issuedAt: new Date().toLocaleString('pl-PL'),
      costLabel: '0 EUR / 0 PLN (Darmowa licencja cyfrowa MMT)',
      verificationHash: createVerificationHash(`${licenseCode}|${digTaxId}|${digProfLicense}`),
      liabilityAccepted: true,
      verifiedMedical,
      verifiedCourier,
      verifiedTax,
    };
    onIssueDigitalLicense(record);
    setDigEntityName('');
    onNotify(`Wydano darmową licencję cyfrową ${licenseCode} (0 EUR) dla ${record.entityName}.`);
  };

  const handleCopyLicense = async (lic: FreeDigitalLicenseRecord) => {
    const doc = [
      `CYFROWY CERTYFIKAT LICENCYJNY MMT (BEZPŁATNY — 0 EUR / 0 PLN)`,
      `Nr licencji: ${lic.licenseCode}`,
      `Hash weryfikacyjny: ${lic.verificationHash}`,
      `Podmiot zarejestrowany: ${lic.entityName}`,
      `Typ podmiotu: ${lic.entityType}`,
      `Tax ID / NIP: ${lic.taxId}`,
      `Nr licencji / PWZ / koncesji: ${lic.professionalLicenseNo}`,
      `Jurysdykcja aktywna: ${lic.jurisdictionLabel}`,
      `Data wydania: ${lic.issuedAt}`,
      `Status weryfikacji: POZYTYWNA (medyczno-licencyjna, kurierska/GDP, podatkowa)`,
      `Klauzula odpowiedzialności: Pełna odpowiedzialność licencyjna, prawna, finansowa i zawodowa spoczywa wyłącznie na podmiocie zarejestrowanym. Platforma MMT (Holding MTC / MicroTechCorp) udostępnia bezpłatną infrastrukturę cyfrową bez przejmowania odpowiedzialności regulacyjnej ani leasingowej.`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(doc);
      setCopiedLicCode(lic.licenseCode);
      onNotify(`Skopiowano certyfikat cyfrowy ${lic.licenseCode}.`);
      setTimeout(() => setCopiedLicCode((p) => (p === lic.licenseCode ? null : p)), 2000);
    } catch {
      onNotify(`Certyfikat ${lic.licenseCode} dostępny w rejestrze poniżej.`);
    }
  };

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !city.trim()) {
      onNotify('Podaj nazwę inwestora / podmiotu oraz docelowe miasto.');
      return;
    }
    const id = `LIC-${Date.now().toString().slice(-5)}`;
    const inquiry: LicensingInquiry = {
      id,
      applicantName: applicantName.trim(),
      formatName: selectedFormat.name,
      countryCode: activeCountry.code,
      countryName: activeSubRule
        ? `${activeCountry.countryName} / ${activeSubRule.name}`
        : activeCountry.countryName,
      areaSqm,
      city: city.trim(),
      createdAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      eligibilityNote: selectedCompat.text,
    };
    onAddInquiry(inquiry);
    setApplicantName('');
    onNotify(`Zarejestrowano zapytanie projektowe ${id} (${selectedFormat.shortType}).`);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
          Globalne, darmowe licencje cyfrowe MMT (0 EUR / 0 PLN) gotowe do wdrożenia i prezentacji
          z pełną odpowiedzialnością licencyjną po stronie zweryfikowanego podmiotu (weryfikacja
          licencyjno-medyczno-kurierska), uzupełnione o gotowe projekty aptek konopnych, cannabis
          clubów, coffeeshopów, smartshopów i kiosków.
        </p>
      </div>

      {/* SECTION 0: 6-FORMAT LICENSE PACKAGES GALLERY WITH PRICING */}
      <section className="overflow-hidden rounded-lg border border-[#BDD4C7] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#DCE4E0] bg-[#EEF7F2] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0F1B15]">
              Galeria pakietów licencyjnych z wyceną (6 formatów)
            </h2>
            <p className="mt-0.5 text-xs text-[#43544B]">
              Płatność w 2 transzach: 20% zaliczki (Umowa Przedumowna) + 80% dopłaty przy odbiorze
              (Umowa Końcowa).
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#0F5A38] whitespace-nowrap">
            6 KONCEPTÓW GOTOWYCH
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {INITIAL_LICENSED_VENUES.map((pkg) => (
            <article
              key={`lic-card-${pkg.id}`}
              className="flex flex-col overflow-hidden rounded-lg border border-[#DCE3DF] bg-[#FAFBFB]"
            >
              {pkg.gallery[0] && (
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#EBF1ED]">
                  <img
                    src={pkg.gallery[0]}
                    alt={pkg.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col gap-2.5 p-4 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-[#0F5A38] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {pkg.venueCode}
                  </span>
                  <span className="rounded border border-[#DCE3DF] bg-white px-2 py-0.5 text-[11px] text-[#43544B]">
                    {VENUE_FORMAT_LABELS[pkg.formatType]}
                  </span>
                  <span className="text-[#64756C] tabular-nums">~{pkg.estimatedAreaM2} m²</span>
                </div>
                <h3 className="text-sm font-semibold text-[#0F1B15]">{pkg.title}</h3>
                <div className="mt-auto grid grid-cols-2 gap-2 rounded-md border border-[#DCE3DF] bg-white p-2.5">
                  <div>
                    <div className="text-[10px] text-[#64756C]">Licencja (100%)</div>
                    <div className="font-mono font-bold text-[#0F1B15] tabular-nums">
                      {(pkg.licenseFeePln ?? 0).toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64756C]">Zaliczka 20%</div>
                    <div className="font-mono font-bold text-[#0F5A38] tabular-nums">
                      {(pkg.deposit20Pln ?? 0).toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64756C]">Opłata wstępna</div>
                    <div className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                      {(pkg.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64756C]">Opłata miesięczna</div>
                    <div className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                      {(pkg.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN/m
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64756C]">Procent od obrotu</div>
                    <div className="font-mono font-bold text-[#0F5A38] tabular-nums">
                      {(pkg.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64756C]">Adaptacja / BOM</div>
                    <div className="font-mono font-semibold text-[#43544B] tabular-nums">
                      ~{(pkg.fitoutEstimatePln ?? 0).toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 1: FREE GLOBAL DIGITAL LICENSE GENERATOR (0 EUR / 0 PLN) */}
      <section className="overflow-hidden rounded-lg border border-[#BDD4C7] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#DCE4E0] bg-[#EEF7F2] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1B15]">
              <BadgeCheck className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
              <h2>01. Globalne darmowe licencje cyfrowe MMT (0 EUR / 0 PLN)</h2>
            </div>
            <p className="mt-0.5 text-xs text-[#43544B]">
              Jurysdykcja wydania: <strong className="text-[#0F1B15]">{jurisdictionDisplay}</strong>{' '}
              · Odpowiedzialność licencyjna spoczywa na podmiocie zarejestrowanym.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#0F5A38] whitespace-nowrap shrink-0">
            OPŁATA SYSTEMOWA: 0,00 EUR
          </span>
        </div>

        <form onSubmit={handleIssueFreeLicense} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-4">
              <label htmlFor="dig-name" className="block text-xs font-medium text-[#25352D]">
                Nazwa podmiotu / praktyki / kuriera
              </label>
              <input
                id="dig-name"
                type="text"
                value={digEntityName}
                onChange={(e) => setDigEntityName(e.target.value)}
                placeholder="np. Apteka Konopna Centrum Sp. z o.o."
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="dig-type" className="block text-xs font-medium text-[#25352D]">
                Zakres licencji cyfrowej
              </label>
              <select
                id="dig-type"
                value={digEntityType}
                onChange={(e) =>
                  setDigEntityType(e.target.value as FreeDigitalLicenseRecord['entityType'])
                }
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-xs font-medium text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                {DIGITAL_ENTITY_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="dig-tax" className="block text-xs font-medium text-[#25352D]">
                Tax ID / NIP
              </label>
              <input
                id="dig-tax"
                type="text"
                value={digTaxId}
                onChange={(e) => setDigTaxId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 font-mono text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="dig-prof" className="block text-xs font-medium text-[#25352D]">
                Nr PWZ / koncesji / DEA / AGCO
              </label>
              <input
                id="dig-prof"
                type="text"
                value={digProfLicense}
                onChange={(e) => setDigProfLicense(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 font-mono text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              />
            </div>
          </div>

          {/* 3-Gate Verification Checklist */}
          <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#DCE4E0] bg-[#F7FAF8] p-4 text-xs text-[#25352D] md:grid-cols-3">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={verifiedMedical}
                onChange={(e) => setVerifiedMedical(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
              />
              <span>
                <strong className="text-[#0F1B15]">1. Weryfikacja medyczna / licencyjna</strong>
                <span className="block text-[#64756C]">
                  Aktualny wpis PWZ / koncesja apteczna / zezwolenie stanowe lub prowincjonalne.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={verifiedCourier}
                onChange={(e) => setVerifiedCourier(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
              />
              <span>
                <strong className="text-[#0F1B15]">2. Weryfikacja kurierska / GDP</strong>
                <span className="block text-[#64756C]">
                  Potwierdzenie braku karalności, procedur 2–8°C oraz kontroli wieku 18+/21+.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={verifiedTax}
                onChange={(e) => setVerifiedTax(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
              />
              <span>
                <strong className="text-[#0F1B15]">3. Rejestr podatkowy i brak sankcji</strong>
                <span className="block text-[#64756C]">
                  Czysty status w 5-stopniowym rejestrze sankcji MMT oraz aktywny Tax ID.
                </span>
              </span>
            </label>
          </div>

          {/* Mandatory License Liability Transfer Clause */}
          <div className="rounded-lg border border-[#CBD8D1] bg-[#FAFDFB] p-4">
            <label className="flex items-start gap-3 text-xs leading-relaxed text-[#0F1B15]">
              <input
                type="checkbox"
                checked={liabilityAccepted}
                onChange={(e) => setLiabilityAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0F5A38]"
              />
              <span>
                <strong>Klauzula pełnej odpowiedzialności licencyjnej:</strong> Potwierdzam, że po
                pozytywnej weryfikacji licencyjno-medyczno-kurierskiej{' '}
                <strong>
                  wyłączną odpowiedzialność prawną, licencyjną, podatkową, finansową i zawodową
                </strong>{' '}
                za wykonywane usługi, transport oraz zgodność z prawem lokalnym/federalnym ponosi
                podmiot zarejestrowany. Naruszenie uruchamia automatyczną 5-stopniową procedurę
                sankcyjną MMT.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F5A38] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B452B]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Wydaj darmową licencję cyfrową (0 EUR)</span>
            </button>
            <span className="text-xs text-[#64756C]">
              Natychmiastowa generacja certyfikatu z hashem weryfikacyjnym
            </span>
          </div>
        </form>

        {/* Issued Digital Licenses Certificates */}
        {digitalLicenses.length > 0 && (
          <div className="border-t border-[#DCE4E0] bg-[#FAFDFB] px-6 py-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F1B15]">
              <span>Wydane darmowe certyfikaty cyfrowe MMT</span>
              <span className="font-mono text-[#64756C] tabular-nums">
                {digitalLicenses.length} aktywnych
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {digitalLicenses.map((lic) => (
                <article
                  key={lic.licenseCode}
                  className="rounded-lg border border-[#BDD4C7] bg-white p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono font-semibold text-[#0F5A38] tabular-nums">
                        {lic.licenseCode}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-[#0F1B15]">
                        {lic.entityName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyLicense(lic)}
                      className="inline-flex items-center gap-1 rounded border border-[#DCE4E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1B15] hover:border-[#0F5A38]"
                    >
                      {copiedLicCode === lic.licenseCode ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                          <span>Skopiowano</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Kopiuj certyfikat</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-[#E9EFEC] pt-2.5 text-[11px] text-[#43544B]">
                    <div>
                      Typ: <strong className="text-[#0F1B15]">{lic.entityType}</strong>
                    </div>
                    <div>
                      Jurysdykcja:{' '}
                      <strong className="text-[#0F1B15]">{lic.jurisdictionLabel}</strong>
                    </div>
                    <div className="font-mono">Tax ID: {lic.taxId}</div>
                    <div className="font-mono">Uprawnienia: {lic.professionalLicenseNo}</div>
                    <div className="font-mono text-[#64756C]">{lic.verificationHash}</div>
                    <div className="font-mono text-emerald-800 font-semibold">0,00 EUR · AKTYWNA</div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Free Open Regulatory & Compliance Stack Table */}
      <section className="overflow-hidden rounded-lg border border-[#DCE4E0] bg-white">
        <div className="flex items-center gap-2 border-b border-[#DCE4E0] px-6 py-4">
          <Scale className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0F1B15]">
            Struktura darmowych licencji cyfrowych i zgodności międzynarodowej
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#DCE4E0] bg-[#F7FAF8] font-semibold text-[#43544B]">
                <th className="px-5 py-3">Standard / Licencja</th>
                <th className="px-5 py-3">Koszt licencyjny</th>
                <th className="px-5 py-3">Zakres regulacyjny w aplikacji</th>
                <th className="px-5 py-3">Podmiot odpowiedzialny</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EFEC]">
              {FREE_GLOBAL_COMPLIANCE_STANDARDS.map((item) => (
                <tr key={item.standard} className="hover:bg-[#FAFDFB]">
                  <td className="px-5 py-3 font-semibold text-[#0F1B15]">{item.standard}</td>
                  <td className="px-5 py-3 font-mono font-medium text-emerald-800">{item.fee}</td>
                  <td className="px-5 py-3 text-[#43544B]">{item.scope}</td>
                  <td className="px-5 py-3 text-[#25352D]">{item.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Editorial Showcase Split */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-lg border border-[#DCE4E0] bg-white lg:grid-cols-12">
        <div className="relative lg:col-span-6">
          {imgFailed ? (
            <div className="flex h-64 w-full items-center justify-center bg-[#EAF0EC] text-[#43544B] lg:h-full">
              <Store className="h-10 w-10 text-[#0F5A38]" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={ASSET_PHARMACY_INTERIOR}
              alt="Projekt wzorcowej licencyjnej apteki konopnej MMT z częścią konsultacyjną"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-64 w-full object-cover lg:h-full"
            />
          )}
        </div>
        <div className="flex flex-col justify-center p-6 lg:col-span-6 lg:p-8">
          <div className="text-xs font-medium text-[#0F5A38]">
            Projekty placówek „pod klucz” · Aktywny rynek: {jurisdictionDisplay}
          </div>
          <h2 className="mt-1.5 text-xl font-semibold text-[#0F1B15]">
            Sprzedaż licencyjna projektów aptek, klubów, coffeeshopów i kiosków
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#43544B]">
            MMT nie prowadzi własnych aptek ani placówek. Licencjobiorca otrzymuje spójny projekt
            strefy wydawczej, sejfu farmaceutycznego, zaplecza edukacyjno-badawczego, strefy
            konsumpcyjnej (wyłącznie tam, gdzie prawo lokalne na to zezwala) oraz bezpłatną
            integrację z cyfrowym silnikiem e-recept i flotą kurierów EV.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#E7ECE9] pt-4 text-xs">
            <div>
              <div className="text-[#64756C]">Status medyczny</div>
              <div className="mt-0.5 font-semibold text-[#0F1B15]">
                {activeSubRule ? activeSubRule.medicalStatus : activeCountry.medicalStatus}
              </div>
            </div>
            <div>
              <div className="text-[#64756C]">Status rekreacyjny</div>
              <div className="mt-0.5 font-semibold text-[#0F1B15]">
                {activeSubRule ? activeSubRule.recreationalStatus : activeCountry.recreationalStatus}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Global Formats Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F1B15]">
            02. Formaty placówek konopnych ({LICENSING_FORMATS.length})
          </h2>
          <span className="text-xs text-[#64756C]">
            Ocena zgodności automatyczna dla: {jurisdictionDisplay}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {LICENSING_FORMATS.map((fmt) => {
            const compat = checkFormatCompatibility(fmt);
            const isSelected = selectedFormatId === fmt.id;
            return (
              <article
                key={fmt.id}
                className={`flex flex-col rounded-lg border p-5 transition-colors ${
                  isSelected
                    ? 'border-[#0F5A38] bg-[#F2F8F5]'
                    : 'border-[#DCE4E0] bg-white hover:border-[#9EB2A7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#64756C]">
                  <span>{fmt.model}</span>
                  <span className="font-mono tabular-nums">min. {fmt.minAreaSqm} m²</span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[#0F1B15]">{fmt.name}</h3>

                <div className="mt-2 flex items-start gap-1.5 text-xs font-medium">
                  {compat.status === 'ALLOWED' ? (
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        compat.status === 'CBD_ONLY' ? 'text-amber-700' : 'text-red-700'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      compat.status === 'ALLOWED'
                        ? 'text-emerald-800'
                        : compat.status === 'CBD_ONLY'
                          ? 'text-amber-800'
                          : 'text-red-800'
                    }
                  >
                    {compat.text}
                  </span>
                </div>

                <ul className="mt-3 space-y-1 border-t border-[#E2EAE5] pt-3 text-xs leading-relaxed text-[#43544B]">
                  {fmt.zones.map((z) => (
                    <li key={z}>• {z}</li>
                  ))}
                </ul>

                <div className="mt-auto pt-4">
                  <div className="border-t border-[#E2EAE5] pt-3 text-xs">
                    <div className="text-[#64756C]">Szacunkowy budżet lokalu</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#0F1B15] tabular-nums">
                      {fmt.setupEstimateEur}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFormatId(fmt.id);
                      setAreaSqm(Math.max(fmt.minAreaSqm, areaSqm));
                    }}
                    className={`mt-3 w-full rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#0F5A38] bg-[#0F5A38] text-white'
                        : 'border-[#0F5A38] bg-white text-[#0F5A38] hover:bg-[#0F5A38] hover:text-white'
                    }`}
                  >
                    {isSelected ? 'Wybrano do wniosku' : 'Wybierz projekt placówki'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Global Licensed Couriers Scope Matrix */}
      <section className="overflow-hidden rounded-lg border border-[#DCE4E0] bg-white">
        <div className="flex items-center gap-2 border-b border-[#DCE4E0] px-6 py-4">
          <Truck className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0F1B15]">
            03. Globalny zakres kurierów licencjonowanych MMT
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#DCE4E0] bg-[#F7FAF8] font-semibold text-[#43544B]">
                <th className="px-5 py-3">Poziom kurierski</th>
                <th className="px-5 py-3">Zakres dostaw</th>
                <th className="px-5 py-3">Standard pojazdu</th>
                <th className="px-5 py-3">Wymagania i licencje</th>
                <th className="px-5 py-3">Sygnalizacja</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EFEC]">
              {GLOBAL_COURIER_TIERS.map((row) => (
                <tr key={row.tier} className="align-top hover:bg-[#FAFDFB]">
                  <td className="px-5 py-3.5 font-semibold text-[#0F1B15]">{row.tier}</td>
                  <td className="px-5 py-3.5 leading-relaxed text-[#43544B]">{row.scope}</td>
                  <td className="px-5 py-3.5 leading-relaxed text-[#43544B]">{row.vehicle}</td>
                  <td className="px-5 py-3.5 leading-relaxed text-[#43544B]">{row.requirements}</td>
                  <td className="px-5 py-3.5 leading-relaxed text-[#25352D]">{row.signaling}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Physical Format Inquiry Form */}
      <section className="rounded-lg border border-[#DCE4E0] bg-white p-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#0F5A38]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0F1B15]">
            Zapytanie o projekt architektoniczno-licencyjny ({jurisdictionDisplay})
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#64756C]">
          Wybrany format: <strong className="text-[#0F1B15]">{selectedFormat.name}</strong> ·{' '}
          {selectedCompat.text}
        </p>

        <form onSubmit={handleSubmitInquiry} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="lic-applicant" className="block text-xs font-medium text-[#25352D]">
              Nazwa firmy / inwestora / farmaceuty
            </label>
            <input
              id="lic-applicant"
              type="text"
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              placeholder="np. MedPharma Sp. z o.o."
              className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="lic-city" className="block text-xs font-medium text-[#25352D]">
              Miasto docelowe
            </label>
            <input
              id="lic-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="lic-area" className="block text-xs font-medium text-[#25352D]">
              Powierzchnia (m²)
            </label>
            <input
              id="lic-area"
              type="number"
              min={8}
              max={2000}
              value={areaSqm}
              onChange={(e) => setAreaSqm(Math.max(8, Number(e.target.value)))}
              className="mt-1 w-full rounded-lg border border-[#C4D0CA] px-3 py-2 font-mono text-sm text-[#0F1B15] tabular-nums focus:border-[#0F5A38] focus:outline-none"
            />
          </div>
          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F5A38] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B452B]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wyślij zapytanie</span>
            </button>
          </div>
        </form>

        {inquiries.length > 0 && (
          <div className="mt-5 border-t border-[#E7ECE9] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1B15]">
              <FileText className="h-3.5 w-3.5 text-[#0F5A38]" aria-hidden="true" />
              <span>Zarejestrowane zapytania projektowe ({inquiries.length})</span>
            </div>
            <ul className="mt-2 divide-y divide-[#E7ECE9] text-xs">
              {inquiries.map((inq) => (
                <li
                  key={inq.id}
                  className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#0F5A38]">{inq.id}</span> ·{' '}
                    <strong className="text-[#0F1B15]">{inq.applicantName}</strong> —{' '}
                    {inq.formatName} ({inq.city}, {inq.countryName} · {inq.areaSqm} m²)
                  </div>
                  <div className="text-[#64756C]">
                    {inq.eligibilityNote} · <span className="font-mono">{inq.createdAt}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};
