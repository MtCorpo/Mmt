export type LanguageCode =
  | 'PL'
  | 'EN'
  | 'DE'
  | 'ES'
  | 'CS'
  | 'NL'
  | 'NO'
  | 'FR'
  | 'AR'
  | 'UKR';

export type CurrencyCode =
  | 'PLN'
  | 'EUR'
  | 'USD'
  | 'GBP'
  | 'NOK'
  | 'CZK'
  | 'CHF'
  | 'AED'
  | 'CAD'
  | 'AUD';

export type JurisdictionCode =
  | 'PL'
  | 'DE'
  | 'CZ'
  | 'NL'
  | 'ES'
  | 'PT'
  | 'IT'
  | 'CH'
  | 'UK'
  | 'NO'
  | 'SE'
  | 'FR'
  | 'US'
  | 'CA'
  | 'MX'
  | 'TH'
  | 'JP'
  | 'IL'
  | 'AE'
  | 'SA'
  | 'QA'
  | 'MA'
  | 'EG'
  | 'ZA'
  | 'AU'
  | 'BR'
  | 'CO'
  | 'UY';

export type AppTab =
  | 'HOME_DASHBOARD'
  | 'ANALYTICS_DASHBOARD'
  | 'GLOBAL_TRAVEL_AI'
  | 'ART75_PASSPORT'
  | 'OVERVIEW_TELEMED'
  | 'COURIERS_MAP'
  | 'MARKETPLACE_LOGISTICS'
  | 'AGENCIES_ADVISORS'
  | 'LICENSING_GLOBAL'
  | 'LAWS_RESOLUTIONS'
  | 'CANNABIS_GLOBAL'
  | 'E_PRESCRIPTION'
  | 'AI_CLINICAL'
  | 'STAFF_AND_SENIORS'
  | 'LEASING_COMPLIANCE'
  | 'SANCTIONS'
  | 'PARTNER_PORTAL'
  | 'CLIENT_PORTAL'
  | 'DOCTOR_PORTAL'
  | 'ESCROW_BILLING'
  | 'ROLE_HUB'
  | 'ADMIN_PANEL';

export type UserRole =
  | 'PATIENT'
  | 'DOCTOR'
  | 'NURSE_CAREGIVER'
  | 'COURIER'
  | 'PHARMACY_CLUB'
  | 'LEASING_PARTNER'
  | 'ADMIN_COMPLIANCE';

export type SeniorStatus = 'NONE' | 'EMERYT' | 'RENCISTA' | 'KARTA_SENIORA';

export type RegionName =
  | 'Europa'
  | 'Ameryka Północna'
  | 'Ameryka Południowa'
  | 'Azja i Pacyfik'
  | 'Bliski Wschód'
  | 'Afryka';

export type MedicalStatus =
  | 'Legalna (na receptę)'
  | 'Ograniczona / Pilotaż'
  | 'Nielegalna / Bardzo restrykcyjna';

export type RecreationalStatus =
  | 'Legalna / Kluby / Apteki'
  | 'Dekryminalizacja / Częściowa'
  | 'Ograniczona / Pilotaż'
  | 'Nielegalna';

export type ProductCategory =
  | 'THC_FLOWER'
  | 'CBD_OIL'
  | 'EDIBLE'
  | 'COSMETIC'
  | 'CANNABIS_WEAR'
  | 'MEDICAL_SUPPLY';

export interface CountryCannabisProfile {
  code: JurisdictionCode;
  countryName: string;
  region: RegionName;
  medicalStatus: MedicalStatus;
  recreationalStatus: RecreationalStatus;
  keyLaws: string[];
  telemedicineRules: string;
  leasingBehavior: string;
  shippingRestrictedProducts: ProductCategory[];
  legalNote: string;
}

export interface ProductClinicalDetails {
  thcRange: string;
  cbdRange: string;
  form: string;
  terpenes: string[];
  effects: string[];
  indications: string[];
  contraindications: string[];
  dosageNote: string;
  qualityStandard: string;
  globalInfoNote: string;
}

export interface MarketplaceItem {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  requiresPrescription: boolean;
  minAge: number;
  pricePln: number;
  coldChainRequired: boolean;
  unitLabel: string;
  imageUrl: string;
  imageAlt: string;
}

export interface MarketplaceOrder {
  id: string;
  itemId: string;
  itemName: string;
  pricePln: number;
  discountPercent: number;
  finalPricePln: number;
  jurisdictionCode: JurisdictionCode;
  countryName: string;
  role: UserRole;
  coldChainRequired: boolean;
  pharmacyName?: string;
  courierName?: string;
  createdAt: string;
  status: 'Zarejestrowane' | 'W przygotowaniu';
}

export interface TeleconsultEntry {
  id: string;
  topic: string;
  serviceType: 'VIDEO' | 'HOME_VISIT' | 'SENIOR_TRANSPORT' | 'AGENCY_CARE';
  countryName: string;
  jurisdictionCode: JurisdictionCode;
  roleLabel: string;
  timestamp: string;
  note?: string;
  pricePln?: number;
  discountPercent?: number;
  status: 'Aktywna' | 'Zaplanowana' | 'Zakończona';
}

