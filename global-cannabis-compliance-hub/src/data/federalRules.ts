import type { JurisdictionCode, ProductCategory } from '../types/mmt';

export interface SubJurisdictionRule {
  id: string;
  countryCode: 'US' | 'CA';
  name: string;
  abbr: string;
  minAgeRec: number;
  minAgeMed: number;
  medicalStatus: string;
  recreationalStatus: string;
  federalRule: string;
  localLaw: string;
  interstateShippingBlocked: boolean;
  restrictedCategories: ProductCategory[];
  note: string;
}

export const US_STATE_RULES: SubJurisdictionRule[] = [
  {
    id: 'US-CA',
    countryCode: 'US',
    name: 'Kalifornia',
    abbr: 'CA',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Legalna (Prop 215 / MAUCRSA)',
    recreationalStatus: 'Legalna 21+ (Prop 64 · Dispensaries & dostawa stanowa)',
    federalRule: 'Controlled Substances Act (CSA) — zakaz wywozu poza granice stanu (interstate lock)',
    localLaw: 'CA Business & Professions Code Div. 10 (DCC — Department of Cannabis Control)',
    interstateShippingBlocked: true,
    restrictedCategories: [],
    note: 'Dostawa lokalna dozwolona wyłącznie wewnątrz stanu Kalifornia przez licencjonowanego kuriera DCC.',
  },
  {
    id: 'US-NY',
    countryCode: 'US',
    name: 'Nowy Jork',
    abbr: 'NY',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Legalna (OCM Medical)',
    recreationalStatus: 'Legalna 21+ (MRTA · licencjonowane punkty OCM)',
    federalRule: 'Controlled Substances Act (CSA) — bezwzględny zakaz transportu międzystanowego',
    localLaw: 'Marihuana Regulation and Taxation Act (MRTA · Office of Cannabis Management)',
    interstateShippingBlocked: true,
    restrictedCategories: [],
    note: 'Wymagana licencja OCM; automatyczna blokada na granicy stanów NJ / CT / PA.',
  },
  {
    id: 'US-CO',
    countryCode: 'US',
    name: 'Kolorado',
    abbr: 'CO',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Legalna (MED Registry)',
    recreationalStatus: 'Legalna 21+ (Amendment 64)',
    federalRule: 'Controlled Substances Act (CSA) — zakaz przekraczania granicy stanowej',
    localLaw: 'Colorado Marijuana Code (Title 44, Article 10 · MED)',
    interstateShippingBlocked: true,
    restrictedCategories: [],
    note: 'Pełny nadzór śledzenia partii (seed-to-sale) i weryfikacja wieku 21+.',
  },
  {
    id: 'US-FL',
    countryCode: 'US',
    name: 'Floryda',
    abbr: 'FL',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Legalna (karta MMUR)',
    recreationalStatus: 'Nielegalna (wyłącznie rynek medyczny)',
    federalRule: 'Controlled Substances Act (CSA) — zakaz wywozu poza stan',
    localLaw: 'Florida Statute § 381.986 (OMMU / Medical Marijuana Use Registry)',
    interstateShippingBlocked: true,
    restrictedCategories: ['EDIBLE'],
    note: 'Sprzedaż THC wyłącznie dla pacjentów z aktywnym wpisem w rejestrze MMUR.',
  },
  {
    id: 'US-TX',
    countryCode: 'US',
    name: 'Teksas',
    abbr: 'TX',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Ograniczona (TCUP — niskie THC ≤1%)',
    recreationalStatus: 'Nielegalna',
    federalRule: 'Controlled Substances Act (CSA) + 2018 Farm Bill (konopie przemysłowe)',
    localLaw: 'Texas Compassionate Use Act (TCUP · nadzór DPS)',
    interstateShippingBlocked: true,
    restrictedCategories: ['THC_FLOWER', 'EDIBLE'],
    note: 'Automatyczna blokada suszu THC i edibles; dopuszczone wyłącznie produkty TCUP / CBD.',
  },
  {
    id: 'US-ID',
    countryCode: 'US',
    name: 'Idaho',
    abbr: 'ID',
    minAgeRec: 21,
    minAgeMed: 21,
    medicalStatus: 'Nielegalna / restrykcyjna (0% THC)',
    recreationalStatus: 'Nielegalna',
    federalRule: 'Controlled Substances Act (CSA) + ścisłe prawo stanowe Idaho',
    localLaw: 'Idaho Code Title 37 Ch. 27 (Uniform Controlled Substances Act)',
    interstateShippingBlocked: true,
    restrictedCategories: ['THC_FLOWER', 'EDIBLE', 'CBD_OIL'],
    note: 'Po wjeździe do Idaho system MMT blokuje wszystkie produkty zawierające THC oraz ekstrakty Full Spectrum.',
  },
];

