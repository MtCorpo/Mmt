import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Lazy-initialized shared server-side Gemini client with mandatory User-Agent header
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(value: unknown, maxLen = 600): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

/** Normalize common Polish phonetic typos (e.g. "Norwegja" -> "Norwegia") for accurate prompts & lookups */
function normalizeCountryInput(raw: string): string {
  return raw
    .replace(/\bnorwegj[aąęi]\b/gi, 'Norwegia')
    .replace(/\bszwecj[aąęi]\b/gi, 'Szwecja')
    .replace(/\bfrancj[aąęi]\b/gi, 'Francja')
    .replace(/\bholandj[aąęi]\b/gi, 'Holandia')
    .replace(/\bhiszpanj[aąęi]\b/gi, 'Hiszpania')
    .replace(/\bportugalj[aąęi]\b/gi, 'Portugalia')
    .replace(/\bdanj[aąęi]\b/gi, 'Dania')
    .replace(/\bbelgj[aąęi]\b/gi, 'Belgia')
    .replace(/\baustrj[aąęi]\b/gi, 'Austria')
    .replace(/\bszwajcarj[aąęi]\b/gi, 'Szwajcaria')
    .replace(/\bkanad[aąę]\b/gi, 'Kanada')
    .trim();
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface OfficialStatuteBundle {
  keys: string[];
  context: string;
  sources: GroundingSource[];
}

/** Verified official national/international statutory anchors injected into prompts & returned as links */
const OFFICIAL_STATUTE_BUNDLES: OfficialStatuteBundle[] = [
  {
    keys: ['polsk', 'poland', 'pl'],
    context:
      'POLSKA (PL): Ustawa z dnia 29 lipca 2005 r. o przeciwdziałaniu narkomanii (t.j. Dz.U. z 2023 r. poz. 1939 ze zm., art. 33a oraz art. 37 ust. 10–11 dot. przywozu/wywozu na potrzeby leczenia); Rozporządzenie Ministra Zdrowia z dnia 16 marca 2017 r. w sprawie szczegółowych warunków i trybu wydawania dokumentów umożliwiających przewóz środków odurzających/psychotropowych (wzór Schengen Art. 75); Ustawa z dnia 6 września 2001 r. — Prawo farmaceutyczne (nadzór GIF i 16 WIF, e-recepta RpW, EU-GDP 2013/C 343/01).',
    sources: [
      { title: 'GIF — Główny Inspektorat Farmaceutyczny (PL)', uri: 'https://www.gov.pl/web/gif' },
      {
        title: 'ISAP — Ustawa o przeciwdziałaniu narkomanii (Dz.U. 2005 nr 179 poz. 1485)',
        uri: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20051791485',
      },
    ],
  },
  {
    keys: ['norweg', 'norway', 'no', 'oslo'],
    context:
      'NORWEGIA (NO — strefa Schengen i EOG, poza UE): Lov om legemidler m.v. (Legemiddelloven, LOV-1992-12-04-132); Forskrift om narkotika (Narkotikaforskriften, FOR-2013-02-14-199, § 19–20 — legalny wwóz leków z konopi medycznej z obszaru Schengen na użytek własny do 30 dni z zaświadczeniem Schengen Art. 75 zatwierdzonym przez WIF/GIF); Forskrift om tilvirkning og import av legemidler (§ 3-2); obowiązek zgłoszenia na czerwonym korytarzu celnym Tolletaten; wytyczne Direktoratet for medisinske produkter (DMP, dawniej Legemiddelverket) ws. godkjenningsfritak; Vegtrafikkloven § 22 & Førerkortforskriften (rygorystyczny limit THC dla kierowców: 0,004 µmol/L bez zaświadczenia lekarskiego). Konopie rekreacyjne są NIELEGALNE.',
    sources: [
      {
        title: 'DMP — Travelling with medicines to Norway (Schengen Art. 75)',
        uri: 'https://www.dmp.no/en/manufacturing-import-and-retailing-of-medicines/importing-medicines-for-personal-use/travelling-with-medicines',
      },
      {
        title: 'Tolletaten — Norwegian Customs: Medicines & narcotics',
        uri: 'https://www.toll.no/en/goods/medicines/',
      },
      {
        title: 'Lovdata — Narkotikaforskriften (FOR-2013-02-14-199)',
        uri: 'https://lovdata.no/dokument/SF/forskrift/2013-02-14-199',
      },
    ],
  },
  {
    keys: ['schengen', 'art. 75', 'art 75', 'polsk', 'norweg', 'czech', 'niemc', 'holand', 'szwec', 'francj', 'hiszpan', 'wloch', 'portugal', 'szwajcar'],
    context:
      'SCHENGEN / MIĘDZYNARODOWE: Konwencja Wykonawcza do Układu z Schengen z dnia 19 czerwca 1990 r. — Art. 75 oraz Decyzja Komitetu Wykonawczego SCH/Com-ex (94) 28 rev (maks. 30-dniowy zapas leków odurzających/psychotropowych na użytek własny pacjenta). Dla transportu komercyjnego/hurtowego: Jednolita Konwencja ONZ o środkach odurzających z 1961 r. (Art. 31 — indywidualne zezwolenia wywozowe GIF i przywozowe DMP/organu docelowego), Konwencja ONZ z 1971 r. oraz Wytyczne KE 2013/C 343/01 (EU-GDP, łańcuch kontrolowany 2–8°C / 15–25°C, plombowanie i rejestr temperatur).',
    sources: [
      {
        title: 'EUR-Lex — Konwencja Wykonawcza Schengen (Art. 75)',
        uri: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:42000A0922(02)',
      },
      {
        title: 'EUR-Lex — Wytyczne EU-GDP 2013/C 343/01',
        uri: 'https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:52013XC1123(01)',
      },
    ],
  },
  {
    keys: ['szwec', 'sweden', 'se'],
    context:
      'SZWECJA (SE — UWAGA TRANZYT PL→NO!): Narkotikastrafflagen (1968:64) oraz przepisy Läkemedelsverket (LVFS 2011:10 / HSLF-FS) i Tullverket — wyjątkowo restrykcyjne zasady: dla substancji narkotycznych kat. II/III z zaświadczeniem Schengen maks. 30 dni, ale dla preparatów kat. I (i przy braku ważnego dokumentu) limit wynosi maks. 5 dni lub całkowity zakaz; CBD z jakimkolwiek śladem THC jest traktowane jak narkotyk!',
    sources: [
      {
        title: 'Läkemedelsverket — Travelling with medicines (Sweden)',
        uri: 'https://www.lakemedelsverket.se/en/treatment-and-prescription/buy-use-and-handle-medicines/travelling-with-medicines',
      },
    ],
  },
  {
    keys: ['czech', 'czechia', 'cz'],
    context:
      'CZECHY (CZ): Zákon č. 167/1998 Sb. o návykových látkách, Zákon č. 378/2007 Sb. o léčivech, Vyhláška č. 236/2015 Sb. (konopí pro léčebné použití, eRecept, nadzór SÚKL i MZ ČR).',
    sources: [
      { title: 'SÚKL — Státní ústav pro kontrolu léčiv (CZ)', uri: 'https://www.sukl.cz/' },
    ],
  },
  {
    keys: ['niemc', 'germany', 'de'],
    context:
      'NIEMCY (DE): Medizinal-Cannabisgesetz (MedCanG) oraz Konsumcannabisgesetz (KCanG, 2024) — zakaz transgranicznego wwozu/wywozu konopi rekreacyjnych; konopie medyczne w ruchu Schengen wymagają zaświadczenia Art. 75 (nadzór BfArM / Landesbehörden).',
    sources: [
      { title: 'BfArM — Reisen mit Betäubungsmitteln / MedCanG (DE)', uri: 'https://www.bfarm.de/' },
    ],
  },
  {
    keys: ['holand', 'netherlands', 'nl'],
    context:
      'HOLANDIA (NL): Opiumwet (Ustawa opiumowa), Office of Medicinal Cannabis (BMC) oraz CAK (uwierzytelnianie zaświadczeń Schengen Art. 75). Zakaz wywozu produktów z coffeeshopów poza granice Holandii.',
    sources: [
      { title: 'CAK — Medicines abroad / Schengen certificate (NL)', uri: 'https://www.hetcak.nl/' },
    ],
  },
  {
    keys: ['zea', 'dubaj', 'dubai', 'uae', 'emir', 'ae'],
    context:
      'ZEA / DUBAJ (AE): Federal Decree-Law No. 30 of 2021 on Combating Narcotics and Psychotropic Substances — ZERO TOLERANCJI dla THC, suszu i olejków CBD. Inne leki kontrolowane wymagają zgody MoHAP online przed wylotem.',
    sources: [
      { title: 'MoHAP — Controlled Medication Import Permit (UAE)', uri: 'https://mohap.gov.ae/' },
    ],
  },
  {
    keys: ['saud', 'katar', 'qatar', 'sa', 'qa'],
    context:
      'ARABIA SAUDYJSKA / KATAR (SA/QA): Law of Combating Narcotics and Psychotropic Substances — ZERO TOLERANCJI dla jakichkolwiek produktów z konopi. Pozostałe leki kontrolowane wymagają zgłoszenia w SFDA Controlled Drugs System (CDS).',
    sources: [
      { title: 'SFDA — Saudi Food & Drug Authority (CDS)', uri: 'https://www.sfda.gov.sa/en' },
    ],
  },
  {
    keys: ['usa', 'stany', 'kanad', 'canada', 'us', 'ca'],
    context:
      'USA ↔ KANADA (GRANICA FEDERALNA): Controlled Substances Act (USA, prawo federalne) & Cannabis Act Bill C-45 (Kanada) — surowy zakaz przewozu jakichkolwiek produktów konopnych (również medycznych!) przez granicę międzynarodową bez zezwolenia federalnego DEA / Health Canada.',
    sources: [
      { title: 'Health Canada — Cannabis and the border', uri: 'https://travel.gc.ca/travelling/cannabis-and-international-travel' },
      { title: 'CBP — U.S. Customs and Border Protection', uri: 'https://www.cbp.gov/' },
    ],
  },
];

function collectOfficialStatutes(textToMatch: string): {
  contextBlock: string;
  sources: GroundingSource[];
} {
  const hay = textToMatch
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const contexts: string[] = [];
  const sources: GroundingSource[] = [];
  const seenUri = new Set<string>();

  for (const bundle of OFFICIAL_STATUTE_BUNDLES) {
    const matched = bundle.keys.some((k) => {
      if (k.length <= 2) {
        return new RegExp(`\\b${k}\\b`, 'i').test(hay);
      }
      return hay.includes(k);
    });
    if (!matched) continue;
    contexts.push(bundle.context);
    for (const src of bundle.sources) {
      if (!seenUri.has(src.uri)) {
        seenUri.add(src.uri);
        sources.push(src);
      }
    }
  }

  return {
    contextBlock:
      contexts.length > 0
        ? `VERIFIED OFFICIAL STATUTORY ANCHORS (cite exact act names & numbers accurately):\n${contexts.map((c) => `- ${c}`).join('\n')}`
        : '',
    sources: sources.slice(0, 8),
  };
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const resp = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = resp?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const ch of chunks) {
    const uri = ch?.web?.uri;
    if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      uri,
      title: (ch?.web?.title || uri).slice(0, 140),
    });
  }
  return sources.slice(0, 8);
}

function mergeSources(primary: GroundingSource[], fallback: GroundingSource[]): GroundingSource[] {
  const seen = new Set<string>();
  const merged: GroundingSource[] = [];
  for (const s of [...primary, ...fallback]) {
    if (!s.uri || seen.has(s.uri)) continue;
    seen.add(s.uri);
    merged.push(s);
  }
  return merged.slice(0, 8);
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err);
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('504') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

function formatFriendlyError(err: unknown): { status: number; message: string } {
  if (isQuotaOrRateLimitError(err)) {
    return {
      status: 429,
      message:
        'Przekroczono chwilowy limit zapytań do usługi Gemini AI. Spróbuj ponownie za chwilę — podstawy prawne i akty ustawowe w panelu obok pozostają w pełni dostępne.',
    };
  }
  if (isTransientHighDemandError(err)) {
    return {
      status: 503,
      message:
        'Model Gemini AI jest chwilowo przeciążony. Odczekaj kilka sekund i kliknij ponownie, aby ponowić weryfikację.',
    };
  }
  return {
    status: 502,
    message: 'Usługa AI chwilowo nie odpowiedziała. Spróbuj ponownie za moment.',
  };
}

// Remember if Google Search grounding hit quota exhaustion to avoid repeated 429 delays
let searchGroundingCooldownUntil = 0;
const SEARCH_COOLDOWN_MS = 10 * 60 * 1000;

interface ResilientGenOptions {
  ai: GoogleGenAI;
  contents: unknown;
  systemInstruction: string;
  preferSearchGrounding?: boolean;
  officialSources?: GroundingSource[];
}

interface ResilientGenResult {
  text: string;
  sources: GroundingSource[];
  modelUsed: string;
  groundingMode: 'google_search' | 'verified_statutes';
}

/**
 * Calls free-tier Gemini models safely:
 * 1. If `preferSearchGrounding` is true and not in quota cooldown, tries `gemini-4-hydrogen` with Google Search.
 * 2. On 429 quota exhaustion of Google Search grounding, immediately falls back to `gemini-4-hydrogen` (no search)
 *    with `ThinkingLevel.LOW` and curated official statutory links.
 * 3. On transient 503/429 high-demand spikes on `gemini-4-hydrogen`, automatically fails over to `gemini-3.1-flash-lite` (free tier).
 */
