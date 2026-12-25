export interface ExclusivePharmacyTerritoryOffer {
  id: string;
  tierCode: string;
  title: string;
  regionLabel: string;
  exclusivityScope: string;
  entryFeePln: number;
  licenseFeePln: number;
  deposit20Pln: number;
  balance80Pln: number;
  monthlyFeePln: number;
  turnoverPercent: number;
  compareLocalEntryPln: number;
  compareLocalLicensePln: number;
  includedBenefits: string[];
  pharmacyRequirements: string[];
}

export const EXCLUSIVE_PHARMACY_OFFERS: ExclusivePharmacyTerritoryOffer[] = [
  {
    id: 'excl-city-hub',
    tierCode: 'RX-EXCL-CITY',
    title: 'Wyłączność Miejska — Apteka Stacjonarna (Hub e-Recept)',
    regionLabel: 'Wybrane miasto / aglomeracja (promień 15 km)',
    exclusivityScope: '1 wyłączna apteka partnerska na strefę miejską w systemie e-Recept MMT',
    entryFeePln: 145000,
    licenseFeePln: 390000,
    deposit20Pln: 78000,
    balance80Pln: 312000,
    monthlyFeePln: 9800,
    turnoverPercent: 6.5,
    compareLocalEntryPln: 18000,
    compareLocalLicensePln: 65000,
    includedBenefits: [
      'Wyłączność realizacji recept e-Rx przekazywanych przez kurierów medycznych MMT w strefie',
      'Automatyczne rozliczenia escrow (subkonto platformy → karta natychmiastowa lub termin B2B)',
      'Priorytetowa integracja z lekarzami (PWZ), wideoporadami i zamówieniami OTC',
      'Wspólny marketing globalny + dostęp do hurtowni wyposażenia medycznego i chłodni 2–8°C',
    ],
    pharmacyRequirements: [
      'Czynna apteka stacjonarna z koncesją i uprawnieniami do leków receptowych / kontrolowanych',
      'Obsługa odbiorów kurierskich z plombą QR oraz utrzymanie łańcucha chłodniczego 2–8°C',
      'Pełna odpowiedzialność koncesyjna, podatkowa i farmaceutyczna po stronie apteki',
    ],
  },
  {
    id: 'excl-region-hub',
    tierCode: 'RX-EXCL-REGION',
    title: 'Wyłączność Wojewódzka / Regionalna — Sieć Aptek Partnerskich',
    regionLabel: 'Cały region / województwo / land',
    exclusivityScope: 'Wyłączne prawo obsługi e-Recept i hubów kurierskich dla całego regionu',
    entryFeePln: 320000,
    licenseFeePln: 890000,
    deposit20Pln: 178000,
    balance80Pln: 712000,
    monthlyFeePln: 19500,
    turnoverPercent: 5.5,
    compareLocalEntryPln: 35000,
    compareLocalLicensePln: 120000,
    includedBenefits: [
      'Blokada konkurencyjnych punktów stacjonarnych w sieci MMT na terenie całego regionu',
      'Umowa terminowa B2B na hurtowe dostawy sprzętu medyczno-pielęgniarskiego i zestawów QR',
      'Dedykowany strumień teleporad od niezależnych lekarzy i pielęgniarek z całego świata',
      'Możliwość podłączenia wielu własnych punktów aptecznych w ramach jednego kontraktu',
    ],
    pharmacyRequirements: [
      'Minimum 2 czynne apteki stacjonarne lub centrum dystrybucyjne z chłodnią 2–8°C',
      'Zdolność kredytowa do rozliczeń terminowych B2B z kurierami medycznymi',
      'Weryfikacja zgodności z lokalnym prawem farmaceutycznym kraju docelowego',
    ],
  },
  {
    id: 'excl-country-hub',
    tierCode: 'RX-EXCL-COUNTRY',
    title: 'Wyłączność Krajowa — Master Partner Farmaceutyczny',
    regionLabel: '1 wybrany kraj z bazy 192 państw',
    exclusivityScope: 'Jedyny krajowy operator apteczny e-Recept w globalnym ekosystemie MMT',
    entryFeePln: 750000,
    licenseFeePln: 2100000,
    deposit20Pln: 420000,
    balance80Pln: 1680000,
    monthlyFeePln: 42000,
    turnoverPercent: 4.5,
    compareLocalEntryPln: 55000,
    compareLocalLicensePln: 185000,
    includedBenefits: [
      'Wyłączność krajowa na obsługę stacjonarnych aptek i dystrybucję recept transgranicznych',
      'Dedykowany leasing floty EV/chłodni 2–8°C na preferencyjnych marżach partnerskich',
      'Pierwszeństwo przy współtworzeniu stałych klinik i aptek konopnych MTC po osiągnięciu skali',
      'Pełny pakiet API escrow, rozliczeń subkont oraz hurtowego zaopatrzenia medycznego',
    ],
    pharmacyRequirements: [
      'Licencja ogólnokrajowej sieci aptecznej lub hurtowni farmaceutycznej (GDP)',
      'Zespół ds. compliance oraz gwarancja ciągłości zapasów w ramach systemu JIT',
      'Gotowość do obsługi wielojęzycznej pacjentów i kurierów medycznych',
    ],
  },
];

