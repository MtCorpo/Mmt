export type LeasingBrandId = 'MERCEDES' | 'AUDI' | 'VW' | 'PEUGEOT' | 'VOLVO' | 'CITROEN';

export type LeasingSegmentId =
  | 'NURSING'
  | 'CLINIC'
  | 'PHARMACY'
  | 'SENIOR_AGENCY'
  | 'COURIER'
  | 'PRIORITY_TEAM';

export interface LeasingBrandInfo {
  id: LeasingBrandId;
  name: string;
  shortName: string;
  monogram: string;
  origin: string;
  warrantyNote: string;
  fleetLeadTimeWeeks: string;
  /** Automatic OEM manufacturer rebate % for vehicles adapted to MMT medical service */
  oemMmtDiscountPct: number;
  /** Default leasing partner rebate % for MMT-equipped medical vehicles */
  lessorMmtDiscountPct: number;
}

export interface LeasingSegmentSpec {
  id: LeasingSegmentId;
  label: string;
  shortLabel: string;
  description: string;
  suggestedMinPln: number;
  suggestedTargetPln: number;
  suggestedMaxPln: number;
  recommendedModelId: string;
  defaultUpfitIds: string[];
  defaultTermMonths: number;
  defaultDownPaymentPct: number;
  defaultBuyoutPct: number;
  defaultFleetCount: number;
  prioritySignalEligible: boolean;
}

export interface LeasingVehicleModel {
  id: string;
  brandId: LeasingBrandId;
  brandName: string;
  modelName: string;
  variant: string;
  bodyType:
    | 'SUV / Crossover EV'
    | 'Kompakt EV'
    | 'Kombivan / Van EV'
    | 'Furgon Chłodnia EV'
    | 'PHEV / Hybryda'
    | 'HEV / Hybryda';
  drivetrain: 'EV 100%' | 'PHEV' | 'HEV';
  powerHp: number;
  batteryKwh: number;
  rangeWltpKm: number;
  cargoLiters: number;
  /** Suggested base net catalog price in PLN (excluding special medical upfit) */
  suggestedNetPln: number;
  /** Available government/regional EV fleet subsidy estimate in PLN */
  maxEvSubsidyPln: number;
  recommendedSegments: LeasingSegmentId[];
  highlights: string[];
  whiteRal9003Included: boolean;
}

export interface SpecialUpfitOption {
  id: string;
  code: string;
  name: string;
  category: 'Oznakowanie' | 'Chłodnia i bezpieczeństwo' | 'Telemedycyna i zasilanie' | 'Uprzywilejowanie';
  description: string;
  netPricePln: number;
  isDefault?: boolean;
  requiresAdminPermit?: boolean;
}

export interface DemoLeasingPreset {
  id: string;
  label: string;
  sublabel: string;
  segmentId: LeasingSegmentId;
  modelId: string;
  fleetCount: number;
  termMonths: number;
  downPaymentPct: number;
  buyoutPct: number;
  upfitIds: string[];
  applySubsidy: boolean;
  includeInsurance: boolean;
  includeService: boolean;
}

export const LEASING_BRANDS: LeasingBrandInfo[] = [
  {
    id: 'MERCEDES',
    name: 'Mercedes-Benz',
    shortName: 'Mercedes',
    monogram: 'MB',
    origin: 'Niemcy',
    warrantyNote: '8 lat / 160 000 km na baterię HV',
    fleetLeadTimeWeeks: '4–8 tyg.',
    oemMmtDiscountPct: 7.0,
    lessorMmtDiscountPct: 2.5,
  },
  {
    id: 'AUDI',
    name: 'Audi',
    shortName: 'Audi',
    monogram: 'AU',
    origin: 'Niemcy',
    warrantyNote: '8 lat / 160 000 km na baterię HV',
    fleetLeadTimeWeeks: '5–9 tyg.',
    oemMmtDiscountPct: 6.5,
    lessorMmtDiscountPct: 2.5,
  },
  {
    id: 'VW',
    name: 'Volkswagen',
    shortName: 'VW',
    monogram: 'VW',
    origin: 'Niemcy',
    warrantyNote: '8 lat / 160 000 km + serwis flotowy EU',
    fleetLeadTimeWeeks: '3–6 tyg.',
    oemMmtDiscountPct: 8.0,
    lessorMmtDiscountPct: 2.5,
  },
  {
    id: 'PEUGEOT',
    name: 'Peugeot',
    shortName: 'Peugeot',
    monogram: 'PG',
    origin: 'Francja',
    warrantyNote: '8 lat / 160 000 km (Stellantis Pro One)',
    fleetLeadTimeWeeks: '2–5 tyg.',
    oemMmtDiscountPct: 9.0,
    lessorMmtDiscountPct: 3.0,
  },
  {
    id: 'VOLVO',
    name: 'Volvo',
    shortName: 'Volvo',
    monogram: 'VO',
    origin: 'Szwecja',
    warrantyNote: '8 lat / 160 000 km + pakiet bezpieczeństwa',
    fleetLeadTimeWeeks: '4–7 tyg.',
    oemMmtDiscountPct: 7.5,
    lessorMmtDiscountPct: 2.5,
  },
  {
    id: 'CITROEN',
    name: 'Citroën',
    shortName: 'Citroën',
    monogram: 'CT',
    origin: 'Francja',
    warrantyNote: '8 lat / 160 000 km (Stellantis Pro One)',
    fleetLeadTimeWeeks: '2–4 tyg.',
    oemMmtDiscountPct: 9.5,
    lessorMmtDiscountPct: 3.0,
  },
];

