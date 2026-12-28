import { srcAsset } from '../pagesAsset';
const imgWhiteEvVan = srcAsset('assets/images/white_ev_medical_van_1796402414779.jpg');
const imgPharmacyInterior = srcAsset('assets/images/cannabis_pharmacy_interior_1796402415623.jpg');
const imgDoctorVideo = srcAsset('assets/images/doctor_video_portrait_1796402416882.jpg');
import { COUNTRY_CANNABIS_PROFILES } from './mmtData';
import type {
  ClinicianProfile,
  EPrescriptionRecord,
  JurisdictionCode,
  LicensingFormatSpec,
  LiveCourier,
  NearbyPoint,
  PatientCardProfile,
  ProductClinicalDetails,
  SeniorServiceItem,
  SeniorStatus,
  StaffCandidate,
} from '../types/mmt';

export const ASSET_WHITE_EV_VAN = imgWhiteEvVan;
export const ASSET_PHARMACY_INTERIOR = imgPharmacyInterior;
export const ASSET_DOCTOR_VIDEO = imgDoctorVideo;

export const HUB_CITIES: Record<
  JurisdictionCode,
  { city: string; district: string; latLabel: string; lngLabel: string; lat: number; lng: number }
> = {
  PL: { city: 'Warszawa', district: 'Śródmieście / Mokotów', latLabel: '52.2297° N', lngLabel: '21.0122° E', lat: 52.2297, lng: 21.0122 },
  DE: { city: 'Berlin', district: 'Mitte / Charlottenburg', latLabel: '52.5200° N', lngLabel: '13.4050° E', lat: 52.52, lng: 13.405 },
  CZ: { city: 'Praga', district: 'Nové Město / Vinohrady', latLabel: '50.0755° N', lngLabel: '14.4378° E', lat: 50.0755, lng: 14.4378 },
  NL: { city: 'Amsterdam', district: 'Centrum / Zuid', latLabel: '52.3676° N', lngLabel: '4.9041° E', lat: 52.3676, lng: 4.9041 },
  ES: { city: 'Barcelona', district: 'Eixample / Gràcia', latLabel: '41.3874° N', lngLabel: '2.1686° E', lat: 41.3874, lng: 2.1686 },
  PT: { city: 'Lizbona', district: 'Baixa / Avenidas Novas', latLabel: '38.7223° N', lngLabel: '9.1393° W', lat: 38.7223, lng: -9.1393 },
  IT: { city: 'Mediolan', district: 'Centro / Brera', latLabel: '45.4642° N', lngLabel: '9.1900° E', lat: 45.4642, lng: 9.19 },
  CH: { city: 'Zurych', district: 'Kreis 1 / Seefeld', latLabel: '47.3769° N', lngLabel: '8.5417° E', lat: 47.3769, lng: 8.5417 },
  UK: { city: 'Londyn', district: 'Marylebone / Harley St', latLabel: '51.5072° N', lngLabel: '0.1276° W', lat: 51.5072, lng: -0.1276 },
  NO: { city: 'Oslo', district: 'Sentrum / Frogner', latLabel: '59.9139° N', lngLabel: '10.7522° E', lat: 59.9139, lng: 10.7522 },
  SE: { city: 'Sztokholm', district: 'Norrmalm / Östermalm', latLabel: '59.3293° N', lngLabel: '18.0686° E', lat: 59.3293, lng: 18.0686 },
  FR: { city: 'Paryż', district: 'Marais / 8e Arr.', latLabel: '48.8566° N', lngLabel: '2.3522° E', lat: 48.8566, lng: 2.3522 },
  US: { city: 'Los Angeles', district: 'West Hollywood / Santa Monica', latLabel: '34.0522° N', lngLabel: '118.2437° W', lat: 34.0522, lng: -118.2437 },
  CA: { city: 'Toronto', district: 'Downtown / Yorkville', latLabel: '43.6532° N', lngLabel: '79.3832° W', lat: 43.6532, lng: -79.3832 },
  MX: { city: 'Meksyk (CDMX)', district: 'Polanco / Roma Norte', latLabel: '19.4326° N', lngLabel: '99.1332° W', lat: 19.4326, lng: -99.1332 },
  TH: { city: 'Bangkok', district: 'Sukhumvit / Silom', latLabel: '13.7563° N', lngLabel: '100.5018° E', lat: 13.7563, lng: 100.5018 },
  JP: { city: 'Tokio', district: 'Chiyoda / Minato', latLabel: '35.6762° N', lngLabel: '139.6503° E', lat: 35.6762, lng: 139.6503 },
  IL: { city: 'Tel Awiw', district: 'Central / Dizengoff', latLabel: '32.0853° N', lngLabel: '34.7818° E', lat: 32.0853, lng: 34.7818 },
  AE: { city: 'Dubaj', district: 'Healthcare City / Downtown', latLabel: '25.2048° N', lngLabel: '55.2708° E', lat: 25.2048, lng: 55.2708 },
  SA: { city: 'Rijad', district: 'Olaya / Diplomatic Quarter', latLabel: '24.7136° N', lngLabel: '46.6753° E', lat: 24.7136, lng: 46.6753 },
  QA: { city: 'Doha', district: 'West Bay / Msheireb', latLabel: '25.2854° N', lngLabel: '51.5310° E', lat: 25.2854, lng: 51.531 },
  MA: { city: 'Casablanca', district: 'Anfa / Maarif', latLabel: '33.5731° N', lngLabel: '7.5898° W', lat: 33.5731, lng: -7.5898 },
  EG: { city: 'Kair', district: 'Zamalek / New Cairo', latLabel: '30.0444° N', lngLabel: '31.2357° E', lat: 30.0444, lng: 31.2357 },
  ZA: { city: 'Kapsztad', district: 'City Bowl / Green Point', latLabel: '33.9249° S', lngLabel: '18.4241° E', lat: -33.9249, lng: 18.4241 },
  AU: { city: 'Sydney', district: 'CBD / Surry Hills', latLabel: '33.8688° S', lngLabel: '151.2093° E', lat: -33.8688, lng: 151.2093 },
  BR: { city: 'São Paulo', district: 'Paulista / Jardins', latLabel: '23.5505° S', lngLabel: '46.6333° W', lat: -23.5505, lng: -46.6333 },
  CO: { city: 'Bogotá', district: 'Chapinero / Usaquén', latLabel: '4.7110° N', lngLabel: '74.0721° W', lat: 4.711, lng: -74.0721 },
  UY: { city: 'Montevideo', district: 'Pocitos / Centro', latLabel: '34.9011° S', lngLabel: '56.1645° W', lat: -34.9011, lng: -56.1645 },
};