export const TELEMED_PROVIDER_PROFILES = [
  {
    id: 'prov-doc',
    roleType: 'DOCTOR' as const,
    roleLabel: 'Lekarz / Doktor (PWZ)',
    serviceLabel: 'Wideokonsultacja lekarska + weryfikacja i e-recepta',
    defaultPricePln: 199,
    platformFeePercent: 22,
    medicSharePercent: 78,
    scheduleNote: 'Pracuje kiedy chce — samodzielnie ustawia okienka dyżurów w systemie',
  },
  {
    id: 'prov-nurse',
    roleType: 'NURSE_CAREGIVER' as const,
    roleLabel: 'Pielęgniarka / Opiekun medyczny',
    serviceLabel: 'Wizyta domowa / opieka medyczno-pielęgniarska / wideotriaz',
    defaultPricePln: 149,
    platformFeePercent: 20,
    medicSharePercent: 80,
    scheduleNote: 'Elastyczny grafik — przyjmuje zlecenia opieki online i domowe wg własnego czasu',
  },
  {
    id: 'prov-pharm',
    roleType: 'PHARMACIST' as const,
    roleLabel: 'Farmaceuta / osoba uprawniona',
    serviceLabel: 'Konsultacja farmaceutyczna, dawkowanie i interakcje z innymi lekami',
    defaultPricePln: 119,
    platformFeePercent: 25,
    medicSharePercent: 75,
    scheduleNote: 'Tryb na żądanie — samodzielne uruchamianie dostępności do wideoporad',
  },
];

export const PLATFORM_COMMISSION_RATES = {
  pharmacyOrderPercent: 8,
  courierFeePercent: 12,
  doctorTelemedPercent: 22,
  nurseCarePercent: 20,
  pharmacistConsultPercent: 25,
  leasingMarginPercent: 9,
  wholesaleEquipmentMarginPercent: 14,
  marketplaceServicePercent: 7,
  venueTurnoverDefaultPercent: 5,
} as const;

export const EXPANSION_ROADMAP_STAGES = [
  {
    id: 'stage-1',
    title: 'Etap 1: Pierwsi klienci i niezależna sieć',
    targetReservePln: 250000,
    description:
      'Budowa pierwszych przychodów z prowizji e-recept, teleporad na żądanie (elastyczni medycy), marketplace OTC/sprzętu oraz licencji lokalnych.',
  },
  {
    id: 'stage-2',
    title: 'Etap 2: Sprzedaż wyłączności aptek stacjonarnych',
    targetReservePln: 1500000,
    description:
      'Podpisanie pierwszych kontraktów wyłącznościowych na obsługę e-recept w miastach i regionach, rozwój leasingu EV i hurtowni wyposażenia medycznego.',
  },
  {
    id: 'stage-3',
    title: 'Etap 3: Etaty dla najlepszych medyków',
    targetReservePln: 4500000,
    description:
      'Zatrudnianie na stałe najlepszych lekarzy, pielęgniarek i farmaceutów z najwyższymi ocenami w systemie, przy zachowaniu otwartej sieci dla chętnych.',
  },
  {
    id: 'stage-4',
    title: 'Etap 4: Własne legalne apteki konopne na świecie',
    targetReservePln: 12000000,
    description:
      'Uruchamianie własnych flagowych aptek konopnych MTC i klinik telemedycznych na całym świecie — w 100% zgodnie z lokalnymi regulacjami prawnymi.',
  },
];