export const LEASING_SEGMENTS: LeasingSegmentSpec[] = [
  {
    id: 'PHARMACY',
    label: 'Apteka / apteka konopna / hurtownia',
    shortLabel: 'Apteka / 2–8°C',
    description:
      'Transport leków recepturowych, suszu medycznego THC i preparatów termolabilnych w kontrolowanym łańcuchu EU-GDP.',
    suggestedMinPln: 165000,
    suggestedTargetPln: 225000,
    suggestedMaxPln: 295000,
    recommendedModelId: 'mb-evito',
    defaultUpfitIds: ['ral9003', 'windshield', 'coldbox', 'backup-pwr', 'safe-s1', 'gps-temp'],
    defaultTermMonths: 48,
    defaultDownPaymentPct: 10,
    defaultBuyoutPct: 15,
    defaultFleetCount: 2,
    prioritySignalEligible: false,
  },
  {
    id: 'NURSING',
    label: 'Praktyka pielęgniarska / wizyty domowe',
    shortLabel: 'Pielęgniarstwo',
    description:
      'Zwinne, białe pojazdy elektryczne do codziennych wizyt domowych, pobrań, opatrunków i asystowanych teleporad.',
    suggestedMinPln: 125000,
    suggestedTargetPln: 168000,
    suggestedMaxPln: 215000,
    recommendedModelId: 'volvo-ex30',
    defaultUpfitIds: ['ral9003', 'windshield', 'coldbox', 'telemed-dock', 'hygiene-kit'],
    defaultTermMonths: 48,
    defaultDownPaymentPct: 10,
    defaultBuyoutPct: 18,
    defaultFleetCount: 1,
    prioritySignalEligible: true,
  },
  {
    id: 'CLINIC',
    label: 'Klinika / poradnia / lekarz wyjazdowy',
    shortLabel: 'Klinika / Lekarz',
    description:
      'Reprezentacyjne, komfortowe SUV-y i vany EV/PHEV dla lekarzy, poradni bólu oraz prywatnych klinik telemedycznych.',
    suggestedMinPln: 205000,
    suggestedTargetPln: 265000,
    suggestedMaxPln: 345000,
    recommendedModelId: 'audi-q4',
    defaultUpfitIds: ['ral9003', 'windshield', 'coldbox', 'telemed-dock', 'gps-temp'],
    defaultTermMonths: 36,
    defaultDownPaymentPct: 15,
    defaultBuyoutPct: 20,
    defaultFleetCount: 1,
    prioritySignalEligible: true,
  },
  {
    id: 'SENIOR_AGENCY',
    label: 'Opieka senioralna / agencja medyczna',
    shortLabel: 'Agencja seniorów',
    description:
      'Ekonomiczne floty EV (3–20 aut) z niską ratą miesięczną dla opiekunów osób starszych i transportu seniorów.',
    suggestedMinPln: 118000,
    suggestedTargetPln: 154000,
    suggestedMaxPln: 198000,
    recommendedModelId: 'citroen-eberlingo',
    defaultUpfitIds: ['ral9003', 'windshield', 'telemed-dock', 'hygiene-kit'],
    defaultTermMonths: 48,
    defaultDownPaymentPct: 5,
    defaultBuyoutPct: 15,
    defaultFleetCount: 5,
    prioritySignalEligible: false,
  },
  {
    id: 'COURIER',
    label: 'Kurier licencjonowany / dowóz e-recept',
    shortLabel: 'Kurier leków',
    description:
      'Miejskie vany zeroemisyjne (strefy czystego transportu) z kodowanym schowkiem 2–8°C i sejfem na leki kontrolowane.',
    suggestedMinPln: 122000,
    suggestedTargetPln: 162000,
    suggestedMaxPln: 220000,
    recommendedModelId: 'vw-idbuzz',
    defaultUpfitIds: ['ral9003', 'windshield', 'coldbox', 'safe-s1', 'gps-temp'],
    defaultTermMonths: 48,
    defaultDownPaymentPct: 10,
    defaultBuyoutPct: 12,
    defaultFleetCount: 2,
    prioritySignalEligible: false,
  },
  {
    id: 'PRIORITY_TEAM',
    label: 'Zespół wyjazdowy / pojazd uprzywilejowany',
    shortLabel: 'Uprzywilejowany*',
    description:
      'Specjalistyczne zabudowy ratowniczo-medyczne z belką LED, zasilaniem LiFePO4 i pełną chłodnią (wymagana decyzja adm.).',
    suggestedMinPln: 235000,
    suggestedTargetPln: 315000,
    suggestedMaxPln: 410000,
    recommendedModelId: 'mb-esprinter',
    defaultUpfitIds: [
      'ral9003',
      'windshield',
      'coldbox',
      'backup-pwr',
      'telemed-dock',
      'hygiene-kit',
      'priority-signals',
      'gps-temp',
    ],
    defaultTermMonths: 60,
    defaultDownPaymentPct: 10,
    defaultBuyoutPct: 10,
    defaultFleetCount: 1,
    prioritySignalEligible: true,
  },
];