export const SUB_HUB_COORDS: Record<
  string,
  { city: string; district: string; latLabel: string; lngLabel: string; lat: number; lng: number }
> = {
  'US-CA': { city: 'Los Angeles', district: 'West Hollywood / Santa Monica', latLabel: '34.0522° N', lngLabel: '118.2437° W', lat: 34.0522, lng: -118.2437 },
  'US-NY': { city: 'Nowy Jork', district: 'Midtown / SoHo', latLabel: '40.7128° N', lngLabel: '74.0060° W', lat: 40.7128, lng: -74.006 },
  'US-CO': { city: 'Denver', district: 'LoDo / Capitol Hill', latLabel: '39.7392° N', lngLabel: '104.9903° W', lat: 39.7392, lng: -104.9903 },
  'US-FL': { city: 'Miami', district: 'Brickell / Wynwood', latLabel: '25.7617° N', lngLabel: '80.1918° W', lat: 25.7617, lng: -80.1918 },
  'US-TX': { city: 'Austin', district: 'Downtown / Medical Pkwy', latLabel: '30.2672° N', lngLabel: '97.7431° W', lat: 30.2672, lng: -97.7431 },
  'US-ID': { city: 'Boise', district: 'Downtown / North End', latLabel: '43.6150° N', lngLabel: '116.2023° W', lat: 43.615, lng: -116.2023 },
  'CA-ON': { city: 'Toronto', district: 'Downtown / Yorkville', latLabel: '43.6532° N', lngLabel: '79.3832° W', lat: 43.6532, lng: -79.3832 },
  'CA-BC': { city: 'Vancouver', district: 'Downtown / Kitsilano', latLabel: '49.2827° N', lngLabel: '123.1207° W', lat: 49.2827, lng: -123.1207 },
  'CA-QC': { city: 'Montreal', district: 'Ville-Marie / Plateau', latLabel: '45.5017° N', lngLabel: '73.5673° W', lat: 45.5017, lng: -73.5673 },
  'CA-AB': { city: 'Calgary', district: 'Beltline / Downtown', latLabel: '51.0447° N', lngLabel: '114.0719° W', lat: 51.0447, lng: -114.0719 },
};

