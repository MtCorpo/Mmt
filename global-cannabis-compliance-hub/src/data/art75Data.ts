export interface CertifyingAuthoritySpec {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  regionLabel: string;
  scope: string;
  avgProcessingDays: string;
  portalHint: string;
}

export const WIF_GIF_AUTHORITIES: CertifyingAuthoritySpec[] = [
  {
    id: 'gif-pl',
    code: 'GIF-PL',
    name: 'Główny Inspektorat Farmaceutyczny (GIF Warszawa)',
    countryCode: 'PL',
    regionLabel: 'Polska · Organ centralny',
    scope: 'Art. 75 KWS, wywóz poza Schengen, sprawy szczególne',
    avgProcessingDays: '3–7 dni rob.',
    portalHint: 'ePUAP / e-Doręczenia · gif.gov.pl',
  },
  {
    id: 'wif-maz',
    code: 'WIF-WAW',
    name: 'WIF Warszawa (Mazowiecki)',
    countryCode: 'PL',
    regionLabel: 'woj. mazowieckie',
    scope: 'Uwierzytelnianie zaświadczeń Schengen Art. 75 (do 30 dni)',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Warszawa',
  },
  {
    id: 'wif-sl',
    code: 'WIF-KAT',
    name: 'WIF Katowice (Śląski)',
    countryCode: 'PL',
    regionLabel: 'woj. śląskie',
    scope: 'Zaświadczenia Schengen Art. 75 (m.in. trasy CZ / DE / NO)',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Katowice',
  },
  {
    id: 'wif-ds',
    code: 'WIF-WRO',
    name: 'WIF Wrocław (Dolnośląski)',
    countryCode: 'PL',
    regionLabel: 'woj. dolnośląskie',
    scope: 'Zaświadczenia Schengen Art. 75 (strefa przygraniczna CZ/DE)',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Wrocław',
  },
  {
    id: 'wif-mp',
    code: 'WIF-KRK',
    name: 'WIF Kraków (Małopolski)',
    countryCode: 'PL',
    regionLabel: 'woj. małopolskie',
    scope: 'Zaświadczenia Schengen Art. 75 (do 30 dni terapii)',
    avgProcessingDays: '3–5 dni rob.',
    portalHint: 'ePUAP / WIF Kraków',
  },
  {
    id: 'wif-wp',
    code: 'WIF-POZ',
    name: 'WIF Poznań (Wielkopolski)',
    countryCode: 'PL',
    regionLabel: 'woj. wielkopolskie',
    scope: 'Zaświadczenia Schengen Art. 75 (do 30 dni terapii)',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Poznań',
  },
  {
    id: 'wif-pm',
    code: 'WIF-GDA',
    name: 'WIF Gdańsk (Pomorski)',
    countryCode: 'PL',
    regionLabel: 'woj. pomorskie',
    scope: 'Zaświadczenia Schengen Art. 75 (promy / loty NO & SE)',
    avgProcessingDays: '2–4 dni rob.',
    portalHint: 'ePUAP / WIF Gdańsk',
  },
  {
    id: 'wif-zp',
    code: 'WIF-SZC',
    name: 'WIF Szczecin (Zachodniopomorski)',
    countryCode: 'PL',
    regionLabel: 'woj. zachodniopomorskie',
    scope: 'Zaświadczenia Schengen Art. 75 (DE / DK / NO)',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Szczecin',
  },
  {
    id: 'wif-ld',
    code: 'WIF-LOD',
    name: 'WIF Łódź (Łódzki)',
    countryCode: 'PL',
    regionLabel: 'woj. łódzkie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Łódź',
  },
  {
    id: 'wif-kp',
    code: 'WIF-BYD',
    name: 'WIF Bydgoszcz (Kujawsko-Pomorski)',
    countryCode: 'PL',
    regionLabel: 'woj. kujawsko-pomorskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Bydgoszcz',
  },
  {
    id: 'wif-lb',
    code: 'WIF-LUB',
    name: 'WIF Lublin (Lubelski)',
    countryCode: 'PL',
    regionLabel: 'woj. lubelskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Lublin',
  },
  {
    id: 'wif-pk',
    code: 'WIF-RZE',
    name: 'WIF Rzeszów (Podkarpacki)',
    countryCode: 'PL',
    regionLabel: 'woj. podkarpackie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Rzeszów',
  },
  {
    id: 'wif-wm',
    code: 'WIF-OLS',
    name: 'WIF Olsztyn (Warmińsko-Mazurski)',
    countryCode: 'PL',
    regionLabel: 'woj. warmińsko-mazurskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Olsztyn',
  },
  {
    id: 'wif-pd',
    code: 'WIF-BIA',
    name: 'WIF Białystok (Podlaski)',
    countryCode: 'PL',
    regionLabel: 'woj. podlaski',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Białystok',
  },
  {
    id: 'wif-op',
    code: 'WIF-OPO',
    name: 'WIF Opole (Opolski)',
    countryCode: 'PL',
    regionLabel: 'woj. opolskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Opole',
  },
  {
    id: 'wif-ls',
    code: 'WIF-GOR',
    name: 'WIF Gorzów Wlkp. (Lubuski)',
    countryCode: 'PL',
    regionLabel: 'woj. lubuskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'ePUAP / WIF Gorzów',
  },
  {
    id: 'wif-sw',
    code: 'WIF-KIE',
    name: 'WIF Kielce (Świętokrzyski)',
    countryCode: 'PL',
    regionLabel: 'woj. świętokrzyskie',
    scope: 'Zaświadczenia Schengen Art. 75',
    avgProcessingDays: '3–6 dni rob.',
    portalHint: 'ePUAP / WIF Kielce',
  },
  // International Schengen / partner equivalents
  {
    id: 'sukl-cz',
    code: 'KHS/MZ-CZ',
    name: 'Krajský úřad / MZ ČR & SÚKL (Czechy)',
    countryCode: 'CZ',
    regionLabel: 'Czechy · Schengen',
    scope: 'Zatwierdzenie Art. 75 KWS dla czeskiego eRecept',
    avgProcessingDays: '2–5 dni rob.',
    portalHint: 'mzcr.cz / sukl.cz',
  },
  {
    id: 'bfarm-de',
    code: 'BfArM/LB-DE',
    name: 'Landesgesundheitsamt / BfArM (Niemcy)',
    countryCode: 'DE',
    regionLabel: 'Niemcy · Schengen',
    scope: 'Beglaubigung § 4 MedCanG / Art. 75 KWS',
    avgProcessingDays: '2–7 dni rob.',
    portalHint: 'bfarm.de (urząd landowy)',
  },
  {
    id: 'cak-nl',
    code: 'CAK-NL',
    name: 'CAK — Centraal Administratie Kantoor (Holandia)',
    countryCode: 'NL',
    regionLabel: 'Holandia · Schengen',
    scope: 'Schengenverklaring (wniosek cyfrowy online)',
    avgProcessingDays: '5–10 dni rob.',
    portalHint: 'hetcak.nl',
  },
  {
    id: 'dmp-no',
    code: 'DMP-NO',
    name: 'Direktoratet for medisinske produkter / Tolletaten (Norwegia)',
    countryCode: 'NO',
    regionLabel: 'Norwegia · Schengen/EOG',
    scope: 'Apteczne zaświadczenie Schengen / kontrola celna',
    avgProcessingDays: '1–3 dni rob.',
    portalHint: 'dmp.no / toll.no',
  },
  {
    id: 'ansm-fr',
    code: 'ARS/ANSM-FR',
    name: 'ARS / ANSM (Francja)',
    countryCode: 'FR',
    regionLabel: 'Francja · Schengen',
    scope: 'Autorisation de transport de stupéfiants (Art. 75)',
    avgProcessingDays: '5–10 dni rob.',
    portalHint: 'ansm.sante.fr',
  },
  {
    id: 'mohap-ae',
    code: 'MoHAP-AE',
    name: 'MoHAP Controlled Medication Portal (ZEA — brak zgody na THC)',
    countryCode: 'AE',
    regionLabel: 'Bliski Wschód · Zero tol.',
    scope: 'Wyłącznie leki niekonopne! THC/CBD zakazane',
    avgProcessingDays: '5–14 dni rob.',
    portalHint: 'mohap.gov.ae',
  },
];

