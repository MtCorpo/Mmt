export const MMT_V3_CONFIG = {
  platform: 'Micro Med Therapeutics (MMT)',
  version: '3.0.0-latest-deployments',
  operator: {
    fullName: 'Daniel Leśniak',
    brand: 'MTC Grupa (jednoosobowa działalność nierejestrowana)',
    contactEmail: 'mtcgrupa@hotmail.com',
    adminLoginEmail: 'rec.global2@gmail.com',
    peselVaultRef: 'ENV_MMT_OPERATOR_PESEL',
    correspondenceAddressVaultRef: 'ENV_MMT_CORRESPONDENCE_ADDRESS',
  },
  paymentGuard: {
    autoPaymentEnabled: false,
    requirePersonalVerification: true,
    verificationChannel: 'MANUAL_OTP_OR_OWNER_PIN',
    cardReference: {
      holder: 'Daniel Leśniak',
      maskedPan: '4165********0573',
      expiryMasked: '**/31',
      cvvStored: false,
    },
  },
  settlementAccounts: {
    domesticPLN: {
      currency: 'PLN',
      recipient: 'Daniel Leśniak',
      accountNumber: '76291000060000000003965244',
      bank: 'UniCredit NV/SA Oddział w Polsce, Dobra 40, 00-344, Warszawa, Poland',
    },
    ibanRevolut: {
      currency: 'PLN',
      recipient: 'Daniel Leśniak',
      iban: 'LT443250047325262153',
      bicSwift: 'REVOLT21',
      correspondentBic: 'BARCGB22',
      bank: 'Revolut Bank UAB, Konstitucijos ave. 21B, 08130, Vilnius, Lithuania',
    },
  },
  supplyAndManufacturing: {
    model: 'ZERO_OVERPRODUCTION_MADE_TO_ORDER',
    warehousing: 'NONE_OWN_WAREHOUSE',
    ecoZeroEmission: true,
    initialFundingSource: 'LICENSE_FEES_AND_ADVANCES',
    subsequentOrders: 'PARTNER_SUPPLY_BATCHES',
    branding: {
      logo: 'MMT',
      packaging: 'HOLOGRAPHIC_SEALS_AND_QR',
      categories: [
        'CBD_COSMETICS_BALMS_SOAPS_GELS',
        'FOOD_SUPPLEMENTS_BY_JURISDICTION',
        'MEDICAL_VAPE_ACCESSORIES',
        'OTC_LOCAL_COMPLIANT',
      ],
    },
    preferLocalFactoriesIn192Jurisdictions: true,
    avoidCustomsTariffs: true,
  },
  latestDeploymentsIncluded: [
    'D1_PRICING_AND_SPLIT_CALCULATORS',
    'D2_DIGITAL_CONTRACTS_SHA256_ANTI_FRAUD',
    'D3_DEVELOPER_CONSTRUCTION_AGENT_AND_RADIOLOCATION',
  ],
} as const;

export type ServiceCategory =
  | 'TELECONSULTATION'
  | 'HOME_DOCTOR'
  | 'NURSING_PROCEDURE'
  | 'COURIER_STANDARD'
  | 'COURIER_HIGH_RISK'
  | 'SUB_60_START'
  | 'SUB_60_KOMFORT'
  | 'SUB_60_PREMIUM';

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  TELECONSULTATION: 'Teleporada lekarska',
  HOME_DOCTOR: 'Wizyta lekarska domowa',
  NURSING_PROCEDURE: 'Zabieg / opieka pielęgniarska',
  COURIER_STANDARD: 'Kurier standard (OTC / Non-Rx)',
  COURIER_HIGH_RISK: 'Kurier medyczny / uprzywilejowany (Rx)',
  SUB_60_START: 'Abonament 60+ START',
  SUB_60_KOMFORT: 'Abonament 60+ KOMFORT',
  SUB_60_PREMIUM: 'Abonament 60+ PREMIUM',
};

export interface PaymentApprovalRequest {
  transactionId: string;
  amountPLN: number;
  targetAccount: 'DOMESTIC_PLN' | 'REVOLT_IBAN';
  purpose: 'SUPPLY_OFFER_ANALYSIS' | 'LICENSE_ADVANCE' | 'PARTNER_SETTLEMENT';
  personalVerificationCode: string;
}

export interface ContractPayload {
  contractId: string;
  operatorName: 'Daniel Leśniak';
  counterpartyName: string;
  licenseCategory: string;
  jurisdictionCode: string;
  concessionsResponsibility: 'COUNTERPARTY_100_PERCENT';
  noBookAnnexes: true;
  issuedAtISO: string;
}

export const PRICING_TABLE: Record<
  ServiceCategory,
  { base: number; platformPct: number; providerPct: number; reservePct: number }
> = {
  TELECONSULTATION: { base: 120, platformPct: 0.15, providerPct: 0.8, reservePct: 0.05 },
  HOME_DOCTOR: { base: 220, platformPct: 0.15, providerPct: 0.8, reservePct: 0.05 },
  NURSING_PROCEDURE: { base: 70, platformPct: 0.15, providerPct: 0.8, reservePct: 0.05 },
  COURIER_STANDARD: { base: 19, platformPct: 0.2, providerPct: 0.75, reservePct: 0.05 },
  COURIER_HIGH_RISK: { base: 49, platformPct: 0.18, providerPct: 0.77, reservePct: 0.05 },
  SUB_60_START: { base: 49, platformPct: 0.2, providerPct: 0.6, reservePct: 0.2 },
  SUB_60_KOMFORT: { base: 119, platformPct: 0.2, providerPct: 0.6, reservePct: 0.2 },
  SUB_60_PREMIUM: { base: 249, platformPct: 0.2, providerPct: 0.6, reservePct: 0.2 },
};

export function calculateCourierQuote(distanceKm: number, highRisk: boolean) {
  const cfg = highRisk ? PRICING_TABLE.COURIER_HIGH_RISK : PRICING_TABLE.COURIER_STANDARD;
  const perKm = highRisk ? 3.0 : 1.5;
  const total = Number((cfg.base + Math.max(0, distanceKm) * perKm).toFixed(2));
  return {
    total,
    platformFee: Number((total * cfg.platformPct).toFixed(2)),
    courierShare: Number((total * cfg.providerPct).toFixed(2)),
    reserveFund: Number((total * cfg.reservePct).toFixed(2)),
  };
}

export function calculateSeniorDiscountedPrice(
  category: 'TELECONSULTATION' | 'HOME_DOCTOR' | 'NURSING_PROCEDURE',
  age: number,
  discountRate: 0 | 0.15 | 0.3 | 0.5
) {
  const base = PRICING_TABLE[category].base;
  // Zniżki 60+ wyłącznie dla wieku >= 60 (ochrona przed nadużyciem młodych rencistów)
  const effectiveDiscount = age >= 60 ? discountRate : 0;
  const finalPrice = Number((base * (1 - effectiveDiscount)).toFixed(2));
  return {
    base,
    effectiveDiscount,
    finalPrice,
    subsidyCovered: Number((base - finalPrice).toFixed(2)),
  };
}

export async function generateContractHash(payload: ContractPayload): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