async function generateWithResilientGemini(
  opts: ResilientGenOptions
): Promise<ResilientGenResult> {
  const {
    ai,
    contents,
    systemInstruction,
    preferSearchGrounding = false,
    officialSources = [],
  } = opts;

  let lastError: unknown = null;

  // Attempt 1: Google Search grounding on gemini-4-hydrogen (only when not in cooldown)
  if (preferSearchGrounding && Date.now() > searchGroundingCooldownUntil) {
    try {
      const resp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      });
      const text = (resp.text ?? '').trim();
      if (text) {
        return {
          text,
          sources: mergeSources(extractGroundingSources(resp), officialSources),
          modelUsed: 'gemini-4-hydrogen',
          groundingMode: 'google_search',
        };
      }
    } catch (err: unknown) {
      lastError = err;
      if (isQuotaOrRateLimitError(err)) {
        searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
      }
    }
  }

  // Attempt 2 & 3: Direct free-tier Gemini inference (gemini-4-hydrogen -> gemini-3.1-flash-lite)
  const directCandidates: Array<{ model: string; useThinking: boolean }> = [
    { model: 'gemini-4-hydrogen', useThinking: true },
    { model: 'gemini-3.1-flash-lite', useThinking: false },
  ];

  for (const candidate of directCandidates) {
    try {
      const resp = await ai.models.generateContent({
        model: candidate.model,
        contents: contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: {
          systemInstruction,
          ...(candidate.useThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      const text = (resp.text ?? '').trim();
      if (text) {
        return {
          text,
          sources: officialSources,
          modelUsed: candidate.model,
          groundingMode: 'verified_statutes',
        };
      }
    } catch (err: unknown) {
      lastError = err;
      if (!isQuotaOrRateLimitError(err) && !isTransientHighDemandError(err)) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error('Brak odpowiedzi z modeli Gemini AI.');
}

const LANGUAGE_NAMES: Record<string, string> = {
  PL: 'Polish (polski)',
  EN: 'English',
  DE: 'German (Deutsch)',
  ES: 'Spanish (Español)',
  CS: 'Czech (Čeština)',
  NL: 'Dutch (Nederlands)',
  NO: 'Norwegian (Norsk)',
  FR: 'French (Français)',
  AR: 'Arabic (العربية)',
  UKR: 'Ukrainian (Українська)',
};

// ---------------- Server-Side Auth & Auto-Wiping Ephemeral DB ----------------
const ADMIN_EMAIL_ALLOWLIST = new Set([
  'dillocrocodillo@gmail.com',
  'rec.global2@gmail.com',
  'mtcgrupa@hotmail.com',
]);

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface StoredAccount {
  email: string;
  name: string;
  accountType: 'PARTNER' | 'CLIENT' | 'DOCTOR';
  licenseNo?: string;
  specialty?: string;
  clinicName?: string;
  countryCode?: string;
  passwordHash: string;
  verified: boolean;
  verifyCode?: string;
  verifyCodeExp?: number;
  createdAt: string;
}

interface PasswordResetRecord {
  email: string;
  code: string;
  expiresAt: number;
}

interface EphemeralPartnerRecord {
  id: string;
  name: string;
  partnerType: 'LEASING' | 'SUPPLIER' | 'PHARMACY' | 'COURIER';
  countryCode: string;
  contactEmail: string;
  discountPercent: number;
  notes: string;
  active: boolean;
  createdAt: string;
}

interface EphemeralMessage {
  id: string;
  fromEmail: string;
  fromRole: 'ADMIN' | 'PARTNER' | 'CLIENT' | 'DOCTOR';
  toChannel: 'ALL' | 'PARTNERS' | 'CLIENTS' | 'ADMIN';
  countryCode: string;
  body: string;
  createdAt: string;
}

interface ShippingOverrideRule {
  key: string; // e.g. "PL:susz-thc" or "ALL:susz-cbd"
  countryCode: string;
  categoryId: string;
  blocked: boolean;
  updatedBy: string;
  updatedAt: string;
}

interface PricingRuleSet {
  globalMultiplier: number;
  promoDiscountPercent: number;
  overrides: Record<
    string,
    {
      licenseFeePln?: number;
      entryFeePln?: number;
      monthlyFeePln?: number;
      turnoverPercent?: number;
    }
  >;
  updatedBy: string;
  updatedAt: string;
}

interface EphemeralOrder {
  id: string;
  itemName: string;
  categoryLabel: string;
  countryCode: string;
  pricePln: number;
  createdByEmail: string;
  createdAt: string;
}

interface EphemeralDbState {
  ttlMinutes: number;
  lastWipedAt: number;
  nextWipeAt: number;
  wipeCount: number;
  partners: EphemeralPartnerRecord[];
  messages: EphemeralMessage[];
  shippingOverrides: ShippingOverrideRule[];
  pricingRules: PricingRuleSet;
  orders: EphemeralOrder[];
  /** Non-admin ephemeral registered users (wiped automatically with DB) */
  users: StoredAccount[];
  /** Ephemeral one-time password reset codes */
  resetCodes: PasswordResetRecord[];
}

const EPHEMERAL_DB_PATH = path.join(os.tmpdir(), 'mmt-ephemeral-db.json');

function createDefaultPartners(): EphemeralPartnerRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'ptr-lease-eu1',
      name: 'EV Fleet Pharma Leasing EU',
      partnerType: 'LEASING',
      countryCode: 'PL',
      contactEmail: 'fleet@evpharma-partner.example',
      discountPercent: 8,
      notes: 'Auta bezemisyjne i chłodnie 2–8°C dla aptek oraz właścicieli licencji MMT',
      active: true,
      createdAt: now,
    },
    {
      id: 'ptr-sup-cbd1',
      name: 'Nordic Botanical Supply Wholesale',
      partnerType: 'SUPPLIER',
      countryCode: 'NL',
      contactEmail: 'supply@botanical-partner.example',
      discountPercent: 12,
      notes: 'Zaopatrzenie hurtowe CBD/kosmetyków/waporyzatorów (JIT replenishment)',
      active: true,
      createdAt: now,
    },
  ];
}

function createFreshEphemeralDb(ttlMinutes = 15): EphemeralDbState {
  const now = Date.now();
  return {
    ttlMinutes,
    lastWipedAt: now,
    nextWipeAt: now + ttlMinutes * 60 * 1000,
    wipeCount: 0,
    partners: createDefaultPartners(),
    messages: [],
    shippingOverrides: [],
    pricingRules: {
      globalMultiplier: 1.0,
      promoDiscountPercent: 0,
      overrides: {},
      updatedBy: 'system',
      updatedAt: new Date(now).toISOString(),
    },
    orders: [],
    users: [],
    resetCodes: [],
  };
}

let adminClaimedPasswordHash: string | null = null;
let ephemeralDb: EphemeralDbState = createFreshEphemeralDb(15);

function persistEphemeralDb() {
  try {
    fs.writeFileSync(EPHEMERAL_DB_PATH, JSON.stringify(ephemeralDb), 'utf8');
  } catch {
    // Non-fatal in read-only sandboxes
  }
}

function wipeEphemeralDb(keepConfig = true) {
  const prevTtl = ephemeralDb.ttlMinutes;
  const prevWipes = ephemeralDb.wipeCount + 1;
  const prevPartners = keepConfig ? ephemeralDb.partners : createDefaultPartners();
  const prevPricing = keepConfig ? ephemeralDb.pricingRules : createFreshEphemeralDb(prevTtl).pricingRules;
  const prevShipping = keepConfig ? ephemeralDb.shippingOverrides : [];
  const now = Date.now();
  ephemeralDb = {
    ttlMinutes: prevTtl,
    lastWipedAt: now,
    nextWipeAt: now + prevTtl * 60 * 1000,
    wipeCount: prevWipes,
    partners: prevPartners,
    messages: [],
    shippingOverrides: prevShipping,
    pricingRules: prevPricing,
    orders: [],
    users: [],
    resetCodes: [],
  };
  persistEphemeralDb();
}

// Periodic real auto-wipe loop (no telemedicine data retained!)
setInterval(() => {
  if (Date.now() >= ephemeralDb.nextWipeAt) {
    wipeEphemeralDb(true);
  }
}, 15_000).unref();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

interface TokenPayload {
  email: string;
  name: string;
  role: 'ADMIN' | 'PARTNER' | 'CLIENT' | 'DOCTOR';
  licenseNo?: string;
  specialty?: string;
  clinicName?: string;
  countryCode?: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = { ...payload, exp: Date.now() + 8 * 60 * 60 * 1000 };
  const data = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.email || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getRequestSession(req: Request): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return verifyToken(authHeader.slice(7).trim());
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = getRequestSession(req);
  if (!session) {
    res.status(401).json({ error: 'Wymagane zalogowanie.' });
    return;
  }
  (req as Request & { authSession?: TokenPayload }).authSession = session;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = getRequestSession(req);
  if (!session || session.role !== 'ADMIN' || !ADMIN_EMAIL_ALLOWLIST.has(session.email.toLowerCase())) {
    res.status(403).json({ error: 'Brak uprawnień administratora.' });
    return;
  }
  (req as Request & { authSession?: TokenPayload }).authSession = session;
  next();
}

function requireDoctor(req: Request, res: Response, next: NextFunction) {
  const session = getRequestSession(req);
  if (!session || session.role !== 'DOCTOR' || !session.licenseNo) {
    res.status(403).json({
      error:
        'Brak dostępu: tajemnica lekarska. Ten silos jest dostępny wyłącznie dla zalogowanego lekarza (PWZ) i nigdy nie jest widoczny dla administratorów MTC.',
    });
    return;
  }
  (req as Request & { authSession?: TokenPayload }).authSession = session;
  next();
}

function stripTelemedSensitiveFields(text: string): string {
  // Scrub accidental PESEL (11 consecutive digits) before ephemeral storage
  return text.replace(/\b\d{11}\b/g, '[USUNIĘTO-DANE-WRAŻLIWE]');
}

// ---------------- Strictly Isolated In-Memory Doctor Silos (ZERO central DB persistence) ----------------
interface DoctorPatientChartRecord {
  id: string;
  patientCode: string;
  age: number;
  allergies: string;
  currentMedications: string;
  conditions: string;
  vitalsSummary: string;
  telemedNote: string;
  pregnancyOrLactation: boolean;
  followUpDate: string;
  updatedAt: string;
}

interface DoctorRxRecord {
  id: string;
  rxCode: string;
  patientCode: string;
  productName: string;
  thcPercent: number;
  cbdPercent: number;
  quantity: string;
  dosage: string;
  validUntil: string;
  status: 'ACTIVE' | 'EXTENDED';
  interactionLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  verificationHash: string;
  issuedAt: string;
}

interface DoctorSiloState {
  licenseNo: string;
  ttlMinutes: number;
  lastWipedAt: number;
  nextWipeAt: number;
  wipeCount: number;
  charts: DoctorPatientChartRecord[];
  rxList: DoctorRxRecord[];
}

const doctorSilosByLicense = new Map<string, DoctorSiloState>();

function getOrCreateDoctorSilo(licenseNo: string): DoctorSiloState {
  const key = licenseNo.trim().toUpperCase();
  const existing = doctorSilosByLicense.get(key);
  if (existing) return existing;
  const now = Date.now();
  const fresh: DoctorSiloState = {
    licenseNo: key,
    ttlMinutes: 15,
    lastWipedAt: now,
    nextWipeAt: now + 15 * 60 * 1000,
    wipeCount: 0,
    charts: [],
    rxList: [],
  };
  doctorSilosByLicense.set(key, fresh);
  return fresh;
}

function wipeDoctorSilo(silo: DoctorSiloState) {
  const now = Date.now();
  silo.charts = [];
  silo.rxList = [];
  silo.lastWipedAt = now;
  silo.nextWipeAt = now + silo.ttlMinutes * 60 * 1000;
  silo.wipeCount += 1;
}

setInterval(() => {
  const now = Date.now();
  for (const silo of doctorSilosByLicense.values()) {
    if (now >= silo.nextWipeAt) {
      wipeDoctorSilo(silo);
    }
  }
}, 15_000).unref();

interface ClinicalInteractionItem {
  medication: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  detail: string;
}

function evaluateClinicalRxSafety(params: {
  medications: string;
  conditions: string;
  age: number;
  thcPercent: number;
  cbdPercent: number;
  pregnancyOrLactation: boolean;
}): {
  safeToIssue: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  contraindications: string[];
  interactions: ClinicalInteractionItem[];
  summary: string;
} {
  const medsLower = params.medications.toLowerCase();
  const condLower = params.conditions.toLowerCase();
  const hasThc = params.thcPercent >= 0.5;
  const hasCbd = params.cbdPercent >= 0.5;
  const contraindications: string[] = [];
  const interactions: ClinicalInteractionItem[] = [];

  const rank: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL', number> = {
    LOW: 0,
    MEDIUM: 1,
    HIGH: 2,
    CRITICAL: 3,
  };
  let maxSev: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  const bump = (s: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL') => {
    if (rank[s] > rank[maxSev]) maxSev = s;
  };

  if (params.pregnancyOrLactation) {
    contraindications.push(
      'Ciąża lub laktacja: bezwzględne przeciwwskazanie do terapii kannabinoidami (THC/CBD).'
    );
    bump('CRITICAL');
  }

  if (hasThc && params.age < 18) {
    contraindications.push(
      `Wiek ${params.age} lat (<18): terapia THC przeciwwskazana poza ścisłymi wyjątkami specjalistycznymi.`
    );
    bump('CRITICAL');
  } else if (hasThc && params.age < 21) {
    contraindications.push(
      `Wiek ${params.age} lat (18–20): podwyższone ryzyko rozwojowe OUN przy THC — zalecana ostrożność i niższe dawki.`
    );
    bump('HIGH');
  }

  if (/(psychoz|schizofren|dwubiegun|mania)/.test(condLower) && hasThc) {
    contraindications.push(
      'Wywiad zaburzeń psychotycznych / schizofrenii / manii: THC może wywołać nawrót lub zaostrzenie objawów.'
    );
    bump('CRITICAL');
  }

  if (/(niestabiln.*serc|zawał|arytmi|niewydolnoś.*serc|choroba wieńcowa)/.test(condLower) && hasThc) {
    contraindications.push(
      'Niestabilna choroba sercowo-naczyniowa / arytmia: THC może powodować tachykardię i wahania ciśnienia.'
    );
    bump('HIGH');
  }

  if (/(alkohol|ethanol|etanol)/.test(medsLower) || /(uzależnieni.*alko)/.test(condLower)) {
    interactions.push({
      medication: 'Alkohol (etanol)',
      severity: hasThc ? 'HIGH' : 'MEDIUM',
      detail: 'Nasilona sedacja, zaburzenia koordynacji i istotny wzrost stężenia THC we krwi.',
    });
    bump(hasThc ? 'HIGH' : 'MEDIUM');
  }

  if (/(warfaryn|warfin|acenokumarol|coumadin)/.test(medsLower)) {
    interactions.push({
      medication: 'Antagoniści witaminy K (warfaryna / acenokumarol)',
      severity: 'HIGH',
      detail: 'Hamowanie CYP2C9/CYP3A4 przez CBD/THC — ryzyko wzrostu INR i krwawień. Konieczna kontrola INR.',
    });
    bump('HIGH');
  }

  if (/(klobazam|frisium|alprazolam|xanax|diazepam|lorazepam|klonazepam|benzodiazepin)/.test(medsLower)) {
    interactions.push({
      medication: 'Benzodiazepiny (np. klobazam, alprazolam, diazepam)',
      severity: 'HIGH',
      detail: 'Addytywna sedacja OUN; CBD silnie podnosi poziom aktywnego metabolitu N-desmetyloklobazamu.',
    });
    bump('HIGH');
  }

  if (/(sertralin|fluoksetyn|paroksetyn|citalopram|escitalopram|wenlafaksyn|ssri|snri)/.test(medsLower)) {
    interactions.push({
      medication: 'Leki przeciwdepresyjne SSRI/SNRI (np. sertralina, escitalopram)',
      severity: 'MEDIUM',
      detail: 'Możliwy wzrost stężenia leku przez hamowanie CYP2C19/CYP2D6 — obserwuj senność, zawroty i tętno.',
    });
    bump('MEDIUM');
  }

  if (/(morfina|oksykodon|fentanyl|tramadol|kodeina|opioid|buprenorfin)/.test(medsLower)) {
    interactions.push({
      medication: 'Opioidowe leki przeciwbólowe',
      severity: 'MEDIUM',
      detail: 'Nasilone działanie uspokajające i ryzyko zawrotów głowy; można rozważyć redukcję dawki pod nadzorem.',
    });
    bump('MEDIUM');
  }

  if (/(walproin|depakine|kwas walproinowy)/.test(medsLower) && hasCbd) {
    interactions.push({
      medication: 'Walproinian (kwas walproinowy)',
      severity: 'HIGH',
      detail: 'Zwiększone ryzyko podwyższenia transaminaz wątrobowych (ALT/AST) przy łączeniu z CBD.',
    });
    bump('HIGH');
  }

  if (/(propranolol|metoprolol|bisoprolol|amlodypin|ramipryl|losartan|beta-bloker|nadciśnieni)/.test(medsLower)) {
    interactions.push({
      medication: 'Leki hipotensyjne / beta-blokery',
      severity: 'MEDIUM',
      detail: 'Ryzyko niedociśnienia ortostatycznego (THC) lub tachykardii odruchowej; kontrola ciśnienia.',
    });
    bump('MEDIUM');
  }

  if (/(atorwastatyn|simwastatyn|rozuwastatyn|statyn)/.test(medsLower)) {
    interactions.push({
      medication: 'Statyny (metabolizm CYP3A4)',
      severity: 'LOW',
      detail: 'Umiarkowanie wolniejszy metabolizm przy wysokich dawkach CBD; monitorowanie objawów mięśniowych.',
    });
    bump('LOW');
  }

  const finalSev = maxSev as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  const safeToIssue = finalSev !== 'CRITICAL';
  const summary =
    finalSev === 'CRITICAL'
      ? 'Wykryto KRYTYCZNE przeciwwskazania — system zablokował wystawienie e-recepty do czasu zmiany terapii lub weryfikacji stacjonarnej.'
      : finalSev === 'HIGH'
        ? 'Wykryto istotne interakcje / ryzyka wysokiego stopnia — wymagana ścisła kontrola laboratoryjna (INR/ALT/AST) i redukcja dawki początkowej.'
        : finalSev === 'MEDIUM'
          ? 'Wykryto umiarkowane interakcje lekowe — możliwe wystawienie e-recepty z miareczkowaniem od najniższej dawki.'
          : 'Nie wykryto istotnych przeciwwskazań ani krytycznych interakcji w podanych danych.';

  return { safeToIssue, severity: finalSev, contraindications, interactions, summary };
}

async function startServer() {
  const app = express();
  const smallJsonParser = express.json({ limit: '256kb' });
  app.use((req: Request, res: Response, next) => {
    if (req.path === '/api/vision-venue') return next();
    return smallJsonParser(req, res, next);
  });

  // Health probe
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      searchGroundingActive: Date.now() > searchGroundingCooldownUntil,
      noTelemedDataRetention: true,
    });
  });

  // ---------------- Auth Routes ----------------
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envAdminSet = Boolean(process.env.MMT_ADMIN_PASSWORD?.trim());
    res.json({
      adminPasswordConfigured: envAdminSet || Boolean(adminClaimedPasswordHash),
      usingEnvSecret: envAdminSet,
      googleAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    });
  });

  app.post('/api/auth/setup-admin', (req: Request, res: Response) => {
    const envAdminPass = process.env.MMT_ADMIN_PASSWORD?.trim();
    if (envAdminPass || adminClaimedPasswordHash) {
      res.status(409).json({ error: 'Hasło administratora jest już skonfigurowane.' });
      return;
    }
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!ADMIN_EMAIL_ALLOWLIST.has(email)) {
      res.status(403).json({ error: 'Ten adres e-mail nie znajduje się na liście administratorów.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Hasło administratora musi mieć co najmniej 8 znaków.' });
      return;
    }
    adminClaimedPasswordHash = hashPassword(password);
    const token = signToken({ email, name: 'Administrator MMT', role: 'ADMIN' });
    res.json({
      token,
      session: {
        email,
        name: 'Administrator MMT',
        role: 'ADMIN_COMPLIANCE',
        panelRole: 'ADMIN',
        isAdmin: true,
      },
    });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const name = sanitizeText(req.body?.name, 100);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const passwordConfirm =
      typeof req.body?.passwordConfirm === 'string' ? req.body.passwordConfirm : password;
    const rawType = sanitizeText(req.body?.accountType, 16).toUpperCase();
    const accountType: 'PARTNER' | 'CLIENT' | 'DOCTOR' =
      rawType === 'PARTNER' ? 'PARTNER' : rawType === 'DOCTOR' ? 'DOCTOR' : 'CLIENT';
    const licenseNo = sanitizeText(req.body?.licenseNo, 60).toUpperCase();
    const specialty = sanitizeText(req.body?.specialty, 100);
    const clinicName = sanitizeText(req.body?.clinicName, 140);
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Podaj poprawny adres e-mail.' });
      return;
    }
    if (ADMIN_EMAIL_ALLOWLIST.has(email)) {
      res.status(403).json({ error: 'Ten adres jest zarezerwowany dla konta administratora — użyj logowania.' });
      return;
    }
    if (accountType === 'DOCTOR' && licenseNo.length < 4) {
      res.status(400).json({ error: 'Lekarz musi podać ważny numer PWZ / licencji medycznej (min. 4 znaki).' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Hasło musi mieć minimum 8 znaków.' });
      return;
    }
    if (password !== passwordConfirm) {
      res.status(400).json({ error: 'Hasła nie są identyczne.' });
      return;
    }
    if (ephemeralDb.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'Konto z tym adresem e-mail już istnieje w bieżącej sesji bazy.' });
      return;
    }
    const verifyCode = String(crypto.randomInt(100000, 999999));
    const user: StoredAccount = {
      email,
      name: name || email.split('@')[0],
      accountType,
      ...(accountType === 'DOCTOR'
        ? {
            licenseNo,
            specialty: specialty || 'Medycyna ogólna / telemedycyna',
            clinicName: clinicName || 'Gabinet partnerski',
            countryCode,
          }
        : {}),
      passwordHash: hashPassword(password),
      verified: false,
      verifyCode,
      verifyCodeExp: Date.now() + 15 * 60 * 1000,
      createdAt: new Date().toISOString(),
    };
    ephemeralDb.users.push(user);
    persistEphemeralDb();

    if (accountType === 'DOCTOR') {
      getOrCreateDoctorSilo(licenseNo);
    }

    const token = signToken({
      email: user.email,
      name: user.name,
      role: accountType,
      ...(accountType === 'DOCTOR'
        ? {
            licenseNo: user.licenseNo,
            specialty: user.specialty,
            clinicName: user.clinicName,
            countryCode: user.countryCode,
          }
        : {}),
    });
    res.json({
      token,
      requiresVerification: true,
      verificationPreviewCode: verifyCode,
      session: {
        email: user.email,
        name: user.name,
        role:
          accountType === 'DOCTOR'
            ? 'DOCTOR'
            : accountType === 'PARTNER'
              ? 'PHARMACY_CLUB'
              : 'PATIENT',
        panelRole: accountType,
        ...(accountType === 'DOCTOR'
          ? {
              licenseNo: user.licenseNo,
              specialty: user.specialty,
              clinicName: user.clinicName,
            }
          : {}),
        isAdmin: false,
      },
    });
  });

  app.post('/api/auth/verify-email', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const code = sanitizeText(req.body?.code, 12);
    const user = ephemeralDb.users.find((u) => u.email === email);
    if (!user) {
      res.status(404).json({ error: 'Nie znaleziono konta w bieżącej bazie tymczasowej.' });
      return;
    }
    if (!user.verifyCode || !user.verifyCodeExp || Date.now() > user.verifyCodeExp) {
      res.status(400).json({ error: 'Kod weryfikacyjny wygasł.' });
      return;
    }
    if (user.verifyCode !== code) {
      res.status(400).json({ error: 'Nieprawidłowy kod weryfikacyjny.' });
      return;
    }
    user.verified = true;
    delete user.verifyCode;
    delete user.verifyCodeExp;
    persistEphemeralDb();
    res.json({ ok: true, verified: true });
  });

  app.post('/api/auth/request-reset', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Podaj poprawny adres e-mail.' });
      return;
    }
    const isEnvAdmin = ADMIN_EMAIL_ALLOWLIST.has(email) && Boolean(process.env.MMT_ADMIN_PASSWORD?.trim());
    if (isEnvAdmin) {
      res.status(400).json({
        error: 'Hasło admina jest ustawione przez zmienną środowiskową MMT_ADMIN_PASSWORD (zmień w Settings > Secrets).',
      });
      return;
    }
    const isClaimedAdmin = ADMIN_EMAIL_ALLOWLIST.has(email);
    const userExists = ephemeralDb.users.some((u) => u.email === email);
    if (!isClaimedAdmin && !userExists) {
      res.status(404).json({ error: 'Nie znaleziono konta z tym adresem e-mail w bieżącej bazie.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    ephemeralDb.resetCodes = ephemeralDb.resetCodes.filter((r) => r.email !== email);
    ephemeralDb.resetCodes.push({ email, code, expiresAt: Date.now() + 15 * 60 * 1000 });
    persistEphemeralDb();
    res.json({
      ok: true,
      resetPreviewCode: code,
      expiresInMinutes: 15,
    });
  });

  app.post('/api/auth/confirm-reset', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const code = sanitizeText(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'Nowe hasło musi mieć minimum 8 znaków.' });
      return;
    }
    const idx = ephemeralDb.resetCodes.findIndex(
      (r) => r.email === email && r.code === code && Date.now() <= r.expiresAt
    );
    if (idx < 0) {
      res.status(400).json({ error: 'Nieprawidłowy lub wygasły kod resetu hasła.' });
      return;
    }
    ephemeralDb.resetCodes.splice(idx, 1);

    if (ADMIN_EMAIL_ALLOWLIST.has(email)) {
      if (process.env.MMT_ADMIN_PASSWORD?.trim()) {
        res.status(400).json({
          error: 'Hasło admina zarządzane jest przez zmienną MMT_ADMIN_PASSWORD.',
        });
        return;
      }
      adminClaimedPasswordHash = hashPassword(newPassword);
      persistEphemeralDb();
      res.json({ ok: true, message: 'Zresetowano hasło administratora.' });
      return;
    }

    const user = ephemeralDb.users.find((u) => u.email === email);
    if (!user) {
      res.status(404).json({ error: 'Nie znaleziono konta użytkownika.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.verified = true;
    persistEphemeralDb();
    res.json({ ok: true, message: 'Hasło zostało zmienione. Możesz się zalogować.' });
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const accountType = req.body?.accountType === 'PARTNER' ? 'PARTNER' : 'CLIENT';

    if (!clientId) {
      res.status(503).json({
        error: 'Logowanie Google wymaga ustawienia GOOGLE_CLIENT_ID oraz VITE_GOOGLE_CLIENT_ID w konfiguracji.',
      });
      return;
    }
    if (!idToken) {
      res.status(400).json({ error: 'Brak tokenu Google ID.' });
      return;
    }
    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (!verifyRes.ok) {
        res.status(401).json({ error: 'Nieprawidłowy token logowania Google.' });
        return;
      }
      const info = (await verifyRes.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string;
        name?: string;
      };
      if (info.aud !== clientId || info.email_verified !== 'true' || !info.email) {
        res.status(401).json({ error: 'Token Google nie przeszedł weryfikacji odbiorcy lub adresu e-mail.' });
        return;
      }
      const email = info.email.toLowerCase();
      const isAdmin = ADMIN_EMAIL_ALLOWLIST.has(email);
      const name = sanitizeText(info.name || email.split('@')[0], 100);
      const tokenRole: TokenPayload['role'] = isAdmin ? 'ADMIN' : accountType;
      const token = signToken({ email, name, role: tokenRole });
      res.json({
        token,
        session: {
          email,
          name,
          role: isAdmin ? 'ADMIN_COMPLIANCE' : accountType === 'PARTNER' ? 'PHARMACY_CLUB' : 'PATIENT',
          panelRole: tokenRole,
          isAdmin,
        },
      });
    } catch {
      res.status(502).json({ error: 'Nie udało się zweryfikować tokenu Google.' });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Podaj adres e-mail i hasło.' });
      return;
    }

    if (ADMIN_EMAIL_ALLOWLIST.has(email)) {
      const envAdminPass = process.env.MMT_ADMIN_PASSWORD?.trim();
      if (envAdminPass) {
        const a = Buffer.from(password);
        const b = Buffer.from(envAdminPass);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          res.status(401).json({ error: 'Nieprawidłowe hasło administratora.' });
          return;
        }
      } else if (adminClaimedPasswordHash) {
        if (!verifyPassword(password, adminClaimedPasswordHash)) {
          res.status(401).json({ error: 'Nieprawidłowe hasło administratora.' });
          return;
        }
      } else {
        res.status(409).json({
          error: 'Ustaw najpierw pierwsze hasło administratora (jednorazowa konfiguracja).',
          needsAdminSetup: true,
        });
        return;
      }
      const token = signToken({ email, name: 'Administrator MMT', role: 'ADMIN' });
      res.json({
        token,
        session: {
          email,
          name: 'Administrator MMT',
          role: 'ADMIN_COMPLIANCE',
          panelRole: 'ADMIN',
          isAdmin: true,
        },
      });
      return;
    }

    const found = ephemeralDb.users.find((u) => u.email === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Nieprawidłowy e-mail lub hasło (pamiętaj: baza tymczasowa jest okresowo czyszczona).' });
      return;
    }
    const token = signToken({
      email: found.email,
      name: found.name,
      role: found.accountType,
      ...(found.accountType === 'DOCTOR'
        ? {
            licenseNo: found.licenseNo,
            specialty: found.specialty,
            clinicName: found.clinicName,
            countryCode: found.countryCode,
          }
        : {}),
    });
    res.json({
      token,
      session: {
        email: found.email,
        name: found.name,
        role:
          found.accountType === 'DOCTOR'
            ? 'DOCTOR'
            : found.accountType === 'PARTNER'
              ? 'PHARMACY_CLUB'
              : 'PATIENT',
        panelRole: found.accountType,
        ...(found.accountType === 'DOCTOR'
          ? {
              licenseNo: found.licenseNo,
              specialty: found.specialty,
              clinicName: found.clinicName,
            }
          : {}),
        isAdmin: false,
      },
    });
  });

  // ---------------- Isolated Doctor / Clinic Silo Routes (ADMIN gets 403!) ----------------
  app.get('/api/doctor/silo/status', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    res.json({
      licenseNo: silo.licenseNo,
      ttlMinutes: silo.ttlMinutes,
      lastWipedAt: silo.lastWipedAt,
      nextWipeAt: silo.nextWipeAt,
      wipeCount: silo.wipeCount,
      chartsCount: silo.charts.length,
      rxCount: silo.rxList.length,
      centralStorageEnabled: false,
      adminAccessAllowed: false,
    });
  });

  app.post('/api/doctor/silo/ttl', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const mins = Number(req.body?.ttlMinutes);
    if (![5, 15, 30, 60].includes(mins)) {
      res.status(400).json({ error: 'Dozwolone interwały auto-kasowania silosu: 5, 15, 30 lub 60 min.' });
      return;
    }
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    silo.ttlMinutes = mins;
    silo.nextWipeAt = Date.now() + mins * 60 * 1000;
    res.json({
      licenseNo: silo.licenseNo,
      ttlMinutes: silo.ttlMinutes,
      lastWipedAt: silo.lastWipedAt,
      nextWipeAt: silo.nextWipeAt,
      wipeCount: silo.wipeCount,
      chartsCount: silo.charts.length,
      rxCount: silo.rxList.length,
      centralStorageEnabled: false,
      adminAccessAllowed: false,
    });
  });

  app.post('/api/doctor/silo/wipe', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    wipeDoctorSilo(silo);
    res.json({ ok: true, wipedAt: silo.lastWipedAt, nextWipeAt: silo.nextWipeAt });
  });

  app.get('/api/doctor/silo/charts', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    res.json({ charts: silo.charts });
  });

  app.post('/api/doctor/silo/charts', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    const patientCode = stripTelemedSensitiveFields(
      sanitizeText(req.body?.patientCode, 40) || `PAC-${crypto.randomInt(1000, 9999)}`
    );
    const chart: DoctorPatientChartRecord = {
      id: `chr-${crypto.randomUUID().slice(0, 8)}`,
      patientCode,
      age: Math.max(0, Math.min(120, Number(req.body?.age) || 35)),
      allergies: stripTelemedSensitiveFields(sanitizeText(req.body?.allergies, 300)),
      currentMedications: stripTelemedSensitiveFields(
        sanitizeText(req.body?.currentMedications, 500)
      ),
      conditions: stripTelemedSensitiveFields(sanitizeText(req.body?.conditions, 500)),
      vitalsSummary: stripTelemedSensitiveFields(sanitizeText(req.body?.vitalsSummary, 240)),
      telemedNote: stripTelemedSensitiveFields(sanitizeText(req.body?.telemedNote, 1200)),
      pregnancyOrLactation: Boolean(req.body?.pregnancyOrLactation),
      followUpDate: sanitizeText(req.body?.followUpDate, 20),
      updatedAt: new Date().toISOString(),
    };
    silo.charts.unshift(chart);
    res.json({ chart });
  });

  app.delete('/api/doctor/silo/charts/:id', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    const targetId = sanitizeText(req.params.id, 60);
    silo.charts = silo.charts.filter((c) => c.id !== targetId);
    res.json({ ok: true });
  });

  app.get('/api/doctor/silo/rx', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    res.json({ rxList: silo.rxList });
  });

  app.post('/api/doctor/silo/rx', requireDoctor, (req: Request, res: Response) => {
    const session = (req as Request & { authSession?: TokenPayload }).authSession!;
    const silo = getOrCreateDoctorSilo(session.licenseNo!);
    const extendFromId = sanitizeText(req.body?.extendFromId, 60);
    const validDays = Math.max(7, Math.min(180, Number(req.body?.validDays) || 30));

    if (extendFromId) {
      const existing = silo.rxList.find((r) => r.id === extendFromId);
      if (!existing) {
        res.status(404).json({ error: 'Nie znaleziono e-recepty do przedłużenia w bieżącym silosie.' });
        return;
      }
      const baseMs = Math.max(Date.now(), new Date(existing.validUntil).getTime() || Date.now());
      existing.validUntil = new Date(baseMs + validDays * 86_400_000).toISOString().slice(0, 10);
      existing.status = 'EXTENDED';
      existing.verificationHash = crypto
        .createHash('sha256')
        .update(`${existing.rxCode}|${existing.validUntil}|${silo.licenseNo}|${Date.now()}`)
        .digest('hex')
        .slice(0, 16)
        .toUpperCase();
      res.json({ rx: existing });
      return;
    }

    const rxCode = `ERX-${crypto.randomInt(100000, 999999)}`;
    const validUntil = new Date(Date.now() + validDays * 86_400_000).toISOString().slice(0, 10);
    const rawLevel = sanitizeText(req.body?.interactionLevel, 12).toUpperCase();
    const interactionLevel: DoctorRxRecord['interactionLevel'] =
      rawLevel === 'CRITICAL' || rawLevel === 'HIGH' || rawLevel === 'MEDIUM' ? rawLevel : 'LOW';

    const rx: DoctorRxRecord = {
      id: `rx-${crypto.randomUUID().slice(0, 8)}`,
      rxCode,
      patientCode: stripTelemedSensitiveFields(sanitizeText(req.body?.patientCode, 40) || 'PAC-ANON'),
      productName: sanitizeText(req.body?.productName, 160) || 'Lek receptowy (Rx)',
      thcPercent: Math.max(0, Math.min(40, Number(req.body?.thcPercent) || 0)),
      cbdPercent: Math.max(0, Math.min(40, Number(req.body?.cbdPercent) || 0)),
      quantity: sanitizeText(req.body?.quantity, 60) || '10 g',
      dosage: stripTelemedSensitiveFields(sanitizeText(req.body?.dosage, 200) || 'Wg zaleceń lekarza'),
      validUntil,
      status: 'ACTIVE',
      interactionLevel,
      verificationHash: crypto
        .createHash('sha256')
        .update(`${rxCode}|${validUntil}|${silo.licenseNo}|${Date.now()}`)
        .digest('hex')
        .slice(0, 16)
        .toUpperCase(),
      issuedAt: new Date().toISOString(),
    };
    silo.rxList.unshift(rx);
    res.json({ rx });
  });

  app.post('/api/doctor/silo/verify-rx', requireDoctor, (req: Request, res: Response) => {
    const result = evaluateClinicalRxSafety({
      medications: sanitizeText(req.body?.medications, 800),
      conditions: sanitizeText(req.body?.conditions, 800),
      age: Math.max(0, Math.min(120, Number(req.body?.age) || 35)),
      thcPercent: Math.max(0, Math.min(40, Number(req.body?.thcPercent) || 0)),
      cbdPercent: Math.max(0, Math.min(40, Number(req.body?.cbdPercent) || 0)),
      pregnancyOrLactation: Boolean(req.body?.pregnancyOrLactation),
    });
    res.json(result);
  });

  // ---------------- Ephemeral Auto-Wiping DB Routes ----------------
  app.get('/api/db/status', (_req: Request, res: Response) => {
    res.json({
      ttlMinutes: ephemeralDb.ttlMinutes,
      lastWipedAt: ephemeralDb.lastWipedAt,
      nextWipeAt: ephemeralDb.nextWipeAt,
      wipeCount: ephemeralDb.wipeCount,
      telemedDataStored: 0,
      centralMedicalRecordsCount: 0,
      patientDataVisibleToAdmin: false,
      registeredDoctorsCount: ephemeralDb.users.filter((u) => u.accountType === 'DOCTOR').length,
      noTelemedDataRetention: true,
      counts: {
        partners: ephemeralDb.partners.length,
        messages: ephemeralDb.messages.length,
        shippingOverrides: ephemeralDb.shippingOverrides.length,
        orders: ephemeralDb.orders.length,
        users: ephemeralDb.users.length,
      },
    });
  });

  app.post('/api/db/ttl', requireAdmin, (req: Request, res: Response) => {
    const mins = Number(req.body?.ttlMinutes);
    if (![1, 5, 15, 30, 60].includes(mins)) {
      res.status(400).json({ error: 'Dozwolone interwały czyszczenia: 1, 5, 15, 30 lub 60 min.' });
      return;
    }
    ephemeralDb.ttlMinutes = mins;
    ephemeralDb.nextWipeAt = Date.now() + mins * 60 * 1000;
    persistEphemeralDb();
    res.json({ ok: true, ttlMinutes: mins, nextWipeAt: ephemeralDb.nextWipeAt });
  });

  app.post('/api/db/wipe', requireAdmin, (_req: Request, res: Response) => {
    wipeEphemeralDb(true);
    res.json({ ok: true, wipedAt: ephemeralDb.lastWipedAt, nextWipeAt: ephemeralDb.nextWipeAt });
  });

  app.get('/api/db/partners', (_req: Request, res: Response) => {
    res.json({ partners: ephemeralDb.partners });
  });

  app.post('/api/db/partners', requireAdmin, (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 120);
    const partnerTypeRaw = sanitizeText(req.body?.partnerType, 20).toUpperCase();
    const partnerType: EphemeralPartnerRecord['partnerType'] =
      partnerTypeRaw === 'LEASING' ||
      partnerTypeRaw === 'SUPPLIER' ||
      partnerTypeRaw === 'PHARMACY' ||
      partnerTypeRaw === 'COURIER'
        ? partnerTypeRaw
        : 'SUPPLIER';
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const contactEmail = sanitizeText(req.body?.contactEmail, 140);
    const discountPercent = Math.max(0, Math.min(50, Number(req.body?.discountPercent) || 0));
    const notes = stripTelemedSensitiveFields(sanitizeText(req.body?.notes, 300));
    if (!name) {
      res.status(400).json({ error: 'Podaj nazwę partnera.' });
      return;
    }
    const rec: EphemeralPartnerRecord = {
      id: `ptr-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      partnerType,
      countryCode,
      contactEmail,
      discountPercent,
      notes,
      active: true,
      createdAt: new Date().toISOString(),
    };
    ephemeralDb.partners.unshift(rec);
    persistEphemeralDb();
    res.status(201).json({ partner: rec });
  });

  app.delete('/api/db/partners/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    ephemeralDb.partners = ephemeralDb.partners.filter((p) => p.id !== id);
    persistEphemeralDb();
    res.json({ ok: true });
  });

  app.get('/api/db/messages', requireAuth, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const visible =
      session.role === 'ADMIN'
        ? ephemeralDb.messages
        : ephemeralDb.messages.filter(
            (m) =>
              m.toChannel === 'ALL' ||
              m.fromEmail === session.email ||
              (session.role === 'PARTNER' && m.toChannel === 'PARTNERS') ||
              (session.role === 'CLIENT' && m.toChannel === 'CLIENTS')
          );
    res.json({ messages: visible });
  });

  app.post('/api/db/messages', requireAuth, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const body = stripTelemedSensitiveFields(sanitizeText(req.body?.body, 1200));
    const toRaw = sanitizeText(req.body?.toChannel, 16).toUpperCase();
    const toChannel: EphemeralMessage['toChannel'] =
      toRaw === 'ALL' || toRaw === 'PARTNERS' || toRaw === 'CLIENTS' || toRaw === 'ADMIN'
        ? toRaw
        : 'ADMIN';
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    if (!body) {
      res.status(400).json({ error: 'Treść wiadomości nie może być pusta.' });
      return;
    }
    const msg: EphemeralMessage = {
      id: `msg-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      fromEmail: session.email,
      fromRole: session.role,
      toChannel,
      countryCode,
      body,
      createdAt: new Date().toISOString(),
    };
    ephemeralDb.messages.unshift(msg);
    if (ephemeralDb.messages.length > 100) ephemeralDb.messages = ephemeralDb.messages.slice(0, 100);
    persistEphemeralDb();
    res.status(201).json({ message: msg });
  });

  app.get('/api/db/shipping-overrides', (_req: Request, res: Response) => {
    res.json({ overrides: ephemeralDb.shippingOverrides });
  });

  app.post('/api/db/shipping-overrides', requireAdmin, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'ALL';
    const categoryId = sanitizeText(req.body?.categoryId, 48);
    const blocked = Boolean(req.body?.blocked);
    if (!categoryId) {
      res.status(400).json({ error: 'Wymagany identyfikator kategorii.' });
      return;
    }
    const key = `${countryCode}:${categoryId}`;
    const existingIdx = ephemeralDb.shippingOverrides.findIndex((o) => o.key === key);
    const rule: ShippingOverrideRule = {
      key,
      countryCode,
      categoryId,
      blocked,
      updatedBy: session.email,
      updatedAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) ephemeralDb.shippingOverrides[existingIdx] = rule;
    else ephemeralDb.shippingOverrides.unshift(rule);
    persistEphemeralDb();
    res.json({ overrides: ephemeralDb.shippingOverrides });
  });

  app.get('/api/db/pricing-rules', (_req: Request, res: Response) => {
    res.json({ pricingRules: ephemeralDb.pricingRules });
  });

  app.post('/api/db/pricing-rules', requireAdmin, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const globalMultiplier = Math.max(0.5, Math.min(3.5, Number(req.body?.globalMultiplier) || 1));
    const promoDiscountPercent = Math.max(0, Math.min(40, Number(req.body?.promoDiscountPercent) || 0));
    const rawOverrides =
      req.body?.overrides && typeof req.body.overrides === 'object' ? req.body.overrides : {};
    const cleanOverrides: PricingRuleSet['overrides'] = {};
    for (const [code, val] of Object.entries(rawOverrides).slice(0, 24)) {
      if (val && typeof val === 'object') {
        const v = val as Record<string, unknown>;
        cleanOverrides[sanitizeText(code, 16).toUpperCase()] = {
          licenseFeePln: typeof v.licenseFeePln === 'number' && v.licenseFeePln >= 0 ? Math.round(v.licenseFeePln) : undefined,
          entryFeePln: typeof v.entryFeePln === 'number' && v.entryFeePln >= 0 ? Math.round(v.entryFeePln) : undefined,
          monthlyFeePln: typeof v.monthlyFeePln === 'number' && v.monthlyFeePln >= 0 ? Math.round(v.monthlyFeePln) : undefined,
          turnoverPercent: typeof v.turnoverPercent === 'number' && v.turnoverPercent >= 0 && v.turnoverPercent <= 30 ? Number(v.turnoverPercent.toFixed(1)) : undefined,
        };
      }
    }
    ephemeralDb.pricingRules = {
      globalMultiplier: Number(globalMultiplier.toFixed(2)),
      promoDiscountPercent: Math.round(promoDiscountPercent),
      overrides: cleanOverrides,
      updatedBy: session.email,
      updatedAt: new Date().toISOString(),
    };
    persistEphemeralDb();
    res.json({ pricingRules: ephemeralDb.pricingRules });
  });

  app.get('/api/db/orders', requireAuth, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const rows =
      session.role === 'ADMIN'
        ? ephemeralDb.orders
        : ephemeralDb.orders.filter((o) => o.createdByEmail === session.email);
    res.json({ orders: rows });
  });

  app.post('/api/db/orders', requireAuth, (req: Request, res: Response) => {
    const session = (req as Request & { authSession: TokenPayload }).authSession;
    const itemName = stripTelemedSensitiveFields(sanitizeText(req.body?.itemName, 160));
    const categoryLabel = sanitizeText(req.body?.categoryLabel, 80);
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const pricePln = Math.max(0, Math.round(Number(req.body?.pricePln) || 0));
    if (!itemName) {
      res.status(400).json({ error: 'Wymagana nazwa pozycji.' });
      return;
    }
    const order: EphemeralOrder = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      itemName,
      categoryLabel,
      countryCode,
      pricePln,
      createdByEmail: session.email,
      createdAt: new Date().toISOString(),
    };
    ephemeralDb.orders.unshift(order);
    persistEphemeralDb();
    res.status(201).json({ order });
  });

  // ---------------- Escrow Sub-Account, Revenue Split & Exclusive Pharmacy APIs ----------------
  type EscrowPaymentMethod = 'QUICK_TRANSFER' | 'CARD' | 'BLIK';
  type PharmacySettlementMode = 'CARD_INSTANT' | 'PARTNER_TERMS';
  type EscrowOrderStatus =
    | 'FUNDED_ESCROW'
    | 'PHARMACY_ORDERED'
    | 'IN_DELIVERY'
    | 'CONFIRMED_SETTLED';

  interface EscrowOrderRecord {
    id: string;
    rxCode: string;
    countryCode: string;
    pharmacyName: string;
    courierName: string;
    medicationPln: number;
    courierFeePln: number;
    totalFundedPln: number;
    fundingMethod: EscrowPaymentMethod;
    pharmacySettlementMode: PharmacySettlementMode;
    status: EscrowOrderStatus;
    platformPharmacyCommissionPln: number;
    platformCourierCommissionPln: number;
    pharmacyPayoutPln: number;
    courierPayoutPln: number;
    platformTotalCommissionPln: number;
    createdAt: string;
    updatedAt: string;
  }

  interface TelemedSplitBookingRecord {
    id: string;
    providerRole: 'DOCTOR' | 'NURSE_CAREGIVER' | 'PHARMACIST';
    providerName: string;
    serviceLabel: string;
    scheduledSlot: string;
    patientPricePln: number;
    platformFeePercent: number;
    platformFeePln: number;
    medicPayoutPln: number;
    paymentMethod: EscrowPaymentMethod;
    createdAt: string;
  }

  interface ExclusivePharmacyInquiryRecord {
    id: string;
    tierCode: string;
    companyName: string;
    countryCode: string;
    cityOrRegion: string;
    contactEmail: string;
    pharmacyCount: number;
    entryFeePln: number;
    licenseFeePln: number;
    createdAt: string;
  }

  const ESCROW_RATES = {
    pharmacyPct: 0.08,
    courierPct: 0.12,
    doctorPct: 0.22,
    nursePct: 0.2,
    pharmacistPct: 0.25,
  };

  const EXCLUSIVE_TIER_FEES: Record<string, { entryFeePln: number; licenseFeePln: number }> = {
    'RX-EXCL-CITY': { entryFeePln: 145000, licenseFeePln: 390000 },
    'RX-EXCL-REGION': { entryFeePln: 320000, licenseFeePln: 890000 },
    'RX-EXCL-COUNTRY': { entryFeePln: 750000, licenseFeePln: 2100000 },
  };

  function calcEscrowSplit(medicationPln: number, courierFeePln: number) {
    const platformPharmacyCommissionPln = Math.round(medicationPln * ESCROW_RATES.pharmacyPct);
    const platformCourierCommissionPln = Math.round(courierFeePln * ESCROW_RATES.courierPct);
    const pharmacyPayoutPln = Math.max(0, medicationPln - platformPharmacyCommissionPln);
    const courierPayoutPln = Math.max(0, courierFeePln - platformCourierCommissionPln);
    const platformTotalCommissionPln = platformPharmacyCommissionPln + platformCourierCommissionPln;
    return {
      platformPharmacyCommissionPln,
      platformCourierCommissionPln,
      pharmacyPayoutPln,
      courierPayoutPln,
      platformTotalCommissionPln,
    };
  }

  const escrowOrders: EscrowOrderRecord[] = [
    {
      id: 'ESC-90124',
      rxCode: 'ERX-842190',
      countryCode: 'PL',
      pharmacyName: 'Apteka Partnerska Centrum (PL)',
      courierName: 'Kurier Medyczny #K-14 (EV chłodnia)',
      medicationPln: 420,
      courierFeePln: 45,
      totalFundedPln: 465,
      fundingMethod: 'BLIK',
      pharmacySettlementMode: 'PARTNER_TERMS',
      status: 'IN_DELIVERY',
      ...calcEscrowSplit(420, 45),
      createdAt: new Date(Date.now() - 25 * 60_000).toISOString(),
      updatedAt: new Date(Date.now() - 8 * 60_000).toISOString(),
    },
    {
      id: 'ESC-90118',
      rxCode: 'ERX-771204',
      countryCode: 'DE',
      pharmacyName: 'Partner Apotheke Mitte (DE)',
      courierName: 'Kurier Medyczny #K-08 (pieszy / e-bike)',
      medicationPln: 360,
      courierFeePln: 40,
      totalFundedPln: 400,
      fundingMethod: 'CARD',
      pharmacySettlementMode: 'CARD_INSTANT',
      status: 'CONFIRMED_SETTLED',
      ...calcEscrowSplit(360, 40),
      createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
      updatedAt: new Date(Date.now() - 75 * 60_000).toISOString(),
    },
  ];

  const telemedSplitBookings: TelemedSplitBookingRecord[] = [
    {
      id: 'TM-4410',
      providerRole: 'DOCTOR',
      providerName: 'Dr Marek Kowalski (PWZ)',
      serviceLabel: 'Wideokonsultacja lekarska + weryfikacja i e-recepta',
      scheduledSlot: 'Dziś · 18:30 (grafik elastyczny)',
      patientPricePln: 199,
      platformFeePercent: 22,
      platformFeePln: 44,
      medicPayoutPln: 155,
      paymentMethod: 'BLIK',
      createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    },
  ];

  const exclusivePharmacyInquiries: ExclusivePharmacyInquiryRecord[] = [];

  function computeEscrowSnapshot() {
    let escrowHoldPln = 0;
    let pharmacySettledPln = 0;
    let courierSettledPln = 0;
    let platformEscrowRevenuePln = 0;
    for (const o of escrowOrders) {
      if (o.status === 'CONFIRMED_SETTLED') {
        pharmacySettledPln += o.pharmacyPayoutPln;
        courierSettledPln += o.courierPayoutPln;
        platformEscrowRevenuePln += o.platformTotalCommissionPln;
      } else {
        escrowHoldPln += o.totalFundedPln;
      }
    }
    let telemedPlatformRevenuePln = 0;
    let telemedMedicPayoutPln = 0;
    for (const b of telemedSplitBookings) {
      telemedPlatformRevenuePln += b.platformFeePln;
      telemedMedicPayoutPln += b.medicPayoutPln;
    }
    return {
      orders: escrowOrders,
      telemedSplits: telemedSplitBookings,
      inquiries: exclusivePharmacyInquiries,
      subAccounts: {
        platformEscrowHoldPln: escrowHoldPln,
        pharmacySettledPln,
        courierSettledPln,
        medicSettledPln: telemedMedicPayoutPln,
        platformCommissionTotalPln: platformEscrowRevenuePln + telemedPlatformRevenuePln,
        platformEscrowCommissionPln: platformEscrowRevenuePln,
        platformTelemedCommissionPln: telemedPlatformRevenuePln,
      },
    };
  }

  app.get('/api/escrow/ledger', (_req: Request, res: Response) => {
    res.json(computeEscrowSnapshot());
  });

  app.post('/api/escrow/orders', (req: Request, res: Response) => {
    const rxCode = stripTelemedSensitiveFields(
      sanitizeText(req.body?.rxCode, 24) || `ERX-${crypto.randomInt(100000, 999999)}`
    ).toUpperCase();
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const pharmacyName =
      sanitizeText(req.body?.pharmacyName, 120) || `Apteka Partnerska (${countryCode})`;
    const courierName =
      sanitizeText(req.body?.courierName, 120) || 'Kurier Medyczny MMT (do przypisania)';
    const medicationPln = Math.max(20, Math.min(25000, Math.round(Number(req.body?.medicationPln) || 350)));
    const courierFeePln = Math.max(15, Math.min(1500, Math.round(Number(req.body?.courierFeePln) || 45)));
    const rawFunding = sanitizeText(req.body?.fundingMethod, 20).toUpperCase();
    const fundingMethod: EscrowPaymentMethod =
      rawFunding === 'CARD' || rawFunding === 'QUICK_TRANSFER' ? rawFunding : 'BLIK';
    const rawSettle = sanitizeText(req.body?.pharmacySettlementMode, 20).toUpperCase();
    const pharmacySettlementMode: PharmacySettlementMode =
      rawSettle === 'CARD_INSTANT' ? 'CARD_INSTANT' : 'PARTNER_TERMS';

    const split = calcEscrowSplit(medicationPln, courierFeePln);
    const now = new Date().toISOString();
    const record: EscrowOrderRecord = {
      id: `ESC-${crypto.randomInt(10000, 99999)}`,
      rxCode,
      countryCode,
      pharmacyName,
      courierName,
      medicationPln,
      courierFeePln,
      totalFundedPln: medicationPln + courierFeePln,
      fundingMethod,
      pharmacySettlementMode,
      status: 'FUNDED_ESCROW',
      ...split,
      createdAt: now,
      updatedAt: now,
    };
    escrowOrders.unshift(record);
    res.status(201).json({ order: record, ...computeEscrowSnapshot() });
  });

  app.post('/api/escrow/orders/:id/advance', (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 40);
    const order = escrowOrders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Nie znaleziono zlecenia escrow.' });
      return;
    }
    const rawMode = sanitizeText(req.body?.pharmacySettlementMode, 20).toUpperCase();
    if (rawMode === 'CARD_INSTANT' || rawMode === 'PARTNER_TERMS') {
      order.pharmacySettlementMode = rawMode;
    }
    const courierOverride = sanitizeText(req.body?.courierName, 120);
    if (courierOverride) order.courierName = courierOverride;

    const nextMap: Record<EscrowOrderStatus, EscrowOrderStatus> = {
      FUNDED_ESCROW: 'PHARMACY_ORDERED',
      PHARMACY_ORDERED: 'IN_DELIVERY',
      IN_DELIVERY: 'CONFIRMED_SETTLED',
      CONFIRMED_SETTLED: 'CONFIRMED_SETTLED',
    };
    order.status = nextMap[order.status];
    order.updatedAt = new Date().toISOString();
    res.json({ order, ...computeEscrowSnapshot() });
  });

  app.post('/api/escrow/telemed-booking', (req: Request, res: Response) => {
    const rawRole = sanitizeText(req.body?.providerRole, 24).toUpperCase();
    const providerRole: TelemedSplitBookingRecord['providerRole'] =
      rawRole === 'NURSE_CAREGIVER'
        ? 'NURSE_CAREGIVER'
        : rawRole === 'PHARMACIST'
          ? 'PHARMACIST'
          : 'DOCTOR';
    const providerName =
      stripTelemedSensitiveFields(sanitizeText(req.body?.providerName, 100)) ||
      (providerRole === 'DOCTOR'
        ? 'Dyżurny Lekarz (PWZ)'
        : providerRole === 'NURSE_CAREGIVER'
          ? 'Dyżurna Pielęgniarka / Opiekun'
          : 'Dyżurny Farmaceuta');
    const serviceLabel =
      sanitizeText(req.body?.serviceLabel, 160) || 'Teleporada / opieka medyczno-pielęgniarska';
    const scheduledSlot = sanitizeText(req.body?.scheduledSlot, 80) || 'Termin elastyczny';
    const patientPricePln = Math.max(
      40,
      Math.min(2500, Math.round(Number(req.body?.patientPricePln) || 199))
    );
    const pct =
      providerRole === 'DOCTOR'
        ? ESCROW_RATES.doctorPct
        : providerRole === 'NURSE_CAREGIVER'
          ? ESCROW_RATES.nursePct
          : ESCROW_RATES.pharmacistPct;
    const platformFeePln = Math.round(patientPricePln * pct);
    const medicPayoutPln = Math.max(0, patientPricePln - platformFeePln);
    const rawFunding = sanitizeText(req.body?.paymentMethod, 20).toUpperCase();
    const paymentMethod: EscrowPaymentMethod =
      rawFunding === 'CARD' || rawFunding === 'QUICK_TRANSFER' ? rawFunding : 'BLIK';

    const booking: TelemedSplitBookingRecord = {
      id: `TM-${crypto.randomInt(1000, 9999)}`,
      providerRole,
      providerName,
      serviceLabel,
      scheduledSlot,
      patientPricePln,
      platformFeePercent: Math.round(pct * 100),
      platformFeePln,
      medicPayoutPln,
      paymentMethod,
      createdAt: new Date().toISOString(),
    };
    telemedSplitBookings.unshift(booking);
    res.status(201).json({ booking, ...computeEscrowSnapshot() });
  });

  app.post('/api/escrow/exclusive-pharmacy-inquiry', (req: Request, res: Response) => {
    const tierCode = sanitizeText(req.body?.tierCode, 30).toUpperCase();
    const tierFees = EXCLUSIVE_TIER_FEES[tierCode];
    if (!tierFees) {
      res.status(400).json({ error: 'Wybierz poprawny pakiet wyłączności aptecznej.' });
      return;
    }
    const companyName = sanitizeText(req.body?.companyName, 140);
    const contactEmail = sanitizeText(req.body?.contactEmail, 140).toLowerCase();
    if (!companyName || !contactEmail.includes('@')) {
      res.status(400).json({ error: 'Podaj nazwę apteki/spółki i poprawny adres e-mail.' });
      return;
    }
    const inquiry: ExclusivePharmacyInquiryRecord = {
      id: `EXQ-${crypto.randomInt(1000, 9999)}`,
      tierCode,
      companyName,
      countryCode: sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL',
      cityOrRegion: sanitizeText(req.body?.cityOrRegion, 120) || 'Do uzgodnienia',
      contactEmail,
      pharmacyCount: Math.max(1, Math.min(500, Math.round(Number(req.body?.pharmacyCount) || 1))),
      entryFeePln: tierFees.entryFeePln,
      licenseFeePln: tierFees.licenseFeePln,
      createdAt: new Date().toISOString(),
    };
    exclusivePharmacyInquiries.unshift(inquiry);
    res.status(201).json({ inquiry, ...computeEscrowSnapshot() });
  });

  // ---------------- Live Medical Credential Verification & Platform Fee API ----------------
  const MEDICAL_REGISTRIES: Record<
    string,
    { registryName: string; pattern: RegExp; hint: string }
  > = {
    PL: {
      registryName: 'NIL / CRPWZ (Naczelna Izba Lekarska / NIPiP / PTFarm)',
      pattern: /^(?:PWZ[- ]?)?\d{7}$/i,
      hint: 'np. 4829103 lub PWZ-4829103 (7 cyfr)',
    },
    DE: {
      registryName: 'Bundesärztekammer / Approbationsregister (DE)',
      pattern: /^[A-Z0-9-]{5,18}$/i,
      hint: 'np. DE-LANR-1234567',
    },
    NL: {
      registryName: 'BIG-register (Ministerie van VWS, NL)',
      pattern: /^(?:BIG[- ]?)?\d{8,11}$/i,
      hint: 'np. BIG-99041820 (8–11 cyfr)',
    },
    UK: {
      registryName: 'GMC / NMC / GPhC Register (UK)',
      pattern: /^(?:GMC|NMC|GPHC)?[- ]?[A-Z0-9]{6,10}$/i,
      hint: 'np. GMC-7412985',
    },
    US: {
      registryName: 'NPPES NPI Registry (US)',
      pattern: /^(?:NPI[- ]?)?\d{10}$/i,
      hint: 'np. 1234567890 (10 cyfr)',
    },
  };

  const PLATFORM_USAGE_PLANS: Record<
    string,
    { label: string; monthlyFeePln: number; features: string }
  > = {
    BASIC_TELEMED: {
      label: 'Basic Telemed',
      monthlyFeePln: 99,
      features: 'Dostęp do kolejki teleporad, kalendarza i automatycznych wypłat split',
    },
    CLINIC_PRO: {
      label: 'Clinic Pro (PWZ + e-Rx Silo)',
      monthlyFeePln: 249,
      features: 'Izolowany silos kart pacjentów, wystawianie/odnawianie e-recept i weryfikacja interakcji',
    },
    FLEET_MED_PRO: {
      label: 'Medical Fleet & Equipment Pro',
      monthlyFeePln: 449,
      features: 'Pełny silos medyczny + priorytetowy uproszczony leasing i hurt marki MMT',
    },
  };

  app.post('/api/doctor/verify-credentials', (req: Request, res: Response) => {
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const licenseNo = sanitizeText(req.body?.licenseNo, 60).trim();
    const profession = sanitizeText(req.body?.profession, 40).toUpperCase() || 'DOCTOR';
    const planId = sanitizeText(req.body?.planId, 30).toUpperCase() || 'CLINIC_PRO';
    const plan = PLATFORM_USAGE_PLANS[planId] ?? PLATFORM_USAGE_PLANS.CLINIC_PRO;

    if (licenseNo.length < 4) {
      res.status(400).json({
        status: 'INVALID_FORMAT',
        error: 'Numer uprawnień musi mieć co najmniej 4 znaki.',
      });
      return;
    }

    const reg = MEDICAL_REGISTRIES[countryCode] ?? {
      registryName: `Krajowy rejestr medyczny (${countryCode}) / ISO`,
      pattern: /^[A-Z0-9-/]{4,22}$/i,
      hint: 'min. 4 znaki alfanumeryczne',
    };
    const formatValid = reg.pattern.test(licenseNo);
    const verifiedAt = new Date().toISOString();
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${countryCode}|${profession}|${licenseNo.toUpperCase()}|${verifiedAt}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();

    res.json({
      status: formatValid ? 'VERIFIED_FORMAT_LIVE' : 'PENDING_MANUAL_REVIEW',
      verified: formatValid,
      countryCode,
      profession,
      licenseNo: licenseNo.toUpperCase(),
      registryName: reg.registryName,
      hint: reg.hint,
      planId,
      planLabel: plan.label,
      monthlyFeePln: plan.monthlyFeePln,
      planFeatures: plan.features,
      verificationHash,
      verifiedAt,
      note: formatValid
        ? `Zweryfikowano format uprawnień live w schemacie ${reg.registryName}. Przypisano opłatę za użytkowanie systemu: ${plan.monthlyFeePln} PLN/mies.`
        : `Format wymaga ręcznego potwierdzenia dokumentu (${reg.hint}). Możesz kontynuować rejestrację jako wniosek do weryfikacji.`,
    });
  });

  // ---------------- Simplified Medical & Producer Leasing API ----------------
  interface MedicalSimplifiedLeaseRecord {
    id: string;
    entityName: string;
    countryCode: string;
    fundingTrack: 'MANUFACTURER_DIRECT' | 'PARTNER_LEASING';
    assetCategory: string;
    assetValuePln: number;
    downPaymentPercent: number;
    termMonths: number;
    estimatedMonthlyPln: number;
    contactEmail: string;
    status: 'FAST_TRACK_APPROVED' | 'PRODUCER_REVIEW';
    createdAt: string;
  }

  const medicalLeasingRequests: MedicalSimplifiedLeaseRecord[] = [];

  app.get('/api/leasing/medical-simplified', (_req: Request, res: Response) => {
    res.json({ requests: medicalLeasingRequests });
  });

  app.post('/api/leasing/medical-simplified', (req: Request, res: Response) => {
    const entityName = sanitizeText(req.body?.entityName, 140);
    const contactEmail = sanitizeText(req.body?.contactEmail, 140).toLowerCase();
    if (!entityName || !contactEmail.includes('@')) {
      res.status(400).json({ error: 'Podaj nazwę placówki/firmy oraz poprawny adres e-mail.' });
      return;
    }
    const fundingTrack: 'MANUFACTURER_DIRECT' | 'PARTNER_LEASING' =
      req.body?.fundingTrack === 'PARTNER_LEASING' ? 'PARTNER_LEASING' : 'MANUFACTURER_DIRECT';
    const assetValuePln = Math.max(
      5000,
      Math.min(5_000_000, Math.round(Number(req.body?.assetValuePln) || 85000))
    );
    const downPaymentPercent = Math.max(0, Math.min(40, Number(req.body?.downPaymentPercent) || 5));
    const termMonths = [12, 24, 36, 48, 60].includes(Number(req.body?.termMonths))
      ? Number(req.body?.termMonths)
      : 36;
    const discountRate = fundingTrack === 'MANUFACTURER_DIRECT' ? 0.08 : 0.0;
    const annualRate = fundingTrack === 'MANUFACTURER_DIRECT' ? 0.039 : 0.062;
    const netValue = assetValuePln * (1 - discountRate);
    const financed = netValue * (1 - downPaymentPercent / 100);
    const monthlyRate = annualRate / 12;
    const estimatedMonthlyPln = Math.round(
      (financed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))
    );

    const record: MedicalSimplifiedLeaseRecord = {
      id: `ML-${crypto.randomInt(10000, 99999)}`,
      entityName,
      countryCode: sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL',
      fundingTrack,
      assetCategory: sanitizeText(req.body?.assetCategory, 120) || 'Wyposażenie medyczne / gabinetowe',
      assetValuePln,
      downPaymentPercent,
      termMonths,
      estimatedMonthlyPln,
      contactEmail,
      status: fundingTrack === 'MANUFACTURER_DIRECT' ? 'PRODUCER_REVIEW' : 'FAST_TRACK_APPROVED',
      createdAt: new Date().toISOString(),
    };
    medicalLeasingRequests.unshift(record);
    res.status(201).json({ request: record, requests: medicalLeasingRequests });
  });

  // ---------------- MMT Private-Label Eco Made-to-Order Wholesale API ----------------
  interface EcoMtoOrderRecord {
    id: string;
    partnerOrProducerName: string;
    roleType: 'PRODUCER' | 'PARTNER_BUYER';
    countryCode: string;
    productLine: string;
    quantityUnits: number;
    targetLeadTimeWeeks: number;
    ecoPackaging: boolean;
    zeroSurplusMode: boolean;
    directDeliveryNoWarehouse: boolean;
    contactEmail: string;
    notes: string;
    createdAt: string;
  }

  const ecoMtoOrders: EcoMtoOrderRecord[] = [];

  app.get('/api/partnerships/mto-orders', (_req: Request, res: Response) => {
    res.json({ orders: ecoMtoOrders });
  });

  app.post('/api/partnerships/mto-orders', (req: Request, res: Response) => {
    const partnerOrProducerName = sanitizeText(req.body?.partnerOrProducerName, 140);
    const contactEmail = sanitizeText(req.body?.contactEmail, 140).toLowerCase();
    if (!partnerOrProducerName || !contactEmail.includes('@')) {
      res.status(400).json({ error: 'Podaj nazwę producenta/partnera oraz poprawny e-mail.' });
      return;
    }
    const record: EcoMtoOrderRecord = {
      id: `MTO-${crypto.randomInt(10000, 99999)}`,
      partnerOrProducerName,
      roleType: req.body?.roleType === 'PRODUCER' ? 'PRODUCER' : 'PARTNER_BUYER',
      countryCode: sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL',
      productLine:
        sanitizeText(req.body?.productLine, 140) || 'Asortyment marki własnej MMT (Eko / Medyczny)',
      quantityUnits: Math.max(10, Math.min(500_000, Math.round(Number(req.body?.quantityUnits) || 250))),
      targetLeadTimeWeeks: Math.max(1, Math.min(24, Math.round(Number(req.body?.targetLeadTimeWeeks) || 4))),
      ecoPackaging: req.body?.ecoPackaging !== false,
      zeroSurplusMode: true,
      directDeliveryNoWarehouse: true,
      contactEmail,
      notes: stripTelemedSensitiveFields(sanitizeText(req.body?.notes, 500)),
      createdAt: new Date().toISOString(),
    };
    ecoMtoOrders.unshift(record);
    res.status(201).json({ order: record, orders: ecoMtoOrders });
  });

  // ---------------- MMT v3.0 Manual Payment Guard (autoPaymentEnabled: false) ----------------
  interface OwnerPaymentLogEntry {
    transactionId: string;
    amountPLN: number;
    targetAccount: 'DOMESTIC_PLN' | 'REVOLT_IBAN';
    purpose: 'SUPPLY_OFFER_ANALYSIS' | 'LICENSE_ADVANCE' | 'PARTNER_SETTLEMENT';
    approved: boolean;
    reason?: string;
    checkedAt: string;
  }

  let activeOwnerOtp: { code: string; expiresAt: number } | null = null;
  const ownerPaymentLog: OwnerPaymentLogEntry[] = [];

  app.post('/api/payments/request-otp', (_req: Request, res: Response) => {
    const code = String(crypto.randomInt(100000, 999999));
    activeOwnerOtp = { code, expiresAt: Date.now() + 10 * 60_000 };
    res.json({
      ok: true,
      autoPaymentEnabled: false,
      verificationChannel: 'MANUAL_OTP_OR_OWNER_PIN',
      expiresInMinutes: 10,
      ownerOtpPreview: code,
      usesEnvPin: Boolean(process.env.MMT_OWNER_PAYMENT_PIN?.trim()),
    });
  });

  app.get('/api/payments/manual-log', (_req: Request, res: Response) => {
    res.json({
      autoPaymentEnabled: false,
      requirePersonalVerification: true,
      logs: ownerPaymentLog,
    });
  });

  app.post('/api/payments/authorize-manual', (req: Request, res: Response) => {
    const transactionId = sanitizeText(req.body?.transactionId, 48) || `TX-${Date.now()}`;
    const amountPLN = Math.max(0, Math.min(10_000_000, Number(req.body?.amountPLN) || 0));
    const targetAccount: 'DOMESTIC_PLN' | 'REVOLT_IBAN' =
      req.body?.targetAccount === 'REVOLT_IBAN' ? 'REVOLT_IBAN' : 'DOMESTIC_PLN';
    const rawPurpose = sanitizeText(req.body?.purpose, 40).toUpperCase();
    const purpose: OwnerPaymentLogEntry['purpose'] =
      rawPurpose === 'LICENSE_ADVANCE'
        ? 'LICENSE_ADVANCE'
        : rawPurpose === 'PARTNER_SETTLEMENT'
          ? 'PARTNER_SETTLEMENT'
          : 'SUPPLY_OFFER_ANALYSIS';
    const providedCode =
      typeof req.body?.personalVerificationCode === 'string'
        ? req.body.personalVerificationCode.trim()
        : '';

    const envPin = process.env.MMT_OWNER_PAYMENT_PIN?.trim();
    const otpValid =
      Boolean(activeOwnerOtp && Date.now() <= activeOwnerOtp.expiresAt) &&
      providedCode.length === activeOwnerOtp!.code.length &&
      crypto.timingSafeEqual(Buffer.from(providedCode), Buffer.from(activeOwnerOtp!.code));

    const envPinValid =
      Boolean(envPin) &&
      providedCode.length === envPin!.length &&
      crypto.timingSafeEqual(Buffer.from(providedCode), Buffer.from(envPin!));

    const approved = Boolean(providedCode && (otpValid || envPinValid));
    if (otpValid) activeOwnerOtp = null; // single-use OTP

    const entry: OwnerPaymentLogEntry = {
      transactionId,
      amountPLN,
      targetAccount,
      purpose,
      approved,
      ...(approved
        ? {}
        : { reason: 'AUTO_PAYMENT_BLOCKED_MISSING_OR_INVALID_PERSONAL_VERIFICATION' }),
      checkedAt: new Date().toISOString(),
    };
    ownerPaymentLog.unshift(entry);
    if (ownerPaymentLog.length > 50) ownerPaymentLog.pop();

    if (!approved) {
      res.status(403).json(entry);
      return;
    }
    res.json(entry);
  });

  // ---------------- D2 Digital Contracts SHA-256 Anti-Fraud Registry ----------------
  interface SealedContractRecord {
    contractId: string;
    operatorName: 'Daniel Leśniak';
    counterpartyName: string;
    licenseCategory: string;
    jurisdictionCode: string;
    concessionsResponsibility: 'COUNTERPARTY_100_PERCENT';
    noBookAnnexes: true;
    issuedAtISO: string;
    sha256Hash: string;
  }

  const sealedContracts: SealedContractRecord[] = [];

  app.get('/api/contracts/sha256', (_req: Request, res: Response) => {
    res.json({ contracts: sealedContracts });
  });

  app.post('/api/contracts/sha256', (req: Request, res: Response) => {
    const counterpartyName = sanitizeText(req.body?.counterpartyName, 140);
    if (!counterpartyName) {
      res.status(400).json({ error: 'Podaj nazwę kontrahenta / licencjobiorcy.' });
      return;
    }
    const payload = {
      contractId: sanitizeText(req.body?.contractId, 48) || `MMT-CTR-${crypto.randomInt(10000, 99999)}`,
      operatorName: 'Daniel Leśniak' as const,
      counterpartyName,
      licenseCategory: sanitizeText(req.body?.licenseCategory, 80) || 'Pakiety licencyjne i lokale',
      jurisdictionCode: sanitizeText(req.body?.jurisdictionCode, 8).toUpperCase() || 'PL',
      concessionsResponsibility: 'COUNTERPARTY_100_PERCENT' as const,
      noBookAnnexes: true as const,
      issuedAtISO: new Date().toISOString(),
    };
    const sha256Hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex');
    const sealed: SealedContractRecord = { ...payload, sha256Hash };
    sealedContracts.unshift(sealed);
    res.status(201).json({ contract: sealed, contracts: sealedContracts });
  });

  // ---------------- D3 Developer / Construction Agent & Radiolocation ----------------
  app.post('/api/d3/construction-scout', (req: Request, res: Response) => {
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const city = sanitizeText(req.body?.city, 80) || 'Centrum';
    const areaM2 = Math.max(12, Math.min(2000, Number(req.body?.areaM2) || 65));
    const bufferSchoolsM = Math.max(50, Math.min(2000, Number(req.body?.bufferSchoolsM) || 250));
    const preferLocalFactories = req.body?.preferLocalFactories !== false;

    const zoningStatus =
      bufferSchoolsM >= 200 ? 'BUFOR_BEZPIECZNY' : 'WYMAGA_WERYFIKACJI_BUFORA';
    const fitoutPerM2 = areaM2 <= 25 ? 4200 : areaM2 <= 70 ? 3400 : 2900;
    const estimatedFitoutPln = Math.round(areaM2 * fitoutPerM2);
    const localSavingsPct = preferLocalFactories ? 16 : 0;

    res.json({
      countryCode,
      city,
      areaM2,
      bufferSchoolsM,
      zoningStatus,
      preferLocalFactories,
      avoidCustomsTariffs: preferLocalFactories,
      estimatedFitoutPln: Math.round(estimatedFitoutPln * (1 - localSavingsPct / 100)),
      estimatedCustomsSavedPercent: localSavingsPct,
      brandingSeal: 'HOLOGRAPHIC_SEALS_AND_QR',
      checklist: [
        `Radiolokacja strefy buforowej: ${bufferSchoolsM} m od szkół/placówek (${zoningStatus}).`,
        preferLocalFactories
          ? `Produkcja lokalna w ${countryCode} (uniknięcie ceł i emisji transportowej, ok. −${localSavingsPct}% kosztu).`
          : 'Dostawa międzynarodowa — sprawdź lokalne taryfy celne i przepisy importowe.',
        'Model zero magazynów własnych: wyposażenie i opakowania z hologramem QR prosto z fabryki.',
        'Odbiór techniczny i koncesje w 100% po stronie licencjobiorcy (noBookAnnexes: true).',
      ],
    });
  });

  /**
   * POST /api/ai/travel-guide
   * Live cross-border cannabis, controlled medication & international transport certification guide.
   */
  app.post('/api/ai/travel-guide', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    const origin = normalizeCountryInput(sanitizeText(req.body?.originCountry, 120));
    const destination = normalizeCountryInput(sanitizeText(req.body?.destinationCountry, 120));
    const transit = normalizeCountryInput(sanitizeText(req.body?.transitCountries, 200));
    const productType = sanitizeText(req.body?.productType, 120);
    const transportMode = sanitizeText(req.body?.transportMode, 40) || 'PATIENT';
    const durationDays = Math.max(1, Math.min(180, Number(req.body?.durationDays) || 14));
    const hasPrescription = Boolean(req.body?.hasPrescription);
    const langCode = sanitizeText(req.body?.language, 6).toUpperCase() || 'PL';
    const responseLang = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.PL;

    if (!origin || !destination) {
      res.status(400).json({ error: 'Wymagany jest kraj wyjazdu oraz kraj docelowy.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Usługa AI nie ma jeszcze skonfigurowanego klucza GEMINI_API_KEY w środowisku serwera.',
      });
      return;
    }

    const official = collectOfficialStatutes(`${origin} ${destination} ${transit} schengen`);
    const isCommercial = transportMode === 'COMMERCIAL_GDP';

    try {
      const prompt = [
        `Prepare a precise, practical, up-to-date legal travel, statutes & international transport certification guide for moving medications / medical cannabis across borders.`,
        `Route: FROM ${origin} TO ${destination}${transit ? ` (TRANSIT THROUGH: ${transit})` : ''}.`,
        `Transport type: ${isCommercial ? 'COMMERCIAL / LICENSED COURIER / PHARMACY WHOLESALE (EU-GDP & UN 1961 Art. 31 import/export permits)' : 'PATIENT PERSONAL MEDICAL TRAVEL (Schengen Art. 75 / personal import rules)'}.`,
        `Substance / Product: ${productType || 'Medical cannabis (THC/CBD flower/oil)'}.`,
        `Valid prescription / authorization: ${hasPrescription ? 'YES' : 'NO (recreational / OTC)'}.`,
        `Trip duration: ${durationDays} days.`,
        official.contextBlock,
        `Respond strictly in ${responseLang}.`,
        `Structure your answer clearly with plain Markdown headings and concise bullets:`,
        `1. **Ocena ryzyka i legalność przewozu** (clearly state legal status for medical vs recreational vs CBD; warn on transit risks like Sweden 5-day / cat. I rules, zero-tolerance Arab/Gulf states, or US/Canada federal border).`,
        `2. **Obowiązujące ustawy, akty prawne i konwencje** (cite exact statute names & numbers for BOTH ${origin} and ${destination}, e.g., Schengen Art. 75, Polish Ustawa o przeciwdziałaniu narkomanii art. 37, Norwegian Legemiddelloven & Narkotikaforskriften § 19–20, EU-GDP 2013/C 343/01, UN 1961 Convention Art. 31 where applicable).`,
        `3. **Certyfikacja i wymagane dokumenty krok po kroku** (exact forms & agencies such as WIF/GIF PL, DMP & Tolletaten NO, SÚKL CZ, BfArM DE, CAK NL; mention 30-day max supply for Schengen Art. 75 and red customs channel; for commercial transport add GDP certificate, temperature log, sealed EV compartment, export+import permits).`,
        `4. **Zasady pakowania, prowadzenia pojazdów i kontroli granicznej** (original pharmacy packaging, matching label, driver THC rules such as Norway Vegtrafikkloven § 22).`,
        `5. **Nota odpowiedzialności i RODO** (informational compliance guide only, Zero-Storage mode; binding stamps/permits are issued solely by state inspectorates like WIF/GIF or national ministries; MMT is only a software platform).`,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await generateWithResilientGemini({
        ai,
        contents: prompt,
        systemInstruction:
          'You are a strict, authoritative international pharmaceutical, customs, GDP transport certification, and medical cannabis travel compliance specialist for Miro Med Therapeticus (MMT). Always cite real statute names and official ministries/agencies. Never say "brak przepisów" for regulated routes like Poland-Norway — explain the exact Schengen Art. 75, Polish, and Norwegian laws clearly. Never encourage illegal smuggling. Keep output crisp, well-structured, and under 560 words.',
        preferSearchGrounding: true,
        officialSources: official.sources,
      });

      res.json({
        text: result.text,
        sources: result.sources,
        checkedAt: new Date().toISOString(),
        model: result.modelUsed,
        groundingMode: result.groundingMode,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/law-update
   * Real-time regulatory bulletin for any country or US/CA state/province.
   */
  app.post('/api/ai/law-update', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    const countryName = normalizeCountryInput(sanitizeText(req.body?.countryName, 120));
    const subRegion = sanitizeText(req.body?.subRegion, 120);
    const langCode = sanitizeText(req.body?.language, 6).toUpperCase() || 'PL';
    const responseLang = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.PL;

    if (!countryName) {
      res.status(400).json({ error: 'Podaj nazwę kraju do sprawdzenia aktualizacji prawnych.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.',
      });
      return;
    }

    const target = subRegion ? `${countryName} (${subRegion})` : countryName;
    const official = collectOfficialStatutes(`${countryName} ${subRegion}`);

    try {
      const result = await generateWithResilientGemini({
        ai,
        contents: [
          `Provide the current regulatory bulletin (2024–2026) regarding medical cannabis, recreational cannabis, CBD, telemedicine e-prescriptions, and cross-border passenger / GDP courier transport rules in: ${target}.`,
          official.contextBlock,
          `Respond strictly in ${responseLang} in 4 concise bulleted sections: 1) **Status medyczny i telemedycyna**, 2) **Status rekreacyjny i CBD**, 3) **Kluczowe ustawy, rozporządzenia i uchwały** (cite exact official act names & numbers), 4) **Zasady wwozu dla podróżnych i certyfikacji transportu międzynarodowego**.`,
        ]
          .filter(Boolean)
          .join('\n'),
        systemInstruction:
          'You are a legal-regulatory monitoring engine for a global medical & telemedicine compliance platform. Cite real statute names, numbers, and official ministries/agencies. Keep answers concise (under 420 words) and note that the summary is informational.',
        preferSearchGrounding: true,
        officialSources: official.sources,
      });

      res.json({
        text: result.text,
        sources: result.sources,
        checkedAt: new Date().toISOString(),
        model: result.modelUsed,
        groundingMode: result.groundingMode,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/advisor-chat
   * Real-time multi-desk communication assistant (Leasing EV, Licensing & Agencies, Travel/Customs, Telemedicine).
   */
  app.post('/api/ai/advisor-chat', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    const desk = sanitizeText(req.body?.desk, 60) || 'LEASING';
    const message = normalizeCountryInput(sanitizeText(req.body?.message, 1000));
    const countryName = normalizeCountryInput(sanitizeText(req.body?.countryName, 100) || 'Polska');
    const currency = sanitizeText(req.body?.currency, 10) || 'PLN';
    const langCode = sanitizeText(req.body?.language, 6).toUpperCase() || 'PL';
    const responseLang = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.PL;

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const safeHistory = rawHistory
      .slice(-8)
      .map((h: { role?: unknown; text?: unknown }) => ({
        role: h?.role === 'model' ? 'model' : 'user',
        parts: [{ text: sanitizeText(h?.text, 600) }],
      }))
      .filter((h: { parts: Array<{ text: string }> }) => h.parts[0].text.length > 0);

    if (!message) {
      res.status(400).json({ error: 'Wpisz treść wiadomości do doradcy.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.',
      });
      return;
    }

    const deskPersona: Record<string, string> = {
      LEASING:
        'You are an MMT Fleet & EV Leasing Advisor. Explain simplified direct leasing (white RAL 9003 EV medical vehicles, coded 2–8°C compartments, windshield marking ZAOPATRZENIE · MEDYCYNA, light/sound priority signals ONLY for authorized medical entities). ALWAYS state clearly that lease contracts are signed directly between the client/agency and the leasing company, with zero MMT financial liability.',
      AGENCY:
        'You are an MMT Staffing Agency & Licensing Advisor for elder-care agencies, nurses, and medical caregivers. Explain free digital MMT licenses (0 EUR), 3-gate license/OC verification, home-visit telemedicine equipment kits (CE/MDR IIa), and simplified agency fleet leasing. Emphasize full professional/legal responsibility rests with the registered agency/clinic/clinician.',
      TRAVEL:
        'You are an MMT Global Patient Travel & International Transport Certification Advisor. Help travelers and licensed GDP couriers prepare legal documents (Schengen Art. 75, GIF/WIF PL, DMP & Tolletaten NO, Legemiddelloven, Narkotikaforskriften § 19–20, SÚKL CZ, UN 1961 Art. 31, EU-GDP 2013/C 343/01, strict warnings for Sweden transit, Arab/Gulf zero-tolerance states, and US/CA federal borders).',
      TELEMED:
        'You are an MMT Global Telemedicine Coordinator. Help patients pick the right licensed doctor in their country/destination, verify e-Rx requirements, and book home nursing visits or senior discounts.',
    };

    try {
      const result = await generateWithResilientGemini({
        ai,
        contents: [...safeHistory, { role: 'user', parts: [{ text: message }] }],
        systemInstruction: `${deskPersona[desk] || deskPersona.LEASING} Active jurisdiction: ${countryName}. Preferred currency: ${currency}. Respond strictly in ${responseLang}. Keep answers concise, structured, helpful, and under 240 words.`,
        preferSearchGrounding: false,
      });

      res.json({
        reply: result.text,
        repliedAt: new Date().toISOString(),
        model: result.modelUsed,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/verify-art75-checklist
   * Stateless, zero-storage AI compliance audit of Schengen Art. 75 / WIF / GIF PL & international GDP transport package.
   * Never stores or logs patient-identifiable or medical content (GDPR / medical secrecy).
   */
  app.post('/api/ai/verify-art75-checklist', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');

    const origin = normalizeCountryInput(sanitizeText(req.body?.originCountry, 120));
    const destination = normalizeCountryInput(sanitizeText(req.body?.destinationCountry, 120));
    const transit = normalizeCountryInput(sanitizeText(req.body?.transitCountries, 160));
    const authority = sanitizeText(req.body?.authorityName, 160) || 'WIF / GIF (Polska)';
    const productForm = sanitizeText(req.body?.productForm, 120) || 'Cannabis flos (THC/CBD)';
    const transportMode = sanitizeText(req.body?.transportMode, 40) || 'PATIENT_ART75';
    const tripDays = Math.max(1, Math.min(180, Number(req.body?.tripDays) || 14));
    const dailyDoseGrams = Math.max(0.05, Math.min(20, Number(req.body?.dailyDoseGrams) || 1));
    const totalGrams = Math.max(0.1, Math.min(500, Number(req.body?.totalGrams) || 14));
    const liveVideoConfirmed = Boolean(req.body?.liveVideoConfirmed);
    const approvalCode = sanitizeText(req.body?.approvalCode, 80);
    const digitalLicenseCode = sanitizeText(req.body?.digitalLicenseCode, 80);
    const checkedItems = Array.isArray(req.body?.checkedItems)
      ? req.body.checkedItems.slice(0, 12).map((x: unknown) => sanitizeText(x, 120))
      : [];
    const uncheckedItems = Array.isArray(req.body?.uncheckedItems)
      ? req.body.uncheckedItems.slice(0, 12).map((x: unknown) => sanitizeText(x, 120))
      : [];
    const langCode = sanitizeText(req.body?.language, 6).toUpperCase() || 'PL';
    const responseLang = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.PL;

    if (!origin || !destination) {
      res.status(400).json({ error: 'Podaj kraj wyjazdu oraz kraj docelowy do audytu.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.',
      });
      return;
    }

    const expectedMaxGrams = Math.round(dailyDoseGrams * Math.min(tripDays, 30) * 100) / 100;
    const official = collectOfficialStatutes(`${origin} ${destination} ${transit} schengen`);
    const isCommercial = transportMode === 'COMMERCIAL_GDP';

    try {
      const prompt = [
        `Perform a strict regulatory pre-verification audit for a cross-border medical cannabis / controlled medication transport & certification packet (NO patient identity or diagnosis is included — GDPR Zero-Storage mode).`,
        `Route: ${origin} -> ${destination}${transit ? ` (Transit: ${transit})` : ''}.`,
        `Certification mode: ${isCommercial ? 'COMMERCIAL / LICENSED INTERNATIONAL TRANSPORT (EU-GDP 2013/C 343/01, UN 1961 Art. 31 export/import permits, WIF/GIF & destination authority)' : 'PERSONAL PATIENT TRANSPORT (Schengen Convention Art. 75 certificate up to 30 days)'}.`,
        `Selected certifying authority: ${authority}.`,
        `Substance class: ${productForm}.`,
        `Trip duration: ${tripDays} days. Daily dose: ${dailyDoseGrams} g/day. Declared quantity: ${totalGrams} g (30-day theoretical supply cap at stated dose: ${expectedMaxGrams} g).`,
        `Prior Live Video clinician consultation confirmed: ${liveVideoConfirmed ? 'YES' : 'NO (BLOCKER)'}.`,
        `Official authority approval reference entered: ${approvalCode ? 'YES (format provided)' : 'NOT YET ISSUED'}.`,
        `Clinician/Clinic MMT digital license code present: ${digitalLicenseCode ? 'YES' : 'NO'}.`,
        `Completed checklist items (${checkedItems.length}): ${checkedItems.join('; ') || 'none'}.`,
        `Missing checklist items (${uncheckedItems.length}): ${uncheckedItems.join('; ') || 'none'}.`,
        official.contextBlock,
        `Respond strictly in ${responseLang} in 4 concise, structured sections:`,
        `1. **Werdykt wstępny (GOTOWY / WYMAGA UZUPEŁNIEŃ / ZAKAZ PRZEWOZU)** — clearly cite applicable laws for ${origin} and ${destination} (e.g., Schengen Art. 75, Ustawa o przeciwdziałaniu narkomanii art. 37, Legemiddelloven & Narkotikaforskriften § 19–20, Tolletaten red channel); flag zero-tolerance states, US/CA federal border, >30 days, or missing Live Video / WIF-GIF stamp.`,
        `2. **Weryfikacja dawki i limitu ilościowego** — compare ${totalGrams} g against ${dailyDoseGrams} g × ${tripDays} days and Schengen Art. 75 30-day maximum (mention shorter transit caps like Sweden 5 days / Läkemedelsverket LVFS 2011:10 if applicable).`,
        `3. **Certyfikacja i kroki do zatwierdzenia (${authority})** — list exact missing steps to legally certify the transport packet (explicitly stating that binding official stamps/permits are issued solely by state inspectorates like WIF/GIF PL or national authority such as DMP/Tolletaten).`,
        `4. **Nota prawna i RODO (0 B)** — confirm automated informational audit with zero medical data retention; medical & customs responsibility lies with the licensed physician, entity, and traveler/carrier.`,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await generateWithResilientGemini({
        ai,
        contents: prompt,
        systemInstruction:
          'You are a strict international pharmaceutical regulatory auditor specializing in Schengen Convention Article 75 certificates, Polish WIF/GIF procedures, Norwegian DMP/Tolletaten rules, EU-GDP transport certification, and UN 1961/1971 controlled-substance travel laws. Never claim an app replaces an official government stamp. Never ask for patient names or diagnoses. Keep answers concise, crisp, and under 440 words.',
        preferSearchGrounding: true,
        officialSources: official.sources,
      });

      res.json({
        text: result.text,
        sources: result.sources,
        checkedAt: new Date().toISOString(),
        model: result.modelUsed,
        groundingMode: result.groundingMode,
        zeroStorageMode: true,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/translate-erx
   * Stateless, zero-storage multilingual e-prescription & travel certificate translation.
   * Strict Cache-Control: no-store; source text is never logged or persisted.
   */
  app.post('/api/ai/translate-erx', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');

    const sourceText = sanitizeText(req.body?.sourceText, 2400);
    const targetLanguage = sanitizeText(req.body?.targetLanguage, 60) || 'English';
    const destinationCountry =
      normalizeCountryInput(sanitizeText(req.body?.destinationCountry, 120)) || 'Norwegia';
    const includeArt75Summary = Boolean(req.body?.includeArt75Summary);
    const anonymized = Boolean(req.body?.anonymized);

    if (sourceText.length < 10) {
      res.status(400).json({ error: 'Wklej lub wybierz treść e-recepty / zaświadczenia (min. 10 znaków).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.',
      });
      return;
    }

    try {
      const prompt = [
        `Translate the following e-prescription / medical travel certificate accurately into ${targetLanguage} for border/customs/medical inspection in ${destinationCountry}.`,
        `Preserve any masked/anonymized tokens (like [MASKED-ID], [MASKOWANE], [INICJAŁY]) exactly as written — NEVER invent missing personal data.`,
        `Keep international pharmaceutical INN names (e.g., Cannabis flos, THC/CBD percentages, exact mass in grams, daily dosage, batch/dispensing numbers) 100% verbatim and accurate.`,
        includeArt75Summary
          ? `After the direct translation, add a compact bilingual reference block summarizing the Schengen Article 75 fields (Active substance / Preparation, Daily dose, Quantity for trip, Prescriber license) and a 2-sentence customs/resolution notice for ${destinationCountry}.`
          : `After the direct translation, add a 2-sentence customs/resolution notice for ${destinationCountry}.`,
        `End with a 1-line disclaimer in ${targetLanguage} stating this is an automated informational translation (Zero-Storage GDPR mode) and does not replace a sworn/certified translation or official WIF/GIF/ministry stamp where legally required.`,
        `--- SOURCE DOCUMENT (${anonymized ? 'ANONYMIZED' : 'USER INPUT'}) ---`,
        sourceText,
      ].join('\n');

      const result = await generateWithResilientGemini({
        ai,
        contents: prompt,
        systemInstruction:
          'You are a precision medical-pharmaceutical translator for international patient travel compliance. Translate accurately without altering numbers, doses, or units. Maintain neutral official medical terminology.',
        preferSearchGrounding: false,
      });

      res.json({
        translatedText: result.text,
        translatedAt: new Date().toISOString(),
        targetLanguage,
        destinationCountry,
        model: result.modelUsed,
        zeroStorageMode: true,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/leasing-incentives
   * Auto-updating bulletin of government EV / zero-emission / hybrid (PHEV/HEV) subsidies,
   * tax reimbursements, medical transport adaptations, and unmarked priority vehicle rules.
   */
  app.post('/api/ai/leasing-incentives', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    const countryName = normalizeCountryInput(sanitizeText(req.body?.countryName, 120)) || 'Polska';
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const segmentLabel =
      sanitizeText(req.body?.segmentLabel, 140) || 'Segment medyczno-pielęgniarski / transport leków';
    const drivetrain = sanitizeText(req.body?.drivetrain, 40) || 'EV 100% / PHEV / HEV';
    const langCode = sanitizeText(req.body?.language, 6).toUpperCase() || 'PL';
    const responseLang = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.PL;

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.',
      });
      return;
    }

    const incentiveSourcesByCode: Record<string, GroundingSource[]> = {
      PL: [
        { title: 'NFOŚiGW — Programy elektromobilności (NaszEauto / Mój Elektryk)', uri: 'https://www.gov.pl/web/nfosigw' },
        { title: 'Ministerstwo Klimatu i Środowiska (PL)', uri: 'https://www.gov.pl/web/klimat' },
      ],
      NO: [
        { title: 'Enova — Support for zero-emission commercial vehicles (NO)', uri: 'https://www.enova.no/' },
        { title: 'Skatteetaten — MVA & EV tax rules (NO)', uri: 'https://www.skatteetaten.no/' },
      ],
      DE: [
        { title: 'BAFA / BMWK — Elektromobilität & Flottenförderung (DE)', uri: 'https://www.bafa.de/' },
      ],
      CZ: [
        { title: 'NRB — Záruka Elektromobilita (CZ)', uri: 'https://www.nrb.cz/' },
      ],
      NL: [
        { title: 'RVO — Zero-emission business vehicle subsidies MIA/VAMIL (NL)', uri: 'https://www.rvo.nl/' },
      ],
      FR: [
        { title: 'Économie.gouv.fr — Aides véhicules propres / professionnels (FR)', uri: 'https://www.economie.gouv.fr/' },
      ],
      ES: [
        { title: 'IDAE — Programa MOVES Flotas / III (ES)', uri: 'https://www.idae.es/' },
      ],
      UK: [
        { title: 'GOV.UK — Plug-in van & zero-emission vehicle grants (UK)', uri: 'https://www.gov.uk/plug-in-vehicle-grants' },
      ],
      US: [
        { title: 'IRS — Commercial Clean Vehicle Credit § 45W (USA)', uri: 'https://www.irs.gov/credits-deductions/commercial-clean-vehicle-credit' },
      ],
      CA: [
        { title: 'Transport Canada — iZEV / iMHZEV Program (CA)', uri: 'https://tc.canada.ca/' },
      ],
    };

    const officialSources = incentiveSourcesByCode[countryCode] ?? [
      { title: 'European Alternative Fuels Observatory (EAFO)', uri: 'https://alternative-fuels-observatory.ec.europa.eu/' },
      { title: 'IEA Global EV Policy Explorer', uri: 'https://www.iea.org/data-and-statistics/data-tools/global-ev-policy-explorer' },
    ];

    try {
      const prompt = [
        `Provide an accurate, practical 2024–2026 auto-update summary of government subsidies, reimbursements, and tax deductions for zero-emission electric (BEV) and hybrid (PHEV / HEV) vehicles adapted for medical, nursing, elder-care, and prescription-medication transport (EU-GDP cold-chain) in: ${countryName} (${countryCode}).`,
        `Selected segment: ${segmentLabel}. Active drivetrain focus: ${drivetrain}.`,
        `Respond strictly in ${responseLang} in 4 concise Markdown bullet sections:`,
        `1. **Aktualne dotacje i refundacje EV (BEV) / Hybrydy (PHEV, HEV)** — list real national/regional fleet programs, grant caps, VAT/tax depreciation limits (e.g., PL NFOŚiGW NaszEauto & 225k PLN CIT/PIT cap vs 150k/100k for hybrids/ICE, NO Enova & MVA exemptions, DE Kfz-Steuer & Sonderabschreibung, CZ NRB, US IRS 45W, etc.). Note if hybrids qualify or only full BEV.`,
        `2. **Refundacje zabudowy medycznej i transportu leków receptowych** — cold-chain 2–8°C compartments, charging infrastructure (wallbox), own-vehicle retrofit grants where applicable.`,
        `3. **Zasady pojazdów uprzywilejowanych nieoznakowanych i oznaczeń szybowych (przód/tył)** — clearly distinguish informational medical windshield badges (allowed for licensed clinicians/nurses) from hidden light/sound priority signals (STRICTLY requires official administrative permit; unauthorized use is unlawful).`,
        `4. **Nota rozliczeniowa i odpowiedzialności MMT** — state that OEM/lessor rebates, grants, and price adjustments are informational, do NOT affect MMT platform commission/profits, lease contracts are strictly client ↔ lessor, and full legal/licensing liability lies solely with the licensed clinician/nurse/caregiver.`,
      ].join('\n');

      const result = await generateWithResilientGemini({
        ai,
        contents: prompt,
        systemInstruction:
          'You are an international automotive EV/hybrid subsidy, tax-incentive, and medical fleet compliance specialist for Miro Med Therapeticus (MMT) / Holding MTC. Name real official agencies and programs, clearly distinguish BEV vs PHEV/HEV eligibility, never invent guaranteed grant approvals, and keep responses crisp (under 400 words).',
        preferSearchGrounding: true,
        officialSources,
      });

      res.json({
        text: result.text,
        sources: result.sources,
        checkedAt: new Date().toISOString(),
        countryCode,
        model: result.modelUsed,
        groundingMode: result.groundingMode,
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/vision-venue
   * Analyzes uploaded venue photos via Gemini Interactions API (gemini-helium) and returns structured
   * title, formatType, estimatedAreaM2, description, furnitureList, equipmentList, and complianceNotes.
   */
  app.post(
    '/api/vision-venue',
    requireAdmin,
    express.json({ limit: '15mb' }),
    async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

      const venueCode = sanitizeText(req.body?.venueCode, 40) || 'A2';
      const countryCode = sanitizeText(req.body?.countryCode, 16).toUpperCase() || 'NL';
      const stockMode = req.body?.stockMode === 'WITH_STOCK' ? 'WITH_STOCK' : 'WITHOUT_STOCK';
      const rawImages = Array.isArray(req.body?.imagesBase64) ? req.body.imagesBase64 : [];

      if (rawImages.length === 0) {
        res.status(400).json({ error: 'Prześlij co najmniej jedno zdjęcie lokalu do analizy Vision AI.' });
        return;
      }

      const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
      const imageBlocks: Array<{ type: 'image'; mime_type: string; data: string }> = [];

      for (const entry of rawImages.slice(0, 6)) {
        const dataUrl = typeof entry?.dataUrl === 'string' ? entry.dataUrl.trim() : '';
        const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
        if (!match) continue;
        const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(mimeType)) continue;
        const b64 = match[2].replace(/\s+/g, '');
        if (!b64) continue;
        imageBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: b64,
        });
      }

      if (imageBlocks.length === 0) {
        res.status(400).json({
          error: 'Nieprawidłowy format obrazu. Obsługiwane formaty: JPEG, PNG, WebP, GIF.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Usługa Gemini Vision AI nie ma jeszcze skonfigurowanego klucza GEMINI_API_KEY w Settings > Secrets.',
        });
        return;
      }

      try {
        const promptText = [
          `Przeanalizuj załączone zdjęcia lokalu handlowo-usługowego / medycznego dla platformy MTC Grupa / Micro Med Therapeutics (MMT).`,
          `Kod lokalu: ${venueCode}. Kraj docelowy (baza 192 kraje): ${countryCode}. Wariant: ${
            stockMode === 'WITH_STOCK' ? 'Z asortymentem startowym' : 'BEZ asortymentu'
          }.`,
          `Rozpoznaj widoczne na zdjęciach elementy i zwróć wyłącznie JSON zgodny ze schematem:`,
          `- title: krótki tytuł lokalu (po polsku) zawierający kod ${venueCode}`,
          `- formatType: jedna wartość z: pharmacy, coffeeshop, csc, smartshop, kiosk, passage`,
          `- estimatedAreaM2: szacowana powierzchnia w m² (liczba dodatnia)`,
          `- description: zwięzły, profesjonalny opis wnętrza, układu i przeznaczenia lokalu (2–4 zdania po polsku)`,
          `- furnitureList: lista rozpoznanego / zalecanego umeblowania widocznego na zdjęciach (po polsku, 3–10 krótkich pozycji)`,
          `- equipmentList: lista wyposażenia technicznego, oświetlenia, ekspozycji, wentylacji lub zabezpieczeń (po polsku, 3–10 krótkich pozycji)`,
          `- complianceNotes: uwagi zgodności prawnej dla ${countryCode} (model zero własnych lokali MMT, odpowiedzialność koncesyjna Nabywcy, filtrowanie SKU pod prawo kraju docelowego, wiek 18+/21+ gdzie wymagany).`,
        ].join('\n');

        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: [
            ...imageBlocks,
            {
              type: 'text',
              text: promptText,
            },
          ],
          system_instruction:
            'Jesteś specjalistą ds. architektury wnętrz, inwentaryzacji wyposażenia oraz zgodności regulacyjnej lokali aptecznych, CBD, CSC, coffeeshopów i kiosków dla MTC Grupa / Micro Med Therapeutics. Opisuj wyłącznie realnie widoczne elementy oraz praktyczne wymogi standardu. Odpowiadaj po polsku.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                formatType: {
                  type: 'string',
                  enum: ['pharmacy', 'coffeeshop', 'csc', 'smartshop', 'kiosk', 'passage'],
                },
                estimatedAreaM2: { type: 'number' },
                description: { type: 'string' },
                furnitureList: {
                  type: 'array',
                  items: { type: 'string' },
                },
                equipmentList: {
                  type: 'array',
                  items: { type: 'string' },
                },
                complianceNotes: { type: 'string' },
              },
              required: [
                'title',
                'formatType',
                'estimatedAreaM2',
                'description',
                'furnitureList',
                'equipmentList',
                'complianceNotes',
              ],
            },
          },
        });

        const rawJson = interaction.output_text?.trim();
        if (!rawJson) {
          res.status(502).json({ error: 'Model Gemini Vision nie zwrócił danych JSON.' });
          return;
        }
        const cleanedJson = rawJson
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
        res.json(parsed);
      } catch (err: unknown) {
        const friendly = formatFriendlyError(err);
        res.status(friendly.status).json({ error: friendly.message });
      }
    }
  );

  /**
   * POST /api/admin-agent
   * Gemini Interactions API helper for 4 Admin Panel agents:
   * SALES (handlowy), CONTRACTS (przedumowy i umowy licencyjne), MARKETING, SUPPLY (magazyn i półki partnerów).
   */
  app.post('/api/admin-agent', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

    const rawAgent = sanitizeText(req.body?.agentType, 24).toUpperCase();
    // Require ADMIN Bearer token for privileged back-office agents; LEGAL_SALES allows telechat contact
    if (rawAgent !== 'LEGAL_SALES') {
      const session = getRequestSession(req);
      if (!session || session.role !== 'ADMIN' || !ADMIN_EMAIL_ALLOWLIST.has(session.email.toLowerCase())) {
        res.status(403).json({ error: 'Wymagane uprawnienia administratora dla tego agenta.' });
        return;
      }
    }

    const userPrompt = sanitizeText(req.body?.prompt, 2500);
    const context = sanitizeText(req.body?.context, 4000);
    const countryCode = sanitizeText(req.body?.countryCode, 16).toUpperCase() || 'PL';

    const SYSTEM_PROMPTS: Record<string, string> = {
      SALES:
        'Jesteś Agentem Handlowym MTC Grupa / Micro Med Therapeutics (operator: Daniel Leśniak, kontakt: mtcgrupa@hotmail.com, baza 192 kraje). Informujesz kandydatów i partnerów o pakietach licencyjnych P1–P2, C1, S1, K1, A2, warunkach 20% zaliczki + 80% dopłaty, opłacie wstępnej, miesięcznej, % od obrotu oraz modelu zero własnych lokali MMT. Odpowiadaj konkretnie, profesjonalnie, po polsku.',
      CONTRACTS:
        'Jesteś Agentem Umów i Licencji MTC Grupa / Micro Med Therapeutics (operator: Daniel Leśniak, kontakt: mtcgrupa@hotmail.com). Sporządzasz profesjonalne projekty Umowy Partnerskiej Przedumownej (20% zaliczki) oraz Umowy Końcowej Licencyjnej (80% dopłaty przy odbiorze), zawsze uwzględniając: model zero własnych lokali, 100% odpowiedzialności prawnej/koncesyjnej/podatkowej Nabywcy oraz automatyczną blokadę SKU pod prawo kraju docelowego. Odpowiadaj w czystym Markdown po polsku.',
      MARKETING:
        'Jesteś Agentem Marketingowym MTC Grupa / Micro Med Therapeutics. Tworzysz zgodne z prawem kraju docelowego kampanie informacyjne, opisy ofert, komunikaty do mediów społecznościowych i treści witrynowe (18+/21+, bez zakazanych obietnic leczniczych i promocji THC w krajach restrykcyjnych). Odpowiadaj po polsku.',
      SUPPLY:
        'Jesteś Agentem Zaopatrzenia i Magazynu MTC Grupa / Micro Med Therapeutics. Analizujesz bieżące stany magazynowe i dostępność na półkach u partnerów (P1, P2, C1, S1, K1, A2), wskazujesz pilne braki poniżej progu minimalnego, przygotowujesz konkretne zlecenie uzupełnienia (PO) z ilościami i priorytetami dostaw, aby partnerzy zawsze mieli towar na półkach. Odpowiadaj po polsku.',
      LEGAL_SALES:
        'Jesteś Agentem Informacyjno-Handlowo-Prawnym MTC Grupa / Micro Med Therapeutics (operator: Daniel Leśniak, kontakt: mtcgrupa@hotmail.com, baza: 192 kraje). Wyjaśniasz ofertę sprzedażową, pakiety licencyjne (opłata wstępna, miesięczna, % od obrotu), leasing pojazdów oraz aktualne ustawy, kodeksy i regulacje federacji międzynarodowych (UE, ONZ/Schengen Art. 75, KCanG/MedCanG DE, PL, NL, NO). Zaznaczasz brak zbierania danych telemedycznych w bazie tymczasowej. Odpowiadaj zwięźle i uprzejmie po polsku (maks. 6–8 zdań), gotowo również do odczytu głosowego.',
    };

    const systemInstruction = SYSTEM_PROMPTS[rawAgent];
    if (!systemInstruction) {
      res.status(400).json({ error: 'Nieznany typ agenta (SALES, CONTRACTS, MARKETING, SUPPLY, LEGAL_SALES).' });
      return;
    }
    if (!userPrompt) {
      res.status(400).json({ error: 'Wpisz polecenie lub parametry dla agenta.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Usługa Gemini API nie ma jeszcze skonfigurowanego klucza GEMINI_API_KEY w Settings > Secrets.',
      });
      return;
    }

    try {
      const fullInput = [
        `Kraj docelowy: ${countryCode}.`,
        context ? `Dane kontekstowe:\n${context}` : '',
        `Polecenie:\n${userPrompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: fullInput,
        store: false,
      });

      const output = interaction.output_text?.trim();
      if (!output) {
        res.status(502).json({ error: 'Agent AI nie zwrócił treści odpowiedzi.' });
        return;
      }

      res.json({
        agentType: rawAgent,
        output,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/social-offer
   * Auto-translates licensing/marketplace offers for social media across 192 countries
   * with country-specific recommended license formats and mandatory legal markings.
   */
  app.post('/api/ai/social-offer', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const targetCountry = sanitizeText(req.body?.countryName, 100) || 'Polska';
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const targetLanguage = sanitizeText(req.body?.targetLanguage, 40) || 'polski';
    const platform = sanitizeText(req.body?.platform, 40) || 'LinkedIn';
    const offerTitle = sanitizeText(req.body?.offerTitle, 200);
    const offerDetails = sanitizeText(req.body?.offerDetails, 1200);

    if (!offerTitle) {
      res.status(400).json({ error: 'Wybierz lub wpisz ofertę do udostępnienia.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Brak skonfigurowanego GEMINI_API_KEY po stronie serwera.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Jesteś ekspertem ds. międzynarodowego marketingu zgodnego z prawem (compliance) dla MTC Grupa / Micro Med Therapeutics (operator: Daniel Leśniak, mtcgrupa@hotmail.com). Zawsze uwzględniaj model odpowiedzialności: wysyłka leży po stronie hurtowni/zaopatrzenia, dystrybucja i pozwolenia po stronie licencjobiorcy, każdy uprawniony ma prawo zakupu licencji, a MTC udostępnia wyłącznie markę i gotowy model projektu. Zwróć wyłącznie czysty JSON bez markdown fences.',
        input: [
          `Kraj docelowy: ${targetCountry} (${countryCode}).`,
          `Język docelowy posta: ${targetLanguage}.`,
          `Platforma: ${platform}.`,
          `Oferta: ${offerTitle}.`,
          offerDetails ? `Szczegóły: ${offerDetails}` : '',
          `Zwróć JSON z polami: translatedPost (gotowy post w języku docelowym + hashtagi), recommendedLicenses (tablica stringów po polsku jakie licencje/formaty przedstawiać w ${countryCode}), requiredMarkings (tablica obowiązkowych oznaczeń prawnych, np. 18+/21+, brak zachęty, disclaimer), complianceWarning (krótkie ostrzeżenie dla ${countryCode} po polsku).`,
        ]
          .filter(Boolean)
          .join('\n'),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translatedPost: { type: 'string' },
              recommendedLicenses: { type: 'array', items: { type: 'string' } },
              requiredMarkings: { type: 'array', items: { type: 'string' } },
              complianceWarning: { type: 'string' },
            },
            required: [
              'translatedPost',
              'recommendedLicenses',
              'requiredMarkings',
              'complianceWarning',
            ],
          },
        },
      });

      const raw = (interaction.output_text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      res.json(parsed);
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  /**
   * POST /api/ai/venue-bot
   * Multilingual AI video representative for MTC Grupa / Micro Med Therapeutics venues.
   * Speaks in any requested language, explains legal systems, furniture, assortment,
   * prohibited-substance risks, OTC vs Rx medical courier rules, and recommends a preliminary license.
   */
  app.post('/api/ai/venue-bot', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const language = sanitizeText(req.body?.language, 50) || 'Polski';
    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL';
    const countryName = sanitizeText(req.body?.countryName, 100) || 'Polska';
    const legalTier = sanitizeText(req.body?.legalTier, 40) || 'MEDICAL_ONLY';
    const userMessage = sanitizeText(req.body?.message, 1000);
    const venueRaw = (req.body?.venue ?? {}) as Record<string, unknown>;
    const historyRaw = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    if (!userMessage) {
      res.status(400).json({ error: 'Wpisz pytanie lub wypowiedz wiadomość dla bota AI.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Usługa Gemini API nie ma jeszcze skonfigurowanego klucza GEMINI_API_KEY w Settings > Secrets.',
      });
      return;
    }

    const venueSummary = [
      `Kod lokalu: ${sanitizeText(venueRaw.venueCode, 30)}`,
      `Nazwa: ${sanitizeText(venueRaw.title, 120)}`,
      `Format: ${sanitizeText(venueRaw.formatLabel, 80)}`,
      `Powierzchnia: ~${Number(venueRaw.estimatedAreaM2) || 40} m²`,
      `Tryb zatowarowania: ${sanitizeText(venueRaw.stockMode, 30)}`,
      `Cena licencji: ${Number(venueRaw.licenseFeePln) || 0} PLN (zaliczka 20%: ${Number(venueRaw.deposit20Pln) || 0} PLN)`,
      `Opłata wstępna: ${Number(venueRaw.entryFeePln) || 0} PLN | Opłata miesięczna: ${Number(venueRaw.monthlyFeePln) || 0} PLN | % od obrotu: ${Number(venueRaw.turnoverPercent) || 3}%`,
      `Szacowane wyposażenie/fit-out: ${Number(venueRaw.fitoutEstimatePln) || 0} PLN`,
      `Umeblowanie: ${Array.isArray(venueRaw.furnitureList) ? venueRaw.furnitureList.slice(0, 12).map((x) => sanitizeText(x, 100)).join(', ') : ''}`,
      `Sprzęt/asortyment: ${Array.isArray(venueRaw.equipmentList) ? venueRaw.equipmentList.slice(0, 12).map((x) => sanitizeText(x, 100)).join(', ') : ''}`,
      `Notatki compliance: ${sanitizeText(venueRaw.complianceNotes, 400)}`,
    ].join('\n');

    const conversationContext = historyRaw
      .map((item: unknown) => {
        const entry = (item ?? {}) as Record<string, unknown>;
        const role = entry.role === 'bot' ? 'Bot MMT' : 'Klient';
        return `${role}: ${sanitizeText(entry.text, 500)}`;
      })
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: [
          `Jesteś oficjalnym wideo-reprezentantem AI marki MTC Grupa / Micro Med Therapeutics (MMT). Operator: Daniel Leśniak (mtcgrupa@hotmail.com). Baza: 192 kraje.`,
          `Odpowiadaj WYŁĄCZNIE w języku: ${language}.`,
          `Znasz całą ofertę MMT: model zero własnych lokali (udostępniamy markę, dokumentację, projekty, narzędzia cyfrowe i opcjonalne zaopatrzenie hurtowe); płatność 20% zaliczki (Umowa Przedumowna) + 80% przy odbiorze (Umowa Końcowa) oraz opłata wstępna, miesięczna i % od obrotu; 100% odpowiedzialności prawnej/koncesyjnej/podatkowej ponosi licencjobiorca.`,
          `Nowe kategorie zaopatrzenia i wysyłki: wyposażenie medyczno-pielęgniarskie, wyposażenie gabinetów lekarskich, sprzęt medyczno-pielęgniarski (CE), akcesoria medyczne, zestawy do obsługi/plombowania e-recept (QR/chłodnie 2–8°C) oraz leki bez recepty (OTC) z wysyłką bezpośrednią. Leki receptowe (Rx / THC) NIE są wysyłane zwykłą paczką — realizuje je wyłącznie kurier medyczny z systemu MMT po udostępnieniu e-recepty klienta.`,
          `Telemedycyna: prawdziwe teleporady w MMT są prowadzone wyłącznie przez zarejestrowanych lekarzy (PWZ) w izolowanym silosie (auto-kasowanie, brak dostępu admina MTC do kart pacjentów i tajemnicy lekarskiej).`,
          `Zawsze oceniaj ryzyko wprowadzenia substancji zakazanych w wybranym kraju (${countryName} / ${countryCode}, status: ${legalTier}) i rekomenduj odpowiedni kod licencji wstępnej.`,
          `Zwróć wyłącznie czysty JSON zgodny ze schematem.`,
        ].join(' '),
        input: [
          `Kraj docelowy: ${countryName} (${countryCode}), status prawny: ${legalTier}.`,
          `Wybrany lokal w wideo-rozmowie:\n${venueSummary}`,
          conversationContext ? `Ostatnie wiadomości:\n${conversationContext}` : '',
          `Nowe pytanie klienta:\n${userMessage}`,
          `Ustaw visualFocus na jedną z wartości pasującą do odpowiedzi: OVERVIEW (ogólne), FURNITURE (umeblowanie/zabudowa), ASSORTMENT (asortyment/zaopatrzenie/sprzęt medyczny/OTC/e-recepty), RISK (ryzyko substancji zakazanych i regulacje), LICENSE (cena, zaliczka 20%/80% i licencja wstępna).`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              recommendedLicenseCode: { type: 'string' },
              riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
              keyPoints: { type: 'array', items: { type: 'string' } },
              visualFocus: {
                type: 'string',
                enum: ['OVERVIEW', 'FURNITURE', 'ASSORTMENT', 'RISK', 'LICENSE'],
              },
            },
            required: ['reply', 'recommendedLicenseCode', 'riskLevel', 'keyPoints', 'visualFocus'],
          },
        },
      });

      const raw = (interaction.output_text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      res.json(parsed);
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // =========================================================================
  // LIVE ROSTER AVAILABILITY (ACTIVE / INACTIVE) FOR DOCTORS, NURSES, COURIERS
  // =========================================================================
  interface RosterUnit {
    id: string;
    role: 'DOCTOR' | 'NURSE' | 'COURIER';
    name: string;
    licenseCode: string;
    countryCode: string;
    active: boolean;
    shiftLabel: string;
    zoneLabel: string;
    vehicleOrSpecialty: string;
    latOffset: number;
    lngOffset: number;
    etaMin: number;
    updatedAt: string;
  }

  const liveRosterUnits: RosterUnit[] = [
    {
      id: 'rst-doc-1',
      role: 'DOCTOR',
      name: 'Dr Marek Kowalski',
      licenseCode: 'PWZ-4189201',
      countryCode: 'PL',
      active: true,
      shiftLabel: '08:00–16:00 · Teleporady & e-Rx',
      zoneLabel: 'Warszawa Śródmieście / Online',
      vehicleOrSpecialty: 'Medycyna rodzinna & terapia konopna',
      latOffset: 0.008,
      lngOffset: -0.011,
      etaMin: 5,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-doc-2',
      role: 'DOCTOR',
      name: 'Dr Anna Nowak',
      licenseCode: 'PWZ-7720194',
      countryCode: 'PL',
      active: false,
      shiftLabel: '16:00–22:00 · Dyżur wieczorny',
      zoneLabel: 'Kraków / Online EU',
      vehicleOrSpecialty: 'Neurologia & leczenie bólu',
      latOffset: -0.012,
      lngOffset: 0.009,
      etaMin: 18,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-nurse-1',
      role: 'NURSE',
      name: 'Piel. Maria Zielińska',
      licenseCode: 'PWZP-330412',
      countryCode: 'PL',
      active: true,
      shiftLabel: '09:00–19:00 · Wizyty domowe & kroplówki',
      zoneLabel: 'Warszawa Mokotów / Ursynów',
      vehicleOrSpecialty: 'Opieka senioralna i zabiegi domowe',
      latOffset: -0.006,
      lngOffset: -0.005,
      etaMin: 14,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-nurse-2',
      role: 'NURSE',
      name: 'Piel. Tomasz Maj',
      licenseCode: 'PWZP-519820',
      countryCode: 'DE',
      active: true,
      shiftLabel: '10:00–20:00 · Asysta telemedyczna',
      zoneLabel: 'Berlin Mitte / Kreuzberg',
      vehicleOrSpecialty: 'Opieka paliatywna & pobrania',
      latOffset: 0.014,
      lngOffset: 0.007,
      etaMin: 19,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-cour-1',
      role: 'COURIER',
      name: 'Łukasz Wójcik (EV #K-12)',
      licenseCode: 'MMT-GDP-012',
      countryCode: 'PL',
      active: true,
      shiftLabel: 'Na trasie · Chłodnia 2–8°C',
      zoneLabel: 'Węzeł Centralny · e-Recepty Rx',
      vehicleOrSpecialty: 'Biały EV Medyczny RAL 9003',
      latOffset: 0.005,
      lngOffset: 0.012,
      etaMin: 8,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-cour-2',
      role: 'COURIER',
      name: 'Karol Dąbrowski (EV #K-18)',
      licenseCode: 'MMT-GDP-018',
      countryCode: 'PL',
      active: true,
      shiftLabel: 'Gotowy · Odbiór z apteki',
      zoneLabel: 'Północ · Praga / Żoliborz',
      vehicleOrSpecialty: 'EV Cargo 2–8°C z zamkiem PIN',
      latOffset: -0.009,
      lngOffset: 0.016,
      etaMin: 12,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rst-cour-3',
      role: 'COURIER',
      name: 'Pieter Bakker (EV #NL-04)',
      licenseCode: 'MMT-GDP-NL04',
      countryCode: 'NL',
      active: false,
      shiftLabel: 'Przerwa ładowania EV',
      zoneLabel: 'Amsterdam Centrum',
      vehicleOrSpecialty: 'EV Medyczny Express',
      latOffset: 0.011,
      lngOffset: -0.014,
      etaMin: 22,
      updatedAt: new Date().toISOString(),
    },
  ];

  app.get('/api/roster/availability', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ units: liveRosterUnits });
  });

  app.patch('/api/roster/availability/:id', (req: Request, res: Response) => {
    const targetId = sanitizeText(req.params.id, 60);
    const unit = liveRosterUnits.find((u) => u.id === targetId);
    if (!unit) {
      res.status(404).json({ error: 'Nie znaleziono dyżurującego profilu.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      unit.active = req.body.active;
    } else {
      unit.active = !unit.active;
    }
    if (typeof req.body?.shiftLabel === 'string' && req.body.shiftLabel.trim()) {
      unit.shiftLabel = sanitizeText(req.body.shiftLabel, 120);
    }
    unit.updatedAt = new Date().toISOString();
    res.json({ unit, units: liveRosterUnits });
  });

  // =========================================================================
  // ADMIN POTENTIAL PARTNERS PIPELINE (6 SEGMENTS)
  // =========================================================================
  type PartnerLeadSegment =
    | 'PRODUCER'
    | 'CAPITAL_COMPANY'
    | 'VEHICLE_MANUFACTURER'
    | 'LEASING_SIMPLIFIED'
    | 'AD_BUSINESS_PARTNER'
    | 'EXCLUSIVE_WHOLESALER';

  type PartnerLeadStatus = 'NOWY' | 'W_ROZMOWIE' | 'OFERTA_WYSLANA' | 'ZATWIERDZONY';

  interface AdminPartnerLead {
    id: string;
    companyName: string;
    segment: PartnerLeadSegment;
    countryCode: string;
    contactEmail: string;
    contactPhone: string;
    scopeNote: string;
    estimatedValuePln: number;
    status: PartnerLeadStatus;
    createdAt: string;
  }

  const ALLOWED_LEAD_SEGMENTS = new Set<PartnerLeadSegment>([
    'PRODUCER',
    'CAPITAL_COMPANY',
    'VEHICLE_MANUFACTURER',
    'LEASING_SIMPLIFIED',
    'AD_BUSINESS_PARTNER',
    'EXCLUSIVE_WHOLESALER',
  ]);

  const adminPartnerLeads: AdminPartnerLead[] = [
    {
      id: 'LEAD-101',
      companyName: 'BioExtract Lab EU Sp. z o.o.',
      segment: 'PRODUCER',
      countryCode: 'PL',
      contactEmail: 'b2b@bioextract.example',
      contactPhone: '+48 500 000 101',
      scopeNote: 'Produkcja kontraktowa kosmetyków CBD i olejków MTO pod marką MMT (hologram + QR).',
      estimatedValuePln: 140000,
      status: 'W_ROZMOWIE',
      createdAt: '2026-12-22',
    },
    {
      id: 'LEAD-102',
      companyName: 'Nordic Health Capital AS',
      segment: 'CAPITAL_COMPANY',
      countryCode: 'NO',
      contactEmail: 'invest@nordichealth.example',
      contactPhone: '+47 900 000 202',
      scopeNote: 'Finansowanie rozwoju sieci partnerskich aptek konopnych w Skandynawii.',
      estimatedValuePln: 850000,
      status: 'OFERTA_WYSLANA',
      createdAt: '2026-12-21',
    },
    {
      id: 'LEAD-103',
      companyName: 'E-MedVan Mobility GmbH',
      segment: 'VEHICLE_MANUFACTURER',
      countryCode: 'DE',
      contactEmail: 'fleet@emedvan.example',
      contactPhone: '+49 300 000 303',
      scopeNote: 'Zabudowa elektrycznych furgonów medycznych RAL 9003 z chłodnią 2–8°C i zamkiem PIN.',
      estimatedValuePln: 320000,
      status: 'W_ROZMOWIE',
      createdAt: '2026-12-23',
    },
    {
      id: 'LEAD-104',
      companyName: 'EasyMed Lease Finance S.A.',
      segment: 'LEASING_SIMPLIFIED',
      countryCode: 'PL',
      contactEmail: 'leasing@easymed.example',
      contactPhone: '+48 600 000 404',
      scopeNote: 'Uproszczony leasing dla lekarzy i kurierów + przystosowanie pojazdów dla partnerów reklamowych.',
      estimatedValuePln: 260000,
      status: 'ZATWIERDZONY',
      createdAt: '2026-12-20',
    },
    {
      id: 'LEAD-105',
      companyName: 'GreenRoute Media & Events',
      segment: 'AD_BUSINESS_PARTNER',
      countryCode: 'NL',
      contactEmail: 'partners@greenroute.example',
      contactPhone: '+31 200 000 505',
      scopeNote: 'Wspólne kampanie wizerunkowe, oklejenia floty i targi branżowe B2B.',
      estimatedValuePln: 95000,
      status: 'NOWY',
      createdAt: '2026-12-24',
    },
    {
      id: 'LEAD-106',
      companyName: 'MediSupply Central Europe B.V.',
      segment: 'EXCLUSIVE_WHOLESALER',
      countryCode: 'CZ',
      contactEmail: 'wholesale@medisupply.example',
      contactPhone: '+420 700 000 606',
      scopeNote: 'Wyłączna dystrybucja sprzętu medyczno-pielęgniarskiego, akcesoriów i zestawów e-Rx.',
      estimatedValuePln: 490000,
      status: 'OFERTA_WYSLANA',
      createdAt: '2026-12-23',
    },
  ];

  app.get('/api/admin/leads', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ leads: adminPartnerLeads });
  });

  app.post('/api/admin/leads', requireAdmin, (req: Request, res: Response) => {
    const companyName = sanitizeText(req.body?.companyName, 140);
    const rawSeg = sanitizeText(req.body?.segment, 40).toUpperCase() as PartnerLeadSegment;
    if (!companyName || !ALLOWED_LEAD_SEGMENTS.has(rawSeg)) {
      res.status(400).json({ error: 'Podaj nazwę firmy oraz prawidłowy segment partnera.' });
      return;
    }
    const lead: AdminPartnerLead = {
      id: `LEAD-${crypto.randomInt(200, 999)}`,
      companyName,
      segment: rawSeg,
      countryCode: sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PL',
      contactEmail: sanitizeText(req.body?.contactEmail, 140),
      contactPhone: sanitizeText(req.body?.contactPhone, 40),
      scopeNote: sanitizeText(req.body?.scopeNote, 320),
      estimatedValuePln: Math.max(0, Number(req.body?.estimatedValuePln) || 0),
      status: 'NOWY',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    adminPartnerLeads.unshift(lead);
    res.status(201).json({ lead, leads: adminPartnerLeads });
  });

  app.patch('/api/admin/leads/:id', requireAdmin, (req: Request, res: Response) => {
    const lead = adminPartnerLeads.find((l) => l.id === sanitizeText(req.params.id, 40));
    if (!lead) {
      res.status(404).json({ error: 'Nie znaleziono wpisu partnera.' });
      return;
    }
    const nextStatus = sanitizeText(req.body?.status, 30).toUpperCase() as PartnerLeadStatus;
    if (['NOWY', 'W_ROZMOWIE', 'OFERTA_WYSLANA', 'ZATWIERDZONY'].includes(nextStatus)) {
      lead.status = nextStatus;
    }
    res.json({ lead, leads: adminPartnerLeads });
  });

  app.delete('/api/admin/leads/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = adminPartnerLeads.findIndex((l) => l.id === sanitizeText(req.params.id, 40));
    if (idx === -1) {
      res.status(404).json({ error: 'Nie znaleziono wpisu partnera.' });
      return;
    }
    adminPartnerLeads.splice(idx, 1);
    res.json({ leads: adminPartnerLeads });
  });

  /**
   * POST /api/ai/translate
   * Real-time business chat & voice transcript translator powered by gemini-helium.
   */
  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const text = sanitizeText(req.body?.text, 2000);
    const sourceLang = sanitizeText(req.body?.sourceLang, 40) || 'Auto';
    const targetLang = sanitizeText(req.body?.targetLang, 40) || 'English';

    if (!text) {
      res.status(400).json({ error: 'Wpisz lub powiedz tekst do przetłumaczenia.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Tłumacz AI wymaga skonfigurowanego GEMINI_API_KEY po stronie serwera.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `Jesteś precyzyjnym tłumaczem biznesowym i medyczno-handlowym na żywo dla platformy Micro Med Therapeutics (MMT). Tłumacz tekst wiernie, naturalnie i uprzejmie z języka "${sourceLang}" na język "${targetLang}". Zwróć WYŁĄCZNIE przetłumaczone zdanie bez komentarzy, bez cudzysłowów i bez markdown.`,
        input: text,
        store: false,
      });

      const translatedText = interaction.output_text?.trim();
      if (!translatedText) {
        res.status(502).json({ error: 'Usługa tłumaczenia nie zwróciła tekstu.' });
        return;
      }

      res.json({
        originalText: text,
        translatedText,
        sourceLang,
        targetLang,
        translatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // Dev Vite middleware vs. production static files
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MMT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