export const CA_PROVINCE_RULES: SubJurisdictionRule[] = [
  {
    id: 'CA-ON',
    countryCode: 'CA',
    name: 'Ontario',
    abbr: 'ON',
    minAgeRec: 19,
    minAgeMed: 18,
    medicalStatus: 'Legalna (federalny Cannabis Act)',
    recreationalStatus: 'Legalna 19+ (AGCO / OCS)',
    federalRule: 'Cannabis Act (S.C. 2018, c. 16) — pełna legalność federalna (zakaz wywozu poza Kanadę)',
    localLaw: 'Ontario Cannabis Control Act & AGCO Retail Standards',
    interstateShippingBlocked: false,
    restrictedCategories: [],
    note: 'Minimalny wiek 19+. Granica USA–Kanada: bezwzględna blokada międzynarodowego przewozu konopi.',
  },
  {
    id: 'CA-BC',
    countryCode: 'CA',
    name: 'Kolumbia Brytyjska',
    abbr: 'BC',
    minAgeRec: 19,
    minAgeMed: 18,
    medicalStatus: 'Legalna (federalny Cannabis Act)',
    recreationalStatus: 'Legalna 19+ (LCRB / BC Cannabis)',
    federalRule: 'Cannabis Act (S.C. 2018, c. 16) — limit posiadania 30 g suszu',
    localLaw: 'BC Cannabis Control and Licensing Act (CCLA)',
    interstateShippingBlocked: false,
    restrictedCategories: [],
    note: 'Legalne prywatne i prowincjonalne sklepy oraz bezpośrednie dostawy po weryfikacji wieku 19+.',
  },
  {
    id: 'CA-QC',
    countryCode: 'CA',
    name: 'Quebec',
    abbr: 'QC',
    minAgeRec: 21,
    minAgeMed: 18,
    medicalStatus: 'Legalna (federalny Cannabis Act)',
    recreationalStatus: 'Legalna 21+ (monopol SQDC · ograniczenia edibles)',
    federalRule: 'Cannabis Act (S.C. 2018, c. 16) + zaostrzenie prowincjonalne Quebec',
    localLaw: 'Loi encadrant le cannabis (SQDC — Société québécoise du cannabis)',
    interstateShippingBlocked: false,
    restrictedCategories: ['EDIBLE'],
    note: 'Podwyższony limit wieku 21+ i prowincjonalne ograniczenia dla słodkich produktów spożywczych (edibles).',
  },
  {
    id: 'CA-AB',
    countryCode: 'CA',
    name: 'Alberta',
    abbr: 'AB',
    minAgeRec: 18,
    minAgeMed: 18,
    medicalStatus: 'Legalna (federalny Cannabis Act)',
    recreationalStatus: 'Legalna 18+ (AGLC — licencje prywatne)',
    federalRule: 'Cannabis Act (S.C. 2018, c. 16) — zakaz wywozu międzynarodowego',
    localLaw: 'Alberta Gaming, Liquor and Cannabis Act (AGLC)',
    interstateShippingBlocked: false,
    restrictedCategories: [],
    note: 'Najniższy federalno-prowincjonalny próg wieku w Kanadzie (18+).',
  },
];

export const ALL_SUB_JURISDICTIONS: SubJurisdictionRule[] = [
  ...US_STATE_RULES,
  ...CA_PROVINCE_RULES,
];

export interface CrossBorderRouteStep {
  label: string;
  country: JurisdictionCode;
  subId?: string;
  eventNote: string;
}

