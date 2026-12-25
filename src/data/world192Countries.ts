import type { CurrencyCode, JurisdictionCode, LanguageCode } from '../types/mmt';

export interface WorldCountryEntry {
  code: string;
  name: string;
  region: string;
  suggestedLang: LanguageCode;
  suggestedCurrency: CurrencyCode;
  rateMultiplier: number; // Purchasing power & regulatory cost multiplier vs. PL (1.0)
  legalTier: 'MEDICAL_OPEN' | 'CBD_ONLY' | 'RESTRICTED' | 'ZERO_TOLERANCE';
  /** Maps to one of our 17 deep regulatory profiles if available */
  deepProfileCode?: JurisdictionCode;
}

const REGION_DEFAULTS: Record<string, { lang: LanguageCode; currency: CurrencyCode; mult: number }> = {
  Europa: { lang: 'EN', currency: 'EUR', mult: 1.45 },
  'Ameryka Północna': { lang: 'EN', currency: 'USD', mult: 1.9 },
  'Ameryka Południowa': { lang: 'ES', currency: 'USD', mult: 0.72 },
  Azja: { lang: 'EN', currency: 'USD', mult: 0.85 },
  'Bliski Wschód': { lang: 'AR', currency: 'USD', mult: 1.65 },
  Afryka: { lang: 'FR', currency: 'USD', mult: 0.55 },
  Oceania: { lang: 'EN', currency: 'USD', mult: 1.85 },
};

const DEEP_PROFILE_OVERRIDES: Record<
  string,
  Partial<Pick<WorldCountryEntry, 'suggestedLang' | 'suggestedCurrency' | 'rateMultiplier' | 'legalTier' | 'deepProfileCode'>>
> = {
  PL: { suggestedLang: 'PL', suggestedCurrency: 'PLN', rateMultiplier: 1.0, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'PL' },
  DE: { suggestedLang: 'DE', suggestedCurrency: 'EUR', rateMultiplier: 1.55, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'DE' },
  NL: { suggestedLang: 'NL', suggestedCurrency: 'EUR', rateMultiplier: 1.65, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'NL' },
  NO: { suggestedLang: 'NO', suggestedCurrency: 'EUR', rateMultiplier: 2.1, legalTier: 'RESTRICTED', deepProfileCode: 'NO' },
  CZ: { suggestedLang: 'CS', suggestedCurrency: 'EUR', rateMultiplier: 1.15, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'CZ' },
  ES: { suggestedLang: 'ES', suggestedCurrency: 'EUR', rateMultiplier: 1.25, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'ES' },
  FR: { suggestedLang: 'FR', suggestedCurrency: 'EUR', rateMultiplier: 1.5, legalTier: 'CBD_ONLY', deepProfileCode: 'FR' },
  PT: { suggestedLang: 'EN', suggestedCurrency: 'EUR', rateMultiplier: 1.15, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'PT' },
  CH: { suggestedLang: 'DE', suggestedCurrency: 'EUR', rateMultiplier: 2.35, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'CH' },
  GB: { suggestedLang: 'EN', suggestedCurrency: 'GBP', rateMultiplier: 1.75, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'UK' },
  US: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 2.25, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'US' },
  CA: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.85, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'CA' },
  AU: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.9, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'AU' },
  BR: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.78, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'BR' },
  CO: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.65, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'CO' },
  UY: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.95, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'UY' },
  AE: { suggestedLang: 'AR', suggestedCurrency: 'USD', rateMultiplier: 2.0, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  UA: { suggestedLang: 'UKR', suggestedCurrency: 'EUR', rateMultiplier: 0.62, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'PL' },
  SA: { suggestedLang: 'AR', suggestedCurrency: 'USD', rateMultiplier: 1.8, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  QA: { suggestedLang: 'AR', suggestedCurrency: 'USD', rateMultiplier: 1.95, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  JP: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.65, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  SG: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.95, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  EG: { suggestedLang: 'AR', suggestedCurrency: 'USD', rateMultiplier: 0.48, legalTier: 'ZERO_TOLERANCE', deepProfileCode: 'AE' },
  TH: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 0.75, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'NL' },
  MT: { suggestedLang: 'EN', suggestedCurrency: 'EUR', rateMultiplier: 1.35, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'DE' },
  LU: { suggestedLang: 'FR', suggestedCurrency: 'EUR', rateMultiplier: 1.95, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'DE' },
  AT: { suggestedLang: 'DE', suggestedCurrency: 'EUR', rateMultiplier: 1.5, legalTier: 'CBD_ONLY', deepProfileCode: 'DE' },
  IT: { suggestedLang: 'EN', suggestedCurrency: 'EUR', rateMultiplier: 1.4, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'DE' },
  BE: { suggestedLang: 'FR', suggestedCurrency: 'EUR', rateMultiplier: 1.55, legalTier: 'CBD_ONLY', deepProfileCode: 'NL' },
  DK: { suggestedLang: 'NO', suggestedCurrency: 'EUR', rateMultiplier: 1.85, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'NO' },
  SE: { suggestedLang: 'NO', suggestedCurrency: 'EUR', rateMultiplier: 1.8, legalTier: 'RESTRICTED', deepProfileCode: 'NO' },
  FI: { suggestedLang: 'EN', suggestedCurrency: 'EUR', rateMultiplier: 1.7, legalTier: 'RESTRICTED', deepProfileCode: 'NO' },
  IE: { suggestedLang: 'EN', suggestedCurrency: 'EUR', rateMultiplier: 1.7, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'UK' },
  SK: { suggestedLang: 'CS', suggestedCurrency: 'EUR', rateMultiplier: 1.05, legalTier: 'CBD_ONLY', deepProfileCode: 'CZ' },
  MX: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.85, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'US' },
  AR: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.65, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'UY' },
  CL: { suggestedLang: 'ES', suggestedCurrency: 'USD', rateMultiplier: 0.88, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'UY' },
  IL: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.75, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'DE' },
  ZA: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 0.68, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'NL' },
  NZ: { suggestedLang: 'EN', suggestedCurrency: 'USD', rateMultiplier: 1.75, legalTier: 'MEDICAL_OPEN', deepProfileCode: 'AU' },
};