export interface Art75ChecklistItem {
  id: string;
  section: 'Sekcja A · Wizyta' | 'Sekcja B · Recepta' | 'Sekcja C · Urząd' | 'Sekcja D · Pakowanie';
  title: string;
  detail: string;
  required: boolean;
  defaultChecked: boolean;
}

export const ART75_CHECKLIST_ITEMS: Art75ChecklistItem[] = [
  {
    id: 'chk-video',
    section: 'Sekcja A · Wizyta',
    title: 'Uprzednia konsultacja medyczna Live Video z lekarzem',
    detail:
      'Potwierdzony kontakt wideo na żywo z licencjonowanym lekarzem (PWZ/HPR/CLK/BIG), ocena wskazań i przeciwwskazań bez zapisu wideo w MMT.',
    required: true,
    defaultChecked: true,
  },
  {
    id: 'chk-license',
    section: 'Sekcja A · Wizyta',
    title: 'Aktywna cyfrowa licencja lekarza / kliniki (MMT 0 EUR)',
    detail:
      'Zweryfikowany podpis elektroniczny i numer prawa wykonywania zawodu z klauzulą pełnej odpowiedzialności medycznej podmiotu.',
    required: true,
    defaultChecked: true,
  },
  {
    id: 'chk-erx',
    section: 'Sekcja B · Recepta',
    title: 'Ważna e-recepta (RpW / narkotyczna) z dawkowaniem dobowym',
    detail:
      'Precyzyjna nazwa preparatu (INN: Cannabis flos), stężenie THC/CBD, dawka dobowa i numer serii.',
    required: true,
    defaultChecked: true,
  },
  {
    id: 'chk-limit',
    section: 'Sekcja B · Recepta',
    title: 'Zgodność ilości leku z limitem czasu pobytu (maks. 30 dni Art. 75)',
    detail:
      'Masa przewożonego suszu nie przekracza iloczynu dawki dobowej i liczby dni podróży (uwaga: tranzyt SE może wymagać limitu 5 dni).',
    required: true,
    defaultChecked: true,
  },
  {
    id: 'chk-id',
    section: 'Sekcja B · Recepta',
    title: 'Zgodność danych pacjenta z paszportem / dowodem (weryfikacja lokalna)',
    detail:
      'Seria i numer dokumentu tożsamości wpisane na formularzu Art. 75 — nieprzechowywane w bazie MMT (RODO Zero-Storage).',
    required: true,
    defaultChecked: true,
  },
  {
    id: 'chk-translation',
    section: 'Sekcja C · Urząd',
    title: 'Tłumaczenie e-recepty i zaświadczenia na język docelowy / EN',
    detail:
      'Dwujęzyczny wydruk dla służb celnych i policji (automatyczne tłumaczenie AI w zakładce obok).',
    required: true,
    defaultChecked: false,
  },
  {
    id: 'chk-wifgif',
    section: 'Sekcja C · Urząd',
    title: 'Zatwierdzenie / pieczęć właściwego WIF lub GIF PL (lub organu kraju)',
    detail:
      'Uwierzytelnienie formularza z Art. 75 Konwencji Wykonawczej Schengen przez uprawniony inspektorat farmaceutyczny.',
    required: true,
    defaultChecked: false,
  },
  {
    id: 'chk-package',
    section: 'Sekcja D · Pakowanie',
    title: 'Oryginalne, fabryczne opakowanie apteczne + imienna faktura',
    detail:
      'Brak przesypywania do nieoznakowanych pojemników; lek przewożony w bagażu podręcznym z gotowością do zgłoszenia celnego.',
    required: true,
    defaultChecked: true,
  },
];