export interface ClinicalInteractionResult {
  riskLevel: 'NISKIE' | 'ŚREDNIE' | 'WYSOKIE';
  findings: string[];
  matchedCategories: string[];
}

export interface ClinicalCheckRecord {
  id: string;
  medications: string;
  riskLevel: 'NISKIE' | 'ŚREDNIE' | 'WYSOKIE';
  findingsCount: number;
  countryCode: JurisdictionCode;
  checkedAt: string;
  consentConfirmed: boolean;
}

export interface EPrescriptionRecord {
  key: string;
  pin: string;
  patientCardId: string;
  patientName: string;
  countryCode: JurisdictionCode;
  prescriberName: string;
  prescriberLicense: string;
  productName: string;
  category: ProductCategory;
  quantityGramsOrUnits: string;
  dosage: string;
  issuedAt: string;
  expiresAt: string;
  status: 'VALID' | 'EXPIRED' | 'REALIZED';
}

export interface PatientCardProfile {
  cardId: string;
  fullName: string;
  nationalIdMasked: string;
  countryCode: JurisdictionCode;
  bloodGroup: string;
  allergies: string[];
  conditions: string[];
  contraindicationFlags: string[];
  currentMedications: string;
  verifiedAt: string;
  globalConsentActive: boolean;
}

export interface CourierShareGrant {
  tokenId: string;
  prescriptionKey: string;
  pinMasked: string;
  courierId: string;
  courierName: string;
  courierLicense: string;
  pharmacyName: string;
  countryCode: JurisdictionCode;
  scopes: string[];
  validHours: number;
  createdAt: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface NearbyPoint {
  id: string;
  name: string;
  type: 'PHARMACY' | 'CANNABIS_PHARMACY' | 'CLUB_COFFEESHOP' | 'SMARTSHOP_KIOSK';
  typeLabel: string;
  address: string;
  distanceKm: number;
  openUntil: string;
  coldChainReady: boolean;
  hasConsumptionRoom: boolean;
  x: number; // 10..90 % on tactical city map
  y: number; // 10..90 % on tactical city map
  stock: Record<string, 'IN_STOCK' | 'LOW' | 'OUT' | 'RESTRICTED'>;
}

export interface LiveCourier {
  id: string;
  name: string;
  licenseId: string;
  vehicleLabel: string;
  isWhiteMedicalEv: boolean;
  coldChain: boolean;
  hasPrioritySignaling: boolean;
  etaMin: number;
  status: 'Dostępny' | 'W dostawie (e-Recepta)' | 'W aptece';
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface ClinicianProfile {
  id: string;
  name: string;
  roleTitle: string;
  roleGroup: 'DOCTOR' | 'NURSE' | 'CAREGIVER';
  licenseId: string;
  languages: LanguageCode[];
  specialization: string;
  baseFeePln: number;
  availableNow: boolean;
  nextSlot: string;
}

export interface StaffCandidate {
  id: string;
  fullName: string;
  position:
    | 'Lekarz'
    | 'Pielęgniarz / Pielęgniarka'
    | 'Opiekun medyczny'
    | 'Ratownik / Zabiegi domowe'
    | 'Kurier medyczny licencjonowany';
  licenseNumber: string;
  countryCode: JurisdictionCode;
  certificates: string[];
  licenseExpiry: string;
  verificationStatus: 'Zweryfikowany' | 'W weryfikacji' | 'Wymaga uzupełnienia';
  hired: boolean;
}

export interface SeniorServiceItem {
  id: string;
  name: string;
  category: 'DELIVERY' | 'TELEMED' | 'NURSING' | 'TRANSPORT';
  description: string;
  basePricePln: number;
  durationOrUnit: string;
  globalScope: string;
}

export interface LicensingFormatSpec {
  id: string;
  name: string;
  shortType: string;
  model: 'Medyczny' | 'Rekreacyjny / Klubowy' | 'Hybrydowy / Detaliczny' | 'Kiosk / Express';
  minAreaSqm: number;
  zones: string[];
  complianceReq: string;
  setupEstimateEur: string;
  compatibleRecreational: RecreationalStatus[];
  compatibleMedical?: MedicalStatus[];
  alwaysAllowedForCbd?: boolean;
}

export interface LicensingInquiry {
  id: string;
  applicantName: string;
  formatName: string;
  countryCode: JurisdictionCode;
  countryName: string;
  areaSqm: number;
  city: string;
  createdAt: string;
  eligibilityNote: string;
}

export interface LeaseReferralRecord {
  id: string;
  taxId: string;
  licenseId: string;
  entitySegment: string;
  vehicleType: string;
  isWhiteMedicalBody: boolean;
  windshieldMarking: boolean;
  codedColdCompartment: boolean;
  lightAndSoundSignals: boolean;
  monthlyEstimatePln: number;
  countryName: string;
  countryCode: JurisdictionCode;
  submittedAt: string;
  directContractAccepted: boolean;
}

export interface SanctionCase {
  id: string;
  entityName: string;
  violationReason: string;
  jurisdictionCode: JurisdictionCode;
  triggeredAt: string;
  stepsCompleted: string[];
  status: 'BLOCKED_AND_TERMINATED';
}
