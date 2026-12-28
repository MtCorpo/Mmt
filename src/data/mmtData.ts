import { srcAsset } from '../pagesAsset';
const imgMedicalJar = srcAsset('assets/images/medical_cannabis_jar_1796400212418.jpg');
const imgCbdBottle = srcAsset('assets/images/cbd_dropper_bottle_1796400213490.jpg');
const imgGummiesBox = srcAsset('assets/images/botanical_gummies_box_1796400214914.jpg');
const imgHempBalm = srcAsset('assets/images/hemp_recovery_balm_1796400216710.jpg');
const imgWearHoodie = srcAsset('assets/images/cannabis_wear_hoodie_1796400216998.jpg');
const imgColdchainKit = srcAsset('assets/images/coldchain_medical_kit_1796400216570.jpg');
import type {
  ClinicalInteractionResult,
  CountryCannabisProfile,
  JurisdictionCode,
  MarketplaceItem,
  ProductCategory,
  RegionName,
  TeleconsultEntry,
  UserRole,
} from '../types/mmt';

export const REGIONS: Array<'ALL' | RegionName> = [
  'ALL',
  'Europa',
  'Ameryka Północna',
  'Ameryka Południowa',
  'Azja i Pacyfik',
  'Bliski Wschód',
  'Afryka',
];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  THC_FLOWER: 'Susz medyczny THC',
  CBD_OIL: 'Olejek CBD',
  EDIBLE: 'Produkty spożywcze (Edibles)',
  COSMETIC: 'Kosmetyki konopne',
  CANNABIS_WEAR: 'Odzież MMT Wear',
  MEDICAL_SUPPLY: 'Wyposażenie medyczne',
};

export const ROLE_LABELS: Record<UserRole, { label: string; shortLabel: string; scope: string }> = {
  PATIENT: {
    label: 'Pacjent / Senior',
    shortLabel: 'Pacjent',
    scope: 'Konsultacje wideo, e-recepty, wizyty domowe, transport senioralny i podgląd uprawnień.',
  },
  DOCTOR: {
    label: 'Lekarz (Teleporada / Video)',
    shortLabel: 'Lekarz',
    scope: 'Kwalifikacja pacjentów, wystawianie e-recept, analiza interakcji lekowych i dokumentacja.',
  },
  NURSE_CAREGIVER: {
    label: 'Pielęgniarka / Opiekun medyczny',
    shortLabel: 'Pielęgniarka',
    scope: 'Wizyty domowe (kroplówki, szczepienia, pobór krwi), grafiki i rozliczenia z agencją pracy.',
  },
  COURIER: {
    label: 'Kurier licencjonowany',
    shortLabel: 'Kurier',
    scope: 'Elastyczne zlecenia dostaw, obsługa schowków kodowanych i weryfikacja ograniczeń krajowych.',
  },
  PHARMACY_CLUB: {
    label: 'Apteka / Apteka konopna / Klub',
    shortLabel: 'Apteka / Klub',
    scope: 'Realizacja e-recept, część handlowa, zaplecze edukacyjno-badawcze i kontrola limitów.',
  },
  LEASING_PARTNER: {
    label: 'Leasing / Producent pojazdów',
    shortLabel: 'Leasing',
    scope: 'Bezpośrednie umowy klient ↔ leasingodawca dla flot EV/hybrydowych i chłodni kodowanych.',
  },
  ADMIN_COMPLIANCE: {
    label: 'Compliance / Sankcje',
    shortLabel: 'Compliance',
    scope: 'Nadzór jurysdykcyjny, audyt licencji oraz uruchamianie 5-stopniowej procedury sankcyjnej.',
  },
};