export function getNearbyPointsForCountry(code: JurisdictionCode): NearbyPoint[] {
  const hub = HUB_CITIES[code];
  const profile = COUNTRY_CANNABIS_PROFILES[code];
  const hasLegalRec = profile.recreationalStatus === 'Legalna / Kluby / Apteki';
  const hasClubOrPilot =
    hasLegalRec ||
    profile.recreationalStatus === 'Dekryminalizacja / Częściowa' ||
    profile.recreationalStatus === 'Ograniczona / Pilotaż';
  const edibleBlocked = profile.shippingRestrictedProducts.includes('EDIBLE');

  return [
    {
      id: `${code}-PH-1`,
      name: `Apteka Partnerska Centrum (${hub.city})`,
      type: 'PHARMACY',
      typeLabel: 'Apteka recepturowa',
      address: `${hub.city}, strefa ${hub.district.split('/')[0].trim()} · pkt 14`,
      distanceKm: 0.8,
      openUntil: '22:00',
      coldChainReady: true,
      hasConsumptionRoom: false,
      x: 34,
      y: 36,
      stock: {
        'item-1': 'IN_STOCK',
        'item-2': 'IN_STOCK',
        'item-3': edibleBlocked ? 'RESTRICTED' : 'IN_STOCK',
        'item-4': 'IN_STOCK',
        'item-5': 'OUT',
        'item-6': 'IN_STOCK',
      },
    },
    {
      id: `${code}-CPH-2`,
      name: `Apteka Konopna MMT Partner (${hub.city})`,
      type: 'CANNABIS_PHARMACY',
      typeLabel: 'Apteka konopna (licencyjna)',
      address: `${hub.city}, Aleja Medyczna 8`,
      distanceKm: 1.6,
      openUntil: '24h (dyżur)',
      coldChainReady: true,
      hasConsumptionRoom: hasLegalRec,
      x: 64,
      y: 28,
      stock: {
        'item-1': 'IN_STOCK',
        'item-2': 'IN_STOCK',
        'item-3': edibleBlocked ? 'RESTRICTED' : 'LOW',
        'item-4': 'IN_STOCK',
        'item-5': 'IN_STOCK',
        'item-6': 'IN_STOCK',
      },
    },
    {
      id: `${code}-PH-3`,
      name: `Apteka Całodobowa Północ`,
      type: 'PHARMACY',
      typeLabel: 'Apteka ogólnodostępna',
      address: `${hub.city}, ul. Kliniczna 42`,
      distanceKm: 2.9,
      openUntil: '21:00',
      coldChainReady: true,
      hasConsumptionRoom: false,
      x: 24,
      y: 68,
      stock: {
        'item-1': 'LOW',
        'item-2': 'IN_STOCK',
        'item-3': 'RESTRICTED',
        'item-4': 'IN_STOCK',
        'item-5': 'OUT',
        'item-6': 'LOW',
      },
    },
    ...(hasClubOrPilot
      ? ([
          {
            id: `${code}-CLB-4`,
            name:
              code === 'NL'
                ? `Coffeeshop & Punkt Edukacyjny ${hub.city}`
                : `Cannabis Social Club — Partner ${code}`,
            type: 'CLUB_COFFEESHOP',
            typeLabel: code === 'NL' ? 'Coffeeshop / Strefa' : 'Klub / Punkt licencyjny',
            address: `${hub.city}, strefa ${hub.district.split('/')[1]?.trim() ?? 'Centrum'} 19`,
            distanceKm: 3.4,
            openUntil: '23:00',
            coldChainReady: false,
            hasConsumptionRoom: true,
            x: 76,
            y: 64,
            stock: {
              'item-1': hasLegalRec ? 'IN_STOCK' : 'RESTRICTED',
              'item-2': 'IN_STOCK',
              'item-3': hasLegalRec ? 'IN_STOCK' : 'RESTRICTED',
              'item-4': 'IN_STOCK',
              'item-5': 'IN_STOCK',
              'item-6': 'OUT',
            },
          },
        ] satisfies NearbyPoint[])
      : []),
    {
      id: `${code}-SM-5`,
      name: `Smartshop & Kiosk Konopny CBD ${hub.city}`,
      type: 'SMARTSHOP_KIOSK',
      typeLabel: 'Smartshop / Kiosk detaliczny',
      address: `${hub.city}, Pasaż Główny, kiosk K-04`,
      distanceKm: 1.2,
      openUntil: '20:00',
      coldChainReady: false,
      hasConsumptionRoom: false,
      x: 52,
      y: 74,
      stock: {
        'item-1': 'RESTRICTED',
        'item-2': 'IN_STOCK',
        'item-3': edibleBlocked ? 'RESTRICTED' : 'IN_STOCK',
        'item-4': 'IN_STOCK',
        'item-5': 'IN_STOCK',
        'item-6': 'OUT',
      },
    },
  ];
}

export function getInitialCouriersForCountry(code: JurisdictionCode): LiveCourier[] {
  return [
    {
      id: `KUR-${code}-01`,
      name: 'Marek Kowalczyk',
      licenseId: `LIC-MED-${code}-4021`,
      vehicleLabel: 'Biały EV Medyczny · Chłodnia 2–8°C',
      isWhiteMedicalEv: true,
      coldChain: true,
      hasPrioritySignaling: true,
      etaMin: 9,
      status: 'Dostępny',
      x: 42,
      y: 44,
      dx: 1.4,
      dy: -0.9,
    },
    {
      id: `KUR-${code}-02`,
      name: 'Anna Zielińska',
      licenseId: `LIC-MED-${code}-4088`,
      vehicleLabel: 'Biały EV Zaopatrzenie · Schowek kodowany',
      isWhiteMedicalEv: true,
      coldChain: true,
      hasPrioritySignaling: false,
      etaMin: 14,
      status: 'W aptece',
      x: 61,
      y: 34,
      dx: -1.1,
      dy: 1.2,
    },
    {
      id: `KUR-${code}-03`,
      name: 'Tomasz Nowak',
      licenseId: `LIC-STD-${code}-5110`,
      vehicleLabel: 'Hybryda Opieka Senioralna i e-Recepty',
      isWhiteMedicalEv: false,
      coldChain: false,
      hasPrioritySignaling: false,
      etaMin: 18,
      status: 'Dostępny',
      x: 29,
      y: 59,
      dx: 1.2,
      dy: 0.8,
    },
    {
      id: `KUR-${code}-04`,
      name: 'Elena Richter',
      licenseId: `LIC-MED-${code}-6204`,
      vehicleLabel: 'Biały EV Uprzywilejowany · Klinika',
      isWhiteMedicalEv: true,
      coldChain: true,
      hasPrioritySignaling: true,
      etaMin: 22,
      status: 'W dostawie (e-Recepta)',
      x: 71,
      y: 52,
      dx: -1.3,
      dy: -1.0,
    },
  ];
}

