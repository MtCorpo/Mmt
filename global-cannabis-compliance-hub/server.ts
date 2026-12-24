import 'dotenv/config';
import express, { type Request, type Response } from 'express';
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health probe
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      searchGroundingActive: Date.now() > searchGroundingCooldownUntil,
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



  app.post('/api/ai/licensing-agent-chat', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const agent = sanitizeText(req.body?.agent, 32).toLowerCase();
    const message = sanitizeText(req.body?.message, 1800);
    const context = sanitizeText(JSON.stringify(req.body?.context ?? {}), 2800);
    const allowed = ['advertising', 'explainer', 'sales', 'legal', 'contract'];
    if (!allowed.includes(agent) || !message) {
      res.status(400).json({ error: 'Wybierz prawidłowego agenta i wpisz pytanie.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) { res.status(503).json({ error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.' }); return; }
    const instructions: Record<string, string> = {
      advertising: 'Jesteś agentem reklamowym MMT/MTC. Wyjaśniaj model licencyjny, formaty lokali i korzyści. Nie gwarantuj zysku, pozwoleń ani uruchomienia.',
      explainer: 'Jesteś agentem wyjaśniającym MMT/MTC. Tłumacz proces, warianty, wymagania, etapy i płatności. Nie wymyślaj cen ani terminów.',
      sales: 'Jesteś doradcą sprzedaży B2B MMT/MTC. Dopasuj ofertę na podstawie danych, zbieraj brakujące pola i przygotuj kartę zapytania. Nie wymyślaj cen i nie pobieraj płatności.',
      legal: 'Jesteś agentem researchu prawnego MMT. Sprawdzaj aktualne przepisy dla wskazanej jurysdykcji, odróżniaj medyczne THC, rekreacyjne THC, CBD i konopie włókniste. Korzystaj z oficjalnych źródeł, podaj datę i linki. Nie udawaj porady prawnej ani kompletnej bazy 192 państw. Licencja nie zastępuje zezwoleń.',
      contract: 'Jesteś agentem dokumentów MMT. Przygotowuj wyłącznie projekty z placeholderami dla brakujących danych. Oznacz dokument jako projekt do przeglądu przez prawnika. Nie twierdź, że dokument został podpisany, a płatność lub rezerwacja dokonana.'
    };
    try {
      const result = await generateWithResilientGemini({
        ai,
        contents: 'Dane formularza (mogą być niekompletne): ' + context + '\n\nPytanie / polecenie użytkownika: ' + message,
        systemInstruction: instructions[agent] + ' Odpowiadaj po polsku, konkretnie i zgodnie z prawem. Kontakt informacyjny MMT: mtcgrupa@hotmail.com. Nie ujawniaj danych poufnych.',
        preferSearchGrounding: agent === 'legal'
      });
      res.json({ text: result.text, sources: result.sources, checkedAt: new Date().toISOString(), model: result.modelUsed, agent });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err); res.status(friendly.status).json({ error: friendly.message });
    }
  });

  app.post('/api/ai/procurement-sourcing', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const category = sanitizeText(req.body?.categoryLabel, 160);
    const categoryId = sanitizeText(req.body?.categoryId, 80);
    const query = sanitizeText(req.body?.query, 240);
    const country = normalizeCountryInput(sanitizeText(req.body?.country, 100)) || 'Polska';
    const city = sanitizeText(req.body?.city, 100);
    const quantity = sanitizeText(req.body?.quantity, 100);
    const budget = sanitizeText(req.body?.budget, 100);
    const specifications = sanitizeText(req.body?.specifications, 700);
    const stockMode = sanitizeText(req.body?.stockMode, 100);
    const manufacturerPreference = sanitizeText(req.body?.manufacturerPreference, 120);
    if (!query) { res.status(400).json({ error: 'Podaj nazwę produktu lub zapotrzebowanie.' }); return; }
    const ai = getGeminiClient();
    if (!ai) { res.status(503).json({ error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.' }); return; }
    const regulated = /regulated|cbd|cannabis|pharma|medicine|thc/i.test(categoryId);
    try {
      const prompt = [
        'Przygotuj praktyczne rozeznanie dostawców dla platformy MMT / MTC.',
        'Kategoria: ' + category + '. Produkt: ' + query + '. Lokalizacja dostawy: ' + (city ? city + ', ' : '') + country + '.',
        'Ilość: ' + (quantity || 'do ustalenia') + '. Budżet: ' + (budget || 'prośba o ofertę') + '.',
        'Wariant: ' + (stockMode || 'standard') + '. Preferowany typ: ' + (manufacturerPreference || 'producent, hurtownia lub dystrybutor') + '.',
        'Specyfikacja: ' + (specifications || 'do uzgodnienia') + '.',
        'Użyj wyszukiwania internetowego i podaj realne firmy, oficjalne strony, rodzaj dostawcy, lokalizację, zakres produktów oraz publiczne kanały kontaktu. Nie wymyślaj firm, cen, stanów magazynowych, certyfikatów ani danych kontaktowych.',
        'Rozdziel: (A) producenci/OEM, (B) hurtownie, (C) dystrybutorzy. Dodaj porównanie, listę pytań zakupowych (MOQ, próbki, terminy, Incoterms, certyfikaty, gwarancja, personalizacja) oraz gotową treść zapytania ofertowego.',
        regulated ? 'Kategoria może obejmować produkty regulowane. Nie instruuj w zakresie nielegalnego pozyskania ani dystrybucji. Nie podawaj ofert zakupu kontrolowanych substancji. Ogranicz się do legalnych podmiotów, wymogów licencyjnych, jakości i compliance; wymagaj weryfikacji licencji i prawa przed transakcją.' : 'Weryfikuj jakość, gwarancję, zgodność CE/ISO lub inne wymagane certyfikaty odpowiednie dla kategorii.',
        'Odpowiedz po polsku, w zwięzłej strukturze. Oznacz, co wymaga potwierdzenia u dostawcy.'
      ].join('\n');
      const result = await generateWithResilientGemini({
        ai, contents: prompt,
        systemInstruction: 'Jesteś agentem sourcingu B2B MTC / Micro Med Therapeutics. Wyszukujesz rzeczywistych producentów, hurtownie i dystrybutorów, przygotowujesz shortlisty i RFQ. Nie składasz zamówień ani nie kontaktujesz się z firmami. Nie zmyślaj źródeł.',
        preferSearchGrounding: true
      });
      res.json({ text: result.text, sources: result.sources, checkedAt: new Date().toISOString(), model: result.modelUsed, categoryId });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err); res.status(friendly.status).json({ error: friendly.message });
    }
  });

  app.post('/api/ai/leasing-offers', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const assetType = sanitizeText(req.body?.assetType, 140);
    const assetValue = sanitizeText(req.body?.assetValue, 100);
    const country = normalizeCountryInput(sanitizeText(req.body?.country, 100)) || 'Polska';
    const city = sanitizeText(req.body?.city, 100);
    const downPaymentPct = sanitizeText(req.body?.downPaymentPct, 4);
    const termMonths = sanitizeText(req.body?.termMonths, 4);
    const annualKm = sanitizeText(req.body?.annualKm, 12);
    const purpose = sanitizeText(req.body?.purpose, 180);
    if (!assetType) { res.status(400).json({ error: 'Wybierz przedmiot leasingu.' }); return; }
    const ai = getGeminiClient();
    if (!ai) { res.status(503).json({ error: 'Klucz GEMINI_API_KEY nie jest skonfigurowany na serwerze.' }); return; }
    try {
      const prompt = [
        'Znajdź aktualne, publicznie dostępne oferty i finansujących dla: ' + assetType + '.',
        'Kraj/miasto: ' + country + (city ? ' / ' + city : '') + '. Wartość netto: ' + (assetValue || 'do wyceny') + '.',
        'Wpłata początkowa: ' + (downPaymentPct || 'do porównania') + '%. Okres: ' + (termMonths || 'do porównania') + ' miesięcy. Roczny przebieg: ' + (annualKm || 'nie dotyczy') + ' km. Cel: ' + (purpose || 'działalność gospodarcza') + '.',
        'Wyszukaj realne banki, firmy leasingowe, producentów z finansowaniem i brokerów działających w danym kraju. Podaj oficjalne linki do stron ofertowych, rodzaj finansującego, obsługiwane aktywa oraz wymagane dokumenty, jeśli są publicznie opisane.',
        'Porównaj jawne warianty leasingu operacyjnego i finansowego, opłatę wstępną, okres, wykup, ubezpieczenie, serwis, limity, opłaty dodatkowe i kryteria oceny. Nie wymyślaj rat ani oprocentowania bez wiarygodnych danych.',
        'Przygotuj projekt zapytania do 3–5 finansujących. Nie wysyłaj go. Nie twierdź, że klient uzyska finansowanie. Decyzję podejmuje finansujący po ocenie dokumentów.',
        'Odpowiedz po polsku, rozdziel fakty, szacunki i kwestie wymagające indywidualnej oferty.'
      ].join('\n');
      const result = await generateWithResilientGemini({
        ai, contents: prompt,
        systemInstruction: 'Jesteś agentem ofert leasingowych B2B w MTC. Wyszukujesz finansujących, porównujesz jawne warunki i przygotowujesz zapytania. Nie składasz wniosków, nie gwarantujesz decyzji ani nie podpisujesz umów.',
        preferSearchGrounding: true
      });
      res.json({ text: result.text, sources: result.sources, checkedAt: new Date().toISOString(), model: result.modelUsed });
    } catch (err: unknown) {
      const friendly = formatFriendlyError(err); res.status(friendly.status).json({ error: friendly.message });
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