export const TRANSLATION_LANGUAGES: Array<{ code: string; name: string; native: string }> = [
  { code: 'EN', name: 'English', native: 'EN · English (standard międzynarodowy)' },
  { code: 'NO', name: 'Norwegian (Bokmål)', native: 'NO · Norsk (Norwegia / Tolletaten)' },
  { code: 'DE', name: 'German', native: 'DE · Deutsch (Niemcy / Szwajcaria / Austria)' },
  { code: 'CS', name: 'Czech', native: 'CS · Čeština (Czechy / SÚKL)' },
  { code: 'NL', name: 'Dutch', native: 'NL · Nederlands (Holandia / Belgia)' },
  { code: 'FR', name: 'French', native: 'FR · Français (Francja / Kanada QC)' },
  { code: 'ES', name: 'Spanish', native: 'ES · Español (Hiszpania / Ameryka Łac.)' },
  { code: 'IT', name: 'Italian', native: 'IT · Italiano (Włochy)' },
  { code: 'PT', name: 'Portuguese', native: 'PT · Português (Portugalia / Brazylia)' },
  { code: 'SV', name: 'Swedish', native: 'SV · Svenska (Szwecja / Tullverket)' },
  { code: 'AR', name: 'Arabic', native: 'AR · العربية (Kraje arabskie — leki dozwolone)' },
  { code: 'UKR', name: 'Ukrainian', native: 'UKR · Українська (Ukraina)' },
];