export const PRODUCT_CLINICAL_INFO: Record<string, ProductClinicalDetails> = {
  'item-1': {
    thcRange: '18% – 22% THC (standaryzowany)',
    cbdRange: '< 1% CBD',
    form: 'Kwiatostan suszony (Flos) · waporyzacja medyczna',
    terpenes: ['Mircen', 'β-Kariofilen', 'Limonen', 'Linalol'],
    effects: [
      'Działanie przeciwbólowe i przeciwzapalne w bólu przewlekłym',
      'Redukcja spastyczności mięśniowej i napięcia neurologicznego',
      'Wspomaganie snu oraz ograniczenie nudności w terapiach wspierających',
    ],
    indications: [
      'Ból przewlekły i neuropatyczny (kwalifikacja lekarska)',
      'Spastyczność w SM, padaczka lekooporna, nudności po chemioterapii',
      'Bezsenność i zaburzenia lękowe — wyłącznie wg decyzji lekarza',
    ],
    contraindications: [
      'Przebyte lub czynne psychozy / schizofrenia w wywiadzie',
      'Ciąża, okres karmienia piersią oraz wiek poniżej 18 lat (poza wyjątkami klinicznymi)',
      'Niestabilna choroba wieńcowa, ciężkie zaburzenia rytmu serca',
      'Interakcje z warfaryną (INR), inhibitorami CYP3A4 i lekami sedatywnymi / SSRI',
    ],
    dosageNote:
      'Miareczkowanie wyłącznie pod nadzorem lekarza („start low, go slow”). Nie prowadzić pojazdów po inhalacji THC.',
    qualityStandard: 'EU-GMP · Certyfikat analizy (CoA) każdej partii aptecznej',
    globalInfoNote:
      'W krajach z blokadą wysyłki (np. PL, CZ, UK) zamówienie online jest automatycznie wyłączone, jednak produkt może być realizowany osobiście w aptece na e-receptę lub przez upoważniony transport licencjonowany.',
  },
  'item-2': {
    thcRange: '< 0.2% THC (zgodne z normą UE; <1% CH)',
    cbdRange: '15% CBD (1500 mg / 30 ml) Full Spectrum',
    form: 'Ekstrakt olejowy CO₂ w oleju MCT / konopnym',
    terpenes: ['α-Pinen', 'β-Kariofilen', 'Humulen'],
    effects: [
      'Brak działania psychoaktywnego / odurzającego',
      'Wsparcie wyciszenia, regeneracji powysiłkowej i higieny snu',
      'Delikatne działanie modulujące układ endokannabinoidowy (CB1/CB2)',
    ],
    indications: [
      'Wsparcie codziennej równowagi nerwowej i redukcji stresu',
      'Suplementacja / aromaterapia zgodna z przepisami kraju docelowego',
    ],
    contraindications: [
      'Wysokie dawki CBD mogą modulować enzymy wątrobowe CYP3A4 i CYP2C19',
      'Ostrożność przy jednoczesnym stosowaniu leków przeciwzakrzepowych i przeciwpadaczkowych',
    ],
    dosageNote:
      'Zaleca się rozpoczęcie od 1–2 kropli i konsultację z farmaceutą przy stałej farmakoterapii.',
    qualityStandard: 'Badania laboratoryjne ISO 17025 · Ekstrakcja nadkrytyczna CO₂',
    globalInfoNote:
      'Dostępny bez recepty w większości jurysdykcji MMT z zachowaniem lokalnych limitów śladowego THC.',
  },
  'item-3': {
    thcRange: 'Zależnie od rynku: 0% THC (UE) lub 5 mg THC / szt. (CA / wybrane stany US)',
    cbdRange: '10 mg – 25 mg CBD / porcja',
    form: 'Żelki spożywcze (Edibles) · opóźniony początek działania',
    terpenes: ['Limonen', 'Terpinolen'],
    effects: [
      'Wydłużony czas działania (4–8 godz.) po przejściu przez układ pokarmowy',
      'Dyskretna forma doustna bez inhalacji',
    ],
    indications: [
      'Stosowanie rekreacyjne lub wspomagające wyłącznie w krajach dopuszczających kategorię Edibles',
    ],
    contraindications: [
      'Bezwzględnie chronić przed dziećmi — ryzyko przypadkowego spożycia',
      'Nie łączyć z alkoholem i lekami nasennymi / SSRI',
      'Wymagany wiek 21+ w systemie MMT',
    ],
    dosageNote:
      'Początek działania po 45–120 minutach. Nie zwiększać porcji przed upływem 2 godzin.',
    qualityStandard: 'Opakowanie Child-Resistant · Kontrola porcji',
    globalInfoNote:
      'Kategoria zablokowana wysyłkowo w krajach bez regulacji spożywczych (m.in. PL, DE, CZ, IT, CH). Pełny opis pozostawiony ze względu na globalny charakter systemu MMT (np. US, CA, NL).',
  },
  'item-4': {
    thcRange: '0.0% THC (niewykrywalne)',
    cbdRange: '300 mg CBD + olej z nasion Cannabis sativa',
    form: 'Emulsja dermatologiczna do stosowania miejscowego',
    terpenes: ['Bisabolol', 'Linalol'],
    effects: [
      'Kojenie i regeneracja suchej, podrażnionej skóry',
      'Wspomaganie komfortu mięśni i stawów po masażu',
    ],
    indications: [
      'Pielęgnacja skóry wrażliwej, atopowej i dojrzałej (w tym opieka senioralna)',
    ],
    contraindications: [
      'Nadwrażliwość na którykolwiek składnik preparatu',
      'Nie stosować na otwarte, sączące rany',
    ],
    dosageNote: 'Aplikować miejscowo 1–3 razy dziennie na czystą skórę.',
    qualityStandard: 'CPNP (UE) · Testowany dermatologicznie',
    globalInfoNote: 'Dopuszczony do standardowej wysyłki w całej sieci MMT.',
  },
  'item-5': {
    thcRange: 'Nie dotyczy (włókno przemysłowe)',
    cbdRange: 'Nie dotyczy',
    form: 'Tekstylia z organicznej przędzy konopnej (55% konopie, 45% bawełna)',
    terpenes: [],
    effects: [
      'Naturalna termoregulacja, przewiewność i wysoka trwałość włókna',
      'Właściwości antybakteryjne i hipoalergiczne tkaniny konopnej',
    ],
    indications: ['Odzież codzienna i partnerska ekosystemu MMT Wear'],
    contraindications: ['Brak przeciwwskazań medycznych'],
    dosageNote: 'Prać w 30°C po lewej stronie.',
    qualityStandard: 'OEKO-TEX Standard 100 · Certyfikowane włókno konopne',
    globalInfoNote: 'Brak ograniczeń celnych i receptowych we wszystkich 17 jurysdykcjach.',
  },
  'item-6': {
    thcRange: 'Nie dotyczy (wyrób medyczny / logistyka)',
    cbdRange: 'Nie dotyczy',
    form: 'Zestaw zabiegowy + pojemnik termiczny 2–8°C z zamkiem kodowanym',
    terpenes: [],
    effects: [
      'Utrzymanie stabilnego łańcucha chłodniczego do 24 godzin',
      'Zabezpieczenie leków, szczepionek i próbek krwi przed dostępem osób trzecich',
    ],
    indications: [
      'Wizyty domowe pielęgniarskie (kroplówki, szczepienia, iniekcje, pobór krwi)',
      'Transport materiałów wrażliwych termicznie przez kuriera licencjonowanego',
    ],
    contraindications: [
      'Wyłącznie do użytku przez uprawniony personel medyczny lub na podstawie e-recepty',
    ],
    dosageNote: 'Kontrola odczytu loggera temperatury przed otwarciem schowka kodowanego.',
    qualityStandard: 'MDR (UE) 2017/745 · Walidacja GDP Cold-Chain',
    globalInfoNote: 'Wymaga aktywnej e-recepty lub zlecenia lekarskiego/pielęgniarskiego.',
  },
};