export const COUNTRY_CANNABIS_PROFILES: Record<JurisdictionCode, CountryCannabisProfile> = {
  PL: {
    code: 'PL',
    countryName: 'Polska',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Ustawa z dnia 29 lipca 2005 r. o przeciwdziałaniu narkomanii (t.j. Dz.U. z 2023 r. poz. 1939 ze zm., art. 33a oraz art. 37 ust. 10–11 — przewóz zagraniczny)',
      'Rozporządzenie Ministra Zdrowia z dnia 16 marca 2017 r. ws. wzoru dokumentu Schengen Art. 75 (wydawanego przez WIF / GIF)',
      'Ustawa z dnia 6 września 2001 r. — Prawo farmaceutyczne (nadzór GIF / 16 WIF, e-recepta RpW, EU-GDP)',
      'Konwencja Wykonawcza Schengen Art. 75 — zaświadczenie wywozowe na leczenie do 30 dni (m.in. trasa PL → NO, PL → DE, CZ → PL)',
    ],
    telemedicineRules:
      'Telemedycyna w zakresie e-recept i konsultacji wymaga weryfikacji pacjenta i dokumentacji medycznej zgodnie z polskimi standardami teleporad oraz RODO (recepty na preparaty odurzające zgodnie z aktualnym rozporządzeniem MZ).',
    leasingBehavior:
      'Leasing pojazdów EV/hybrydowych i specjalistycznych bezpośrednio klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej; bez sygnalizacji uprzywilejowanej dla zwykłych kurierów.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Susz medyczny na e-receptę RpW w aptekach; wywóz do krajów Schengen (w tym Norwegii) do 30 dni z zaświadczeniem Art. 75 z WIF/GIF. Brak legalnego rynku rekreacyjnego.',
  },
  DE: {
    code: 'DE',
    countryName: 'Niemcy',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Legalna / Kluby / Apteki',
    keyLaws: [
      'Konsumcannabisgesetz (KCanG) — ustawa o konopiach do celów konsumpcyjnych',
      'Medizinal-Cannabisgesetz (MedCanG) — ustawa o medycznej konopi',
      'Sozialgesetzbuch (SGB V) oraz przepisy o ochronie danych (DSGVO / RODO)',
    ],
    telemedicineRules:
      'Telekonsultacje medyczne i recepty na konopie medyczne są uregulowane, z naciskiem na weryfikację tożsamości i zasad wystawiania recept.',
    leasingBehavior:
      'Umowy leasingowe bezpośrednio klient ↔ leasingodawca (floty EV/hybrydowe i transport specjalistyczny); MMT pełni wyłącznie rolę pośrednika/systemu bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['EDIBLE'],
    legalNote:
      'Rozdzielenie reżimu medycznego (MedCanG) i konsumpcyjnego/stowarzyszeń (KCanG) z kontrolą limitów.',
  },
  CZ: {
    code: 'CZ',
    countryName: 'Czechy',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Zákon č. 167/1998 Sb. o návykových látkách (ustawa o substancjach uzależniających)',
      'Vyhláška o předepisování léčivých přípravků (elektronické recepty)',
    ],
    telemedicineRules:
      'E-recepty na konopie medyczne przez uprawnionych lekarzy/specjalistów z rejestracją w systemie eRecept.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; pojazdy ekologiczne/specjalistyczne weryfikowane przez rejestry; MMT bez odpowiedzialności finansowej za leasing.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Medyczna konopia dostępna na e-receptę; rekreacja w reżimie wykroczeniowym/limitów.',
  },
  NL: {
    code: 'NL',
    countryName: 'Holandia',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Legalna / Kluby / Apteki',
    keyLaws: [
      'Opiumwet (Ustawa opiumowa) oraz regulacje dot. aptecznej konopi medycznej',
      'Gedogenbeleid (polityka tolerancji dla coffeeshopów) oraz pilotaż zamkniętego łańcucha dostaw',
    ],
    telemedicineRules:
      'Telemedycyna i konsultacje lekarskie podlegają holenderskim przepisom o świadczeniach zdrowotnych i dokumentacji medycznej.',
    leasingBehavior:
      'Bezpośrednie umowy leasingowe na floty EV/transport (np. dla aptek i logistyki); MMT nie przejmuje odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER'],
    legalNote:
      'Wyraźny podział między apteczną konopią medyczną a systemem coffeeshopów i pilotażem podaży.',
  },
  ES: {
    code: 'ES',
    countryName: 'Hiszpania',
    region: 'Europa',
    medicalStatus: 'Ograniczona / Pilotaż',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Real Decreto / ramy regulacyjne dot. formulacji magistralnych medycznej konopi',
      'Código Penal oraz przepisy wspólnot autonomicznych (m.in. dot. klubów i przestrzeni publicznej)',
    ],
    telemedicineRules:
      'Telemedycyna wspiera konsultacje i obserwację pacjenta z zachowaniem przepisów krajowych i regionalnych.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej, z pełnym egzekwowaniem regulaminu floty.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Różnice między regulacją medyczną a lokalnymi zasadami klubów społecznych i przestrzeni publicznych.',
  },
  PT: {
    code: 'PT',
    countryName: 'Portugalia',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Lei n.º 33/2018 (reguły stosowania produktów na bazie rośliny konopi do celów leczniczych)',
      'Decreto-Lei n.º 8/2019 oraz nadzór INFARMED',
    ],
    telemedicineRules:
      'Telekonsultacje medyczne z zachowaniem wymogów recepturowych i nadzoru farmaceutycznego.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT nie ponosi odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Nadzór INFARMED dla rynku medycznego; dekryminalizacja posiadania na własny użytek.',
  },
  IT: {
    code: 'IT',
    countryName: 'Włochy',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Ograniczona / Pilotaż',
    keyLaws: [
      'D.P.R. 309/1990 (Testo Unico sugli stupefacenti) oraz przepisy o preparatach magistralnych',
      'Regulacje dot. pochodnych konopi o niskim THC oraz zmian legislacyjnych',
    ],
    telemedicineRules:
      'Telemedycyna zgodnie z włoskimi wytycznymi dla telezdrowia i receptariuszem.',
    leasingBehavior:
      'Bezpośrednie umowy klient ↔ leasingodawca; brak odpowiedzialności leasingowej po stronie MMT.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Ścisła kontrola substancji kontrolowanych i zmienność przepisów dot. produktów rekreacyjnych/nisko-THC.',
  },
  CH: {
    code: 'CH',
    countryName: 'Szwajcaria',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Ograniczona / Pilotaż',
    keyLaws: [
      'Betäubungsmittelgesetz (BetmG / LStup — ustawa o środkach odurzających)',
      'Arzneimittelgesetz (HMG) oraz pilotażowe badania sprzedaży rekreacyjnej w kantonach',
    ],
    telemedicineRules:
      'Rozwinięta telemedycyna z rygorystyczną weryfikacją uprawnień i recept na preparaty o wyższym THC.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Produkty o niskim THC (do 1%) mają odrębny status; konopia medyczna na receptę, rekreacja w pilotażach.',
  },
  UK: {
    code: 'UK',
    countryName: 'Wielka Brytania',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Misuse of Drugs Act 1971 oraz Misuse of Drugs Regulations 2001 (zmiany z 2018 r. dla CBPM)',
      'Wytyczne NHS / NICE oraz nadzór CQC dla klinik medycznej konopi',
    ],
    telemedicineRules:
      'Konsultacje zdalne w prywatnych klinikach z weryfikacją specjalisty i apteką wysyłkową/stacjonarną.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Konopia medyczna (CBPM) dostępna na receptę specjalistyczną; rekreacja pozostaje nielegalna.',
  },
  US: {
    code: 'US',
    countryName: 'Stany Zjednoczone (USA)',
    region: 'Ameryka Północna',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Legalna / Kluby / Apteki',
    keyLaws: [
      'Controlled Substances Act (prawo federalne) vs. ustawy stanowe (np. Kalifornia, Teksas i inne stany)',
      '2018 Farm Bill (konopie przemysłowe / pochodne) oraz przepisy stanowe o dispensaries i dostawach',
    ],
    telemedicineRules:
      'Silnik jurysdykcyjny MMT przełącza tryby stanowe oraz uwzględnia kolizję prawa stanowego i federalnego (np. wysyłka międzystanowa).',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca z weryfikacją rejestrów i licencji; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: [],
    legalNote:
      'Kluczowy rozdział na prawo stanowe i federalne — automatyczna blokada wysyłki tam, gdzie prawo lokalne zabrania.',
  },
  CA: {
    code: 'CA',
    countryName: 'Kanada',
    region: 'Ameryka Północna',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Legalna / Kluby / Apteki',
    keyLaws: [
      'Cannabis Act (S.C. 2018, c. 16) — federalna ustawa o konopiach',
      'Cannabis Regulations oraz przepisy prowincjonalne i terytorialne (sprzedaż i dystrybucja)',
    ],
    telemedicineRules:
      'Telekonsultacje i rejestracja medyczna zgodne z wymogami federalnymi i prowincjonalnymi.',
    leasingBehavior:
      'Bezpośrednie umowy klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: [],
    legalNote:
      'Legalny rynek medyczny i rekreacyjny na poziomie federalnym z różnicami prowincjonalnymi w dystrybucji.',
  },
  TH: {
    code: 'TH',
    countryName: 'Tajlandia',
    region: 'Azja i Pacyfik',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Ograniczona / Pilotaż',
    keyLaws: [
      'Narcotics Code oraz przepisy Ministerstwa Zdrowia Tajlandii dot. konopi i ekstraktów',
      'Regulacje dot. recept, zawartości THC i zasad sprzedaży/używania',
    ],
    telemedicineRules:
      'Telemedycyna z wymogiem zgodności z aktualnymi wytycznymi medycznymi i receptowymi.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Zaostrzenie zasad po okresie liberalizacji — nacisk na zastosowanie medyczne i kontrolę.',
  },
  IL: {
    code: 'IL',
    countryName: 'Izrael',
    region: 'Bliski Wschód',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Dangerous Drugs Ordinance oraz reformy Ministerstwa Zdrowia (IMCA)',
      'Standardy jakości, licencjonowania i wydawania w aptekach',
    ],
    telemedicineRules:
      'Telemedycyna w ścieżce kwalifikacji i kontynuacji terapii zgodnie z wymogami resortu zdrowia.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Jeden z najbardziej ugruntowanych rynków medycznych z przejściem w kierunku modelu aptecznego.',
  },
  AU: {
    code: 'AU',
    countryName: 'Australia',
    region: 'Azja i Pacyfik',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Therapeutic Goods Act 1989 oraz Poisons Standard (TGA — ścieżki SAS i Authorised Prescriber)',
      'Przepisy stanowe i terytorialne (np. ACT ma odrębne zasady posiadania/uprawy)',
    ],
    telemedicineRules:
      'Szeroko stosowana telemedycyna w dostępie do leków konopnych przez Authorised Prescribers i SAS.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Medyczna konopia na receptę (TGA); rekreacja co do zasady nielegalna z lokalnymi wyjątkami.',
  },
  BR: {
    code: 'BR',
    countryName: 'Brazylia',
    region: 'Ameryka Południowa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Resolução RDC n.º 327/2019 (ANVISA) — zasady rejestracji i sprzedaży produktów konopnych w aptekach',
      'Regulacje dot. importu indywidualnego na receptę lekarską',
    ],
    telemedicineRules:
      'Telemedycyna dopuszczona z wymogiem odpowiedniej recepty i zgodności z wymogami ANVISA.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Dostęp medyczny przez apteki (RDC 327) oraz zezwolenia na import; brak legalnego rynku rekreacyjnego.',
  },
  CO: {
    code: 'CO',
    countryName: 'Kolumbia',
    region: 'Ameryka Południowa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Ley 1787 de 2016 oraz dekret wykonawczy dot. medycznej konopi i licencji',
      'Przepisy dot. przepisywania preparatów medycznych i kontroli nadużyć',
    ],
    telemedicineRules:
      'Telekonsultacje medyczne zgodne z krajowymi standardami telezdrowia i receptariuszem.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Rozbudowane ramy licencyjne dla konopi medycznej; minimalne ilości na użytek osobisty dekryminalizowane.',
  },
  UY: {
    code: 'UY',
    countryName: 'Urugwaj',
    region: 'Ameryka Południowa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Legalna / Kluby / Apteki',
    keyLaws: [
      'Ley N.º 19.172 (regulacja produkcji, dystrybucji i sprzedaży konopi)',
      'Nadzór IRCCA (Instituto de Regulación y Control del Cannabis) oraz Ministerstwa Zdrowia',
    ],
    telemedicineRules:
      'Konsultacje medyczne i rejestracja dostępu zgodnie z wymogami IRCCA i ochrony zdrowia.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Państwowy model regulacji z rejestrem (apteki, kluby, uprawa domowa) nadzorowany przez IRCCA.',
  },
  NO: {
    code: 'NO',
    countryName: 'Norwegia',
    region: 'Europa',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Lov om legemidler m.v. (Legemiddelloven, LOV-1992-12-04-132) — ustawa o produktach leczniczych',
      'Forskrift om narkotika (Narkotikaforskriften, FOR-2013-02-14-199, § 19–20) — wwóz osobisty leków odurzających ze strefy Schengen do 30 dni',
      'Konwencja Wykonawcza Schengen Art. 75 (zaświadczenie WIF/GIF z PL uznawane w Norwegii — czerwony korytarz Tolletaten)',
      'Wytyczne DMP (Direktoratet for medisinske produkter) ws. konopi medycznej (godkjenningsfritak) oraz transportu EU-GDP (EOG)',
      'Vegtrafikkloven § 22 & Førerkortforskriften — rygorystyczny limit THC dla kierowców (0,004 µmol/L bez decyzji lekarskiej)',
    ],
    telemedicineRules:
      'Recepty na konopie medyczne powyżej 1% THC wymagają decyzji specjalisty w szpitalu lub zgody DMP (godkjenningsfritak). Dokumentacja dla podróżnych z PL/UE w języku angielskim lub norweskim.',
    leasingBehavior:
      'Bezpośredni leasing pojazdów EV (wysoki udział floty zeroemisyjnej) agencja / klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Norwegia należy do strefy Schengen i EOG (poza UE): legalny wwóz medycznej konopi z Polski do 30 dni z zaświadczeniem Schengen Art. 75 (WIF/GIF PL) po zgłoszeniu na czerwonym korytarzu Tolletaten. Konopie rekreacyjne są nielegalne.',
  },
  SE: {
    code: 'SE',
    countryName: 'Szwecja',
    region: 'Europa',
    medicalStatus: 'Ograniczona / Pilotaż',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Narkotikastrafflagen (1968:64) — restrykcyjna ustawa o środkach odurzających',
      'Wytyczne Läkemedelsverket (Szwedzka Agencja Produktów Medycznych) ws. licencji indywidualnych',
      'Przepisy celne Tullverket dot. tranzytu i wwozu leków narkotycznych (limit do 5 dni kat. I / Schengen)',
    ],
    telemedicineRules:
      'Dostęp wyłącznie w trybie licencji indywidualnej (licensläkemedel) po wyczerpaniu standardowych terapii. Konsultacje pod ścisłym nadzorem IVO.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności finansowej ani gwarancyjnej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE'],
    legalNote:
      'Bardzo restrykcyjna polityka narkotykowa (również wobec olejków CBD z jakimkolwiek śladem THC). Uwaga przy tranzycie drogą lądową PL → NO przez Szwecję!',
  },
  FR: {
    code: 'FR',
    countryName: 'Francja',
    region: 'Europa',
    medicalStatus: 'Ograniczona / Pilotaż',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Code de la santé publique — ramy przejściowe po pilotażu ANSM dla konopi medycznej',
      'Décret du 30 décembre 2021 (wyroby konopne CBD < 0,3% THC, decyzja Conseil d’État)',
      'Konwencja Schengen Art. 75 (zaświadczenie ANSM / ARS na podróż z lekami odurzającymi)',
    ],
    telemedicineRules:
      'Dostęp medyczny ściśle ograniczony do wybranych wskazań (ból neuropatyczny, padaczka lekooporna, onkologia, SM) pod nadzorem ANSM i lekarzy przeszkolonych.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca (LOA/LLD); MMT nie jest stroną umowy.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Produkty CBD (< 0,3% THC) dozwolone bez oświadczeń zdrowotnych; konopie z THC wyłącznie w ramach programu medycznego ANSM lub z ważnym zaświadczeniem Schengen Art. 75.',
  },
  MX: {
    code: 'MX',
    countryName: 'Meksyk',
    region: 'Ameryka Północna',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Ley General de Salud (nowelizacja medyczna 2017) & Reglamento de Cannabis Medicinal (2021)',
      'Wyroki Sądu Najwyższego (SCJN) ws. pozwoleń indywidualnych COFEPRIS na użytek dorosłych',
    ],
    telemedicineRules:
      'Recepty specjalne z kodem kreskowym (recetario especial con código de barras) pod nadzorem COFEPRIS.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Legalna konopia medyczna pod nadzorem COFEPRIS; użytek prywatny wymaga indywidualnego zezwolenia — brak otwartego rynku komercyjnego i zakaz wwozu przez granicę.',
  },
  JP: {
    code: 'JP',
    countryName: 'Japonia',
    region: 'Azja i Pacyfik',
    medicalStatus: 'Nielegalna / Bardzo restrykcyjna',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Cannabis Control Act (nowelizacja 2023/2024 — penalizacja używania, surowe limity THC dla CBD)',
      'Narcotics and Psychotropics Control Act (nadzór MHLW / Narcotics Control Department)',
    ],
    telemedicineRules:
      'Brak dostępu do suszu THC w telemedycynie. Dopuszczenie wyłącznie zarejestrowanych leków farmaceutycznych po pełnej aprobacie MHLW.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT wyłącznie jako warstwa oprogramowania.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE'],
    legalNote:
      'Skrajnie restrykcyjne prawo celne (zero tolerancji dla THC, rygorystyczne limity śladowe w CBD). Wwóz suszu medycznego z zagranicy jest nielegalny.',
  },
  AE: {
    code: 'AE',
    countryName: 'Zjednoczone Emiraty Arabskie',
    region: 'Bliski Wschód',
    medicalStatus: 'Nielegalna / Bardzo restrykcyjna',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Federal Decree-Law No. 30 of 2021 on Combating Narcotics and Psychotropic Substances',
      'System zezwoleń wwozowych MoHAP (Ministry of Health & Prevention) na leki kontrolowane',
    ],
    telemedicineRules:
      'Telemedycyna w zakresie kannabinoidów THC/CBD niedostępna. Lekarze podróży (DHA/DoH) mogą dobrać legalne terapie zastępcze bez THC.',
    leasingBehavior:
      'Leasing bezpośredni dla licencjonowanych klinik / podmiotów medycznych; MMT bez odpowiedzialności.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE', 'COSMETIC'],
    legalNote:
      'KRAJ ARABSKI — ZERO TOLERANCJI. Bezwzględny zakaz wwozu (także w tranzycie przez Dubaj DXB i Abu Zabi AUH!) suszu THC, olejków CBD, żelków i waporyzatorów. Recepta UE nie chroni przed aresztem.',
  },
  SA: {
    code: 'SA',
    countryName: 'Arabia Saudyjska',
    region: 'Bliski Wschód',
    medicalStatus: 'Nielegalna / Bardzo restrykcyjna',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Law of Combating Narcotics and Psychotropic Substances (Royal Decree M/39)',
      'System SFDA CDS (Controlled Drugs System) dla legalnych leków kontrolowanych w podróży',
    ],
    telemedicineRules:
      'Całkowity zakaz przepisywania i wwozu produktów z konopi. Dozwolona wyłącznie koordynacja bezpiecznej zamiany terapii przed podróżą.',
    leasingBehavior:
      'Leasing bezpośredni wyłącznie dla lokalnie licencjonowanych podmiotów medycznych; MMT bez odpowiedzialności.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE', 'COSMETIC'],
    legalNote:
      'KRAJ ZATOKI PERSKIEJ — ZERO TOLERANCJI. Jakakolwiek forma konopi (medyczna, CBD, rekreacyjna) podlega najsurowszym karom karnym; dotyczy także lotów tranzytowych.',
  },
  QA: {
    code: 'QA',
    countryName: 'Katar',
    region: 'Bliski Wschód',
    medicalStatus: 'Nielegalna / Bardzo restrykcyjna',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Law No. 9 of 1987 on Control and Regulation of Narcotic Drugs and Dangerous Psychotropic Substances',
      'Wytyczne Ministry of Public Health (MoPH) oraz General Authority of Customs (lotnisko Hamad DOH)',
    ],
    telemedicineRules:
      'Brak legalnego dostępu do terapii THC/CBD. Przed tranzytem przez Dohę wymagana weryfikacja wszystkich leków psychotropowych i przeciwbólowych.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE', 'COSMETIC'],
    legalNote:
      'KRAJ ARABSKI — ZERO TOLERANCJI. Bezwzględny zakaz wwozu i tranzytu produktów konopnych (w tym CBD i akcesoriów ze śladami żywicy).',
  },
  MA: {
    code: 'MA',
    countryName: 'Maroko',
    region: 'Afryka',
    medicalStatus: 'Ograniczona / Pilotaż',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Loi n° 13-21 relative aux usages licites du cannabis (uprawa medyczna i przemysłowa)',
      'Nadzór agencji państwowej ANRAC (Agence Nationale de Réglementation des Activités relatives au Cannabis)',
    ],
    telemedicineRules:
      'Rynek regulowany głównie dla licencjonowanej uprawy, przetwórstwa farmaceutycznego i eksportu pod kontrolą ANRAC; użytek rekreacyjny pozostaje nielegalny.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE'],
    legalNote:
      'Mimo reformy medyczno-przemysłowej (Loi 13-21 / ANRAC), posiadanie i przewóz konopi bez oficjalnego zezwolenia celnego i medycznego jest karalne.',
  },
  EG: {
    code: 'EG',
    countryName: 'Egipt',
    region: 'Afryka',
    medicalStatus: 'Nielegalna / Bardzo restrykcyjna',
    recreationalStatus: 'Nielegalna',
    keyLaws: [
      'Anti-Narcotics Law No. 182 of 1960 (z późn. zm.)',
      'Wytyczne Egyptian Drug Authority (EDA) dotyczące wwozu leków kontrolowanych przez turystów',
    ],
    telemedicineRules:
      'Brak dostępu do medycznej konopi. Podróżni z innymi lekami kontrolowanymi potrzebują zalegalizowanego zaświadczenia lekarskiego (EN/AR).',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności.',
    shippingRestrictedProducts: ['THC_FLOWER', 'CBD_OIL', 'EDIBLE', 'COSMETIC'],
    legalNote:
      'KRAJ ARABSKI — BEZWZGLĘDNY ZAKAZ. Wwóz suszu THC, olejków CBD, żelków i nasion grozi surowymi karami więzienia i wysokimi grzywnami.',
  },
  ZA: {
    code: 'ZA',
    countryName: 'Republika Południowej Afryki',
    region: 'Afryka',
    medicalStatus: 'Legalna (na receptę)',
    recreationalStatus: 'Dekryminalizacja / Częściowa',
    keyLaws: [
      'Cannabis for Private Purposes Act, 2024 (Act No. 7 of 2024)',
      'Medicines and Related Substances Act 101 of 1965 (nadzór SAHPRA, sekcja 21)',
    ],
    telemedicineRules:
      'Konopie medyczne z THC dostępne za zgodą indywidualną SAHPRA (Section 21 authorisation) na wniosek uprawnionego lekarza.',
    leasingBehavior:
      'Leasing bezpośredni klient ↔ leasingodawca; MMT bez odpowiedzialności leasingowej.',
    shippingRestrictedProducts: ['THC_FLOWER', 'EDIBLE'],
    legalNote:
      'Prywatne posiadanie i uprawa przez dorosłych są zdekryminalizowane (2024), natomiast komercyjny handel rekreacyjny i transgraniczny wwóz bez zgody SAHPRA są zakazane.',
  },
};