// Complete 192 sovereign jurisdictions catalog [ISO2, Polish name, region]
const RAW_192: Array<[string, string, string]> = [
  ['PL', 'Polska', 'Europa'], ['DE', 'Niemcy', 'Europa'], ['NL', 'Holandia', 'Europa'],
  ['NO', 'Norwegia', 'Europa'], ['CZ', 'Czechy', 'Europa'], ['ES', 'Hiszpania', 'Europa'],
  ['FR', 'Francja', 'Europa'], ['PT', 'Portugalia', 'Europa'], ['CH', 'Szwajcaria', 'Europa'],
  ['GB', 'Wielka Brytania', 'Europa'], ['US', 'Stany Zjednoczone', 'Ameryka Północna'],
  ['CA', 'Kanada', 'Ameryka Północna'], ['AU', 'Australia', 'Oceania'],
  ['BR', 'Brazylia', 'Ameryka Południowa'], ['CO', 'Kolumbia', 'Ameryka Południowa'],
  ['UY', 'Urugwaj', 'Ameryka Południowa'], ['AE', 'Zjednoczone Emiraty Arabskie', 'Bliski Wschód'],
  ['AL', 'Albania', 'Europa'], ['AD', 'Andora', 'Europa'], ['AT', 'Austria', 'Europa'],
  ['BY', 'Białoruś', 'Europa'], ['BE', 'Belgia', 'Europa'], ['BA', 'Bośnia i Hercegowina', 'Europa'],
  ['BG', 'Bułgaria', 'Europa'], ['HR', 'Chorwacja', 'Europa'], ['CY', 'Cypr', 'Europa'],
  ['DK', 'Dania', 'Europa'], ['EE', 'Estonia', 'Europa'], ['FI', 'Finlandia', 'Europa'],
  ['GR', 'Grecja', 'Europa'], ['HU', 'Węgry', 'Europa'], ['IS', 'Islandia', 'Europa'],
  ['IE', 'Irlandia', 'Europa'], ['IT', 'Włochy', 'Europa'], ['LV', 'Łotwa', 'Europa'],
  ['LI', 'Liechtenstein', 'Europa'], ['LT', 'Litwa', 'Europa'], ['LU', 'Luksemburg', 'Europa'],
  ['MT', 'Malta', 'Europa'], ['MD', 'Mołdawia', 'Europa'], ['MC', 'Monako', 'Europa'],
  ['ME', 'Czarnogóra', 'Europa'], ['MK', 'Macedonia Północna', 'Europa'], ['RO', 'Rumunia', 'Europa'],
  ['SM', 'San Marino', 'Europa'], ['RS', 'Serbia', 'Europa'], ['SK', 'Słowacja', 'Europa'],
  ['SI', 'Słowenia', 'Europa'], ['SE', 'Szwecja', 'Europa'], ['UA', 'Ukraina', 'Europa'],
  ['VA', 'Watykan', 'Europa'],
  ['AG', 'Antigua i Barbuda', 'Ameryka Północna'], ['BS', 'Bahamy', 'Ameryka Północna'],
  ['BB', 'Barbados', 'Ameryka Północna'], ['BZ', 'Belize', 'Ameryka Północna'],
  ['CR', 'Kostaryka', 'Ameryka Północna'], ['CU', 'Kuba', 'Ameryka Północna'],
  ['DM', 'Dominika', 'Ameryka Północna'], ['DO', 'Dominikana', 'Ameryka Północna'],
  ['SV', 'Salwador', 'Ameryka Północna'], ['GD', 'Grenada', 'Ameryka Północna'],
  ['GT', 'Gwatemala', 'Ameryka Północna'], ['HT', 'Haiti', 'Ameryka Północna'],
  ['HN', 'Honduras', 'Ameryka Północna'], ['JM', 'Jamajka', 'Ameryka Północna'],
  ['MX', 'Meksyk', 'Ameryka Północna'], ['NI', 'Nikaragua', 'Ameryka Północna'],
  ['PA', 'Panama', 'Ameryka Północna'], ['KN', 'Saint Kitts i Nevis', 'Ameryka Północna'],
  ['LC', 'Saint Lucia', 'Ameryka Północna'], ['VC', 'Saint Vincent i Grenadyny', 'Ameryka Północna'],
  ['TT', 'Trynidad i Tobago', 'Ameryka Północna'],
  ['AR', 'Argentyna', 'Ameryka Południowa'], ['BO', 'Boliwia', 'Ameryka Południowa'],
  ['CL', 'Chile', 'Ameryka Południowa'], ['EC', 'Ekwador', 'Ameryka Południowa'],
  ['GY', 'Gujana', 'Ameryka Południowa'], ['PY', 'Paragwaj', 'Ameryka Południowa'],
  ['PE', 'Peru', 'Ameryka Południowa'], ['SR', 'Surinam', 'Ameryka Południowa'],
  ['VE', 'Wenezuela', 'Ameryka Południowa'],
  ['AF', 'Afganistan', 'Azja'], ['AM', 'Armenia', 'Azja'], ['AZ', 'Azerbejdżan', 'Azja'],
  ['BD', 'Bangladesz', 'Azja'], ['BT', 'Bhutan', 'Azja'], ['BN', 'Brunei', 'Azja'],
  ['KH', 'Kambodża', 'Azja'], ['CN', 'Chiny', 'Azja'], ['GE', 'Gruzja', 'Azja'],
  ['IN', 'Indie', 'Azja'], ['ID', 'Indonezja', 'Azja'], ['JP', 'Japonia', 'Azja'],
  ['KZ', 'Kazachstan', 'Azja'], ['KG', 'Kirgistan', 'Azja'], ['LA', 'Laos', 'Azja'],
  ['MY', 'Malezja', 'Azja'], ['MV', 'Malediwy', 'Azja'], ['MN', 'Mongolia', 'Azja'],
  ['MM', 'Mjanma', 'Azja'], ['NP', 'Nepal', 'Azja'], ['KP', 'Korea Północna', 'Azja'],
  ['KR', 'Korea Południowa', 'Azja'], ['PK', 'Pakistan', 'Azja'], ['PH', 'Filipiny', 'Azja'],
  ['SG', 'Singapur', 'Azja'], ['LK', 'Sri Lanka', 'Azja'], ['TJ', 'Tadżykistan', 'Azja'],
  ['TH', 'Tajlandia', 'Azja'], ['TL', 'Timor Wschodni', 'Azja'], ['TM', 'Turkmenistan', 'Azja'],
  ['UZ', 'Uzbekistan', 'Azja'], ['VN', 'Wietnam', 'Azja'],
  ['BH', 'Bahrajn', 'Bliski Wschód'], ['IR', 'Iran', 'Bliski Wschód'], ['IQ', 'Irak', 'Bliski Wschód'],
  ['IL', 'Izrael', 'Bliski Wschód'], ['JO', 'Jordania', 'Bliski Wschód'], ['KW', 'Kuwejt', 'Bliski Wschód'],
  ['LB', 'Liban', 'Bliski Wschód'], ['OM', 'Oman', 'Bliski Wschód'], ['QA', 'Katar', 'Bliski Wschód'],
  ['SA', 'Arabia Saudyjska', 'Bliski Wschód'], ['SY', 'Syria', 'Bliski Wschód'],
  ['TR', 'Turcja', 'Bliski Wschód'], ['YE', 'Jemen', 'Bliski Wschód'],
  ['DZ', 'Algieria', 'Afryka'], ['AO', 'Angola', 'Afryka'], ['BJ', 'Benin', 'Afryka'],
  ['BW', 'Botswana', 'Afryka'], ['BF', 'Burkina Faso', 'Afryka'], ['BI', 'Burundi', 'Afryka'],
  ['CV', 'Republika Zielonego Przylądka', 'Afryka'], ['CM', 'Kamerun', 'Afryka'],
  ['CF', 'Republika Środkowoafrykańska', 'Afryka'], ['TD', 'Czad', 'Afryka'],
  ['KM', 'Komory', 'Afryka'], ['CG', 'Kongo', 'Afryka'], ['CD', 'Demokratyczna Republika Konga', 'Afryka'],
  ['CI', 'Wybrzeże Kości Słoniowej', 'Afryka'], ['DJ', 'Dżibuti', 'Afryka'], ['EG', 'Egipt', 'Afryka'],
  ['GQ', 'Gwinea Równikowa', 'Afryka'], ['ER', 'Erytrea', 'Afryka'], ['SZ', 'Eswatini', 'Afryka'],
  ['ET', 'Etiopia', 'Afryka'], ['GA', 'Gabon', 'Afryka'], ['GM', 'Gambia', 'Afryka'],
  ['GH', 'Ghana', 'Afryka'], ['GN', 'Gwinea', 'Afryka'], ['GW', 'Gwinea Bissau', 'Afryka'],
  ['KE', 'Kenia', 'Afryka'], ['LS', 'Lesotho', 'Afryka'], ['LR', 'Liberia', 'Afryka'],
  ['LY', 'Libia', 'Afryka'], ['MG', 'Madagaskar', 'Afryka'], ['MW', 'Malawi', 'Afryka'],
  ['ML', 'Mali', 'Afryka'], ['MR', 'Mauretania', 'Afryka'], ['MU', 'Mauritius', 'Afryka'],
  ['MA', 'Maroko', 'Afryka'], ['MZ', 'Mozambik', 'Afryka'], ['NA', 'Namibia', 'Afryka'],
  ['NE', 'Niger', 'Afryka'], ['NG', 'Nigeria', 'Afryka'], ['RW', 'Rwanda', 'Afryka'],
  ['ST', 'Wyspy Świętego Tomasza i Książęca', 'Afryka'], ['SN', 'Senegal', 'Afryka'],
  ['SC', 'Seszele', 'Afryka'], ['SL', 'Sierra Leone', 'Afryka'], ['SO', 'Somalia', 'Afryka'],
  ['ZA', 'Republika Południowej Afryki', 'Afryka'], ['SS', 'Sudan Południowy', 'Afryka'],
  ['SD', 'Sudan', 'Afryka'], ['TZ', 'Tanzania', 'Afryka'], ['TG', 'Togo', 'Afryka'],
  ['TN', 'Tunezja', 'Afryka'], ['UG', 'Uganda', 'Afryka'], ['ZM', 'Zambia', 'Afryka'],
  ['ZW', 'Zimbabwe', 'Afryka'],
  ['FJ', 'Fidżi', 'Oceania'], ['KI', 'Kiribati', 'Oceania'], ['MH', 'Wyspy Marshalla', 'Oceania'],
  ['FM', 'Mikronezja', 'Oceania'], ['NR', 'Nauru', 'Oceania'], ['NZ', 'Nowa Zelandia', 'Oceania'],
  ['PW', 'Palau', 'Oceania'], ['PG', 'Papua-Nowa Gwinea', 'Oceania'], ['WS', 'Samoa', 'Oceania'],
  ['SB', 'Wyspy Salomona', 'Oceania'], ['TO', 'Tonga', 'Oceania'], ['TV', 'Tuvalu', 'Oceania'],
  ['VU', 'Vanuatu', 'Oceania'],
];