export const INITIAL_E_PRESCRIPTIONS: EPrescriptionRecord[] = [
  {
    key: 'PL-ERX-2026-88412',
    pin: '4829',
    patientCardId: 'MMT-PAT-4821',
    patientName: 'Jan Kowalski',
    countryCode: 'PL',
    prescriberName: 'dr n. med. Katarzyna Wiśniewska',
    prescriberLicense: 'PWZ-4418290',
    productName: 'Cannabis Flos THC 20% CBD ≤1% (Susz medyczny)',
    category: 'THC_FLOWER',
    quantityGramsOrUnits: '10 g (2 opak. × 5 g)',
    dosage: '0,15 g wieczorem, waporyzacja w temp. 185°C',
    issuedAt: '2026-12-01',
    expiresAt: '2026-12-31',
    status: 'VALID',
  },
  {
    key: 'DE-ERX-2026-44109',
    pin: '7315',
    patientCardId: 'MMT-PAT-7703',
    patientName: 'Lukas Weber',
    countryCode: 'DE',
    prescriberName: 'Dr. med. Stefan Lindner',
    prescriberLicense: 'LANR-8821043',
    productName: 'Medizinal-Cannabisblüten THC 18% / CBD 1% (MedCanG)',
    category: 'THC_FLOWER',
    quantityGramsOrUnits: '15 g',
    dosage: '0,1 g × 2/dobę (waporyzacja)',
    issuedAt: '2026-11-28',
    expiresAt: '2027-01-15',
    status: 'VALID',
  },
  {
    key: 'CA-ERX-2026-90122',
    pin: '2094',
    patientCardId: 'MMT-PAT-9104',
    patientName: 'Claire Moreau',
    countryCode: 'CA',
    prescriberName: 'Dr. Hannah Brooks, MD',
    prescriberLicense: 'CPSO-112940',
    productName: 'Balanced THC/CBD Extract + Edibles Medical',
    category: 'EDIBLE',
    quantityGramsOrUnits: '30 ml + 20 porcji',
    dosage: '1 porcja przed snem',
    issuedAt: '2026-11-20',
    expiresAt: '2027-02-20',
    status: 'VALID',
  },
  {
    key: 'PL-ERX-2025-00119',
    pin: '1100',
    patientCardId: 'MMT-PAT-4821',
    patientName: 'Jan Kowalski',
    countryCode: 'PL',
    prescriberName: 'lek. Piotr Kamiński',
    prescriberLicense: 'PWZ-3109442',
    productName: 'Cannabis Flos THC 18% (wygasła e-recepta testowa)',
    category: 'THC_FLOWER',
    quantityGramsOrUnits: '5 g',
    dosage: '0,1 g doraźnie',
    issuedAt: '2025-08-10',
    expiresAt: '2025-09-09',
    status: 'EXPIRED',
  },
];

export const INITIAL_PATIENT_CARDS: PatientCardProfile[] = [
  {
    cardId: 'MMT-PAT-4821',
    fullName: 'Jan Kowalski',
    nationalIdMasked: 'PL · PESEL 580412•••••',
    countryCode: 'PL',
    bloodGroup: 'A Rh+',
    allergies: ['Penicylina'],
    conditions: ['Ból neuropatyczny przewlekły', 'Nadciśnienie kontrolowane', 'Bezsenność'],
    contraindicationFlags: ['Ostrożność przy lekach sedatywnych (SSRI)'],
    currentMedications: 'sertralina, witamina D',
    verifiedAt: '2026-12-01',
    globalConsentActive: true,
  },
  {
    cardId: 'MMT-PAT-7703',
    fullName: 'Lukas Weber',
    nationalIdMasked: 'DE · eGK K891•••••',
    countryCode: 'DE',
    bloodGroup: '0 Rh-',
    allergies: ['Brak zgłoszonych'],
    conditions: ['Migrena przewlekła', 'Migotanie przedsionków (terapia INR)'],
    contraindicationFlags: ['ALERT: przyjmuje antykoagulant (warfarin) — wymagana kontrola INR'],
    currentMedications: 'warfarin, magnez',
    verifiedAt: '2026-11-28',
    globalConsentActive: true,
  },
  {
    cardId: 'MMT-PAT-9104',
    fullName: 'Claire Moreau',
    nationalIdMasked: 'CA · OHIP 4410•••••',
    countryCode: 'CA',
    bloodGroup: 'B Rh+',
    allergies: ['Lateks'],
    conditions: ['Spastyczność mięśniowa', 'Stany zapalne stawów'],
    contraindicationFlags: ['Brak istotnych przeciwwskazań bezwzględnych'],
    currentMedications: 'witamina D, omega-3',
    verifiedAt: '2026-11-20',
    globalConsentActive: true,
  },
];