export const ALL_COUNTRIES: CountryCannabisProfile[] = Object.values(COUNTRY_CANNABIS_PROFILES);

export const MARKETPLACE_CATALOG: MarketplaceItem[] = [
  {
    id: 'item-1',
    name: 'Susz medyczny THC / CBD (e-Recepta)',
    category: 'THC_FLOWER',
    categoryLabel: 'Susz medyczny THC',
    requiresPrescription: true,
    minAge: 18,
    pricePln: 390,
    coldChainRequired: false,
    unitLabel: 'Opakowanie apteczne 5 g',
    imageUrl: imgMedicalJar,
    imageAlt: 'Farmaceutyczny pojemnik z ciemnego szkła na susz medyczny',
  },
  {
    id: 'item-2',
    name: 'Olejek CBD Full Spectrum 15%',
    category: 'CBD_OIL',
    categoryLabel: 'Olejek CBD',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 210,
    coldChainRequired: false,
    unitLabel: 'Butelka z pipetą 30 ml',
    imageUrl: imgCbdBottle,
    imageAlt: 'Butelka z ciemnozielonego matowego szkła z olejkiem CBD i pipetą',
  },
  {
    id: 'item-3',
    name: 'Żelki konopne (Edibles)',
    category: 'EDIBLE',
    categoryLabel: 'Edibles',
    requiresPrescription: false,
    minAge: 21,
    pricePln: 95,
    coldChainRequired: false,
    unitLabel: 'Słoik 20 porcji',
    imageUrl: imgGummiesBox,
    imageAlt: 'Żelki konopne obok matowego pojemnika szklanego',
  },
  {
    id: 'item-4',
    name: 'Balsam regenerujący z konopi',
    category: 'COSMETIC',
    categoryLabel: 'Kosmetyki konopne',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 85,
    coldChainRequired: false,
    unitLabel: 'Słoik ceramiczny 100 ml',
    imageUrl: imgHempBalm,
    imageAlt: 'Otwarty ceramiczny słoik z balsamem konopnym i drewnianą szpatułką',
  },
  {
    id: 'item-5',
    name: 'Bluza MMT Cannabis Wear',
    category: 'CANNABIS_WEAR',
    categoryLabel: 'Odzież MMT Wear',
    requiresPrescription: false,
    minAge: 18,
    pricePln: 249,
    coldChainRequired: false,
    unitLabel: 'Bawełna konopna · unisex',
    imageUrl: imgWearHoodie,
    imageAlt: 'Ciemnozielona bluza z organicznej tkaniny konopnej',
  },
  {
    id: 'item-6',
    name: 'Zestaw do wizyty domowej / iniekcji (Chłodnia)',
    category: 'MEDICAL_SUPPLY',
    categoryLabel: 'Wyposażenie medyczne',
    requiresPrescription: true,
    minAge: 18,
    pricePln: 160,
    coldChainRequired: true,
    unitLabel: 'Schowek klimatyzowany 2–8°C',
    imageUrl: imgColdchainKit,
    imageAlt: 'Walizka medyczna typu cold-chain z zamkiem szyfrowym',
  },
];

