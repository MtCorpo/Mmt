import type { UserRole } from '../types/mmt';

export const ADMIN_EMAILS = [
  'dillocrocodillo@gmail.com',
  'rec.global2@gmail.com',
  'mtcgrupa@hotmail.com',
] as const;

export function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export interface MmtUserSession {
  email: string;
  name: string;
  role: UserRole;
  panelRole?: 'ADMIN' | 'PARTNER' | 'CLIENT' | 'DOCTOR';
  licenseNo?: string;
  specialty?: string;
  clinicName?: string;
  isAdmin: boolean;
  authMode: 'ADMIN_LOGIN' | 'USER_LOGIN' | 'REGISTER';
  signedInAt: string;
}

export interface PartnerStockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  partnerCode: string;
  partnerName: string;
  countryCode: string;
  currentQty: number;
  minThreshold: number;
  targetQty: number;
  unit: string;
  supplierLeadDays: number;
  lastRestocked: string;
}

export const INITIAL_PARTNER_STOCK: PartnerStockItem[] = [
  {
    id: 'stk-cbd-oil-p1',
    sku: 'MTC-CBD-10-PL',
    name: 'Olejek CBD Full Spectrum 10% (10 ml)',
    category: 'Susze / Olejki CBD',
    partnerCode: 'P1',
    partnerName: 'Apteka & Telemedicine Hub P1',
    countryCode: 'PL',
    currentQty: 14,
    minThreshold: 25,
    targetQty: 80,
    unit: 'szt.',
    supplierLeadDays: 2,
    lastRestocked: '2026-12-19',
  },
  {
    id: 'stk-thc-fl-p2',
    sku: 'MTC-THC-20-PL',
    name: 'Susz Medyczny THC 20% (10 g, e-Recepta)',
    category: 'Susze THC',
    partnerCode: 'P2',
    partnerName: 'Medical Dispensary Boutique P2',
    countryCode: 'PL',
    currentQty: 8,
    minThreshold: 20,
    targetQty: 60,
    unit: 'op.',
    supplierLeadDays: 3,
    lastRestocked: '2026-12-17',
  },
  {
    id: 'stk-vap-c1',
    sku: 'MTC-VAP-CE-NL',
    name: 'Waporyzator konwekcyjny medyczny (CE)',
    category: 'Waporyzatory',
    partnerCode: 'C1',
    partnerName: 'Coffeeshop Lounge C1',
    countryCode: 'NL',
    currentQty: 32,
    minThreshold: 15,
    targetQty: 45,
    unit: 'szt.',
    supplierLeadDays: 4,
    lastRestocked: '2026-12-21',
  },
  {
    id: 'stk-cbd-fl-s1',
    sku: 'MTC-FL-CBD-PL',
    name: 'Susz CBD Premium Indoor (5 g)',
    category: 'Susze CBD',
    partnerCode: 'S1',
    partnerName: 'Wyspa Pasażowa CBD S1',
    countryCode: 'PL',
    currentQty: 6,
    minThreshold: 30,
    targetQty: 100,
    unit: 'sł.',
    supplierLeadDays: 2,
    lastRestocked: '2026-12-15',
  },
  {
    id: 'stk-cosm-k1',
    sku: 'MTC-COSM-BALM-EU',
    name: 'Balsam konopny regeneracyjny CBD (CPNP)',
    category: 'Kosmetyki CBD',
    partnerCode: 'K1',
    partnerName: 'Kiosk Modułowy K1',
    countryCode: 'EU',
    currentQty: 19,
    minThreshold: 20,
    targetQty: 70,
    unit: 'szt.',
    supplierLeadDays: 3,
    lastRestocked: '2026-12-20',
  },
  {
    id: 'stk-acc-a2',
    sku: 'MTC-ACC-KIT-DE',
    name: 'Zestaw artykułów dla palaczy (18+)',
    category: 'Artykuły dla palaczy',
    partnerCode: 'A2',
    partnerName: 'Cannabis Social Club A2',
    countryCode: 'DE',
    currentQty: 48,
    minThreshold: 25,
    targetQty: 90,
    unit: 'zest.',
    supplierLeadDays: 3,
    lastRestocked: '2026-12-22',
  },
];