export const CLINICIANS_DIRECTORY: ClinicianProfile[] = [
  {
    id: 'CLN-01',
    name: 'dr n. med. Katarzyna Wiśniewska',
    roleTitle: 'Lekarz · Terapia bólu i medycyna konopna',
    roleGroup: 'DOCTOR',
    licenseId: 'PWZ-4418290',
    languages: ['PL', 'EN', 'DE'],
    specialization: 'Kwalifikacja, dawkowanie, e-recepty, kontrola interakcji',
    baseFeePln: 190,
    availableNow: true,
    nextSlot: 'Dostępna teraz',
  },
  {
    id: 'CLN-02',
    name: 'Dr. med. Stefan Lindner',
    roleTitle: 'Lekarz · Neurologia / MedCanG',
    roleGroup: 'DOCTOR',
    licenseId: 'LANR-8821043',
    languages: ['DE', 'EN', 'NL'],
    specialization: 'Terapie neurologiczne, migreny, e-recepty UE',
    baseFeePln: 220,
    availableNow: true,
    nextSlot: 'Za 5 min',
  },
  {
    id: 'CLN-03',
    name: 'mgr Marta Lewandowska',
    roleTitle: 'Pielęgniarka specjalistka · Wizyty domowe',
    roleGroup: 'NURSE',
    licenseId: 'NPWZ-2093411',
    languages: ['PL', 'EN', 'CS'],
    specialization: 'Kroplówki, szczepienia, pobór krwi, opatrunki senioralne',
    baseFeePln: 140,
    availableNow: true,
    nextSlot: 'Dostępna teraz',
  },
  {
    id: 'CLN-04',
    name: 'mgr Michał Dąbrowski',
    roleTitle: 'Opiekun medyczny · Geriatria i seniorzy',
    roleGroup: 'CAREGIVER',
    licenseId: 'CERT-OPK-77412',
    languages: ['PL', 'DE', 'ES'],
    specialization: 'Koordynacja opieki domowej, dowóz leków, asysta w przychodni',
    baseFeePln: 110,
    availableNow: false,
    nextSlot: 'Dziś 14:30',
  },
];

export const INITIAL_STAFF_CANDIDATES: StaffCandidate[] = [
  {
    id: 'STF-101',
    fullName: 'dr n. med. Katarzyna Wiśniewska',
    position: 'Lekarz',
    licenseNumber: 'PWZ-4418290',
    countryCode: 'PL',
    certificates: ['Terapia kannabinoidowa UE', 'RODO / dokumentacja e-Rx', 'BLS / ALS'],
    licenseExpiry: '2029-06-30',
    verificationStatus: 'Zweryfikowany',
    hired: true,
  },
  {
    id: 'STF-102',
    fullName: 'mgr Marta Lewandowska',
    position: 'Pielęgniarz / Pielęgniarka',
    licenseNumber: 'NPWZ-2093411',
    countryCode: 'PL',
    certificates: ['Szczepienia ochronne', 'Iniekcje i wlewy dożylne', 'Łańcuch chłodniczy 2–8°C'],
    licenseExpiry: '2028-11-15',
    verificationStatus: 'Zweryfikowany',
    hired: true,
  },
  {
    id: 'STF-103',
    fullName: 'Marek Kowalczyk',
    position: 'Kurier medyczny licencjonowany',
    licenseNumber: 'LIC-MED-PL-4021',
    countryCode: 'PL',
    certificates: ['GDP Cold-Chain 2–8°C', 'Obsługa schowka kodowanego', 'BHP transportu leków'],
    licenseExpiry: '2027-09-01',
    verificationStatus: 'Zweryfikowany',
    hired: true,
  },
  {
    id: 'STF-104',
    fullName: 'Julia Kaczmarek',
    position: 'Opiekun medyczny',
    licenseNumber: 'DYPL-OM-55812',
    countryCode: 'DE',
    certificates: ['Opieka geriatryczna', 'Pierwsza pomoc przedmedyczna'],
    licenseExpiry: '2027-04-20',
    verificationStatus: 'W weryfikacji',
    hired: false,
  },
  {
    id: 'STF-105',
    fullName: 'Pavel Novotný',
    position: 'Ratownik / Zabiegi domowe',
    licenseNumber: 'CZ-ZZS-88310',
    countryCode: 'CZ',
    certificates: ['Kwalifikowana pierwsza pomoc', 'Pojazdy uprzywilejowane kat. B'],
    licenseExpiry: '2028-02-10',
    verificationStatus: 'W weryfikacji',
    hired: false,
  },
];

export const AVAILABLE_CERTIFICATES: string[] = [
  'BLS / ALS (resuscytacja)',
  'GDP Cold-Chain 2–8°C',
  'Obsługa schowka kodowanego',
  'Obsługa e-recept i RODO',
  'Terapia kannabinoidowa UE',
  'Szczepienia i wlewy dożylne',
  'Opieka geriatryczna / senioralna',
  'Uprawnienia do pojazdów uprzywilejowanych',
];