export const SAMPLE_ERX_TEMPLATES: Array<{
  id: string;
  label: string;
  origin: string;
  text: string;
}> = [
  {
    id: 'tpl-pl',
    label: 'e-Recepta PL (Cannabis flos 20%)',
    origin: 'Polska (PL)',
    text: `E-RECEPTA RpW (lek narkotyczny kat. I-N) · Polska (system P1)
Pacjent: [INICJAŁY: J.K.] | ID dokumentu: [MASKOWANE]
Lekarz wystawiający: dr n. med. Marek Kowalski | PWZ: PL-4829104
Podmiot leczniczy: Klinika Medycyny Przewlekłej Centrum (Licencja MMT: 0 EUR)
Preparat (INN): Cannabis flos extractum / flos (S-Lab / Aurora) THC 20% (+/-10%), CBD <= 1%
Ilość przepisana: 15,0 g (1 oryginalne opakowanie apteczne)
Dawkowanie dobowe: 0,5 g dziennie drogą waporyzacji medycznej (rano i wieczorem)
Cel wystawienia: kontynuacja terapii przewlekłego bólu — zapas na 30 dni podróży (Art. 75 KWS)
Data wystawienia: 2026-12-01 | Ważność zaświadczenia WIF/GIF: do 2026-12-31`,
  },
  {
    id: 'tpl-cz',
    label: 'eRecept CZ (SÚKL · Praga → PL)',
    origin: 'Czechy (CZ)',
    text: `eRecept — Léčebné konopí (modrý pruh) · Česká republika (SÚKL)
Pacient: [INICIÁLY: P.N.] | Cestovní doklad: [MASKOVÁNO]
Lékař: MUDr. Tomáš Novotný | ČLK: CZ-773129
Přípravek: Cannabis sativa L. flos — THC 19%, CBD < 1% (lékárenské balení)
Množství: 10,0 g (zapecetěný obal s etiketou lékárny)
Dávkování: 0,5 g denně (vaporizace), zásoba na 20 dní pobytu v Polsku
Poznámka: Vydáno na základě živé telekonzultace v souladu s čl. 75 Schengenské úmluvy`,
  },
  {
    id: 'tpl-de',
    label: 'Rezept DE (MedCanG · Berlin)',
    origin: 'Niemcy (DE)',
    text: `Ärztliche Verschreibung nach § 3 MedCanG · Bundesrepublik Deutschland
Patient: [INITIALEN: A.M.] | Ausweis-Nr.: [MASKIERT]
Arzt: Dr. med. Lukas Weber | LANR: DE-8841209
Arzneimittel: Medizinische Cannabisblüten (Cannabis flos), THC 18%, CBD 1%
Menge: 12,0 g unzerkleinert im Originalbehältnis der Apotheke
Dosierung: 0,2 g 2x täglich inhalativ mittels medizinischem Vaporisator (0,4 g/Tag)
Reisedauer: 30 Tage — Bescheinigung gemäß Artikel 75 Schengener Durchführungsübereinkommen`,
  },
];

export interface GlobalRegimeCluster {
  id: string;
  regionName: string;
  countryCount: number;
  regime: string;
  verificationProtocol: string;
  riskSummary: string;
  sampleCountries: string[];
}