export const LEASING_MODELS: LeasingVehicleModel[] = [
  // MERCEDES-BENZ (3)
  {
    id: 'mb-ecitan',
    brandId: 'MERCEDES',
    brandName: 'Mercedes-Benz',
    modelName: 'eCitan Furgon / Tourer L2',
    variant: '122 KM · Bateria 45 kWh · Szybkie ładowanie DC 80 kW',
    bodyType: 'Kombivan / Van EV',
    drivetrain: 'EV 100%',
    powerHp: 122,
    batteryKwh: 45,
    rangeWltpKm: 284,
    cargoLiters: 2900,
    suggestedNetPln: 168900,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['COURIER', 'SENIOR_AGENCY', 'PHARMACY'],
    highlights: ['Przesuwne drzwi z obu stron', 'MBUX z integracją floty', 'Wjazd do stref SCT'],
    whiteRal9003Included: true,
  },
  {
    id: 'mb-evito',
    brandId: 'MERCEDES',
    brandName: 'Mercedes-Benz',
    modelName: 'eVito Furgon Long Medical',
    variant: '116 KM · Bateria 60 kWh · Zabudowa apteczna',
    bodyType: 'Furgon Chłodnia EV',
    drivetrain: 'EV 100%',
    powerHp: 116,
    batteryKwh: 60,
    rangeWltpKm: 314,
    cargoLiters: 6000,
    suggestedNetPln: 229500,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['PHARMACY', 'COURIER', 'PRIORITY_TEAM'],
    highlights: ['Ładowność do 888 kg', 'Podwójna strefa izolowana', 'Standard EU-GDP'],
    whiteRal9003Included: true,
  },
  {
    id: 'mb-esprinter',
    brandId: 'MERCEDES',
    brandName: 'Mercedes-Benz',
    modelName: 'eSprinter 314 L2H2 MedCare',
    variant: '136 KM · Bateria 81 kWh · Baza uprzywilejowana',
    bodyType: 'Furgon Chłodnia EV',
    drivetrain: 'EV 100%',
    powerHp: 136,
    batteryKwh: 81,
    rangeWltpKm: 398,
    cargoLiters: 11000,
    suggestedNetPln: 318000,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['PRIORITY_TEAM', 'PHARMACY'],
    highlights: ['Wysokość stojąca w kabinie', 'Zasilanie zabudowy 115 kW DC', 'Homologacja N1/M1'],
    whiteRal9003Included: true,
  },

  // AUDI (2)
  {
    id: 'audi-q4',
    brandId: 'AUDI',
    brandName: 'Audi',
    modelName: 'Q4 e-tron 45 MedLine',
    variant: '286 KM · Bateria 77 kWh · Pompa ciepła',
    bodyType: 'SUV / Crossover EV',
    drivetrain: 'EV 100%',
    powerHp: 286,
    batteryKwh: 77,
    rangeWltpKm: 534,
    cargoLiters: 520,
    suggestedNetPln: 249000,
    maxEvSubsidyPln: 18750,
    recommendedSegments: ['CLINIC', 'NURSING'],
    highlights: ['Zasięg 534 km WLTP', 'Szybkie ładowanie 175 kW', 'Płaska podłoga na chłodnię'],
    whiteRal9003Included: true,
  },
  {
    id: 'audi-q6',
    brandId: 'AUDI',
    brandName: 'Audi',
    modelName: 'Q6 e-tron quattro Doktor',
    variant: '388 KM · Bateria 94,9 kWh · Architektura 800V',
    bodyType: 'SUV / Crossover EV',
    drivetrain: 'EV 100%',
    powerHp: 388,
    batteryKwh: 95,
    rangeWltpKm: 618,
    cargoLiters: 526,
    suggestedNetPln: 329000,
    maxEvSubsidyPln: 0,
    recommendedSegments: ['CLINIC', 'PRIORITY_TEAM'],
    highlights: ['Napęd AWD quattro na zimę', '10–80% w 21 min (270 kW)', 'Reflektory Matrix LED'],
    whiteRal9003Included: true,
  },

  // VOLKSWAGEN (3)
  {
    id: 'vw-id4',
    brandId: 'VW',
    brandName: 'Volkswagen',
    modelName: 'ID.4 Pro Opieka Plus',
    variant: '286 KM · Bateria 77 kWh · Pakiet zimowy',
    bodyType: 'SUV / Crossover EV',
    drivetrain: 'EV 100%',
    powerHp: 286,
    batteryKwh: 77,
    rangeWltpKm: 548,
    cargoLiters: 543,
    suggestedNetPln: 194500,
    maxEvSubsidyPln: 18750,
    recommendedSegments: ['NURSING', 'CLINIC', 'SENIOR_AGENCY'],
    highlights: ['Wysoki prześwit i łatwe wsiadanie', 'Zasięg 548 km WLTP', 'Niski koszt serwisu'],
    whiteRal9003Included: true,
  },
  {
    id: 'vw-idbuzz',
    brandId: 'VW',
    brandName: 'Volkswagen',
    modelName: 'ID. Buzz Cargo Medical EV',
    variant: '286 KM · Bateria 79 kWh · Przestrzeń 2 europalety',
    bodyType: 'Kombivan / Van EV',
    drivetrain: 'EV 100%',
    powerHp: 286,
    batteryKwh: 79,
    rangeWltpKm: 454,
    cargoLiters: 3900,
    suggestedNetPln: 214000,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['COURIER', 'PHARMACY', 'CLINIC'],
    highlights: ['B. rozpoznawalna biała sylwetka', 'Ładowanie DC 185 kW', 'Duża kubatura 3,9 m³'],
    whiteRal9003Included: true,
  },
  {
    id: 'vw-caddy-phev',
    brandId: 'VW',
    brandName: 'Volkswagen',
    modelName: 'Caddy Cargo eHybrid Maxi',
    variant: '150 KM · PHEV 120 km EV + benzyna',
    bodyType: 'PHEV / Hybryda',
    drivetrain: 'PHEV',
    powerHp: 150,
    batteryKwh: 20,
    rangeWltpKm: 120,
    cargoLiters: 3700,
    suggestedNetPln: 159800,
    maxEvSubsidyPln: 0,
    recommendedSegments: ['PHARMACY', 'COURIER', 'SENIOR_AGENCY'],
    highlights: ['120 km na prądzie + trasy 800 km', 'Bez przerw na ładowanie', 'Podwójna gródź'],
    whiteRal9003Included: true,
  },

  // PEUGEOT (2)
  {
    id: 'peugeot-epartner',
    brandId: 'PEUGEOT',
    brandName: 'Peugeot',
    modelName: 'e-Partner Long / e-Rifter',
    variant: '136 KM · Bateria 50 kWh · Pompa ciepła',
    bodyType: 'Kombivan / Van EV',
    drivetrain: 'EV 100%',
    powerHp: 136,
    batteryKwh: 50,
    rangeWltpKm: 337,
    cargoLiters: 3800,
    suggestedNetPln: 144500,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['COURIER', 'SENIOR_AGENCY', 'NURSING'],
    highlights: ['Świetny stosunek raty do zasięgu', 'Ładowarka pokładowa 11 kW', 'Modułowa kabina'],
    whiteRal9003Included: true,
  },
  {
    id: 'peugeot-eexpert',
    brandId: 'PEUGEOT',
    brandName: 'Peugeot',
    modelName: 'e-Expert L2 Pharmabox 75',
    variant: '136 KM · Bateria 75 kWh · Gotowy pod 2–8°C',
    bodyType: 'Furgon Chłodnia EV',
    drivetrain: 'EV 100%',
    powerHp: 136,
    batteryKwh: 75,
    rangeWltpKm: 350,
    cargoLiters: 5800,
    suggestedNetPln: 196900,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['PHARMACY', 'PRIORITY_TEAM'],
    highlights: ['Wysokość 1,90 m (garaże podziemne)', 'Ładowność do 1000 kg', 'Drzwi 180°'],
    whiteRal9003Included: true,
  },

  // VOLVO (2)
  {
    id: 'volvo-ex30',
    brandId: 'VOLVO',
    brandName: 'Volvo',
    modelName: 'EX30 Extended Range Med',
    variant: '272 KM · Bateria 69 kWh · Google Automotive',
    bodyType: 'SUV / Crossover EV',
    drivetrain: 'EV 100%',
    powerHp: 272,
    batteryKwh: 69,
    rangeWltpKm: 476,
    cargoLiters: 318,
    suggestedNetPln: 171900,
    maxEvSubsidyPln: 18750,
    recommendedSegments: ['NURSING', 'CLINIC', 'SENIOR_AGENCY'],
    highlights: ['Najwyższy standard bezpieczeństwa', 'Zwrotny w ciasnym centrum', 'Zasięg 476 km'],
    whiteRal9003Included: true,
  },
  {
    id: 'volvo-ex40',
    brandId: 'VOLVO',
    brandName: 'Volvo',
    modelName: 'EX40 Twin Motor AWD Clinic',
    variant: '408 KM · Bateria 82 kWh · Napęd 4×4',
    bodyType: 'SUV / Crossover EV',
    drivetrain: 'EV 100%',
    powerHp: 408,
    batteryKwh: 82,
    rangeWltpKm: 537,
    cargoLiters: 452,
    suggestedNetPln: 258500,
    maxEvSubsidyPln: 18750,
    recommendedSegments: ['CLINIC', 'PRIORITY_TEAM'],
    highlights: ['Pewny napęd AWD 4×4 (góry / NO)', 'Pilot Assist + kamery 360°', '200 kW DC'],
    whiteRal9003Included: true,
  },

  // CITROËN (2)
  {
    id: 'citroen-eberlingo',
    brandId: 'CITROEN',
    brandName: 'Citroën',
    modelName: 'ë-Berlingo Van XL MedCare',
    variant: '136 KM · Bateria 50 kWh · Zawieszenie Comfort',
    bodyType: 'Kombivan / Van EV',
    drivetrain: 'EV 100%',
    powerHp: 136,
    batteryKwh: 50,
    rangeWltpKm: 343,
    cargoLiters: 3900,
    suggestedNetPln: 138900,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['SENIOR_AGENCY', 'COURIER', 'NURSING'],
    highlights: ['Najniższa rata flotowa w klasie', 'Fotele Advanced Comfort', 'Szybki odbiór 2–4 tyg.'],
    whiteRal9003Included: true,
  },
  {
    id: 'citroen-ejumpy',
    brandId: 'CITROEN',
    brandName: 'Citroën',
    modelName: 'ë-Jumpy Furgon M 75 kWh',
    variant: '136 KM · Bateria 75 kWh · Izoterma 2–8°C',
    bodyType: 'Furgon Chłodnia EV',
    drivetrain: 'EV 100%',
    powerHp: 136,
    batteryKwh: 75,
    rangeWltpKm: 352,
    cargoLiters: 5300,
    suggestedNetPln: 189400,
    maxEvSubsidyPln: 27000,
    recommendedSegments: ['PHARMACY', 'COURIER'],
    highlights: ['Ekonomiczna baza pod hurtownię', '100 kW DC (45 min do 80%)', 'Dostępność od ręki'],
    whiteRal9003Included: true,
  },

  // HYBRID (PHEV & HEV) — długie trasy medyczne & pojazdy uprzywilejowane nieoznakowane
  {
    id: 'mb-glc-phev',
    brandId: 'MERCEDES',
    brandName: 'Mercedes-Benz',
    modelName: 'GLC 300 e 4MATIC PHEV MedExec',
    variant: '313 KM · Bateria 31,2 kWh · 128 km EV + benzyna',
    bodyType: 'PHEV / Hybryda',
    drivetrain: 'PHEV',
    powerHp: 313,
    batteryKwh: 31,
    rangeWltpKm: 128,
    cargoLiters: 470,
    suggestedNetPln: 264000,
    maxEvSubsidyPln: 8000,
    recommendedSegments: ['CLINIC', 'PRIORITY_TEAM'],
    highlights: ['Idealny jako nieoznakowany uprzywilejowany*', '128 km bezemisyjnie w mieście', 'Napęd 4MATIC'],
    whiteRal9003Included: true,
  },
  {
    id: 'volvo-xc60-phev',
    brandId: 'VOLVO',
    brandName: 'Volvo',
    modelName: 'XC60 T6 Recharge AWD PHEV',
    variant: '350 KM · Bateria 18,8 kWh · 81 km EV · AWD',
    bodyType: 'PHEV / Hybryda',
    drivetrain: 'PHEV',
    powerHp: 350,
    batteryKwh: 19,
    rangeWltpKm: 81,
    cargoLiters: 468,
    suggestedNetPln: 249900,
    maxEvSubsidyPln: 7500,
    recommendedSegments: ['CLINIC', 'PRIORITY_TEAM', 'NURSING'],
    highlights: ['Trasy zimowe / NO i tereny górskie', 'Dyskretny pakiet lekarski AWD', 'Bezpieczeństwo Volvo'],
    whiteRal9003Included: true,
  },
  {
    id: 'peugeot-3008-hev',
    brandId: 'PEUGEOT',
    brandName: 'Peugeot',
    modelName: '3008 Hybrid 136 e-DCS6 MedCare',
    variant: '136 KM · Miękka hybryda HEV 48V · niskie spalanie',
    bodyType: 'HEV / Hybryda',
    drivetrain: 'HEV',
    powerHp: 136,
    batteryKwh: 1,
    rangeWltpKm: 920,
    cargoLiters: 520,
    suggestedNetPln: 132500,
    maxEvSubsidyPln: 0,
    recommendedSegments: ['NURSING', 'SENIOR_AGENCY'],
    highlights: ['Do 50% jazdy miejskiej bezemisyjnie', 'Niski koszt wejścia poza strefą BEV', 'Szybki odbiór 2–4 tyg.'],
    whiteRal9003Included: true,
  },
];