export const INITIAL_TELECONSULT_LOG: TeleconsultEntry[] = [
  {
    id: 'SES-104',
    topic: 'Konsultacja lekarska — kwalifikacja i dawkowanie',
    serviceType: 'VIDEO',
    countryName: 'Polska',
    jurisdictionCode: 'PL',
    roleLabel: 'Lekarz + Pacjent',
    timestamp: '08:15:00',
    note: 'Video Live Czat szyfrowany, RODO i tajemnica lekarska.',
    status: 'Aktywna',
  },
  {
    id: 'WIZ-088',
    topic: 'Wizyta domowa pielęgniarska — szczepienie / kroplówka / pobór krwi',
    serviceType: 'HOME_VISIT',
    countryName: 'Polska',
    jurisdictionCode: 'PL',
    roleLabel: 'Pielęgniarka zweryfikowana',
    timestamp: '09:30:00',
    note: 'Podanie kroplówki i pobór krwi; transport materiału w schowku kodowanym.',
    status: 'Zaplanowana',
  },
  {
    id: 'TRN-031',
    topic: 'Transport seniora / emeryta / rencisty do ośrodka zdrowia',
    serviceType: 'SENIOR_TRANSPORT',
    countryName: 'Polska',
    jurisdictionCode: 'PL',
    roleLabel: 'Kurier / Kierowca medyczny',
    timestamp: '11:00:00',
    note: 'Przejazd do przychodni oraz realizacja e-recepty w aptece partnerskiej.',
    status: 'Zaplanowana',
  },
];