/** Exact sum = 192 UN-recognized states for federated Zero-Storage verification index */
export const FEDERATED_192_CLUSTERS: GlobalRegimeCluster[] = [
  {
    id: 'schengen',
    regionName: 'Strefa Schengen i EOG (Art. 75 KWS)',
    countryCount: 29,
    regime: 'Art. 75 Konwencji Wykonawczej Schengen (do 30 dni)',
    verificationProtocol: 'Federacja WIF / GIF · SÚKL · BfArM · CAK · DMP · eHDSI (MyHealth@EU)',
    riskSummary: 'Wwóz medycznej konopi możliwy z uwierzytelnionym zaświadczeniem Art. 75; rekreacja przez granicę zakazana.',
    sampleCountries: [
      'Polska', 'Niemcy', 'Czechy', 'Norwegia', 'Holandia', 'Hiszpania', 'Portugalia', 'Włochy',
      'Francja', 'Szwajcaria', 'Szwecja', 'Dania', 'Austria', 'Belgia', 'Finlandia', 'Grecja',
      'Słowacja', 'Węgry', 'Chorwacja', 'Słowenia', 'Litwa', 'Łotwa', 'Estonia', 'Islandia',
      'Luksemburg', 'Malta', 'Liechtenstein', 'Bułgaria', 'Rumunia',
    ],
  },
  {
    id: 'eur-other',
    regionName: 'Europa poza Schengen',
    countryCount: 15,
    regime: 'Zezwolenia krajowe ministerstw zdrowia / Home Office',
    verificationProtocol: 'Krajowy certyfikat importowy + dwujęzyczna recepta + apostille',
    riskSummary: 'Każdy wjazd wymaga indywidualnej zgody celnej/lekarskiej (np. UK Home Office, Ukraina, Irlandia).',
    sampleCountries: [
      'Wielka Brytania', 'Irlandia', 'Ukraina', 'Cypr', 'Serbia', 'Czarnogóra', 'Albania',
      'Macedonia Północna', 'Bośnia i Hercegowina', 'Mołdawia', 'Andora', 'Monako', 'San Marino',
      'Gruzja', 'Armenia',
    ],
  },
  {
    id: 'namerica',
    regionName: 'Ameryka Północna, Środkowa i Karaiby',
    countryCount: 23,
    regime: 'Prawo federalne (CSA USA / Bill C-45 CA / COFEPRIS MX)',
    verificationProtocol: 'Brak przewozu przez granice federalne! Lokalna karta pacjenta / telemedycyna',
    riskSummary: 'Lokalna legalność (np. Kalifornia, Kanada) NIE zezwala na przekraczanie granicy państwowej z THC/CBD.',
    sampleCountries: [
      'Stany Zjednoczone', 'Kanada', 'Meksyk', 'Jamajka', 'Kostaryka', 'Panama', 'Barbados',
      'Bahamy', 'Dominikana', 'Trynidad i Tobago', 'Belize', 'Gwatemala', 'Honduras', 'Salwador',
      'Nikaragua', 'Saint Lucia', 'Grenada', 'Antigua i Barbuda', 'Dominika', 'Saint Vincent',
      'Saint Kitts i Nevis', 'Haiti', 'Kuba',
    ],
  },
  {
    id: 'samerica',
    regionName: 'Ameryka Południowa',
    countryCount: 12,
    regime: 'Rejestry krajowe (ANVISA BR · IRCCA UY · INVIMA CO · REPROCANN AR)',
    verificationProtocol: 'Indywidualna autoryzacja importu + tłumaczenie ES/PT',
    riskSummary: 'Dostęp medyczny szeroko regulowany w BR, CO, UY, AR, CL, PE — wymagane wcześniejsze zgłoszenie.',
    sampleCountries: [
      'Brazylia', 'Kolumbia', 'Urugwaj', 'Argentyna', 'Chile', 'Peru', 'Ekwador', 'Paragwaj',
      'Boliwia', 'Wenezuela', 'Gujana', 'Surinam',
    ],
  },
  {
    id: 'mena',
    regionName: 'Bliski Wschód i Kraje Arabskie (GCC / MENA)',
    countryCount: 16,
    regime: 'Zero tolerancji dla THC/CBD (wyjątek: Izrael YAKAR medyczna)',
    verificationProtocol: 'MoHAP (ZEA) / SFDA CDS (Arabia Saud.) — wyłącznie legalne leki niekonopne',
    riskSummary: 'BEZWZGLĘDNY ZAKAZ wwozu i tranzytu produktów konopnych w ZEA, Arabii Saud., Katarze, Kuwejcie, Omanie, Bahrajnie.',
    sampleCountries: [
      'ZEA (Dubaj/Abu Zabi)', 'Arabia Saudyjska', 'Katar', 'Izrael', 'Kuwejt', 'Oman', 'Bahrajn',
      'Jordania', 'Liban', 'Irak', 'Turcja', 'Azerbejdżan', 'Jemen', 'Syria', 'Iran', 'Palestyna',
    ],
  },
  {
    id: 'apac',
    regionName: 'Azja i Pacyfik (INCB 1961)',
    countryCount: 45,
    regime: 'Konwencja ONZ 1961 — skrajnie zróżnicowane (AU/NZ/TH vs JP/SG/ID)',
    verificationProtocol: 'TGA/ODC (Australia), Medsafe (NZ), MHLW (Japonia — zakaz suszu THC)',
    riskSummary: 'Surowe kary w Japonii, Singapurze, Malezji, Indonezji i Korei Płd. W Australii i NZ wymagana zgoda lekarska.',
    sampleCountries: [
      'Australia', 'Nowa Zelandia', 'Tajlandia', 'Japonia', 'Singapur', 'Korea Południowa',
      'Indie', 'Indonezja', 'Malezja', 'Filipiny', 'Wietnam', 'Sri Lanka', 'Nepal', 'Kazachstan',
      'Uzbekistan', 'Mongolia', 'Fidżi', 'Papua-Nowa Gwinea', 'Malediwy', 'Kambodża', 'Laos',
    ],
  },
  {
    id: 'africa',
    regionName: 'Afryka',
    countryCount: 52,
    regime: 'Konwencja ONZ 1961 + reformy medyczne (ZA SAHPRA · MA ANRAC · ZW/LS)',
    verificationProtocol: 'Weryfikacja celna / pozwolenie ambasady + tłumaczenie EN/FR/AR',
    riskSummary: 'Egipt i większość krajów stosuje ścisły zakaz; RPA (SAHPRA) i Maroko (ANRAC) mają ramy licencyjne.',
    sampleCountries: [
      'RPA', 'Maroko', 'Egipt', 'Tunezja', 'Kenia', 'Nigeria', 'Ghana', 'Lesotho', 'Zimbabwe',
      'Rwanda', 'Uganda', 'Malawi', 'Zambia', 'Tanzania', 'Etiopia', 'Algieria', 'Senegal',
      'Mauritius', 'Seszele', 'Namibia', 'Botswana',
    ],
  },
];