export const SPECIAL_UPFIT_OPTIONS: SpecialUpfitOption[] = [
  {
    id: 'ral9003',
    code: 'UPF-RAL',
    name: 'Kolor biały medyczny (RAL 9003)',
    category: 'Oznakowanie',
    description: 'Jednolity, higieniczny standard nadwozia MMT dla segmentu medycznego i aptecznego.',
    netPricePln: 0,
    isDefault: true,
  },
  {
    id: 'windshield',
    code: 'UPF-SGN',
    name: 'Oznaczenie medyczne na szybie PRZÓD i TYŁ (3M + QR)',
    category: 'Oznakowanie',
    description:
      'Zestaw na przednią i tylną szybę z informacją o uprzywilejowaniu medycznym, przewozie leków receptowych i numerze licencji MMT (folia mikropryzmatyczna 3M).',
    netPricePln: 2150,
    isDefault: true,
  },
  {
    id: 'front-rear-glass-badge',
    code: 'UPF-FRT',
    name: 'Tabliczki informacyjne szyba PRZÓD + TYŁ (wersja dyskretna)',
    category: 'Oznakowanie',
    description:
      'Zdejmowane/magnetyczne tabliczki za przednią i tylną szybę: „MEDYCYNA · OPIEKA · TRANSPORT LEKÓW RECEPTOWYCH” dla aut nieoznakowanych.',
    netPricePln: 980,
  },
  {
    id: 'coldbox',
    code: 'UPF-GDP',
    name: 'Kodowane, klimatyzowane schowki 2–8°C (EU-GDP)',
    category: 'Chłodnia i bezpieczeństwo',
    description: 'Zabudowa termiczna z zamkiem PIN/RFID oraz certyfikowanym dataloggerem temperatury.',
    netPricePln: 14900,
    isDefault: true,
  },
  {
    id: 'safe-s1',
    code: 'UPF-S1',
    name: 'Sejf farmaceutyczny klasy S1 (susz THC / odurzające)',
    category: 'Chłodnia i bezpieczeństwo',
    description: 'Kotwiony do podłogi sejf z zamkiem elektronicznym i logiem otwarć dla leków kontrolowanych.',
    netPricePln: 3900,
  },
  {
    id: 'backup-pwr',
    code: 'UPF-PWR',
    name: 'Przetwornica 230V + akumulator LiFePO4 (2 kWh)',
    category: 'Telemedycyna i zasilanie',
    description: 'Niezależne podtrzymanie chłodni 2–8°C przez 14 godz. na postoju bez obciążania baterii EV.',
    netPricePln: 6800,
  },
  {
    id: 'telemed-dock',
    code: 'UPF-TMD',
    name: 'Stacja telemedyczna 5G (tablet + router + stetoskop)',
    category: 'Telemedycyna i zasilanie',
    description: 'Uchwyt ładujący, szyfrowany router 5G oraz walizka diagnostyczna do wizyt domowych.',
    netPricePln: 4200,
  },
  {
    id: 'hygiene-kit',
    code: 'UPF-HYG',
    name: 'Pakiet higieniczno-zabiegowy (podłoga zmywalna)',
    category: 'Telemedycyna i zasilanie',
    description: 'Antypoślizgowa wykładzina medyczna, uchwyt na dezynfekcję i pojemnik na odpady.',
    netPricePln: 5400,
  },
  {
    id: 'gps-temp',
    code: 'UPF-GPS',
    name: 'Telemetria GPS + alert temp. SMS/API dla apteki',
    category: 'Chłodnia i bezpieczeństwo',
    description: 'Podgląd pozycji kuriera na żywo na mapie MMT oraz automatyczny raport PDF łańcucha zimna.',
    netPricePln: 1950,
  },
  {
    id: 'priority-signals',
    code: 'UPF-LED',
    name: 'Sygnalizacja świetlna LED i dźwiękowa (belka dachowa)',
    category: 'Uprzywilejowanie',
    description: 'Belka dachowa i stroboskopy — wyłącznie z ważnym zezwoleniem administracyjnym!',
    netPricePln: 11500,
    requiresAdminPermit: true,
  },
  {
    id: 'unmarked-priority-kit',
    code: 'UPF-UNM',
    name: 'Pakiet uprzywilejowany NIEOZNAKOWANY (ukryte LED przód/tył)',
    category: 'Uprzywilejowanie',
    description:
      'Dyskretne lampy LED za szybą przednią i tylną, w osłonie chłodnicy + ukryty modulator dźwięku dla lekarzy/pielęgniarzy (WYŁĄCZNIE z decyzją organu!).',
    netPricePln: 13800,
    requiresAdminPermit: true,
  },
];