export const CROSS_BORDER_ROUTES: Array<{
  id: string;
  name: string;
  steps: CrossBorderRouteStep[];
}> = [
  {
    id: 'eu-corridor',
    name: 'Korytarz UE: PL → DE → NL → CZ',
    steps: [
      {
        label: 'Warszawa (PL)',
        country: 'PL',
        eventNote: 'Tryb wyłącznie medyczny (e-recepta) · blokada wysyłki THC i Edibles.',
      },
      {
        label: 'Berlin (DE)',
        country: 'DE',
        eventNote: 'Przekroczenie granicy PL/DE · aktywacja MedCanG + KCanG (Cannabis Cluby).',
      },
      {
        label: 'Amsterdam (NL)',
        country: 'NL',
        eventNote: 'Przekroczenie granicy DE/NL · Opiumwet + coffeeshopy i apteki medyczne.',
      },
      {
        label: 'Praga (CZ)',
        country: 'CZ',
        eventNote: 'Przekroczenie granicy · system eRecept i reżim dekryminalizacji.',
      },
    ],
  },
  {
    id: 'na-federal',
    name: 'Ameryka Płn. (Federal / Stan): CA-ON → CA-QC → US-NY → US-TX → US-ID',
    steps: [
      {
        label: 'Toronto (CA · ON)',
        country: 'CA',
        subId: 'CA-ON',
        eventNote: 'Cannabis Act federalny + Ontario (19+ · pełny dostęp).',
      },
      {
        label: 'Montreal (CA · QC)',
        country: 'CA',
        subId: 'CA-QC',
        eventNote: 'Zmiana prowincji ON→QC · podniesienie wieku do 21+, blokada słodkich Edibles.',
      },
      {
        label: 'Nowy Jork (US · NY)',
        country: 'US',
        subId: 'US-NY',
        eventNote: 'GRANICA CA/US: bezwzględna blokada przewozu · aktywacja CSA + NY MRTA (21+).',
      },
      {
        label: 'Austin (US · TX)',
        country: 'US',
        subId: 'US-TX',
        eventNote: 'Granica stanowa US · blokada międzystanowa CSA + Teksas TCUP (blokada THC/Edibles).',
      },
      {
        label: 'Boise (US · ID)',
        country: 'US',
        subId: 'US-ID',
        eventNote: 'Granica stanowa US · Idaho 0% THC (blokada THC, Edibles i CBD Full Spectrum).',
      },
    ],
  },
];

export interface FreeDigitalLicenseRecord {
  licenseCode: string;
  entityName: string;
  taxId: string;
  entityType:
    | 'Podmiot medyczny / Lekarz'
    | 'Pielęgniarka / Opiekun medyczny'
    | 'Kurier licencjonowany / Transport EV'
    | 'Apteka / Apteka konopna'
    | 'Cannabis Club / Coffeeshop'
    | 'Smartshop / Kiosk CBD';
  professionalLicenseNo: string;
  jurisdictionLabel: string;
  issuedAt: string;
  costLabel: '0 EUR / 0 PLN (Darmowa licencja cyfrowa MMT)';
  verificationHash: string;
  liabilityAccepted: boolean;
  verifiedMedical: boolean;
  verifiedCourier: boolean;
  verifiedTax: boolean;
}

export const FREE_GLOBAL_COMPLIANCE_STANDARDS = [
  {
    standard: 'Licencja Cyfrowa MMT Core',
    fee: '0 EUR (darmowa)',
    scope: 'Globalny dostęp do modułów, API weryfikacji i przełącznika jurysdykcji',
    owner: 'Odpowiedzialność prawna po stronie podmiotu zarejestrowanego',
  },
  {
    standard: 'RODO / GDPR (UE) · DSGVO (DE)',
    fee: 'Wbudowane',
    scope: 'Minimalizacja danych dla kurierów, szyfrowane logi sesji, zgody pacjenta',
    owner: 'Administrator danych (placówka / lekarz / apteka)',
  },
  {
    standard: 'HIPAA (US) · PIPEDA (CA)',
    fee: 'Wbudowane',
    scope: 'Ochrona kart medycznych w USA i Kanadzie + rozdział prawa federalnego/stanowego',
    owner: 'Licencjonowany podmiot w danym stanie / prowincji',
  },
  {
    standard: 'EU-GMP / GDP Cold-Chain 2–8°C',
    fee: 'Wbudowane',
    scope: 'Standard transportu leków w kodowanych schowkach klimatyzowanych (białe EV)',
    owner: 'Licencjonowany przewoźnik / apteka wydająca',
  },
  {
    standard: 'Otwarty rejestr prawny (Open Legal Index)',
    fee: '0 EUR (CC / public laws)',
    scope: 'Cytowania ustaw dla 17 krajów + 6 stanów USA + 4 prowincji Kanady',
    owner: 'Charakter informacyjny — wiążąca weryfikacja po stronie podmiotu',
  },
];