export const WORLD_192_COUNTRIES: WorldCountryEntry[] = RAW_192.slice(0, 192).map(([code, name, region]) => {
  const def = REGION_DEFAULTS[region] ?? { lang: 'EN', currency: 'USD', mult: 1.0 };
  const ov = DEEP_PROFILE_OVERRIDES[code] ?? {};
  return {
    code,
    name,
    region,
    suggestedLang: ov.suggestedLang ?? def.lang,
    suggestedCurrency: ov.suggestedCurrency ?? def.currency,
    rateMultiplier: ov.rateMultiplier ?? def.mult,
    legalTier: ov.legalTier ?? (region === 'Bliski Wschód' ? 'ZERO_TOLERANCE' : 'CBD_ONLY'),
    deepProfileCode: ov.deepProfileCode,
  };
});

export interface MedicalServiceRate {
  id: string;
  serviceName: string;
  category: 'MEDYCZNA' | 'APTEKARSKA' | 'PIELĘGNIARSKA' | 'DOSTAWA';
  pricePln: number;
  note: string;
}

const BASE_RATES_PL: MedicalServiceRate[] = [
  {
    id: 'srv-tele',
    serviceName: 'Telekonsultacja lekarska (kwalifikacja / kontrola)',
    category: 'MEDYCZNA',
    pricePln: 149,
    note: 'Wizyta zdalna lub informacyjna (bez trwałego zapisu danych medycznych w bazie MMT)',
  },
  {
    id: 'srv-rx-dispense',
    serviceName: 'Realizacja i weryfikacja recepty aptecznej',
    category: 'APTEKARSKA',
    pricePln: 39,
    note: 'Sprawdzenie kodu partii, zgodności kraju oraz wydanie w punkcie partnerskim',
  },
  {
    id: 'srv-pharma-consult',
    serviceName: 'Konsultacja farmaceutyczna (dawkowanie & interakcje)',
    category: 'APTEKARSKA',
    pricePln: 79,
    note: 'Indywidualna porada farmaceuty dotycząca postaci produktu i przechowywania',
  },
  {
    id: 'srv-nurse-visit',
    serviceName: 'Wizyta pielęgniarska / opiekuńcza w domu pacjenta',
    category: 'PIELĘGNIARSKA',
    pricePln: 199,
    note: 'Dojazd zweryfikowanego personelu w promieniu strefy miejskiej',
  },
  {
    id: 'srv-art75',
    serviceName: 'Certyfikacja transgraniczna (Schengen Art. 75 / tłumaczenie)',
    category: 'MEDYCZNA',
    pricePln: 129,
    note: 'Weryfikacja dokumentów przewozu leków pod prawo kraju docelowego',
  },
  {
    id: 'srv-cold-delivery',
    serviceName: 'Dostawa kurierska kontrolowana (EV / chłodnia 2–8°C)',
    category: 'DOSTAWA',
    pricePln: 45,
    note: 'Bezpieczny transport plombowany do pacjenta lub apteki partnerskiej',
  },
];

export function getWorldMedicalServiceRates(countryCode: string): {
  country: WorldCountryEntry;
  rates: MedicalServiceRate[];
} {
  const country =
    WORLD_192_COUNTRIES.find((c) => c.code === countryCode.toUpperCase()) ??
    WORLD_192_COUNTRIES[0];
  const mult = country.rateMultiplier;
  return {
    country,
    rates: BASE_RATES_PL.map((r) => ({
      ...r,
      pricePln: Math.max(15, Math.round((r.pricePln * mult) / 5) * 5),
    })),
  };
}