export const DEMO_LEASING_PRESETS: DemoLeasingPreset[] = [
  {
    id: 'demo-pharmacy',
    label: 'Apteka · Mercedes eVito',
    sublabel: '2× chłodnia 2–8°C + sejf S1',
    segmentId: 'PHARMACY',
    modelId: 'mb-evito',
    fleetCount: 2,
    termMonths: 48,
    downPaymentPct: 10,
    buyoutPct: 15,
    upfitIds: ['ral9003', 'windshield', 'coldbox', 'safe-s1', 'backup-pwr', 'gps-temp'],
    applySubsidy: true,
    includeInsurance: true,
    includeService: true,
  },
  {
    id: 'demo-clinic',
    label: 'Klinika · Audi Q4 e-tron',
    sublabel: '1× lekarz wyjazdowy · 534 km',
    segmentId: 'CLINIC',
    modelId: 'audi-q4',
    fleetCount: 1,
    termMonths: 36,
    downPaymentPct: 15,
    buyoutPct: 20,
    upfitIds: ['ral9003', 'windshield', 'coldbox', 'telemed-dock', 'gps-temp'],
    applySubsidy: true,
    includeInsurance: true,
    includeService: false,
  },
  {
    id: 'demo-agency',
    label: 'Agencja · 5× Citroën',
    sublabel: 'ë-Berlingo · rabat flotowy −5%',
    segmentId: 'SENIOR_AGENCY',
    modelId: 'citroen-eberlingo',
    fleetCount: 5,
    termMonths: 48,
    downPaymentPct: 5,
    buyoutPct: 15,
    upfitIds: ['ral9003', 'windshield', 'telemed-dock', 'hygiene-kit'],
    applySubsidy: true,
    includeInsurance: true,
    includeService: true,
  },
  {
    id: 'demo-priority',
    label: 'Zespół · Volvo EX40 AWD',
    sublabel: '4×4 + zestaw telemedyczny',
    segmentId: 'NURSING',
    modelId: 'volvo-ex40',
    fleetCount: 1,
    termMonths: 48,
    downPaymentPct: 10,
    buyoutPct: 18,
    upfitIds: ['ral9003', 'windshield', 'coldbox', 'telemed-dock', 'hygiene-kit', 'gps-temp'],
    applySubsidy: true,
    includeInsurance: false,
    includeService: true,
  },
  {
    id: 'demo-unmarked',
    label: 'Nieoznakowany · MB GLC PHEV',
    sublabel: 'Ukryte LED + szyba PRZÓD/TYŁ*',
    segmentId: 'PRIORITY_TEAM',
    modelId: 'mb-glc-phev',
    fleetCount: 1,
    termMonths: 48,
    downPaymentPct: 15,
    buyoutPct: 20,
    upfitIds: ['front-rear-glass-badge', 'coldbox', 'telemed-dock', 'unmarked-priority-kit', 'gps-temp'],
    applySubsidy: true,
    includeInsurance: true,
    includeService: true,
  },
];

/** Auto-updated national/regional EV, PHEV & HEV reimbursement & subsidy profiles */
export interface CountryIncentiveProfile {
  countryCode: string;
  countryLabel: string;
  programName: string;
  agency: string;
  bevMaxSubsidyPln: number;
  bevCommercialVanBonusPln: number;
  phevMaxSubsidyPln: number;
  hevMaxSubsidyPln: number;
  upfitRetrofitGrantPln: number;
  taxDepreciationNote: string;
  officialUrl: string;
  effectiveWindow: string;
}