export const SENIOR_SERVICES_CATALOG: SeniorServiceItem[] = [
  {
    id: 'SRV-1',
    name: 'Dowóz leków i realizacja e-recepty (EV chłodnia)',
    category: 'DELIVERY',
    description: 'Odbiór leku w aptece partnerskiej przez licencjonowanego kuriera z kodowanym schowkiem.',
    basePricePln: 45,
    durationOrUnit: '1 kurs / realizacja',
    globalScope: 'Wszystkie kraje z aktywnym transportem partnerskim',
  },
  {
    id: 'SRV-2',
    name: 'Teleporada lekarska Live Video (kwalifikacja / kontrola)',
    category: 'TELEMED',
    description: 'Szyfrowana konsultacja wideo z wystawieniem e-recepty i analizą interakcji lekowych.',
    basePricePln: 190,
    durationOrUnit: '20–30 min',
    globalScope: 'Globalny (17 jurysdykcji · 6 języków)',
  },
  {
    id: 'SRV-3',
    name: 'Wizyta domowa pielęgniarska — kroplówka / iniekcja',
    category: 'NURSING',
    description: 'Dojazd zweryfikowanej pielęgniarki z zestawem zabiegowym i utylizacją odpadów medycznych.',
    basePricePln: 160,
    durationOrUnit: '1 wizyta (45 min)',
    globalScope: 'Globalny (agencje i praktyki licencjonowane)',
  },
  {
    id: 'SRV-4',
    name: 'Domowy pobór krwi + transport do laboratorium',
    category: 'NURSING',
    description: 'Pobranie materiału u pacjenta i bezpieczny przewóz w schowku termicznym 2–8°C.',
    basePricePln: 95,
    durationOrUnit: '1 pobór + transport',
    globalScope: 'Globalny (punkty laboratoryjne partnerskie)',
  },
  {
    id: 'SRV-5',
    name: 'Szczepienie domowe z kwalifikacją',
    category: 'NURSING',
    description: 'Podanie szczepionki w domu seniora z nadzorem po zabiegu i wpisem do karty pacjenta.',
    basePricePln: 120,
    durationOrUnit: '1 wizyta',
    globalScope: 'Zgodnie z przepisami kraju docelowego',
  },
  {
    id: 'SRV-6',
    name: 'Transport seniora do przychodni i powrót + apteka',
    category: 'TRANSPORT',
    description: 'Przejazd hybrydą z obniżonym progiem, asystą opiekuna i postojem w aptece.',
    basePricePln: 110,
    durationOrUnit: 'Do 2 godzin / obie strony',
    globalScope: 'Globalny (strefy miejskie i podmiejskie)',
  },
];

export function calculateSeniorDiscount(
  age: number,
  status: SeniorStatus
): { percent: number; tierLabel: string; reason: string } {
  let ageDiscount = 0;
  let tierLabel = 'Stawka standardowa';

  if (age >= 85) {
    ageDiscount = 50;
    tierLabel = 'Senior 85+ (Priorytet)';
  } else if (age >= 75) {
    ageDiscount = 35;
    tierLabel = 'Senior 75–84';
  } else if (age >= 65) {
    ageDiscount = 25;
    tierLabel = 'Senior 65–74';
  } else if (age >= 60) {
    ageDiscount = 15;
    tierLabel = 'Senior 60–64';
  }

  let statusBonus = 0;
  let statusNote = '';
  if (status === 'RENCISTA') {
    statusBonus = ageDiscount === 0 ? 20 : 10;
    statusNote = 'dodatek dla rencisty';
    if (ageDiscount === 0) tierLabel = 'Rencista / Orzeczenie';
  } else if (status === 'EMERYT') {
    statusBonus = ageDiscount === 0 ? 15 : 5;
    statusNote = 'dodatek emerytalny';
    if (ageDiscount === 0) tierLabel = 'Emeryt';
  } else if (status === 'KARTA_SENIORA') {
    statusBonus = ageDiscount === 0 ? 15 : 5;
    statusNote = 'Karta Seniora';
    if (ageDiscount === 0) tierLabel = 'Karta Seniora';
  }

  const percent = Math.min(55, ageDiscount + statusBonus);
  if (percent === 0) {
    return {
      percent: 0,
      tierLabel,
      reason: 'Zniżki aktywują się automatycznie od 60. roku życia lub dla statusu emeryta / rencisty.',
    };
  }

  const parts: string[] = [];
  if (ageDiscount > 0) parts.push(`wiek ${age} lat (−${ageDiscount}%)`);
  if (statusBonus > 0) parts.push(`${statusNote} (−${statusBonus}%)`);

  return {
    percent,
    tierLabel,
    reason: `Zastosowano: ${parts.join(' + ')} (limit programu −55%).`,
  };
}