export const TELECONSULT_TOPICS: Array<{
  value: string;
  label: string;
  serviceType: TeleconsultEntry['serviceType'];
}> = [
  {
    value: 'Konsultacja lekarska — kwalifikacja i dawkowanie',
    label: 'Konsultacja lekarska — kwalifikacja i dawkowanie (Video Live Czat)',
    serviceType: 'VIDEO',
  },
  {
    value: 'Wizyta domowa pielęgniarska — szczepienie / kroplówka / pobór krwi',
    label: 'Wizyta domowa pielęgniarska — szczepienie / kroplówka / pobór krwi',
    serviceType: 'HOME_VISIT',
  },
  {
    value: 'Transport seniora / emeryta / rencisty do ośrodka zdrowia',
    label: 'Transport seniora / emeryta / rencisty do ośrodka zdrowia',
    serviceType: 'SENIOR_TRANSPORT',
  },
  {
    value: 'Opiekun medyczny z agencji pracy — rozliczenie i grafiki',
    label: 'Opiekun medyczny z agencji pracy — rozliczenie i grafiki',
    serviceType: 'AGENCY_CARE',
  },
];

export const LEASING_VEHICLES = [
  {
    value: 'EV Chłodnia Kodowana (Leasing Bezpośredni)',
    shortTitle: 'EV Chłodnia Kodowana',
    drive: 'Elektryczny (EV)',
    equipment: 'Schowek termiczny 2–8°C z zamkiem kodowanym i rejestrem temperatury',
    eligibility: 'Apteki, laboratoria i zweryfikowani kurierzy medyczni',
  },
  {
    value: 'Pojazd Uprzywilejowany / Nieoznakowany (Leasing Bezpośredni)',
    shortTitle: 'Pojazd Specjalistyczny',
    drive: 'EV / Hybryda Plug-in',
    equipment: 'Wyłącznie dla podmiotów z ustawowym zezwoleniem (bez sygnalizacji dla zwykłych kurierów)',
    eligibility: 'Podmioty lecznicze i ratownicze z aktywną koncesją',
  },
  {
    value: 'Hybryda Opieka Senioralna i Wizyty Domowe',
    shortTitle: 'Hybryda Opieka Senioralna',
    drive: 'Hybryda (HEV)',
    equipment: 'Obniżony próg wejścia, uchwyt na wózek, zamykany przedział pielęgniarski',
    eligibility: 'Pielęgniarki, opiekunowie medyczni i agencje opieki',
  },
];