export const COUNTRY_EV_INCENTIVES: Record<string, CountryIncentiveProfile> = {
  PL: {
    countryCode: 'PL',
    countryLabel: 'Polska',
    programName: 'NaszEauto / NFOŚiGW · Programy zeroemisyjne dla firm i JDG medycznych',
    agency: 'NFOŚiGW / MKiŚ',
    bevMaxSubsidyPln: 30000,
    bevCommercialVanBonusPln: 40000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 4500,
    taxDepreciationNote: 'Limit amortyzacji CIT/PIT: 225 000 PLN dla BEV (0 g CO₂) vs 150 000 / 100 000 PLN (PHEV/spalinowe).',
    officialUrl: 'https://www.gov.pl/web/nfosigw',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  NO: {
    countryCode: 'NO',
    countryLabel: 'Norwegia',
    programName: 'Enova Nullutslipp + zwolnienie MVA do 500 000 NOK (BEV)',
    agency: 'Enova / Skatteetaten',
    bevMaxSubsidyPln: 36500,
    bevCommercialVanBonusPln: 48000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 6200,
    taxDepreciationNote: '0% MVA do progu 500 tys. NOK na BEV + preferencyjne stawki opłat drogowych (bompenger) i promów dla aut medycznych EV.',
    officialUrl: 'https://www.enova.no/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  DE: {
    countryCode: 'DE',
    countryLabel: 'Niemcy',
    programName: 'Kfz-Steuerbefreiung + Sonderabschreibung E-Flotten & Landesprogramme',
    agency: 'BAFA / BMWK / Landy',
    bevMaxSubsidyPln: 21500,
    bevCommercialVanBonusPln: 34000,
    phevMaxSubsidyPln: 4500,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 5000,
    taxDepreciationNote: '0,25% stawki podatkowej dla służbowych BEV (0,5% dla PHEV ≥ 80 km EV) + zwolnienie z podatku Kfz do 2030 r.',
    officialUrl: 'https://www.bafa.de/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  CZ: {
    countryCode: 'CZ',
    countryLabel: 'Czechy',
    programName: 'NRB Záruka Elektromobilita (wsparcie MŚP i praktyk medycznych)',
    agency: 'Národní rozvojová banka (NRB)',
    bevMaxSubsidyPln: 34000,
    bevCommercialVanBonusPln: 46000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 4200,
    taxDepreciationNote: 'Bezpłatne winiety autostradowe dla BEV (EL) + ulga na ładowarki AC/DC w ramach naborów NRB.',
    officialUrl: 'https://www.nrb.cz/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  NL: {
    countryCode: 'NL',
    countryLabel: 'Holandia',
    programName: 'MIA / VAMIL · Strefy ZE (Zero-Emissie) dla transportu leków i opieki',
    agency: 'RVO.nl',
    bevMaxSubsidyPln: 26000,
    bevCommercialVanBonusPln: 38000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 5500,
    taxDepreciationNote: 'Ulgi podatkowe MIA/VAMIL dla bezemisyjnych zabudów chłodniczych 2–8°C i ładowarek flotowych.',
    officialUrl: 'https://www.rvo.nl/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  FR: {
    countryCode: 'FR',
    countryLabel: 'Francja',
    programName: 'Prime véhicules utilitaires zéro émission / CEE Flottes',
    agency: 'Économie.gouv.fr / ADEME',
    bevMaxSubsidyPln: 22000,
    bevCommercialVanBonusPln: 32000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 4800,
    taxDepreciationNote: 'Zwolnienie z podatku TVS oraz amortyzacja baterii HV bez limitu dla pojazdów BEV (strefy ZFE-m).',
    officialUrl: 'https://www.economie.gouv.fr/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  ES: {
    countryCode: 'ES',
    countryLabel: 'Hiszpania',
    programName: 'Plan MOVES / MOVES Flotas (BEV & PHEV)',
    agency: 'IDAE',
    bevMaxSubsidyPln: 28000,
    bevCommercialVanBonusPln: 38500,
    phevMaxSubsidyPln: 11000,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 4000,
    taxDepreciationNote: 'Dodatkowa ulga 15% IRPF/IS oraz preferencyjny wjazd Etykieta CERO do stref ZBE dla BEV i PHEV.',
    officialUrl: 'https://www.idae.es/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  UK: {
    countryCode: 'UK',
    countryLabel: 'Wielka Brytania',
    programName: 'OZEV Plug-in Van Grant (PiVG) + 100% First-Year Capital Allowance',
    agency: 'GOV.UK / OZEV',
    bevMaxSubsidyPln: 25000,
    bevCommercialVanBonusPln: 30000,
    phevMaxSubsidyPln: 0,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 3800,
    taxDepreciationNote: 'Zwolnienie z ULEZ/CAZ dla BEV oraz 100% odpisu w pierwszym roku dla nowych aut zeroemisyjnych.',
    officialUrl: 'https://www.gov.uk/plug-in-vehicle-grants',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  US: {
    countryCode: 'US',
    countryLabel: 'USA',
    programName: 'IRS § 45W Commercial Clean Vehicle Credit (+ zachęty stanowe)',
    agency: 'IRS / U.S. DOE',
    bevMaxSubsidyPln: 29700,
    bevCommercialVanBonusPln: 42000,
    phevMaxSubsidyPln: 14800,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 5200,
    taxDepreciationNote: 'Ulga federalna do $7,500 (≤ 14,000 lbs GVWR) dla komercyjnych flot medycznych BEV/PHEV w leasingu.',
    officialUrl: 'https://www.irs.gov/credits-deductions/commercial-clean-vehicle-credit',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
  CA: {
    countryCode: 'CA',
    countryLabel: 'Kanada',
    programName: 'iZEV / iMHZEV + programy prowincjonalne (QC / BC)',
    agency: 'Transport Canada',
    bevMaxSubsidyPln: 18500,
    bevCommercialVanBonusPln: 29000,
    phevMaxSubsidyPln: 8500,
    hevMaxSubsidyPln: 0,
    upfitRetrofitGrantPln: 4000,
    taxDepreciationNote: 'Przyspieszona amortyzacja podatkowa CCA Class 54/55 dla zeroemisyjnych pojazdów flotowych.',
    officialUrl: 'https://tc.canada.ca/',
    effectiveWindow: '2025–2026 (auto-sync)',
  },
};

export function getCountryIncentiveProfile(
  countryCode: string,
  countryLabel: string
): CountryIncentiveProfile {
  return (
    COUNTRY_EV_INCENTIVES[countryCode] ?? {
      countryCode,
      countryLabel,
      programName: `Programy regionalne BEV / PHEV i ulgi amortyzacyjne (${countryLabel})`,
      agency: 'Właściwe ministerstwo / agencja krajowa',
      bevMaxSubsidyPln: 18000,
      bevCommercialVanBonusPln: 25000,
      phevMaxSubsidyPln: 4000,
      hevMaxSubsidyPln: 0,
      upfitRetrofitGrantPln: 3000,
      taxDepreciationNote:
        'Skorzystaj z przycisku „Aktualizuj dotacje na żywo (AI)”, aby pobrać najnowszy biuletyn refundacji dla tego kraju.',
      officialUrl: 'https://www.iea.org/data-and-statistics/data-tools/global-ev-policy-explorer',
      effectiveWindow: '2025–2026 (tryb globalny)',
    }
  );
}

/** Resolve applicable subsidy in PLN for a specific vehicle model and active country */
export function resolveDynamicSubsidyPln(
  model: LeasingVehicleModel,
  profile: CountryIncentiveProfile
): number {
  if (model.drivetrain === 'HEV') return profile.hevMaxSubsidyPln;
  if (model.drivetrain === 'PHEV') return profile.phevMaxSubsidyPln;
  const isCommercialVan =
    model.bodyType === 'Furgon Chłodnia EV' || model.bodyType === 'Kombivan / Van EV';
  return isCommercialVan ? profile.bevCommercialVanBonusPln : profile.bevMaxSubsidyPln;
}

/** Fixed MMT technology/referral commission % — PROTECTED from OEM/lessor/grant discounts */
export const MMT_FIXED_COMMISSION_PCT = 2.5;

export interface LeaseQuoteInput {
  vehicleNetPln: number;
  upfitNetPln: number;
  fleetCount: number;
  termMonths: number;
  downPaymentPct: number;
  buyoutPct: number;
  annualInterestPct: number;
  subsidyPerCarPln: number;
  includeInsurance: boolean;
  includeService: boolean;
  /** Automatic OEM manufacturer rebate % for MMT-adapted vehicles */
  oemDiscountPct?: number;
  /** Automatic lessor partner rebate % for MMT-adapted vehicles */
  lessorDiscountPct?: number;
  /** Extra dealer/price adjustment simulation % (to verify MMT commission stays unchanged!) */
  extraPromoDiscountPct?: number;
  /** Optional retrofit / upfit reimbursement in PLN */
  upfitGrantPln?: number;
}

export interface LeaseQuoteResult {
  fleetDiscountPct: number;
  oemDiscountPct: number;
  lessorDiscountPct: number;
  extraPromoDiscountPct: number;
  unitTotalNetPln: number;
  oemRebatePln: number;
  lessorRebatePln: number;
  fleetDiscountPln: number;
  extraPromoRebatePln: number;
  totalAutoRebatesPln: number;
  discountedUnitNetPln: number;
  downPaymentPln: number;
  subsidyAppliedPln: number;
  upfitGrantAppliedPln: number;
  financedPrincipalPln: number;
  buyoutPln: number;
  baseMonthlyNetPln: number;
  insuranceMonthlyNetPln: number;
  serviceMonthlyNetPln: number;
  totalMonthlyNetPln: number;
  totalMonthlyGrossPln: number;
  fleetMonthlyNetPln: number;
  fleetMonthlyGrossPln: number;
  totalLeaseOutflowNetPln: number;
  totalCostRatioPct: number;
  /** Protected MMT commission computed strictly on base catalog price BEFORE rebates/grants */
  mmtCommissionRatePct: number;
  mmtProtectedCommissionUnitPln: number;
  mmtProtectedCommissionFleetPln: number;
}

export function getFleetDiscountPct(fleetCount: number): number {
  if (fleetCount >= 10) return 8;
  if (fleetCount >= 5) return 5;
  if (fleetCount >= 3) return 3;
  return 0;
}

export function calculateLeaseQuote(input: LeaseQuoteInput): LeaseQuoteResult {
  const fleetDiscountPct = getFleetDiscountPct(input.fleetCount);
  const oemDiscountPct = Math.max(0, Math.min(25, input.oemDiscountPct ?? 0));
  const lessorDiscountPct = Math.max(0, Math.min(15, input.lessorDiscountPct ?? 0));
  const extraPromoDiscountPct = Math.max(0, Math.min(20, input.extraPromoDiscountPct ?? 0));

  // Base catalog value BEFORE any rebates or government reimbursements
  const unitTotalNetPln = Math.max(0, input.vehicleNetPln + input.upfitNetPln);

  // MMT protected fixed commission: ALWAYS calculated on base catalog value — 0% impact from OEM/lessor/grant reductions!
  const mmtCommissionRatePct = MMT_FIXED_COMMISSION_PCT;
  const mmtProtectedCommissionUnitPln = Math.round(
    unitTotalNetPln * (mmtCommissionRatePct / 100)
  );
  const mmtProtectedCommissionFleetPln =
    mmtProtectedCommissionUnitPln * Math.max(1, input.fleetCount);

  // Automatic additive rebates capped safely at 35%
  const oemRebatePln = Math.round(input.vehicleNetPln * (oemDiscountPct / 100));
  const lessorRebatePln = Math.round(unitTotalNetPln * (lessorDiscountPct / 100));
  const fleetDiscountPln = Math.round(unitTotalNetPln * (fleetDiscountPct / 100));
  const extraPromoRebatePln = Math.round(input.vehicleNetPln * (extraPromoDiscountPct / 100));

  const maxAllowedRebate = Math.round(unitTotalNetPln * 0.35);
  const totalAutoRebatesPln = Math.min(
    maxAllowedRebate,
    oemRebatePln + lessorRebatePln + fleetDiscountPln + extraPromoRebatePln
  );

  const discountedUnitNetPln = Math.max(0, unitTotalNetPln - totalAutoRebatesPln);

  const downPaymentPln = Math.round(discountedUnitNetPln * (input.downPaymentPct / 100));
  const subsidyAppliedPln = Math.min(
    Math.max(0, input.subsidyPerCarPln),
    Math.round(discountedUnitNetPln * 0.3)
  );
  const upfitGrantAppliedPln =
    input.upfitNetPln > 0
      ? Math.min(Math.max(0, input.upfitGrantPln ?? 0), Math.round(input.upfitNetPln * 0.4))
      : 0;

  const buyoutPln = Math.round(discountedUnitNetPln * (input.buyoutPct / 100));

  const financedPrincipalPln = Math.max(
    0,
    discountedUnitNetPln - downPaymentPln - subsidyAppliedPln - upfitGrantAppliedPln
  );

  const n = Math.max(12, input.termMonths);
  const r = Math.max(0, input.annualInterestPct) / 100 / 12;

  let baseMonthlyNetPln: number;
  if (r === 0) {
    baseMonthlyNetPln = Math.max(0, (financedPrincipalPln - buyoutPln) / n);
  } else {
    const pvBuyout = buyoutPln / Math.pow(1 + r, n);
    const netAmortized = Math.max(0, financedPrincipalPln - pvBuyout);
    baseMonthlyNetPln = (netAmortized * r) / (1 - Math.pow(1 + r, -n));
  }

  const roundedBaseMonthly = Math.round(baseMonthlyNetPln);
  // Indicative monthly OC/AC/NNW + GAP (~2.8% / yr of net vehicle value after rebates)
  const insuranceMonthlyNetPln = input.includeInsurance
    ? Math.round((discountedUnitNetPln * 0.028) / 12)
    : 0;
  // Indicative monthly EV/hybrid service + tires package
  const serviceMonthlyNetPln = input.includeService ? 245 : 0;

  const totalMonthlyNetPln = roundedBaseMonthly + insuranceMonthlyNetPln + serviceMonthlyNetPln;
  const totalMonthlyGrossPln = Math.round(totalMonthlyNetPln * 1.23);

  const fleetMonthlyNetPln = totalMonthlyNetPln * Math.max(1, input.fleetCount);
  const fleetMonthlyGrossPln = totalMonthlyGrossPln * Math.max(1, input.fleetCount);

  const totalLeaseOutflowNetPln = downPaymentPln + roundedBaseMonthly * n + buyoutPln;
  const effectiveBase = Math.max(
    1,
    discountedUnitNetPln - subsidyAppliedPln - upfitGrantAppliedPln
  );
  const totalCostRatioPct = Math.round((totalLeaseOutflowNetPln / effectiveBase) * 1000) / 10;

  return {
    fleetDiscountPct,
    oemDiscountPct,
    lessorDiscountPct,
    extraPromoDiscountPct,
    unitTotalNetPln,
    oemRebatePln,
    lessorRebatePln,
    fleetDiscountPln,
    extraPromoRebatePln,
    totalAutoRebatesPln,
    discountedUnitNetPln,
    downPaymentPln,
    subsidyAppliedPln,
    upfitGrantAppliedPln,
    financedPrincipalPln,
    buyoutPln,
    baseMonthlyNetPln: roundedBaseMonthly,
    insuranceMonthlyNetPln,
    serviceMonthlyNetPln,
    totalMonthlyNetPln,
    totalMonthlyGrossPln,
    fleetMonthlyNetPln,
    fleetMonthlyGrossPln,
    totalLeaseOutflowNetPln,
    totalCostRatioPct,
    mmtCommissionRatePct,
    mmtProtectedCommissionUnitPln,
    mmtProtectedCommissionFleetPln,
  };
}

export function getSegmentBudgetFit(
  vehicleNetPln: number,
  segment: LeasingSegmentSpec
): { label: string; tone: 'optimal' | 'below' | 'premium' } {
  if (vehicleNetPln >= segment.suggestedMinPln && vehicleNetPln <= segment.suggestedMaxPln) {
    return { label: 'W sugerowanej wartości segmentu', tone: 'optimal' };
  }
  if (vehicleNetPln < segment.suggestedMinPln) {
    return { label: 'Budżet ekonomiczny (poniżej widełek)', tone: 'below' };
  }
  return { label: 'Klasa Premium (powyżej widełek)', tone: 'premium' };
}

/** Platforms operated by MMT / Holding MTC (MicroTechCorp) for Own-Vehicle (BYOV) onboarding */
export interface MtcPlatformSpec {
  id: string;
  name: string;
  operator: string;
  description: string;
  avgRatePerJobPln: number;
  fixedPlatformFeePct: number;
  requiresZeroEmission: boolean;
  requiresColdbox: boolean;
}

export const MTC_OPERATED_PLATFORMS: MtcPlatformSpec[] = [
  {
    id: 'mmt-rx-express',
    name: 'MMT Medical & e-Recepty Express',
    operator: 'MMT (Miro Med Therapeticus)',
    description: 'Licencjonowany odbiór i dowóz e-recept, leków RpW oraz suszu medycznego z aptek (token QR).',
    avgRatePerJobPln: 58,
    fixedPlatformFeePct: 12,
    requiresZeroEmission: true,
    requiresColdbox: true,
  },
  {
    id: 'mtc-seniorcare',
    name: 'MTC SeniorCare & Wizyty Domowe',
    operator: 'Holding MTC / MicroTechCorp',
    description: 'Dojazdy pielęgniarek, opiekunów medycznych, zabiegi domowe i transport seniorów (rabaty wiekowe).',
    avgRatePerJobPln: 95,
    fixedPlatformFeePct: 10,
    requiresZeroEmission: false,
    requiresColdbox: false,
  },
  {
    id: 'mtc-pharmalink',
    name: 'MTC PharmaLink GDP (B2B)',
    operator: 'Holding MTC / MicroTechCorp',
    description: 'Zaopatrzenie aptek, klinik, cannabis clubów i smartshopów w łańcuchu 2–8°C z rejestrem temp.',
    avgRatePerJobPln: 145,
    fixedPlatformFeePct: 9,
    requiresZeroEmission: true,
    requiresColdbox: true,
  },
  {
    id: 'mtc-telemed-home',
    name: 'MTC TeleMed Assist 5G',
    operator: 'Holding MTC / MicroTechCorp',
    description: 'Asystowane wizyty telemedyczne Live Video w domu pacjenta ze sprzętem diagnostycznym CE/MDR.',
    avgRatePerJobPln: 120,
    fixedPlatformFeePct: 11,
    requiresZeroEmission: false,
    requiresColdbox: false,
  },
];

export type OwnVehicleDrivetrain = 'BEV' | 'PHEV' | 'HEV' | 'HYDROGEN' | 'ICE';

export interface OwnVehicleCalcInput {
  vehicleCount: number;
  drivetrain: OwnVehicleDrivetrain;
  jobsPerDayPerCar: number;
  workDaysPerMonth: number;
  avgRatePerJobPln: number;
  dailyKmPerCar: number;
  /** Energy/fuel cost in PLN per 100 km */
  energyCostPer100KmPln: number;
  monthlyFixedOpsPerCarPln: number;
  /** One-time retrofit cost to meet MMT standard (glass badges, 2–8°C box, GPS) */
  retrofitCostPerCarPln: number;
  retrofitGrantPerCarPln: number;
  retrofitAmortMonths: number;
  /** Fixed protected MMT/MTC platform fee % (unaffected by external fuel/charging/grant discounts) */
  platformFeePct: number;
  /** Optional external energy/charging/partner rebate % (does NOT reduce platform fee!) */
  energyRebatePct: number;
}

export interface OwnVehicleCalcResult {
  monthlyJobsPerCar: number;
  monthlyKmPerCar: number;
  grossMonthlyRevenueUnitPln: number;
  grossMonthlyRevenueFleetPln: number;
  /** Protected fixed MMT/MTC platform commission (zero impact from rebates/grants) */
  protectedPlatformFeeUnitPln: number;
  protectedPlatformFeeFleetPln: number;
  energyMonthlyUnitPln: number;
  energySavingsFromRebatePln: number;
  retrofitNetCostUnitPln: number;
  retrofitMonthlyAmortUnitPln: number;
  netMonthlyProfitUnitPln: number;
  netMonthlyProfitFleetPln: number;
  netYearlyProfitFleetPln: number;
  retrofitPaybackMonths: number;
  /** Estimated CO2 saved vs equivalent diesel van (165 g/km) in kg/month for whole fleet */
  co2SavedKgPerMonthFleet: number;
  marginPct: number;
}

export function calculateOwnVehicleEconomics(input: OwnVehicleCalcInput): OwnVehicleCalcResult {
  const count = Math.max(1, input.vehicleCount);
  const monthlyJobsPerCar = Math.max(1, input.jobsPerDayPerCar) * Math.max(1, input.workDaysPerMonth);
  const monthlyKmPerCar = Math.max(10, input.dailyKmPerCar) * Math.max(1, input.workDaysPerMonth);

  const grossMonthlyRevenueUnitPln = Math.round(monthlyJobsPerCar * Math.max(1, input.avgRatePerJobPln));
  const grossMonthlyRevenueFleetPln = grossMonthlyRevenueUnitPln * count;

  // Protected fixed MMT / MTC platform commission computed directly on gross service turnover
  const protectedPlatformFeeUnitPln = Math.round(
    grossMonthlyRevenueUnitPln * (Math.max(0, input.platformFeePct) / 100)
  );
  const protectedPlatformFeeFleetPln = protectedPlatformFeeUnitPln * count;

  const rawEnergyUnit = (monthlyKmPerCar / 100) * Math.max(0, input.energyCostPer100KmPln);
  const energySavingsFromRebatePln = Math.round(
    rawEnergyUnit * (Math.max(0, Math.min(40, input.energyRebatePct)) / 100)
  );
  const energyMonthlyUnitPln = Math.max(0, Math.round(rawEnergyUnit - energySavingsFromRebatePln));

  const retrofitNetCostUnitPln = Math.max(
    0,
    Math.round(input.retrofitCostPerCarPln - Math.min(input.retrofitGrantPerCarPln, input.retrofitCostPerCarPln * 0.5))
  );
  const amortMonths = Math.max(6, input.retrofitAmortMonths);
  const retrofitMonthlyAmortUnitPln =
    retrofitNetCostUnitPln > 0 ? Math.round(retrofitNetCostUnitPln / amortMonths) : 0;

  const operatingProfitBeforeAmort =
    grossMonthlyRevenueUnitPln -
    protectedPlatformFeeUnitPln -
    energyMonthlyUnitPln -
    Math.max(0, input.monthlyFixedOpsPerCarPln);

  const netMonthlyProfitUnitPln = operatingProfitBeforeAmort - retrofitMonthlyAmortUnitPln;
  const netMonthlyProfitFleetPln = netMonthlyProfitUnitPln * count;
  const netYearlyProfitFleetPln = netMonthlyProfitFleetPln * 12;

  const retrofitPaybackMonths =
    retrofitNetCostUnitPln === 0
      ? 0
      : operatingProfitBeforeAmort > 0
        ? Math.ceil((retrofitNetCostUnitPln / operatingProfitBeforeAmort) * 10) / 10
        : 99;

  // Tailpipe CO2 savings vs 165 g/km diesel benchmark
  const tailpipeGPerKm: Record<OwnVehicleDrivetrain, number> = {
    BEV: 0,
    HYDROGEN: 0,
    PHEV: 42,
    HEV: 108,
    ICE: 165,
  };
  const savedGPerKm = Math.max(0, 165 - tailpipeGPerKm[input.drivetrain]);
  const co2SavedKgPerMonthFleet = Math.round(((savedGPerKm * monthlyKmPerCar) / 1000) * count);

  const marginPct =
    grossMonthlyRevenueUnitPln > 0
      ? Math.round((netMonthlyProfitUnitPln / grossMonthlyRevenueUnitPln) * 1000) / 10
      : 0;

  return {
    monthlyJobsPerCar,
    monthlyKmPerCar,
    grossMonthlyRevenueUnitPln,
    grossMonthlyRevenueFleetPln,
    protectedPlatformFeeUnitPln,
    protectedPlatformFeeFleetPln,
    energyMonthlyUnitPln,
    energySavingsFromRebatePln,
    retrofitNetCostUnitPln,
    retrofitMonthlyAmortUnitPln,
    netMonthlyProfitUnitPln,
    netMonthlyProfitFleetPln,
    netYearlyProfitFleetPln,
    retrofitPaybackMonths,
    co2SavedKgPerMonthFleet,
    marginPct,
  };
}