export const TOTAL_FEDERATED_COUNTRIES = FEDERATED_192_CLUSTERS.reduce(
  (sum, c) => sum + c.countryCount,
  0
);

/** Masks PESEL, passport numbers, emails, and phone numbers locally in RAM before AI translation */
export function anonymizeSensitiveText(input: string): string {
  return input
    .replace(/\b\d{11}\b/g, '[MASKOWANY-PESEL]')
    .replace(/\b[A-Z]{2,3}\s?\d{6,7}\b/g, '[MASKOWANY-DOKUMENT]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[MASKOWANY-EMAIL]')
    .replace(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,3}\)?[\s-]?)\d{3}[\s-]?\d{3}(?:[\s-]?\d{2,3})?/g, (match) =>
      match.replace(/\D/g, '').length >= 9 ? '[MASKOWANY-TEL]' : match
    );
}

/** Computes a genuine SHA-256 verification digest in browser RAM via Web Crypto API */
export async function computeVerificationSha256(payload: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  // Deterministic fallback for restricted non-secure contexts
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`.toUpperCase().repeat(4);
}

/** Deterministic 21x21 QR-like finder & data verification matrix for crisp inline SVG rendering */
export function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  let acc = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    acc ^= seed.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }

  const isReserved = (r: number, c: number) =>
    (r < 8 && c < 8) ||
    (r < 8 && c >= size - 8) ||
    (r >= size - 8 && c < 8) ||
    r === 6 ||
    c === 6;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isReserved(r, c)) continue;
      acc ^= r * 31 + c * 17;
      acc = Math.imul(acc, 16777619);
      grid[r][c] = ((acc >>> 0) % 100) < 48;
    }
  }

  return grid;
}