export const SANCTION_STEPS: string[] = [
  'Automatyczna blokada usług, zleceń i dostępu do floty w MMT oraz platformach Holding MTC',
  'Natychmiastowe wypowiedzenie umów (lub rozwiązanie za porozumieniem stron) bez ingerencji i skutkowania prawnego MMT',
  'Złożenie wniosku o odwołanie licencji na usługi do właściwych organów dyscyplinarnych i licencyjnych',
  'Pełne wyłączenie odpowiedzialności MMT — spory klient ↔ leasingodawca rozstrzygane wyłącznie bezpośrednio między stronami',
  'Potwierdzenie pełnej globalnej odpowiedzialności prawnej, finansowej, medycznej i zawodowej licencjonowanego medyka / pielęgniarza / opiekuna',
];

export const SANCTION_VIOLATION_PRESETS: string[] = [
  'Użycie pojazdu poza zakresem licencji i naruszenie zasad transportu MMT / MTC',
  'Nieuprawnione użycie ukrytej sygnalizacji uprzywilejowanej lub oznaczeń szybowych PRZÓD/TYŁ bez zezwolenia',
  'Naruszenie wymogu bezemisyjności (BYOV), procedury schowka 2–8°C lub łańcucha chłodniczego',
  'Wniosek o odwołanie licencji i rozwiązanie umowy za porozumieniem stron (bez udziału MMT w sporze klient ↔ leasingodawca)',
  'Nieuprawniona próba wysyłki produktów z blokadą jurysdykcyjną lub brak aktualnego PWZ / NPWZ / koncesji',
];

