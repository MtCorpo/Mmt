import type { CurrencyCode, JurisdictionCode } from '../types/mmt';

export interface CurrencySpec {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Indicative rate: how many units of this currency equal 1 PLN */
  ratePerPln: number;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencySpec> = {
  PLN: { code: 'PLN', symbol: 'PLN', label: 'PLN · Polski złoty', ratePerPln: 1, decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR · Euro', ratePerPln: 0.233, decimals: 2 },
  USD: { code: 'USD', symbol: '$', label: 'USD · Dolar USA', ratePerPln: 0.252, decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP · Funt brytyjski', ratePerPln: 0.198, decimals: 2 },
  NOK: { code: 'NOK', symbol: 'NOK', label: 'NOK · Korona norweska', ratePerPln: 2.74, decimals: 0 },
  CZK: { code: 'CZK', symbol: 'Kč', label: 'CZK · Korona czeska', ratePerPln: 5.88, decimals: 0 },
  CHF: { code: 'CHF', symbol: 'CHF', label: 'CHF · Frank szwajcarski', ratePerPln: 0.221, decimals: 2 },
  AED: { code: 'AED', symbol: 'AED', label: 'AED · Dirham ZEA', ratePerPln: 0.925, decimals: 0 },
  CAD: { code: 'CAD', symbol: 'C$', label: 'CAD · Dolar kanadyjski', ratePerPln: 0.351, decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD · Dolar australijski', ratePerPln: 0.386, decimals: 2 },
};

export const CURRENCY_LIST: CurrencySpec[] = Object.values(CURRENCIES);

export function formatMoneyFromPln(amountPln: number, currency: CurrencyCode): string {
  const spec = CURRENCIES[currency];
  const converted = amountPln * spec.ratePerPln;
  const formatted =
    spec.decimals === 0
      ? Math.round(converted).toLocaleString('pl-PL')
      : converted.toFixed(spec.decimals);
  if (spec.code === 'EUR' || spec.code === 'USD' || spec.code === 'GBP' || spec.code === 'CAD' || spec.code === 'AUD') {
    return `${spec.symbol}${formatted}`;
  }
  return `${formatted} ${spec.symbol}`;
}

export type TravelRiskLevel = 'PERMIT_ALLOWED' | 'RESTRICTED' | 'PROHIBITED_ZERO_TOLERANCE';

export interface CorridorStatute {
  citation: string;
  title: string;
  jurisdiction: string;
  url?: string;
}

export interface PresetTravelCorridor {
  id: string;
  label: string;
  originCode: JurisdictionCode;
  originName: string;
  destinationCode: JurisdictionCode;
  destinationName: string;
  transit: string;
  regime: string;
  riskMedical: TravelRiskLevel;
  riskRecreational: TravelRiskLevel;
  maxSupplyDays: number;
  authorities: string[];
  summary: string;
  statutes: CorridorStatute[];
  transportCertifications: string[];
  steps: string[];
  documents: string[];
  warningNote?: string;
}

export const PRESET_TRAVEL_CORRIDORS: PresetTravelCorridor[] = [
  {
    id: 'PL-NO',
    label: 'Polska → Norwegia',
    originCode: 'PL',
    originName: 'Polska',
    destinationCode: 'NO',
    destinationName: 'Norwegia',
    transit: 'Bezpośredni lot / prom PL → NO (uwaga: tranzyt przez Szwecję ma osobne, surowe limity!)',
    regime: 'Strefa Schengen / EOG — Art. 75 (WIF/GIF PL → Tolletaten / DMP NO)',
    riskMedical: 'PERMIT_ALLOWED',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 30,
    authorities: [
      'GIF / Wojewódzki Inspektorat Farmaceutyczny (Polska)',
      'Direktoratet for medisinske produkter — DMP (Norwegia)',
      'Tolletaten — Norweska Służba Celna (czerwony korytarz)',
    ],
    summary:
      'Norwegia należy do strefy Schengen oraz EOG (mimo pozostawania poza UE). Rezydent Polski może legalnie wwieźć medyczną konopię na własny użytek (zapas do 30 dni) na podstawie zaświadczenia Schengen Art. 75 wystawionego i uwierzytelnionego przez właściwy polski WIF lub GIF. Przy przekraczaniu granicy lek należy zgłosić funkcjonariuszowi Tolletaten (czerwony korytarz).',
    statutes: [
      {
        citation: 'Schengen Art. 75 · SCH/Com-ex (94) 28 rev',
        title: 'Konwencja Wykonawcza do Układu z Schengen — przewóz środków odurzających na leczenie do 30 dni',
        jurisdiction: 'Schengen / EOG',
        url: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:42000A0922(02)',
      },
      {
        citation: 'Dz.U. z 2023 r. poz. 1939 (art. 37 ust. 10–11)',
        title: 'Ustawa z dnia 29 lipca 2005 r. o przeciwdziałaniu narkomanii (PL)',
        jurisdiction: 'Polska (PL)',
        url: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20051791485',
      },
      {
        citation: 'Rozp. MZ z 16.03.2017 r.',
        title: 'Rozporządzenie Ministra Zdrowia ws. wzoru dokumentu WIF/GIF na przewóz w strefie Schengen',
        jurisdiction: 'Polska (PL)',
        url: 'https://www.gov.pl/web/gif',
      },
      {
        citation: 'LOV-1992-12-04-132',
        title: 'Lov om legemidler m.v. (Legemiddelloven) — norweska ustawa o produktach leczniczych',
        jurisdiction: 'Norwegia (NO)',
        url: 'https://www.dmp.no/en/manufacturing-import-and-retailing-of-medicines/importing-medicines-for-personal-use/travelling-with-medicines',
      },
      {
        citation: 'FOR-2013-02-14-199 (§ 19–20)',
        title: 'Forskrift om narkotika (Narkotikaforskriften) — zasady wwozu osobistego leków narkotycznych do 30 dni',
        jurisdiction: 'Norwegia (NO)',
        url: 'https://lovdata.no/dokument/SF/forskrift/2013-02-14-199',
      },
      {
        citation: 'Vegtrafikkloven § 22',
        title: 'Norweskie prawo o ruchu drogowym i Førerkortforskriften (limit THC 0,004 µmol/L dla kierowców)',
        jurisdiction: 'Norwegia (NO)',
        url: 'https://www.toll.no/en/goods/medicines/',
      },
      {
        citation: 'LVFS 2011:10 · 1968:64',
        title: 'Tranzyt Szwecja: Narkotikastrafflagen & Läkemedelsverket (limit 5 dni dla kat. I — kontrola Tullverket)',
        jurisdiction: 'Tranzyt (SE)',
        url: 'https://www.lakemedelsverket.se/en/treatment-and-prescription/buy-use-and-handle-medicines/travelling-with-medicines',
      },
    ],
    transportCertifications: [
      'Pacjent (osobiście): Zaświadczenie Schengen Art. 75 zatwierdzone przez WIF / GIF (PL) — maks. 30 dni',
      'Transport komercyjny / hurtowy: Zezwolenie wywozowe GIF (PL) + zezwolenie przywozowe DMP (NO) wg Art. 31 Konwencji ONZ 1961',
      'Flota i kurier medyczny: Certyfikat EU-GDP (2013/C 343/01), plombowany przedział chłodzony z rejestratorem temperatury + odprawa celna TVINN / Tolletaten',
    ],
    steps: [
      'Odbyj konsultację lekarską (w tym Live Video) i uzyskaj e-receptę RpW oraz zaświadczenie lekarskie w języku angielskim lub norweskim (dawka dobowa, masa suszu, czas pobytu).',
      'Złóż wniosek o uwierzytelnienie dokumentu Schengen Art. 75 do właściwego Wojewódzkiego Inspektoratu Farmaceutycznego (WIF) lub GIF w Polsce — minimum 10–14 dni przed podróżą (osobny druk na każdy preparat).',
      'Dla transportu przez Szwecję (SE) sprawdź dodatkowo limit Läkemedelsverket (do 5 dni dla substancji kat. I!). Najbezpieczniejszy jest bezpośredni lot lub prom PL → NO (Gdańsk/Świnoujście).',
      'Po przylocie lub zjeździe z promu w Norwegii przejdź czerwonym korytarzem celnym i okaż komplet dokumentów funkcjonariuszowi Tolletaten wraz z oryginalnym opakowaniem aptecznym.',
      'Przy pobycie dłuższym niż 30 dni konieczna jest kontynuacja terapii u norweskiego lekarza (tryb DMP godkjenningsfritak).',
    ],
    documents: [
      'Ważne zaświadczenie Schengen Art. 75 zatwierdzone przez WIF / GIF (PL)',
      'Wydruk e-recepty RpW + tłumaczenie zaświadczenia lekarskiego (EN / NO)',
      'Oryginalne opakowanie apteczne z imienną etykietą i fakturą/paragonem z apteki',
      'Paszport / dowód osobisty zgodny z numerem na zaświadczeniu (pobyt do 30 dni)',
      'Opcjonalnie (dla kierowców w NO): zaświadczenie lekarskie o zdolności do prowadzenia pojazdów',
    ],
    warningNote:
      'Wjazd przez Szwecję z suszem THC podlega szczególnie restrykcyjnym kontrolom Tullverket (a CBD ze śladem THC jest w SE traktowane jak narkotyk). W Norwegii nie prowadź pojazdu bez spełnienia wymogów Førerkortforskriften (limit THC 0,004 µmol/L).',
  },
  {
    id: 'NO-PL',
    label: 'Norwegia → Polska',
    originCode: 'NO',
    originName: 'Norwegia',
    destinationCode: 'PL',
    destinationName: 'Polska',
    transit: 'Bezpośredni lot / prom NO → PL (uwaga na tranzyt przez Szwecję!)',
    regime: 'Strefa Schengen / EOG — Art. 75 (Apteka NO / DMP → KAS / GIF PL)',
    riskMedical: 'PERMIT_ALLOWED',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 30,
    authorities: [
      'Norweska apteka upoważniona / DMP (Norwegia)',
      'GIF / WIF (Polska)',
      'KAS / Straż Graniczna (Polska)',
    ],
    summary:
      'Pacjent zamieszkały w Norwegii leczony legalnie medyczną konopią (godkjenningsfritak) może wwieźć do Polski zapas do 30 dni na podstawie zaświadczenia Schengen Art. 75 (Schengen-attest) wystawionego w norweskiej aptece i zatwierdzonego zgodnie z wytycznymi DMP.',
    statutes: [
      {
        citation: 'Schengen Art. 75',
        title: 'Konwencja Wykonawcza Schengen — wzajemne uznawanie zaświadczeń Schengen-attest (NO → PL)',
        jurisdiction: 'Schengen / EOG',
        url: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:42000A0922(02)',
      },
      {
        citation: 'FOR-2013-02-14-199 (§ 19)',
        title: 'Narkotikaforskriften — wystawianie Schengen-attest przez norweskie apteki (DMP)',
        jurisdiction: 'Norwegia (NO)',
        url: 'https://www.dmp.no/en/manufacturing-import-and-retailing-of-medicines/importing-medicines-for-personal-use/travelling-with-medicines',
      },
      {
        citation: 'Dz.U. z 2023 r. poz. 1939 (art. 37 ust. 10)',
        title: 'Ustawa o przeciwdziałaniu narkomanii — przywóz leków odurzających do Polski na własne potrzeby',
        jurisdiction: 'Polska (PL)',
        url: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20051791485',
      },
    ],
    transportCertifications: [
      'Pacjent: Norweski druk Schengen-attest wystawiony przez aptekę (ważny maks. 30 dni)',
      'Transport komercyjny: Zezwolenie wywozowe DMP (NO) + zezwolenie przywozowe GIF (PL) + EU-GDP',
    ],
    steps: [
      'Odbierz lek w norweskiej aptece i poproś farmaceutę o wystawienie oficjalnego Schengen-attest (Art. 75) przed wylotem do Polski.',
      'Zabierz kopię decyzji DMP (godkjenningsfritak) / recepty oraz tłumaczenie dawkowania (EN/PL).',
      'Przewoź lek w bagażu podręcznym w oryginalnym opakowaniu z imienną etykietą apteki.',
      'Na granicy PL (lotnisko/port) miej komplet dokumentów gotowy do okazania KAS i Straży Granicznej.',
    ],
    documents: [
      'Norweskie zaświadczenie Schengen-attest (Art. 75)',
      'Potwierdzenie recepty / zgody DMP (godkjenningsfritak)',
      'Oryginalne opakowanie apteczne z imienną etykietą',
      'Paszport / dowód osobisty zgodny z Schengen-attest',
    ],
    warningNote:
      'Schengen-attest dotyczy wyłącznie leków wydanych na receptę w Norwegii na okres do 30 dni. Przewóz suszu bez recepty podlega odpowiedzialności karnej w Polsce.',
  },
  {
    id: 'CZ-PL',
    label: 'Czechy → Polska',
    originCode: 'CZ',
    originName: 'Czechy',
    destinationCode: 'PL',
    destinationName: 'Polska',
    transit: 'Brak (bezpośrednia granica Schengen)',
    regime: 'Układ z Schengen — Art. 75 (zaświadczenie na leki odurzające)',
    riskMedical: 'PERMIT_ALLOWED',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 30,
    authorities: ['SÚKL / MZ ČR (Czechy)', 'GIF / WIF (Polska)', 'KAS / Straż Graniczna'],
    summary:
      'Przewóz medycznej konopi z Czech do Polski jest legalny wyłącznie na własne potrzeby pacjenta z ważnym zaświadczeniem Schengen (Art. 75) uwierzytelnionym przez właściwy organ. Przewóz produktów rekreacyjnych / bez recepty przez granicę jest przestępstwem.',
    statutes: [
      {
        citation: 'Schengen Art. 75',
        title: 'Konwencja Wykonawcza do Układu z Schengen — certyfikat na leki odurzające (30 dni)',
        jurisdiction: 'Schengen / UE',
        url: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:42000A0922(02)',
      },
      {
        citation: 'Zákon č. 167/1998 Sb. · Vyhl. 236/2015 Sb.',
        title: 'Czeska ustawa o substancjach uzależniających oraz rozporządzenie ws. konopi medycznych (SÚKL)',
        jurisdiction: 'Czechy (CZ)',
        url: 'https://www.sukl.cz/',
      },
      {
        citation: 'Dz.U. z 2023 r. poz. 1939 (art. 37)',
        title: 'Ustawa z dnia 29 lipca 2005 r. o przeciwdziałaniu narkomanii (PL)',
        jurisdiction: 'Polska (PL)',
        url: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20051791485',
      },
    ],
    transportCertifications: [
      'Pacjent: Zaświadczenie Schengen Art. 75 (KHS / MZ ČR w Czechach lub WIF/GIF w Polsce)',
      'Transport komercyjny: Zezwolenie MZ ČR / IOL + GIF (PL) wg Konwencji ONZ 1961 + certyfikat EU-GDP',
    ],
    steps: [
      'Uzyskaj aktualną receptę oraz szczegółowe zaświadczenie lekarskie (dawkowanie dzienne, masa suszu, numer paszportu/dowodu).',
      'Wypełnij formularz zaświadczenia z Art. 75 Konwencji Wykonawczej Schengen (oddzielny dla każdego preparatu z THC).',
      'Zatwierdź formularz w uprawnionym urzędzie w Czechach (KHS / właściwy urząd regionalny wskazany przez MZ ČR / SÚKL) lub — dla rezydenta PL — w polskim WIF/GIF przed wyjazdem.',
      'Przewoź susz wyłącznie w oryginalnym, zapieczętowanym opakowaniu aptecznym z imienną etykietą i paragonem/fakturą z apteki.',
      'Limit ilościowy: maksymalnie zapas na 30 dni terapii zgodnie z dawką wpisaną w zaświadczeniu.',
    ],
    documents: [
      'Zaświadczenie Schengen Art. 75 (pieczęć lekarza + pieczęć urzędu)',
      'Kopia e-recepty / eRecept z dawkowaniem dziennym',
      'Dokument tożsamości zgodny z zaświadczeniem (dowód/paszport)',
      'Oryginalne opakowanie farmaceutyczne + faktura z apteki',
    ],
    warningNote:
      'Produkty z czeskich sklepików HHC / THC / „pamiątkowe” kwiaty bez recepty są nielegalne do wwozu do Polski i grożą odpowiedzialnością karną z ustawy o przeciwdziałaniu narkomanii.',
  },
  {
    id: 'PL-DE',
    label: 'Polska → Niemcy → Holandia',
    originCode: 'PL',
    originName: 'Polska',
    destinationCode: 'NL',
    destinationName: 'Holandia',
    transit: 'Niemcy (DE — MedCanG / KCanG)',
    regime: 'Strefa Schengen — Art. 75 (ważne w tranzycie DE i w NL)',
    riskMedical: 'PERMIT_ALLOWED',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 30,
    authorities: ['GIF / WIF (Polska)', 'BfArM / Landesbehörden (Niemcy)', 'CAK (Holandia)'],
    summary:
      'Medyczna konopia na receptę może być przewożona z Polski przez Niemcy do Holandii z zaświadczeniem Schengen Art. 75 (do 30 dni). UWAGA: w drodze powrotnej NIE WOLNO przywozić suszu kupionego rekreacyjnie w holenderskim coffeeshopie ani z niemieckiego klubu KCanG!',
    statutes: [
      {
        citation: 'Schengen Art. 75',
        title: 'Konwencja Wykonawcza Schengen (ważna w tranzycie DE i w kraju docelowym NL)',
        jurisdiction: 'Schengen / UE',
        url: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:42000A0922(02)',
      },
      {
        citation: 'MedCanG & KCanG (BGBl. 2024 I Nr. 109)',
        title: 'Niemiecka ustawa o konopiach medycznych (MedCanG) i konsumpcyjnych (zakaz przewozu granicznego)',
        jurisdiction: 'Niemcy (DE)',
        url: 'https://www.bfarm.de/',
      },
      {
        citation: 'Opiumwet (NL)',
        title: 'Holenderska ustawa opiumowa oraz procedury CAK / BMC',
        jurisdiction: 'Holandia (NL)',
        url: 'https://www.hetcak.nl/',
      },
    ],
    transportCertifications: [
      'Pacjent: Zaświadczenie Schengen Art. 75 zatwierdzone przez WIF / GIF (PL)',
      'Transport hurtowy/kurierski: EU-GDP 2013/C 343/01 + zezwolenia GIF / BfArM / Farmatec (BMC)',
    ],
    steps: [
      'Uzyskaj zaświadczenie Schengen Art. 75 w polskim WIF/GIF na cały czas pobytu (do 30 dni).',
      'Zabierz oryginalne opakowanie z polskiej apteki (zgodna partia i gramatura).',
      'Wracając z Holandii lub Niemiec do Polski, nie przekraczaj granicy z produktami kupionymi rekreacyjnie.',
    ],
    documents: [
      'Zaświadczenie Schengen Art. 75 (WIF / GIF PL)',
      'E-recepta + faktura z apteki',
      'Dowód osobisty / paszport',
    ],
  },
  {
    id: 'DE-AE',
    label: 'Niemcy / UE → ZEA (Dubaj)',
    originCode: 'DE',
    originName: 'Niemcy / UE',
    destinationCode: 'AE',
    destinationName: 'Zjednoczone Emiraty Arabskie (Dubaj)',
    transit: 'Uwaga: nawet przesiadka lotnicza w Dubaju/Abu Zabi podlega prawu ZEA!',
    regime: 'Bliski Wschód — Federal Decree-Law No. 30/2021 (Zero Tolerancji)',
    riskMedical: 'PROHIBITED_ZERO_TOLERANCE',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 0,
    authorities: [
      'Ministry of Health & Prevention — MoHAP (ZEA)',
      'Dubai Customs / Federal Authority for Identity & Customs',
      'Ambasada ZEA w kraju wylotu',
    ],
    summary:
      'KRAJ ARABSKI — BEZWZGLĘDNY ZAKAZ. Wwóz suszu konopnego, olejków CBD z jakimkolwiek śladem THC, waporyzatorów, żelków oraz produktów rekreacyjnych (nawet na receptę UE!) może skutkować aresztem, wysoką grzywną, deportacją lub więzieniem. Inne leki kontrolowane wymagają zgody online MoHAP przed wylotem.',
    statutes: [
      {
        citation: 'Federal Decree-Law No. 30/2021',
        title: 'Dekret federalny ZEA ws. zwalczania narkotyków i substancji psychotropowych (zero tolerancji)',
        jurisdiction: 'ZEA (AE)',
        url: 'https://mohap.gov.ae/',
      },
      {
        citation: 'MoHAP Controlled Drugs Guideline',
        title: 'Elektroniczne pozwolenie wwozowe MoHAP dla dopuszczonych leków niekonopnych',
        jurisdiction: 'ZEA (AE)',
        url: 'https://mohap.gov.ae/',
      },
    ],
    transportCertifications: [
      'BRAK certyfikacji dla konopi THC/CBD — kategoryczny zakaz wwozu i tranzytu',
      'Dla innych leków kontrolowanych: elektroniczna aprobata MoHAP Permit (PDF) + legalizacja/Apostille',
    ],
    steps: [
      'NIE pakuj suszu medycznego THC, olejków CBD, kosmetyków konopnych ani używanych waporyzatorów (nawet śladowe pozostałości są karalne).',
      'Dla innych leków na receptę (np. silne przeciwbólowe, psychotropowe) złóż wniosek o elektroniczne pozwolenie wwozowe w portalu MoHAP co najmniej 14 dni przed lotem.',
      'Umów teleporadę z lekarzem przed wyjazdem, aby bezpiecznie dobrać legalną alternatywę terapeutyczną bez kannabinoidów na czas podróży.',
      'Jeśli lecisz z przesiadką przez DXB / AUH do Tajlandii lub Australii, nie wwoź konopi nawet w bagażu rejestrowanym.',
    ],
    documents: [
      'Dla leków niekonopnych kontrolowanych: aprobata MoHAP Permit (PDF)',
      'Recepta i raport medyczny po angielsku zalegalizowany (Apostille / ambasada)',
      'Zakaz wwozu dla produktów z THC / konopi — brak formularza Schengen',
    ],
    warningNote:
      'Śladowe ilości THC w kosmetykach, słodyczach z makiem lub nieoczyszczonym olejku CBD mogą zostać zakwalifikowane jako przestępstwo narkotykowe.',
  },
  {
    id: 'PL-SA',
    label: 'Polska → Arabia Saudyjska / Katar',
    originCode: 'PL',
    originName: 'Polska',
    destinationCode: 'SA',
    destinationName: 'Arabia Saudyjska (oraz Katar)',
    transit: 'Dotyczy również lotów tranzytowych przez Rijad, Dżuddę i Dohę',
    regime: 'Bliski Wschód — SFDA Controlled Drugs Clearance (Surowe kary)',
    riskMedical: 'PROHIBITED_ZERO_TOLERANCE',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 0,
    authorities: [
      'Saudi Food & Drug Authority — SFDA (Arabia Saudyjska)',
      'Ministry of Public Health — MoPH (Katar)',
      'ZATCA Customs',
    ],
    summary:
      'KRAJE ZATOKI PERSKIEJ — ZERO TOLERANCJI. Jakakolwiek forma konopi (medyczna, rekreacyjna, THC, żywica, żelki, waporyzatory) jest bezwzględnie zakazana i zagrożona najsurowszymi karami przewidzianymi przez prawo karne. Recepta europejska nie uchyla zakazu.',
    statutes: [
      {
        citation: 'Royal Decree No. M/39',
        title: 'Law of Combating Narcotics and Psychotropic Substances (Arabia Saudyjska)',
        jurisdiction: 'Arabia Saudyjska (SA)',
        url: 'https://www.sfda.gov.sa/en',
      },
      {
        citation: 'Law No. 9 of 1987 (QA)',
        title: 'Katar — ustawa o kontroli i regulacji środków odurzających (MoPH)',
        jurisdiction: 'Katar (QA)',
      },
    ],
    transportCertifications: [
      'BRAK certyfikacji dla konopi — bezwzględny zakaz wwozu i tranzytu lotniczego',
      'Dla legalnych leków zastępczych: zezwolenie SFDA Controlled Drugs System (CDS)',
    ],
    steps: [
      'Pozostaw wszystkie preparaty konopne i akcesoria w kraju zamieszkania.',
      'Dla pozostałych leków kontrolowanych złóż wniosek w systemie SFDA (Controlled Drugs System — CDS) przed podróżą.',
      'Uzyskaj zaświadczenie lekarskie w języku angielskim (i opcjonalnie arabskim) dla legalnych leków zastępczych.',
      'Zadeklaruj wszystkie leki na receptę przy kontroli celnej na lotnisku.',
    ],
    documents: [
      'Zezwolenie SFDA CDS (dla dopuszczonych leków niekonopnych)',
      'Raport medyczny EN/AR z podpisem i pieczęcią lekarza',
      'Oryginalne opakowania apteczne',
    ],
    warningNote:
      'W przypadku leczenia przewlekłego bólu lub padaczki skontaktuj się z ambasadą kraju docelowego minimum 30 dni przed podróżą.',
  },
  {
    id: 'US-CA',
    label: 'USA (Kalifornia) → Kanada (Ontario)',
    originCode: 'US',
    originName: 'USA (Kalifornia)',
    destinationCode: 'CA',
    destinationName: 'Kanada (Ontario)',
    transit: 'Granica federalna USA / Kanada (CBP / CBSA)',
    regime: 'Prawo federalne (CSA USA + Cannabis Act Bill C-45 Kanada)',
    riskMedical: 'PROHIBITED_ZERO_TOLERANCE',
    riskRecreational: 'PROHIBITED_ZERO_TOLERANCE',
    maxSupplyDays: 0,
    authorities: [
      'U.S. Customs and Border Protection — CBP',
      'Canada Border Services Agency — CBSA',
      'Health Canada (import/export permits)',
    ],
    summary:
      'PUŁAPKA FEDERALNA: Mimo że konopie są legalne zarówno w Kalifornii, jak i w Kanadzie, przewóz konopi (medycznych i rekreacyjnych, w tym CBD!) przez granicę międzynarodową USA ↔ Kanada jest nielegalny bez specjalnego pozwolenia federalnego Health Canada / DEA.',
    statutes: [
      {
        citation: '21 U.S.C. § 801 (CSA)',
        title: 'Controlled Substances Act — prawo federalne USA na przejściach granicznych CBP',
        jurisdiction: 'USA (Federalne)',
        url: 'https://www.cbp.gov/',
      },
      {
        citation: 'S.C. 2018, c. 16 (Bill C-45)',
        title: 'Cannabis Act (Kanada) — zakaz nieautoryzowanego importu/eksportu przez granicę CBSA',
        jurisdiction: 'Kanada (Federalne)',
        url: 'https://travel.gc.ca/travelling/cannabis-and-international-travel',
      },
    ],
    transportCertifications: [
      'Pacjent: Zakaz przekraczania granicy z konopiami (recepta stanowa nie obowiązuje na granicy federalnej)',
      'Transport badawczy/komercyjny: Wyłącznie pisemna licencja federalna DEA + Health Canada',
    ],
    steps: [
      'NIE przewoź żadnych produktów konopnych przez przejście lądowe ani lotnicze USA ↔ Kanada.',
      'Na terytorium Kanady (19+ w Ontario) lub Kalifornii (21+) skorzystaj z legalnych, lokalnych aptek / licencjonowanych punktów po przekroczeniu granicy.',
      'Wyrzuć pozostałości przed kontrolą celną lub użyj specjalnych pojemników na lotnisku.',
      'Jeśli przewozisz konopie na podstawie wyjątku medycznego, wymagana jest pisemna zgoda Health Canada (praktycznie niedostępna dla zwykłych turystów).',
    ],
    documents: [
      'Paszport / eTA / wiza',
      'Brak możliwości użycia recepty stanowej na granicy federalnej',
      'Lokalna konsultacja telemedyczna po przybyciu do kraju docelowego',
    ],
    warningNote:
      'Przyznanie się lub wykrycie konopi na granicy USA może skutkować dożywotnim zakazem wjazdu do Stanów Zjednoczonych i konfiskatą pojazdu.',
  },
];

export interface GlobalTelemedDoctor {
  id: string;
  fullName: string;
  specialty: string;
  countries: JurisdictionCode[];
  languages: string[];
  licenseCode: string;
  clinicName: string;
  consultationPln: number;
  nextSlot: string;
  schengenArt75Ready: boolean;
}

export const GLOBAL_TELEMED_DOCTORS: GlobalTelemedDoctor[] = [
  {
    id: 'GDOC-PL-1',
    fullName: 'dr n. med. Marek Kowalski',
    specialty: 'Leczenie bólu, terapia kannabinoidowa, zaświadczenia Schengen Art. 75',
    countries: ['PL', 'DE', 'CZ'],
    languages: ['PL', 'EN', 'DE'],
    licenseCode: 'PWZ-PL-4829104',
    clinicName: 'Klinika Medycyny Przewlekłej Centrum (Partner MMT)',
    consultationPln: 190,
    nextSlot: 'Dziś, za 15 min',
    schengenArt75Ready: true,
  },
  {
    id: 'GDOC-NO-2',
    fullName: 'dr Ingrid Solberg',
    specialty: 'Medycyna rodzinna, dokumentacja DMP / Tolletaten (Norwegia)',
    countries: ['NO', 'SE', 'PL'],
    languages: ['NO', 'EN', 'PL'],
    licenseCode: 'HPR-NO-9184420',
    clinicName: 'Oslo Nordisk Teleklinikk AS (Partner MMT)',
    consultationPln: 340,
    nextSlot: 'Dziś, 14:30 CET',
    schengenArt75Ready: true,
  },
  {
    id: 'GDOC-CZ-3',
    fullName: 'MUDr. Tomáš Novotný',
    specialty: 'Neurologia, eRecept konopie medyczne (SÚKL)',
    countries: ['CZ', 'PL', 'DE'],
    languages: ['CS', 'PL', 'EN'],
    licenseCode: 'CLK-CZ-773129',
    clinicName: 'Praha NeuroCare s.r.o. (Partner MMT)',
    consultationPln: 210,
    nextSlot: 'Dziś, 16:00 CET',
    schengenArt75Ready: true,
  },
  {
    id: 'GDOC-NL-4',
    fullName: 'dr Bram van der Berg',
    specialty: 'Medycyna wewnętrzna, geriatria, recepty BMC / CAK',
    countries: ['NL', 'DE', 'UK', 'FR'],
    languages: ['NL', 'EN', 'DE', 'FR'],
    licenseCode: 'BIG-NL-39051284',
    clinicName: 'Amsterdam Zorg & Telemed B.V. (Partner MMT)',
    consultationPln: 260,
    nextSlot: 'Dziś, za 25 min',
    schengenArt75Ready: true,
  },
  {
    id: 'GDOC-ES-5',
    fullName: 'dra Sofía Morales',
    specialty: 'Onkologia wspomagająca, opieka paliatywna i senioralna',
    countries: ['ES', 'PT', 'IT', 'CO', 'UY', 'MX'],
    languages: ['ES', 'EN', 'PT'],
    licenseCode: 'COL-ES-0849123',
    clinicName: 'Clínica Eixample Salud S.L. (Partner MMT)',
    consultationPln: 230,
    nextSlot: 'Jutro, 09:00 CET',
    schengenArt75Ready: true,
  },
  {
    id: 'GDOC-AE-6',
    fullName: 'dr Tariq Al-Mansoori',
    specialty: 'Medycyna podróży, procedury MoHAP / SFDA, terapie zastępcze bez THC',
    countries: ['AE', 'SA', 'QA', 'EG', 'MA', 'IL'],
    languages: ['AR', 'EN', 'FR'],
    licenseCode: 'DHA-AE-6021849',
    clinicName: 'Gulf Travel & Internal Medicine Clinic (Partner MMT)',
    consultationPln: 390,
    nextSlot: 'Dziś, 17:15 GST',
    schengenArt75Ready: false,
  },
  {
    id: 'GDOC-US-7',
    fullName: 'dr Hannah Brooks, MD',
    specialty: 'Internal Medicine, HIPAA Telehealth (CA / NY / CO / FL)',
    countries: ['US', 'CA', 'AU', 'UK'],
    languages: ['EN', 'ES'],
    licenseCode: 'MBC-US-A149281',
    clinicName: 'Pacific Coastal Telehealth PC (Partner MMT)',
    consultationPln: 420,
    nextSlot: 'Dziś, 18:00 CET',
    schengenArt75Ready: false,
  },
];

export interface HomeVisitEquipmentItem {
  id: string;
  name: string;
  category: 'Telemedycyna' | 'Diagnostyka' | 'Transport 2–8°C' | 'Opieka senioralna';
  standard: string;
  requiredFor: string;
  unitCostPln: number;
  defaultVerified: boolean;
}

export const HOME_VISIT_EQUIPMENT_KIT: HomeVisitEquipmentItem[] = [
  {
    id: 'EQ-1',
    name: 'Pulsoksymetr bezprzewodowy BLE (SpO2 / tętno)',
    category: 'Diagnostyka',
    standard: 'CE · MDR klasa IIa',
    requiredFor: 'Każda wizyta domowa i teleporada',
    unitCostPln: 220,
    defaultVerified: true,
  },
  {
    id: 'EQ-2',
    name: 'Ciśnieniomierz naramienny z pamięcią Bluetooth',
    category: 'Diagnostyka',
    standard: 'CE · MDR klasa IIa · ESH',
    requiredFor: 'Seniorzy, nadciśnienie, kardiologia',
    unitCostPln: 290,
    defaultVerified: true,
  },
  {
    id: 'EQ-3',
    name: 'Stetoskop cyfrowy z transmisją audio do lekarza',
    category: 'Telemedycyna',
    standard: 'CE · MDR IIa · szyfrowanie AES-256',
    requiredFor: 'Asystowana wideokonsultacja z pielęgniarką',
    unitCostPln: 1150,
    defaultVerified: true,
  },
  {
    id: 'EQ-4',
    name: 'Tablet medyczny z kartą SIM 5G i kamerą HD',
    category: 'Telemedycyna',
    standard: 'RODO / HIPAA · MDM · blokada biometryczna',
    requiredFor: 'Live Video Czat + skan e-recept i karty pacjenta',
    unitCostPln: 1480,
    defaultVerified: true,
  },
  {
    id: 'EQ-5',
    name: 'Torba izotermiczna 2–8°C z zamkiem PIN i dataloggerem',
    category: 'Transport 2–8°C',
    standard: 'EU-GDP · kalibracja roczna',
    requiredFor: 'Dowóz leków termolabilnych i próbek',
    unitCostPln: 640,
    defaultVerified: true,
  },
  {
    id: 'EQ-6',
    name: 'Glukometr + paski testowe + jednorazowe nakłuwacze',
    category: 'Diagnostyka',
    standard: 'ISO 15197 · CE-IVD',
    requiredFor: 'Opieka diabetologiczna i senioralna',
    unitCostPln: 165,
    defaultVerified: true,
  },
  {
    id: 'EQ-7',
    name: 'Termometr bezdotykowy na podczerwień (IR)',
    category: 'Diagnostyka',
    standard: 'CE · MDR klasa IIa',
    requiredFor: 'Triage i każda wizyta domowa',
    unitCostPln: 140,
    defaultVerified: true,
  },
  {
    id: 'EQ-8',
    name: 'Zestaw opatrunkowy, rękawice nitrylowe, dezynfekcja i pojemnik na odpady',
    category: 'Opieka senioralna',
    standard: 'EN 455 · przepisy sanitarne',
    requiredFor: 'Zabiegi pielęgniarskie, iniekcje, odleżyny',
    unitCostPln: 210,
    defaultVerified: false,
  },
  {
    id: 'EQ-9',
    name: 'Karta identyfikacyjna QR opiekuna + oznaczenie szyby „ZAOPATRZENIE · MEDYCYNA”',
    category: 'Transport 2–8°C',
    standard: 'Standard floty MMT RAL 9003',
    requiredFor: 'Weryfikacja tożsamości u pacjenta i w aptece',
    unitCostPln: 85,
    defaultVerified: false,
  },
];

export interface StaffingAgencyRecord {
  id: string;
  agencyName: string;
  registryCode: string;
  countryCode: JurisdictionCode;
  activeCaregivers: number;
  evFleetRequested: number;
  insuranceOcPolicy: string;
  status: 'Zweryfikowana · Licencja 0 EUR' | 'W trakcie weryfikacji';
  liabilityAccepted: boolean;
  verifiedKitPercent: number;
}

export const INITIAL_STAFFING_AGENCIES: StaffingAgencyRecord[] = [
  {
    id: 'AGN-PL-101',
    agencyName: 'SeniorCare Polska & EU Sp. z o.o.',
    registryCode: 'KRAZ-24819 / NIP 5252819402',
    countryCode: 'PL',
    activeCaregivers: 48,
    evFleetRequested: 6,
    insuranceOcPolicy: 'PZU-MED-9928410 (2 mln EUR)',
    status: 'Zweryfikowana · Licencja 0 EUR',
    liabilityAccepted: true,
    verifiedKitPercent: 100,
  },
  {
    id: 'AGN-DE-204',
    agencyName: 'NordPflege Vermittlung GmbH',
    registryCode: 'AÜG-DE-883412',
    countryCode: 'DE',
    activeCaregivers: 62,
    evFleetRequested: 10,
    insuranceOcPolicy: 'ALLIANZ-DE-771204 (5 mln EUR)',
    status: 'Zweryfikowana · Licencja 0 EUR',
    liabilityAccepted: true,
    verifiedKitPercent: 89,
  },
  {
    id: 'AGN-NO-309',
    agencyName: 'FjordOmsorg Helsebemanning AS',
    registryCode: 'BRREG-NO-924810552',
    countryCode: 'NO',
    activeCaregivers: 29,
    evFleetRequested: 4,
    insuranceOcPolicy: 'IF-NO-442190 (3 mln EUR)',
    status: 'Zweryfikowana · Licencja 0 EUR',
    liabilityAccepted: true,
    verifiedKitPercent: 100,
  },
];

export const PLATFORM_DIGITAL_LICENSES = [
  {
    code: 'MMT-CORE-SAAS-0',
    title: 'Licencja cyfrowa oprogramowania MMT (Software-Only)',
    fee: '0 EUR',
    holder: 'Kliniki, lekarze, apteki, kluby, agencje pracy, kurierzy',
    liability: 'MMT jest wyłącznie twórcą i dostawcą technologii cyfrowej — bez działalności leczniczej ani obrotu lekami.',
  },
  {
    code: 'MMT-MED-RESP-1',
    title: 'Klauzula pełnej odpowiedzialności medycznej i zawodowej',
    fee: 'Obowiązkowa',
    holder: 'Zarejestrowany lekarz, pielęgniarz, opiekun, klinika',
    liability: '100% odpowiedzialności za diagnozę, e-recepty, dawkowanie, zaświadczenia Schengen Art. 75 i wizyty domowe (wymagane OC).',
  },
  {
    code: 'MMT-LOG-GDP-2',
    title: 'Klauzula licencjonowanego transportu i kurierów EV',
    fee: 'Obowiązkowa',
    holder: 'Przewoźnik / kurier / agencja dysponująca flotą',
    liability: 'Pełna odpowiedzialność za łańcuch chłodniczy 2–8°C, weryfikację wieku 18+/21+, cło oraz użycie sygnalizacji wyłącznie z uprawnieniami.',
  },
  {
    code: 'MMT-LEASE-DIR-3',
    title: 'Licencja pośrednictwa informacyjnego leasingu EV',
    fee: '0 EUR',
    holder: 'Bezpośrednia umowa klient / agencja ↔ leasingodawca',
    liability: 'Zero odpowiedzialności finansowej, kredytowej, gwarancyjnej ani szkodowej po stronie MMT / Holding MTC.',
  },
];
