import React, { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  ClipboardCheck,
  ClipboardCopy,
  Headphones,
  Loader2,
  MessageSquare,
  PhoneCall,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import {
  formatMoneyFromPln,
  HOME_VISIT_EQUIPMENT_KIT,
  INITIAL_STAFFING_AGENCIES,
  PLATFORM_DIGITAL_LICENSES,
  type HomeVisitEquipmentItem,
  type StaffingAgencyRecord,
} from '../data/globalizationData';
import { ALL_COUNTRIES } from '../data/mmtData';
import type {
  AppTab,
  CountryCannabisProfile,
  CurrencyCode,
  JurisdictionCode,
  LanguageCode,
  LeaseReferralRecord,
} from '../types/mmt';

type SubSection = 'AGENCIES' | 'KIT' | 'ADVISORS' | 'LICENSES';
type AdvisorDesk = 'LEASING' | 'AGENCY' | 'TRAVEL' | 'TELEMED';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface HumanTicket {
  id: string;
  desk: AdvisorDesk;
  contactName: string;
  contactInfo: string;
  company: string;
  note: string;
  createdAt: string;
}

interface AgenciesAndAdvisorsViewProps {
  activeCountry: CountryCannabisProfile;
  language: LanguageCode;
  currency: CurrencyCode;
  onAddAgencyLeaseReferral: (record: LeaseReferralRecord) => void;
  onNavigate: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

const DESK_META: Record<
  AdvisorDesk,
  { label: string; short: string; intro: string; prompts: string[] }
> = {
  LEASING: {
    label: 'Doradca Leasingu EV',
    short: 'Leasing EV',
    intro:
      'Pomagam w uproszczonym leasingu bezpośrednim białych pojazdów EV (RAL 9003), chłodni 2–8°C z zamkiem PIN oraz wymogów oznakowania medycznego.',
    prompts: [
      'Jak działa uproszczony leasing 5 białych EV dla agencji opieki?',
      'Kto może legalnie używać sygnalizacji świetlnej i dźwiękowej?',
      'Czy MMT ponosi odpowiedzialność za umowę leasingową?',
    ],
  },
  AGENCY: {
    label: 'Agencje pracy i Licencje',
    short: 'Agencje & 0 EUR',
    intro:
      'Wspieram rejestrację agencji opiekunów seniorów (KRAZ / AÜG / BRREG), weryfikację OC, darmowe licencje cyfrowe MMT (0 EUR) i zestawy wizyt domowych.',
    prompts: [
      'Jakie dokumenty musi przedstawić agencja opiekunów z Polski lub Niemiec?',
      'Co zawiera obowiązkowy zestaw telemedyczny na wizytę domową?',
      'Jak wygląda podział odpowiedzialności między agencją a MMT?',
    ],
  },
  TRAVEL: {
    label: 'Podróże i Cło (Art. 75)',
    short: 'Podróże / Cło',
    intro:
      'Wyjaśniam procedury przewozu medycznej konopi i leków kontrolowanych (Schengen Art. 75, GIF, SÚKL, DMP/Tolletaten, zasady w krajach arabskich).',
    prompts: [
      'Jak załatwić zaświadczenie z Polski do Norwegii?',
      'Czy mogę wwieźć olejek CBD na przesiadkę w Dubaju?',
      'Ile dni zapasu obejmuje formularz Schengen Art. 75?',
    ],
  },
  TELEMED: {
    label: 'Koordynator Telemedycyny',
    short: 'Telemedycyna',
    intro:
      'Dobieram licencjonowanych lekarzy i pielęgniarki na wizyty domowe, konsultacje Live Video oraz rabaty dla emerytów i rencistów.',
    prompts: [
      'Jak połączyć opiekunkę w domu seniora z lekarzem online?',
      'Jakie zniżki przysługują emerytom i posiadaczom Karty Seniora?',
      'Jak przekazać e-receptę licencjonowanemu kurierowi?',
    ],
  },
};

const VEHICLE_TIERS = [
  {
    id: 'compact',
    label: 'Kompakt EV biały RAL 9003 (wizyty domowe / opiekun)',
    baseMonthlyPln: 1690,
    coldChain: false,
  },
  {
    id: 'coldvan',
    label: 'Van EV biały z kodowanym schowkiem 2–8°C (apteka / kurier)',
    baseMonthlyPln: 2390,
    coldChain: true,
  },
  {
    id: 'priority',
    label: 'Pojazd EV medyczny uprzywilejowany (dla uprawnionych klinik)*',
    baseMonthlyPln: 3150,
    coldChain: true,
  },
];

function renderInlineBold(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-semibold text-[#ECF9F6]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const AgenciesAndAdvisorsView: React.FC<AgenciesAndAdvisorsViewProps> = ({
  activeCountry,
  language,
  currency,
  onAddAgencyLeaseReferral,
  onNavigate,
  onNotify,
}) => {
  const [subSection, setSubSection] = useState<SubSection>('AGENCIES');

  // Staffing agency directory & quick onboarding
  const [agencies, setAgencies] = useState<StaffingAgencyRecord[]>(INITIAL_STAFFING_AGENCIES);
  const [newAgencyName, setNewAgencyName] = useState<string>('');
  const [newAgencyReg, setNewAgencyReg] = useState<string>('');
  const [newAgencyCountry, setNewAgencyCountry] = useState<JurisdictionCode>(activeCountry.code);
  const [newAgencyStaff, setNewAgencyStaff] = useState<number>(15);
  const [newAgencyFleet, setNewAgencyFleet] = useState<number>(3);
  const [newAgencyOc, setNewAgencyOc] = useState<string>('');
  const [newAgencyLiability, setNewAgencyLiability] = useState<boolean>(true);

  // Simplified agency EV fleet leasing calculator
  const [fleetCount, setFleetCount] = useState<number>(4);
  const [fleetTierId, setFleetTierId] = useState<string>('coldvan');
  const [fleetMonths, setFleetMonths] = useState<number>(36);
  const [fleetTaxId, setFleetTaxId] = useState<string>('PL5252819402');
  const [fleetLicenseId, setFleetLicenseId] = useState<string>('KRAZ-24819');
  const [windshieldMarking, setWindshieldMarking] = useState<boolean>(true);
  const [prioritySignals, setPrioritySignals] = useState<boolean>(false);
  const [directLeaseAccepted, setDirectLeaseAccepted] = useState<boolean>(true);

  // Home-visit telemedicine & nursing equipment kit verifier
  const [kitCategory, setKitCategory] = useState<'ALL' | HomeVisitEquipmentItem['category']>('ALL');
  const [verifiedKit, setVerifiedKit] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of HOME_VISIT_EQUIPMENT_KIT) {
      initial[item.id] = item.defaultVerified;
    }
    return initial;
  });

  // Live AI advisor chat
  const [desk, setDesk] = useState<AdvisorDesk>('LEASING');
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messagesByDesk, setMessagesByDesk] = useState<Record<AdvisorDesk, ChatMessage[]>>({
    LEASING: [
      {
        id: 'init-l',
        role: 'model',
        text: DESK_META.LEASING.intro,
        timestamp: 'Online',
      },
    ],
    AGENCY: [
      {
        id: 'init-a',
        role: 'model',
        text: DESK_META.AGENCY.intro,
        timestamp: 'Online',
      },
    ],
    TRAVEL: [
      {
        id: 'init-t',
        role: 'model',
        text: DESK_META.TRAVEL.intro,
        timestamp: 'Online',
      },
    ],
    TELEMED: [
      {
        id: 'init-m',
        role: 'model',
        text: DESK_META.TELEMED.intro,
        timestamp: 'Online',
      },
    ],
  });

  // Human partner callback tickets
  const [tickets, setTickets] = useState<HumanTicket[]>([]);
  const [tktName, setTktName] = useState<string>('');
  const [tktContact, setTktContact] = useState<string>('');
  const [tktCompany, setTktCompany] = useState<string>('');
  const [tktNote, setTktNote] = useState<string>('');

  const selectedTier =
    VEHICLE_TIERS.find((v) => v.id === fleetTierId) ?? VEHICLE_TIERS[1];

  const termMultiplier =
    fleetMonths === 24 ? 1.18 : fleetMonths === 36 ? 1 : fleetMonths === 48 ? 0.89 : 0.81;
  const volumeDiscount = fleetCount >= 10 ? 0.9 : fleetCount >= 5 ? 0.95 : 1;
  const monthlyPerCarPln = Math.round(
    (selectedTier.baseMonthlyPln + (prioritySignals ? 260 : 0)) *
      termMultiplier *
      volumeDiscount
  );
  const totalFleetMonthlyPln = monthlyPerCarPln * fleetCount;

  const verifiedCount = useMemo(
    () => HOME_VISIT_EQUIPMENT_KIT.filter((i) => verifiedKit[i.id]).length,
    [verifiedKit]
  );
  const kitPercent = Math.round((verifiedCount / HOME_VISIT_EQUIPMENT_KIT.length) * 100);
  const totalKitPln = useMemo(
    () => HOME_VISIT_EQUIPMENT_KIT.reduce((s, i) => s + i.unitCostPln, 0),
    []
  );
  const missingKitPln = useMemo(
    () =>
      HOME_VISIT_EQUIPMENT_KIT.filter((i) => !verifiedKit[i.id]).reduce(
        (s, i) => s + i.unitCostPln,
        0
      ),
    [verifiedKit]
  );

  const visibleKitItems = useMemo(
    () =>
      kitCategory === 'ALL'
        ? HOME_VISIT_EQUIPMENT_KIT
        : HOME_VISIT_EQUIPMENT_KIT.filter((i) => i.category === kitCategory),
    [kitCategory]
  );

  const handleRegisterAgency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgencyName.trim() || !newAgencyReg.trim() || !newAgencyOc.trim()) {
      onNotify('Uzupełnij nazwę agencji, numer rejestru (KRAZ/AÜG/NIP) oraz polisę OC.');
      return;
    }
    if (!newAgencyLiability) {
      onNotify('Wymagana jest akceptacja klauzuli pełnej odpowiedzialności zawodowej i kadrowej.');
      return;
    }
    const created: StaffingAgencyRecord = {
      id: `AGN-${newAgencyCountry}-${Math.floor(400 + Math.random() * 599)}`,
      agencyName: newAgencyName.trim(),
      registryCode: newAgencyReg.trim(),
      countryCode: newAgencyCountry,
      activeCaregivers: Math.max(1, newAgencyStaff),
      evFleetRequested: Math.max(0, newAgencyFleet),
      insuranceOcPolicy: newAgencyOc.trim(),
      status: 'Zweryfikowana · Licencja 0 EUR',
      liabilityAccepted: true,
      verifiedKitPercent: kitPercent,
    };
    setAgencies((prev) => [created, ...prev]);
    setNewAgencyName('');
    setNewAgencyReg('');
    setNewAgencyOc('');
    onNotify(
      `Zarejestrowano agencję ${created.agencyName} (${created.id}) z darmową licencją cyfrową 0 EUR.`
    );
  };

  const handleSubmitFleetLease = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fleetTaxId.trim() || !fleetLicenseId.trim()) {
      onNotify('Podaj NIP/VAT oraz numer rejestru agencji lub licencji medycznej.');
      return;
    }
    if (!directLeaseAccepted) {
      onNotify('Potwierdź, że umowa leasingu zawierana jest bezpośrednio z leasingodawcą.');
      return;
    }
    const record: LeaseReferralRecord = {
      id: `LSE-FL-${Date.now().toString().slice(-5)}`,
      taxId: fleetTaxId.trim(),
      licenseId: fleetLicenseId.trim(),
      entitySegment: `Agencja opieki / kadra medyczna (${fleetCount} szt. · ${fleetMonths} mies.)`,
      vehicleType: `${selectedTier.label} × ${fleetCount}`,
      isWhiteMedicalBody: true,
      windshieldMarking,
      codedColdCompartment: selectedTier.coldChain,
      lightAndSoundSignals: prioritySignals,
      monthlyEstimatePln: totalFleetMonthlyPln,
      countryName: activeCountry.countryName,
      countryCode: activeCountry.code,
      submittedAt: new Date().toLocaleString('pl-PL'),
      directContractAccepted: true,
    };
    onAddAgencyLeaseReferral(record);
    onNotify(
      `Przekazano wniosek flotowy ${record.id} (${fleetCount}× biały EV, ${formatMoneyFromPln(
        totalFleetMonthlyPln,
        currency
      )}/mies.) bezpośrednio do partnera leasingowego.`
    );
  };

  const handleCopyKitReport = async () => {
    const statusLine =
      verifiedCount === HOME_VISIT_EQUIPMENT_KIT.length
        ? 'GOTOWY DO WIZYTY DOMOWEJ (100%)'
        : `WYMAGA UZUPEŁNIENIA (${verifiedCount}/${HOME_VISIT_EQUIPMENT_KIT.length} · ${kitPercent}%)`;
    const lines = [
      `MMT MEDICAL — Raport weryfikacji sprzętu telemedycznego i wizyt domowych`,
      `Status: ${statusLine}`,
      `Jurysdykcja: ${activeCountry.countryName} (${activeCountry.code})`,
      `Data: ${new Date().toLocaleString('pl-PL')}`,
      '',
      ...HOME_VISIT_EQUIPMENT_KIT.map(
        (i) =>
          `${verifiedKit[i.id] ? '[OK]' : '[BRAK]'} ${i.name} (${i.standard}) — ${formatMoneyFromPln(
            i.unitCostPln,
            currency
          )}`
      ),
      '',
      `Łączna wartość zestawu: ${formatMoneyFromPln(totalKitPln, currency)} | Koszt braków: ${formatMoneyFromPln(
        missingKitPln,
        currency
      )}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      onNotify('Skopiowano raport weryfikacji sprzętu (CE / MDR) do schowka.');
    } catch {
      onNotify('Brak dostępu do schowka — zapisz status ręcznie.');
    }
  };

  const sendAdvisorMessage = async (textOverride?: string) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || chatLoading) return;

    const nowLabel = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: nowLabel,
    };
    const priorHistory = messagesByDesk[desk]
      .filter((m) => !m.id.startsWith('init-'))
      .map((m) => ({ role: m.role, text: m.text }));

    setMessagesByDesk((prev) => ({
      ...prev,
      [desk]: [...prev[desk], userMsg],
    }));
    setChatInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/advisor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          desk,
          message: text,
          history: priorHistory,
          countryName: activeCountry.countryName,
          currency,
          language,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Błąd serwera (${res.status}).`);
      }
      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Brak treści odpowiedzi.',
        timestamp: new Date().toLocaleTimeString('pl-PL', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessagesByDesk((prev) => ({
        ...prev,
        [desk]: [...prev[desk], botMsg],
      }));
    } catch (err: unknown) {
      setChatError(
        err instanceof Error ? err.message : 'Błąd połączenia z doradcą AI.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tktName.trim() || !tktContact.trim() || !tktNote.trim()) {
      onNotify('Wypełnij imię i nazwisko, telefon/e-mail oraz opis sprawy.');
      return;
    }
    const created: HumanTicket = {
      id: `TKT-${Date.now().toString().slice(-5)}`,
      desk,
      contactName: tktName.trim(),
      contactInfo: tktContact.trim(),
      company: tktCompany.trim() || 'Zgłoszenie indywidualne',
      note: tktNote.trim(),
      createdAt: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setTickets((prev) => [created, ...prev]);
    setTktName('');
    setTktContact('');
    setTktCompany('');
    setTktNote('');
    onNotify(`Wysłano zgłoszenie ${created.id} do partnera (${DESK_META[desk].short}).`);
  };

  const currentMessages = messagesByDesk[desk];

  return (
    <div className="space-y-5">
      {/* Header & Section Tabs */}
      <section className="mmt-panel rounded-xl px-5 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#34E8B4] uppercase">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Agencje Opieki · Leasing Flotowy · Sprzęt CE · Doradcy AI</span>
            </div>
            <p className="mt-1 text-xs text-[#9EC2BD]">
              Uproszczony panel wdrożeniowy dla agencji opiekunów seniorów, klinik i firm kurierskich
              — darmowa licencja cyfrowa MMT (0 EUR) z pełną odpowiedzialnością po stronie
              zarejestrowanego podmiotu.
            </p>
          </div>
          <div className="font-mono text-xs text-[#8EB6B1] tabular-nums">
            Waluta: <strong className="text-[#34E8B4]">{currency}</strong> · Kraj:{' '}
            <strong className="text-[#ECF9F6]">{activeCountry.code}</strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-t border-[#143D42] pt-2">
          {(
            [
              { id: 'AGENCIES', label: 'Agencje i leasing EV', icon: Building2 },
              {
                id: 'KIT',
                label: `Weryfikator sprzętu (${verifiedCount}/${HOME_VISIT_EQUIPMENT_KIT.length})`,
                icon: ClipboardCheck,
              },
              { id: 'ADVISORS', label: 'Doradcy AI i kontakt', icon: Headphones },
              { id: 'LICENSES', label: 'Tarcza licencyjna (0 EUR)', icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubSection(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#2EE6A6] text-[#34E8B4]'
                    : 'border-transparent text-[#8EB6B1] hover:text-[#ECF9F6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: AGENCIES & SIMPLIFIED EV FLEET LEASING */}
      {subSection === 'AGENCIES' && (
        <div className="space-y-5">
          {/* Verified Staffing Agencies Table */}
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#ECF9F6]">
                Zarejestrowane agencje opiekunów i kadry medycznej ({agencies.length})
              </h2>
              <span className="text-[11px] text-[#7BA5A0]">
                Weryfikacja 3-etapowa: rejestr KRAZ/AÜG · polisa OC · akceptacja odpowiedzialności
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b border-[#143D42] bg-[#05181C] text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Agencja</th>
                    <th className="px-4 py-2.5">Rejestr / NIP</th>
                    <th className="px-4 py-2.5">Kraj</th>
                    <th className="px-4 py-2.5 text-right">Opiekunowie</th>
                    <th className="px-4 py-2.5 text-right">Flota EV</th>
                    <th className="px-4 py-2.5">Polisa OC</th>
                    <th className="px-4 py-2.5 text-right">Sprzęt CE</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12383D]">
                  {agencies.map((ag) => (
                    <tr key={ag.id} className="hover:bg-[#0A262B]/60">
                      <td className="px-4 py-3 font-semibold text-[#ECF9F6]">
                        <div>{ag.agencyName}</div>
                        <div className="font-mono text-[10px] font-normal text-[#6F9A95]">
                          {ag.id}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#C6E2DE]">
                        {ag.registryCode}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#34E8B4]">{ag.countryCode}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECF9F6]">
                        {ag.activeCaregivers}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECF9F6]">
                        {ag.evFleetRequested} szt.
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#A8CBC6]">
                        {ag.insuranceOcPolicy}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#34E8B4]">
                        {ag.verifiedKitPercent}%
                      </td>
                      <td className="px-4 py-3 text-[11px] font-medium text-[#34E8B4]">
                        {ag.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Fast Agency Onboarding Form */}
            <form
              onSubmit={handleRegisterAgency}
              className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6"
            >
              <div className="border-b border-[#164448] pb-3">
                <div className="text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  Szybkie wdrożenie (0 EUR)
                </div>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  Zarejestruj agencję pracy (seniorzy / pielęgniarki)
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Pełna nazwa agencji / podmiotu
                  </label>
                  <input
                    type="text"
                    value={newAgencyName}
                    onChange={(e) => setNewAgencyName(e.target.value)}
                    placeholder="np. MedCare Senior Staffing Sp. z o.o."
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Numer rejestru (KRAZ / AÜG / NIP)
                  </label>
                  <input
                    type="text"
                    value={newAgencyReg}
                    onChange={(e) => setNewAgencyReg(e.target.value)}
                    placeholder="np. KRAZ-31209 / NIP ..."
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Kraj rejestracji
                  </label>
                  <select
                    value={newAgencyCountry}
                    onChange={(e) => setNewAgencyCountry(e.target.value as JurisdictionCode)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {ALL_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.countryName} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Liczba opiekunów / pielęgniarek
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={newAgencyStaff}
                    onChange={(e) => setNewAgencyStaff(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Potrzebne auta EV (RAL 9003)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={newAgencyFleet}
                    onChange={(e) => setNewAgencyFleet(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 font-mono text-xs text-[#ECF9F6] tabular-nums focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Numer ważnej polisy OC działalności i kadry
                  </label>
                  <input
                    type="text"
                    value={newAgencyOc}
                    onChange={(e) => setNewAgencyOc(e.target.value)}
                    placeholder="np. PZU-MED-884120 (min. 1 mln EUR)"
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#164448] bg-[#05181C] p-3 text-[11px] leading-relaxed text-[#C6E2DE]">
                <input
                  type="checkbox"
                  checked={newAgencyLiability}
                  onChange={(e) => setNewAgencyLiability(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                />
                <span>
                  Oświadczam, że agencja posiada wymagane licencje zatrudnienia oraz ponosi{' '}
                  <strong className="text-[#ECF9F6]">
                    100% odpowiedzialności prawnej, kadrowej, medycznej i podatkowej
                  </strong>{' '}
                  za delegowanych opiekunów i pielęgniarki. MMT udostępnia wyłącznie system cyfrowy.
                </span>
              </label>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] transition-colors hover:bg-[#49F0B6]"
              >
                Aktywuj darmową licencję agencji (0 EUR)
              </button>
            </form>

            {/* Simplified Agency EV Fleet Leasing Calculator */}
            <form
              onSubmit={handleSubmitFleetLease}
              className="mmt-panel space-y-3 rounded-xl p-5 xl:col-span-6"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#164448] pb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                    <Car className="h-3.5 w-3.5" />
                    <span>Uproszczony leasing flotowy EV</span>
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                    Kalkulator białych pojazdów medycznych (RAL 9003)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('LEASING_COMPLIANCE')}
                  className="shrink-0 rounded-md border border-[#2EE6A6]/50 bg-[#082A27] px-2.5 py-1 text-[10.5px] font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                >
                  Porównaj 6 marek →
                </button>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                  Standard zabudowy pojazdu
                </label>
                <select
                  value={fleetTierId}
                  onChange={(e) => setFleetTierId(e.target.value)}
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {VEHICLE_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#9EC2BD]">
                    <span>Liczba pojazdów</span>
                    <strong className="font-mono text-[#34E8B4] tabular-nums">
                      {fleetCount} szt.
                      {volumeDiscount < 1 && ` (−${Math.round((1 - volumeDiscount) * 100)}%)`}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    value={fleetCount}
                    onChange={(e) => setFleetCount(Number(e.target.value))}
                    className="w-full accent-[#2EE6A6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Okres finansowania
                  </label>
                  <select
                    value={fleetMonths}
                    onChange={(e) => setFleetMonths(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {[24, 36, 48, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} miesięcy
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    NIP / VAT UE podmiotu
                  </label>
                  <input
                    type="text"
                    value={fleetTaxId}
                    onChange={(e) => setFleetTaxId(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-1.5 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Nr licencji / KRAZ / RPWDL
                  </label>
                  <input
                    type="text"
                    value={fleetLicenseId}
                    onChange={(e) => setFleetLicenseId(e.target.value)}
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-1.5 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#C6E2DE]">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={windshieldMarking}
                    onChange={(e) => setWindshieldMarking(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span>Oznaczenie na szybie „ZAOPATRZENIE · MEDYCYNA” (RAL 9003)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prioritySignals}
                    onChange={(e) => setPrioritySignals(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                  />
                  <span>
                    Sygnalizacja świetlna i dźwiękowa{' '}
                    <span className="text-[#7BA5A0]">(wyłącznie z zezwoleniem MSWiA / krajowym)</span>
                  </span>
                </label>
              </div>

              {/* Rate Summary */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#2EE6A6]/40 bg-[#062225] p-3.5 font-mono tabular-nums">
                <div>
                  <div className="text-[10px] tracking-wider text-[#8EB6B1] uppercase">
                    Rata za 1 pojazd / mies.
                  </div>
                  <div className="mt-0.5 text-base font-bold text-[#ECF9F6]">
                    {formatMoneyFromPln(monthlyPerCarPln, currency)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] tracking-wider text-[#8EB6B1] uppercase">
                    Razem flota ({fleetCount} szt.)
                  </div>
                  <div className="mt-0.5 text-base font-bold text-[#34E8B4]">
                    {formatMoneyFromPln(totalFleetMonthlyPln, currency)}
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#9EC2BD]">
                <input
                  type="checkbox"
                  checked={directLeaseAccepted}
                  onChange={(e) => setDirectLeaseAccepted(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-[#2EE6A6]"
                />
                <span>
                  Umowa leasingu zawierana jest bezpośrednio{' '}
                  <strong className="text-[#ECF9F6]">agencja ↔ leasingodawca</strong>. MMT nie jest
                  stroną finansową ani gwarantem spłaty.
                </span>
              </label>

              <button
                type="submit"
                className="w-full rounded-lg border border-[#2EE6A6] bg-[#0B3530] px-4 py-2.5 text-xs font-bold text-[#34E8B4] transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                Wyślij wniosek bezpośrednio do leasingodawcy
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: HOME-VISIT TELEMEDICINE & NURSING EQUIPMENT VERIFIER */}
      {subSection === 'KIT' && (
        <section className="mmt-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#164448] pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#34E8B4]">
                <Stethoscope className="h-4 w-4" />
                <span>Standard wyposażenia CE / MDR klasa IIa · Wizyty domowe i telemedycyna</span>
              </div>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[#ECF9F6]">
                {verifiedCount === HOME_VISIT_EQUIPMENT_KIT.length
                  ? 'GOTOWY DO WIZYTY DOMOWEJ (100%)'
                  : `Weryfikacja zestawu opiekuna — brakuje ${
                      HOME_VISIT_EQUIPMENT_KIT.length - verifiedCount
                    } poz.`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const allTrue: Record<string, boolean> = {};
                  for (const i of HOME_VISIT_EQUIPMENT_KIT) allTrue[i.id] = true;
                  setVerifiedKit(allTrue);
                  onNotify('Zaznaczono wszystkie 9 pozycji jako zweryfikowane.');
                }}
                className="rounded-lg border border-[#1E595F] bg-[#061C20] px-3 py-2 text-xs font-medium text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
              >
                Zaznacz wszystko
              </button>
              <button
                type="button"
                onClick={() => void handleCopyKitReport()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                <span>Kopiuj raport weryfikacji</span>
              </button>
            </div>
          </div>

          {/* 9-Segment Tactical Readiness Bar (zero inline styles!) */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#143D42] bg-[#05181C] p-4 sm:grid-cols-12 sm:items-center">
            <div className="space-y-2 sm:col-span-6">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9EC2BD]">Gotowość zestawu</span>
                <span className="font-mono font-bold text-[#34E8B4] tabular-nums">
                  {verifiedCount}/{HOME_VISIT_EQUIPMENT_KIT.length} ({kitPercent}%)
                </span>
              </div>
              <div className="grid grid-cols-9 gap-1.5">
                {HOME_VISIT_EQUIPMENT_KIT.map((item) => (
                  <div
                    key={item.id}
                    title={item.name}
                    className={`h-2.5 rounded-sm transition-colors ${
                      verifiedKit[item.id] ? 'bg-[#2EE6A6]' : 'bg-[#143B40]'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="font-mono text-xs tabular-nums sm:col-span-3 sm:text-right">
              <div className="text-[10px] text-[#7BA5A0] uppercase">Wartość zestawu</div>
              <div className="font-bold text-[#ECF9F6]">
                {formatMoneyFromPln(totalKitPln, currency)}
              </div>
            </div>
            <div className="font-mono text-xs tabular-nums sm:col-span-3 sm:text-right">
              <div className="text-[10px] text-[#7BA5A0] uppercase">Koszt brakujących</div>
              <div
                className={`font-bold ${missingKitPln === 0 ? 'text-[#34E8B4]' : 'text-amber-300'}`}
              >
                {formatMoneyFromPln(missingKitPln, currency)}
              </div>
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'Telemedycyna', 'Diagnostyka', 'Transport 2–8°C', 'Opieka senioralna'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setKitCategory(cat)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    kitCategory === cat
                      ? 'border-[#2EE6A6] bg-[#2EE6A6]/18 text-[#34E8B4]'
                      : 'border-[#18484D] bg-[#061B1F] text-[#8EB6B1] hover:text-[#ECF9F6]'
                  }`}
                >
                  {cat === 'ALL' ? 'Wszystkie (9)' : cat}
                </button>
              )
            )}
          </div>

          {/* Checklist Rows */}
          <div className="divide-y divide-[#12383D]">
            {visibleKitItems.map((item) => {
              const checked = Boolean(verifiedKit[item.id]);
              return (
                <label
                  key={item.id}
                  className="flex cursor-pointer flex-col justify-between gap-2 py-3 transition-colors hover:bg-[#09252A]/60 sm:flex-row sm:items-center sm:px-2"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setVerifiedKit((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="mt-1 h-4 w-4 rounded accent-[#2EE6A6]"
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#ECF9F6]">{item.name}</div>
                      <div className="mt-0.5 text-[11px] text-[#8EB6B1]">
                        {item.category} · <span className="font-mono">{item.standard}</span> ·{' '}
                        {item.requiredFor}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pl-7 font-mono text-xs tabular-nums sm:pl-0">
                    <span className="text-[#C6E2DE]">
                      {formatMoneyFromPln(item.unitCostPln, currency)}
                    </span>
                    <span
                      className={`w-24 text-right text-[11px] font-semibold ${
                        checked ? 'text-[#34E8B4]' : 'text-amber-300'
                      }`}
                    >
                      {checked ? 'ZWERYFIK.' : 'DO ZAKUPU'}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: AI ADVISORS + HUMAN PARTNER DESK */}
      {subSection === 'ADVISORS' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Interactive AI Advisor Chat */}
          <section className="mmt-panel flex flex-col rounded-xl p-5 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#2EE6A6]" />
                <h2 className="font-display text-base font-bold text-[#ECF9F6]">
                  Centrum Doradców AI MMT (24/7)
                </h2>
              </div>
              <span className="font-mono text-[10.5px] text-[#7BA5A0]">
                {language} · {currency} · {activeCountry.code}
              </span>
            </div>

            {/* 4 Desk Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['LEASING', 'AGENCY', 'TRAVEL', 'TELEMED'] as AdvisorDesk[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDesk(d);
                    setChatError(null);
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                    desk === d
                      ? 'border-[#2EE6A6] bg-[#0B3530] text-[#34E8B4]'
                      : 'border-[#18484D] bg-[#05181C] text-[#9BC1BC] hover:text-[#ECF9F6]'
                  }`}
                >
                  {DESK_META[d].short}
                </button>
              ))}
            </div>

            {/* Messages Window */}
            <div className="mt-3 flex h-[310px] flex-col gap-2.5 overflow-y-auto rounded-xl border border-[#143D42] bg-[#041418] p-3.5">
              {currentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'self-end bg-[#2EE6A6] font-medium text-[#031915]'
                      : 'self-start border border-[#17464B] bg-[#082226] text-[#D2EAE6]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">
                    {msg.role === 'model' ? renderInlineBold(msg.text) : msg.text}
                  </div>
                  <div
                    className={`mt-1 font-mono text-[9.5px] ${
                      msg.role === 'user' ? 'text-[#05352A]' : 'text-[#6A948F]'
                    }`}
                  >
                    {msg.role === 'user' ? 'Ty' : DESK_META[desk].label} · {msg.timestamp}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[#17464B] bg-[#082226] px-3 py-2 text-xs text-[#9EC2BD]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2EE6A6]" />
                  <span>Doradca AI przygotowuje odpowiedź...</span>
                </div>
              )}
            </div>

            {chatError && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-rose-400/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{chatError}</span>
              </div>
            )}

            {/* Quick Prompt Chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {DESK_META[desk].prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={chatLoading}
                  onClick={() => void sendAdvisorMessage(p)}
                  className="rounded-md border border-[#194A50] bg-[#061C20] px-2.5 py-1 text-[10.5px] text-[#9BC1BC] hover:border-[#2EE6A6] hover:text-[#ECF9F6] disabled:opacity-50"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void sendAdvisorMessage();
              }}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Zapytaj: ${DESK_META[desk].label}...`}
                className="flex-1 rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Wyślij</span>
              </button>
            </form>
          </section>

          {/* Direct Human Partner Escalation Form + Ticket Log */}
          <section className="mmt-panel flex flex-col justify-between rounded-xl p-5 xl:col-span-5">
            <form onSubmit={handleSubmitTicket} className="space-y-3">
              <div className="border-b border-[#164448] pb-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#34E8B4] uppercase">
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>Bezpośredni kontakt z partnerem</span>
                </div>
                <h3 className="mt-0.5 font-display text-base font-bold text-[#ECF9F6]">
                  Zamów rozmowę z doradcą ({DESK_META[desk].short})
                </h3>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                  Imię i nazwisko
                </label>
                <input
                  type="text"
                  value={tktName}
                  onChange={(e) => setTktName(e.target.value)}
                  placeholder="np. Anna Nowak"
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Telefon lub e-mail
                  </label>
                  <input
                    type="text"
                    value={tktContact}
                    onChange={(e) => setTktContact(e.target.value)}
                    placeholder="+48 600 ... / e-mail"
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                    Firma / Klinika / Agencja
                  </label>
                  <input
                    type="text"
                    value={tktCompany}
                    onChange={(e) => setTktCompany(e.target.value)}
                    placeholder="opcjonalnie"
                    className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#9EC2BD]">
                  Krótki opis sprawy
                </label>
                <textarea
                  rows={3}
                  value={tktNote}
                  onChange={(e) => setTktNote(e.target.value)}
                  placeholder="np. Potrzebujemy 6 białych pojazdów EV dla opiekunek w DE/NO lub pomoc z licencją apteki konopnej..."
                  className="w-full rounded-lg border border-[#1D545A] bg-[#05181C] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2EE6A6] bg-[#0B3530] px-4 py-2 text-xs font-bold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Przekaż zgłoszenie (SLA: 2h robocze)</span>
              </button>
            </form>

            <div className="mt-4 border-t border-[#143D42] pt-3">
              <div className="text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                Wysłane zgłoszenia w sesji ({tickets.length})
              </div>
              {tickets.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#6F9A95]">
                  Brak wysłanych zgłoszeń. Po wypełnieniu formularza numer sprawy pojawi się tutaj.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {tickets.map((tk) => (
                    <li
                      key={tk.id}
                      className="rounded-lg border border-[#17464B] bg-[#05181C] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono text-[10.5px]">
                        <span className="font-bold text-[#34E8B4]">
                          {tk.id} · {DESK_META[tk.desk].short}
                        </span>
                        <span className="text-[#7BA5A0]">{tk.createdAt}</span>
                      </div>
                      <div className="mt-0.5 font-medium text-[#ECF9F6]">
                        {tk.contactName} ({tk.company})
                      </div>
                      <div className="truncate text-[11px] text-[#9EC2BD]">{tk.note}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PLATFORM DIGITAL LICENSES & LIABILITY SHIELD */}
      {subSection === 'LICENSES' && (
        <div className="space-y-5">
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-[#ECF9F6]">
                  Pakiet cyfrowych licencji uruchomieniowych MMT (Software-Only)
                </h2>
                <p className="text-xs text-[#9EC2BD]">
                  Architektura prawna oddzielająca twórcę oprogramowania (MMT / Holding MTC) od
                  odpowiedzialności medycznej, zawodowej, celnej i leasingowej.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('LICENSING_GLOBAL')}
                className="rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
              >
                Wystaw certyfikat SHA (0 EUR)
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-[#143D42] bg-[#05181C] text-[10.5px] font-semibold tracking-wider text-[#7BA5A0] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Kod licencji</th>
                    <th className="px-4 py-2.5">Zakres i tytuł</th>
                    <th className="px-4 py-2.5">Opłata</th>
                    <th className="px-4 py-2.5">Podmiot zobowiązany</th>
                    <th className="px-4 py-2.5">Podział odpowiedzialności</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12383D]">
                  {PLATFORM_DIGITAL_LICENSES.map((lic) => (
                    <tr key={lic.code} className="hover:bg-[#0A262B]/60">
                      <td className="px-4 py-3 font-mono text-[11px] font-bold text-[#34E8B4]">
                        {lic.code}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#ECF9F6]">{lic.title}</td>
                      <td className="px-4 py-3 font-mono text-[#8CEFD0] whitespace-nowrap">
                        {lic.fee}
                      </td>
                      <td className="px-4 py-3 text-[#C6E2DE]">{lic.holder}</td>
                      <td className="px-4 py-3 leading-relaxed text-[#9EC2BD]">{lic.liability}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="mmt-panel rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#34E8B4] uppercase">
                <CheckCircle2 className="h-4 w-4" />
                <span>Rola MMT (Twórca systemu cyfrowego)</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#C6E2DE]">
                <li>• Dostarcza wyłącznie platformę teleinformatyczną SaaS (0 EUR licencja cyfrowa).</li>
                <li>• Automatyzuje przełączanie widoków, blokad wysyłkowych i ostrzeżeń celnych.</li>
                <li>• Nie prowadzi własnych klinik, aptek, klubów konopnych ani działalności leczniczej.</li>
                <li>• Nie jest stroną umów leasingowych, kredytowych ani przewozowych.</li>
              </ul>
            </div>

            <div className="mmt-panel rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase">
                <ShieldAlert className="h-4 w-4" />
                <span>Odpowiedzialność podmiotów zarejestrowanych (100%)</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#C6E2DE]">
                <li>• Kliniki i lekarze odpowiadają za diagnozę, e-recepty, dawkowanie i Art. 75 Schengen.</li>
                <li>• Agencje pracy odpowiadają za legalność zatrudnienia, dyplomy i polisy OC opiekunów.</li>
                <li>• Kurierzy i apteki odpowiadają za wydanie leku, wiek 18+/21+ oraz łańcuch 2–8°C.</li>
                <li>• Naruszenie prawa uruchamia automatyczny 5-stopniowy protokół blokady i sankcji.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