export const CLINICAL_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Terapia SSRI', value: 'sertralina, witamina D' },
  { label: 'Antykoagulant (INR)', value: 'warfarin, magnez' },
  { label: 'Politerapia wysokiego ryzyka', value: 'warfarin, sertralina, klarytromycyna' },
  { label: 'Szlak CYP3A4', value: 'ketokonazol, witamina B12' },
  { label: 'Profil bez alertów', value: 'witamina D, omega-3' },
];

export const CLINICAL_QUICK_TOKENS = [
  'warfarin',
  'acenokumarol',
  'sertralina',
  'fluoksetyna',
  'ssri',
  'klarytromycyna',
  'ketokonazol',
  'cyp3a4',
  'witamina D',
];

export function evaluateDrugInteraction(medicationsCsv: string): ClinicalInteractionResult {
  const normalized = medicationsCsv.toLowerCase();
  const findings: string[] = [];
  const matchedCategories: string[] = [];

  if (
    normalized.includes('warfarin') ||
    normalized.includes('acenokumarol') ||
    normalized.includes('antykoagulant')
  ) {
    findings.push(
      'Możliwa interakcja z lekami przeciwzakrzepowymi — wymagana konsultacja lekarska i kontrola INR.'
    );
    matchedCategories.push('Leki przeciwzakrzepowe (kontrola INR)');
  }

  if (
    normalized.includes('ssri') ||
    normalized.includes('sertralina') ||
    normalized.includes('fluoksetyna') ||
    normalized.includes('sedacja')
  ) {
    findings.push(
      'Nasilenie działania uspokajającego / senności przy łączeniu z lekami działającymi na OUN.'
    );
    matchedCategories.push('OUN / SSRI / działanie sedatywne');
  }

  if (
    normalized.includes('cyp3a4') ||
    normalized.includes('klarytromycyna') ||
    normalized.includes('ketokonazol')
  ) {
    findings.push('Potencjalna modulacja metabolizmu kannabinoidów przez szlak CYP3A4.');
    matchedCategories.push('Metabolizm wątrobowy CYP3A4');
  }

  if (findings.length === 0) {
    findings.push(
      'Brak wykrytych alertów w bazie testowej; weryfikacja informacyjna nie zastępuje decyzji lekarza ani farmaceuty.'
    );
  }

  const riskLevel =
    findings.length >= 2 || normalized.includes('warfarin')
      ? 'WYSOKIE'
      : findings.some((f) => f.includes('Nasilenie'))
        ? 'ŚREDNIE'
        : 'NISKIE';

  return { riskLevel, findings, matchedCategories };
}