export const LICENSING_FORMATS: LicensingFormatSpec[] = [
  {
    id: 'fmt-pharmacy',
    name: 'Apteka Konopna (Medical Cannabis Pharmacy)',
    shortType: 'Apteka medyczna',
    model: 'Medyczny',
    minAreaSqm: 75,
    zones: [
      'Część handlowo-wydawcza (realizacja e-recept i leków magistralnych)',
      'Sejf farmaceutyczny i chłodnia 2–8°C z rejestrem dostępu',
      'Gabinet telemedyczny Live Video (RODO / tajemnica lekarska)',
      'Zaplecze edukacyjno-badawcze oraz punkt odbioru dla kurierów EV',
    ],
    complianceReq: 'Koncesja apteczna, kierownik farmaceuta, integracja z krajowym systemem e-recept.',
    setupEstimateEur: '85 000 – 160 000 EUR',
    compatibleRecreational: [
      'Nielegalna',
      'Ograniczona / Pilotaż',
      'Dekryminalizacja / Częściowa',
      'Legalna / Kluby / Apteki',
    ],
    compatibleMedical: ['Legalna (na receptę)', 'Ograniczona / Pilotaż'],
  },
  {
    id: 'fmt-club',
    name: 'Cannabis Social Club (Klub Konopny)',
    shortType: 'Klub członkowski',
    model: 'Rekreacyjny / Klubowy',
    minAreaSqm: 90,
    zones: [
      'Strefa recepcji z elektroniczną weryfikacją wieku i członkostwa',
      'Punkt wydawania limitów miesięcznych (zgodny z KCanG / lokalnym prawem)',
      'Zaplecze edukacyjne i profilaktyki zdrowotnej (harm reduction)',
      'Pomieszczenie socjalne / konsumpcyjne (tam, gdzie przepisy dopuszczają)',
    ],
    complianceReq: 'Rejestracja stowarzyszenia / klubu, brak sprzedaży osobom spoza rejestru i nieletnim.',
    setupEstimateEur: '55 000 – 120 000 EUR',
    compatibleRecreational: ['Legalna / Kluby / Apteki', 'Dekryminalizacja / Częściowa'],
  },
  {
    id: 'fmt-coffeeshop',
    name: 'Coffeeshop / Strefa Konsumpcyjna',
    shortType: 'Coffeeshop',
    model: 'Rekreacyjny / Klubowy',
    minAreaSqm: 80,
    zones: [
      'Lada detaliczna z certyfikowanym menu THC/CBD i analizą laboratoryjną',
      'Wentylacja przemysłowa i wydzielone pomieszczenie konsumpcyjne',
      'Strefa napojów bezalkoholowych i materiałów edukacyjnych',
    ],
    complianceReq: 'Lokalna licencja municypalna / stanowa, pełna kontrola limitów i wieku (18+/21+).',
    setupEstimateEur: '95 000 – 210 000 EUR',
    compatibleRecreational: ['Legalna / Kluby / Apteki'],
  },
  {
    id: 'fmt-smartshop',
    name: 'Smartshop Konopny i Botaniczny',
    shortType: 'Smartshop',
    model: 'Hybrydowy / Detaliczny',
    minAreaSqm: 35,
    zones: [
      'Ekspozycja CBD, kosmetyków konopnych, odzieży MMT Wear i waporyzatorów',
      'Punkt informacyjno-edukacyjny o działaniu i przeciwwskazaniach kannabinoidów',
      'Stanowisko click & collect (wyłącznie produkty legalne w kraju)',
    ],
    complianceReq: 'Działalność detaliczna zgodna z normami CPNP / limitami THC; bez leków Rx.',
    setupEstimateEur: '24 000 – 55 000 EUR',
    compatibleRecreational: [
      'Nielegalna',
      'Ograniczona / Pilotaż',
      'Dekryminalizacja / Częściowa',
      'Legalna / Kluby / Apteki',
    ],
    alwaysAllowedForCbd: true,
  },
  {
    id: 'fmt-kiosk',
    name: 'Sklepik / Kiosk Konopny (Express)',
    shortType: 'Kiosk detaliczny',
    model: 'Kiosk / Express',
    minAreaSqm: 12,
    zones: [
      'Kompaktowy moduł sprzedażowy (galeria, pasaż, strefa tranzytowa)',
      'Czytnik dokumentu tożsamości i wieku (18+/21+) + automatyczna blokada SKU',
      'Zdalne wsparcie systemu MMT i obsługa odbioru paczek kurierskich',
    ],
    complianceReq: 'Asortyment filtrowany automatycznie przez silnik jurysdykcyjny MMT (CBD vs. THC).',
    setupEstimateEur: '14 000 – 32 000 EUR',
    compatibleRecreational: [
      'Nielegalna',
      'Ograniczona / Pilotaż',
      'Dekryminalizacja / Częściowa',
      'Legalna / Kluby / Apteki',
    ],
    alwaysAllowedForCbd: true,
  },
];

export const GLOBAL_COURIER_TIERS = [
  {
    tier: 'Tier 1 · Transport Medyczny (Cold-Chain / e-Recepta)',
    scope: 'Realizacja e-recept, leki termolabilne 2–8°C, próbki laboratoryjne',
    vehicle: 'Biały EV z oznaczeniem „ZAOPATRZENIE / MEDYCYNA”, schowek kodowany',
    requirements: 'Weryfikacja tożsamości, certyfikat GDP, brak karalności, umowa zlecenie / B2B',
    signaling: 'Sygnalizacja świetlno-dźwiękowa wyłącznie dla uprawnionych podmiotów leczniczych',
  },
  {
    tier: 'Tier 2 · Dystrybucja Konopi Rekreacyjnych / Klubowych',
    scope: 'Wyłącznie jurysdykcje z legalną dostawą (np. CA, wybrane stany US, pilotaże)',
    vehicle: 'Nieoznakowany EV/hybryda z sejfem kodowanym i GPS',
    requirements: 'Licencja stanowa/lokalna, skan dowodu wieku 18+/21+ przy wydaniu',
    signaling: 'Zakaz sygnalizacji uprzywilejowanej',
  },
  {
    tier: 'Tier 3 · Smartshop, Kioski CBD, Kosmetyki i B2B',
    scope: 'Zaopatrzenie kiosków, dostawy CBD, kosmetyków, odzieży MMT Wear',
    vehicle: 'EV miejski / cargo bike / hybryda',
    requirements: 'Standardowa weryfikacja MMT, automatyczne blokowanie zakazanych SKU',
    signaling: 'Brak — transport komercyjny',
  },
];
