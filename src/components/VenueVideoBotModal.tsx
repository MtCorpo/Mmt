import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Globe2,
  Loader2,
  Mic,
  MicOff,
  Package,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatMoneyFromPln } from '../data/globalizationData';
import {
  MTC_BRAND_CONFIG,
  type PublishedLicensedVenue,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import { WORLD_192_COUNTRIES } from '../data/world192Countries';
import type { CurrencyCode, LanguageCode } from '../types/mmt';

type VisualFocus = 'OVERVIEW' | 'FURNITURE' | 'ASSORTMENT' | 'RISK' | 'LICENSE';

interface BotMessage {
  role: 'user' | 'bot';
  text: string;
  keyPoints?: string[];
  recommendedLicenseCode?: string;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  visualFocus?: VisualFocus;
}

interface VenueVideoBotModalProps {
  venue: PublishedLicensedVenue;
  allVenues: PublishedLicensedVenue[];
  initialCountryCode: string;
  initialLanguage: LanguageCode;
  currency: CurrencyCode;
  onClose: () => void;
  onSelectVenue: (venue: PublishedLicensedVenue) => void;
  onReservePackage: (venue: PublishedLicensedVenue) => void;
  onNotify: (msg: string) => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const BOT_LANGUAGE_OPTIONS: Array<{ code: string; label: string; bcp47: string }> = [
  { code: 'Polski', label: 'Polski (PL)', bcp47: 'pl-PL' },
  { code: 'English', label: 'English (EN)', bcp47: 'en-US' },
  { code: 'Deutsch', label: 'Deutsch (DE)', bcp47: 'de-DE' },
  { code: 'Nederlands', label: 'Nederlands (NL)', bcp47: 'nl-NL' },
  { code: 'Norsk', label: 'Norsk (NO)', bcp47: 'nb-NO' },
  { code: 'Español', label: 'Español (ES)', bcp47: 'es-ES' },
  { code: 'Français', label: 'Français (FR)', bcp47: 'fr-FR' },
  { code: 'Čeština', label: 'Čeština (CS)', bcp47: 'cs-CZ' },
  { code: 'العربية', label: 'العربية (AR)', bcp47: 'ar-AE' },
  { code: 'Українська', label: 'Українська (UKR)', bcp47: 'uk-UA' },
  { code: 'Italiano', label: 'Italiano (IT)', bcp47: 'it-IT' },
  { code: 'Português', label: 'Português (PT)', bcp47: 'pt-PT' },
  { code: 'Svenska', label: 'Svenska (SV)', bcp47: 'sv-SE' },
  { code: 'Suomi', label: 'Suomi (FI)', bcp47: 'fi-FI' },
  { code: '日本語', label: '日本語 (JA)', bcp47: 'ja-JP' },
  { code: '中文', label: '中文 (ZH)', bcp47: 'zh-CN' },
];

const APP_LANG_TO_BOT: Record<LanguageCode, string> = {
  PL: 'Polski',
  EN: 'English',
  DE: 'Deutsch',
  ES: 'Español',
  CS: 'Čeština',
  NL: 'Nederlands',
  NO: 'Norsk',
  FR: 'Français',
  AR: 'العربية',
  UKR: 'Українська',
};

const QUICK_PROMPTS = [
  'Dobierz licencję wstępną i koszty',
  'Pokaż umeblowanie i wyposażenie',
  'Jaki asortyment i jak działa zaopatrzenie?',
  'Ryzyko wprowadzenia zakazanych środków',
];

const RISK_COPY: Record<
  'ZERO_TOLERANCE' | 'RESTRICTED' | 'CBD_ONLY' | 'MEDICAL_OPEN',
  { badge: string; className: string; summary: string; points: string[] }
> = {
  ZERO_TOLERANCE: {
    badge: 'RYZYKO KRYTYCZNE · ZERO TOLERANCE',
    className: 'border-rose-500/60 bg-rose-500/15 text-rose-200',
    summary:
      'Surowy zakaz posiadania, reklamy oraz wprowadzania do lokalu THC i wielu produktów CBD. Możliwe wyłącznie rozwiązania B2B / IT bez substancji kontrolowanych.',
    points: [
      'Wprowadzenie THC/CBD grozi natychmiastową konfiskatą, sankcją karną i utratą licencji.',
      'Kategoryczny zakaz wysyłki transgranicznej w ramach sieci MTC / MMT.',
      'Aktywacja protokołu 5 kroków sankcyjnych i natychmiastowego rozwiązania umowy.',
    ],
  },
  RESTRICTED: {
    badge: 'RYZYKO WYSOKIE · RYNEK RESTRYKCYJNY',
    className: 'border-amber-500/60 bg-amber-500/15 text-amber-200',
    summary:
      'Rynek pod ścisłą kontrolą państwową (np. Schengen Art. 75). Produkty THC wyłącznie w modelu aptecznym na receptę po zatwierdzeniu organów lokalnych.',
    points: [
      'Każda nieudokumentowana substancja THC w lokalu skutkuje cofnięciem koncesji.',
      'Obowiązkowe certyfikaty partii (CoA), weryfikacja wieku i e-recept.',
      'Odpowiedzialność za zezwolenia i dystrybucję spoczywa w 100% na licencjobiorcy.',
    ],
  },
  CBD_ONLY: {
    badge: 'RYZYKO UMIARKOWANE · WYŁĄCZNIE CBD / AKCESORIA',
    className: 'border-amber-400/50 bg-amber-500/10 text-amber-100',
    summary:
      'Dozwolony model CBD, kosmetyków CPNP, waporyzatorów i akcesoriów 18+ poniżej lokalnego limitu THC. Zakaz sprzedaży nieautoryzowanego THC.',
    points: [
      'Przekroczenie lokalnego progu THC (np. 0,2% / 0,3%) kwalifikuje towar jako środek zakazany.',
      'Obowiązkowy zakaz sprzedaży alkoholu i weryfikacja wieku 18+ / 21+.',
      'Wysyłka realizowana przez hurtownie; dystrybucja po stronie posiadacza licencji.',
    ],
  },
  MEDICAL_OPEN: {
    badge: 'RYZYKO KONTROLOWANE · MODEL MEDYCZNY / LICENCJONOWANY',
    className: 'border-[#2EE6A6]/50 bg-[#2EE6A6]/12 text-[#A7F6DA]',
    summary:
      'Dopuszczony obrót medyczny (apteki/huby) lub ściśle licencjonowany (np. CSC / Coffeeshop wg prawa lokalnego) przy pełnej rozdzielności stref i kontroli dostępu.',
    points: [
      'Wprowadzenie towaru spoza autoryzowanego łańcucha hurtowego grozi natychmiastową blokadą.',
      'Wymagany rozdział stref CBD i THC oraz zakaz wstępu osób nietrzeźwych.',
      'Każdy uprawniony podmiot ma prawo zakupu licencji, ale musi posiadać lokalne pozwolenia.',
    ],
  },
};

export const VenueVideoBotModal: React.FC<VenueVideoBotModalProps> = ({
  venue,
  allVenues,
  initialCountryCode,
  initialLanguage,
  currency,
  onClose,
  onSelectVenue,
  onReservePackage,
  onNotify,
}) => {
  const [selectedLang, setSelectedLang] = useState<string>(
    APP_LANG_TO_BOT[initialLanguage] || 'Polski'
  );
  const [customLang, setCustomLang] = useState<string>('');
  const [countryCode, setCountryCode] = useState<string>(initialCountryCode.toUpperCase());
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [galleryIdx, setGalleryIdx] = useState<number>(0);
  const [activeVisual, setActiveVisual] = useState<VisualFocus>('OVERVIEW');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [listening, setListening] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [messages, setMessages] = useState<BotMessage[]>([
    {
      role: 'bot',
      text: `Witaj! Jestem wideo-reprezentantem AI **${MTC_BRAND_CONFIG.brand}** dla konceptu **${venue.venueCode} — ${venue.title}** (~${venue.estimatedAreaM2} m²). Rozmawiam w dowolnym języku (pisemnie lub głosowo). Opowiem o umeblowaniu, asortymencie, zaopatrzeniu, systemach prawnych 192 krajów, dobiorę licencję wstępną i wskażę ryzyka wprowadzenia środków zakazanych.`,
      visualFocus: 'OVERVIEW',
      recommendedLicenseCode: venue.venueCode,
      keyPoints: [
        `Zaliczka 20%: ${formatMoneyFromPln(venue.deposit20Pln ?? Math.round((venue.licenseFeePln ?? 100000) * 0.2), currency)}`,
        `Opłata wstępna: ${formatMoneyFromPln(venue.entryFeePln ?? 0, currency)} · Miesięczna: ${formatMoneyFromPln(venue.monthlyFeePln ?? 0, currency)}`,
        `Procent od obrotu: ${(venue.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%`,
      ],
    },
  ]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const effectiveLang = customLang.trim() || selectedLang;
  const activeCountry = useMemo(
    () =>
      WORLD_192_COUNTRIES.find((c) => c.code === countryCode) ??
      WORLD_192_COUNTRIES.find((c) => c.code === 'PL') ??
      WORLD_192_COUNTRIES[0],
    [countryCode]
  );
  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return WORLD_192_COUNTRIES;
    return WORLD_192_COUNTRIES.filter((c) =>
      `${c.code} ${c.name} ${c.region}`.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const riskInfo = RISK_COPY[activeCountry.legalTier];
  const currentImg = venue.gallery[galleryIdx % Math.max(1, venue.gallery.length)] ?? '';

  useEffect(() => {
    setGalleryIdx(0);
  }, [venue.id]);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const plain = text.replace(/\*\*/g, '').slice(0, 900);
      const utter = new SpeechSynthesisUtterance(plain);
      const match = BOT_LANGUAGE_OPTIONS.find((l) => l.code === selectedLang);
      utter.lang = match?.bcp47 || 'pl-PL';
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;
    setInput('');

    const nextHistory = [...messages, { role: 'user' as const, text }];
    setMessages(nextHistory);
    setSending(true);

    try {
      const res = await fetch('/api/ai/venue-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: effectiveLang,
          countryCode: activeCountry.code,
          countryName: activeCountry.name,
          legalTier: activeCountry.legalTier,
          venue: {
            venueCode: venue.venueCode,
            title: venue.title,
            formatLabel: VENUE_FORMAT_LABELS[venue.formatType],
            estimatedAreaM2: venue.estimatedAreaM2,
            stockMode: venue.stockMode,
            licenseFeePln: venue.licenseFeePln ?? 0,
            deposit20Pln: venue.deposit20Pln ?? 0,
            entryFeePln: venue.entryFeePln ?? 0,
            monthlyFeePln: venue.monthlyFeePln ?? 0,
            turnoverPercent: venue.turnoverPercent ?? 3,
            fitoutEstimatePln: venue.fitoutEstimatePln ?? 0,
            furnitureList: venue.furnitureList,
            equipmentList: venue.equipmentList,
            complianceNotes: venue.complianceNotes,
          },
          message: text,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        recommendedLicenseCode?: string;
        riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
        keyPoints?: string[];
        visualFocus?: VisualFocus;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        const errMsg = data.error || 'Bot AI jest chwilowo niedostępny. Spróbuj ponownie.';
        setMessages((prev) => [...prev, { role: 'bot', text: `Błąd: ${errMsg}` }]);
        onNotify(errMsg);
        return;
      }

      const botMsg: BotMessage = {
        role: 'bot',
        text: data.reply,
        recommendedLicenseCode: data.recommendedLicenseCode,
        riskLevel: data.riskLevel,
        keyPoints: data.keyPoints,
        visualFocus: data.visualFocus,
      };
      setMessages((prev) => [...prev, botMsg]);
      if (data.visualFocus) {
        setActiveVisual(data.visualFocus);
      }
      speakText(data.reply);
    } catch {
      const errMsg = 'Nie udało się połączyć z serwerem Bota AI.';
      setMessages((prev) => [...prev, { role: 'bot', text: errMsg }]);
      onNotify(errMsg);
    } finally {
      setSending(false);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      onNotify('Rozpoznawanie mowy niedostępne w tej przeglądarce — wpisz pytanie w polu tekstowym.');
      return;
    }
    const rec = new SpeechCtor();
    const match = BOT_LANGUAGE_OPTIONS.find((l) => l.code === selectedLang);
    rec.lang = match?.bcp47 || 'pl-PL';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        void handleSend(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Wideo-reprezentant AI — ${venue.title}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-[1280px] flex-col overflow-hidden rounded-2xl border border-[#2EE6A6]/45 bg-[#041418] text-[#ECF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#164449] bg-[#061C20] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2EE6A6]/20 text-[#2EE6A6]">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-bold sm:text-base">
                  Bot Wideo-Reprezentant AI · {venue.venueCode} ({VENUE_FORMAT_LABELS[venue.formatType]})
                </h2>
                <span className="rounded bg-[#2EE6A6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#031915]">
                  LIVE AI
                </span>
              </div>
              <p className="text-[11px] text-[#8EB6B1]">
                {MTC_BRAND_CONFIG.brand} · rozmowa we wszystkich językach · licencja wstępna, umeblowanie, asortyment i ryzyko prawne
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Venue quick switcher */}
            <select
              value={venue.id}
              onChange={(e) => {
                const found = allVenues.find((v) => v.id === e.target.value);
                if (found) onSelectVenue(found);
              }}
              aria-label="Zmień lokal"
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 text-xs font-medium text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            >
              {allVenues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.venueCode} · {v.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                  setSpeaking(false);
                }
                setVoiceEnabled((v) => !v);
              }}
              title={voiceEnabled ? 'Wycisz głos bota' : 'Włącz głos bota'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E565C] bg-[#041418] text-[#9BC1BC] hover:border-[#2EE6A6] hover:text-[#34E8B4]"
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij studio Bota"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E565C] bg-[#041418] text-[#9BC1BC] hover:border-rose-400 hover:text-rose-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Language & 192-country control strip */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#12383D] bg-[#05181C] px-4 py-2 text-xs sm:px-6">
          <Globe2 className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden="true" />
          <select
            value={selectedLang}
            onChange={(e) => {
              setSelectedLang(e.target.value);
              setCustomLang('');
            }}
            aria-label="Język rozmowy z botem"
            className="rounded-md border border-[#1E565C] bg-[#041418] px-2 py-1 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {BOT_LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customLang}
            onChange={(e) => setCustomLang(e.target.value)}
            placeholder="lub dowolny inny język..."
            className="w-40 rounded-md border border-[#1E565C] bg-[#041418] px-2 py-1 text-[11px] text-[#ECF9F6] placeholder:text-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
          />

          <span className="mx-1 hidden h-4 w-px bg-[#164449] sm:inline-block" />

          <input
            type="search"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Kraj (192)..."
            className="w-28 rounded-md border border-[#1E565C] bg-[#041418] px-2 py-1 text-[11px] text-[#ECF9F6] placeholder:text-[#5F8A85] focus:border-[#2EE6A6] focus:outline-none"
          />
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            aria-label="Kraj docelowy licencji"
            className="max-w-[200px] rounded-md border border-[#1E565C] bg-[#041418] px-2 py-1 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {filteredCountries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>

          <span className={`ml-auto rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${riskInfo.className}`}>
            {riskInfo.badge}
          </span>
        </div>

        {/* Main Split Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* LEFT: Video Stage + Live Venue Showcase Tabs */}
          <div className="flex flex-col border-b border-[#12383D] bg-[#031013] lg:col-span-7 lg:overflow-y-auto lg:border-r lg:border-b-0">
            {/* Simulated Video Stage with real venue backdrop & AI Bot avatar */}
            <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#061C20]">
              {currentImg && (
                <img
                  src={currentImg}
                  alt={venue.title}
                  className="h-full w-full object-cover opacity-85"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#031013]/95 via-[#031013]/25 to-[#031013]/40"
              />

              {/* Gallery nav arrows */}
              {venue.gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryIdx((i) => (i - 1 + venue.gallery.length) % venue.gallery.length)
                    }
                    aria-label="Poprzednie zdjęcie lokalu"
                    className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white hover:bg-[#2EE6A6] hover:text-[#031915]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryIdx((i) => (i + 1) % venue.gallery.length)}
                    aria-label="Następne zdjęcie lokalu"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white hover:bg-[#2EE6A6] hover:text-[#031915]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}

              {/* Top-left Bot Live Pill */}
              <div className="absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-[#2EE6A6]/60 bg-[#052620]/90 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    speaking || sending ? 'animate-pulse bg-[#2EE6A6]' : 'bg-emerald-400'
                  }`}
                />
                <span>
                  {speaking
                    ? `BOT MÓWI (${effectiveLang.toUpperCase()})`
                    : sending
                      ? 'BOT ANALIZUJE OFERTĘ I PRAWO...'
                      : `WIDEO-PREZENTACJA · ${venue.venueCode} · ${activeCountry.code}`}
                </span>
              </div>

              {/* Bot Avatar PiP in bottom-left */}
              <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3 rounded-xl border border-[#2EE6A6]/50 bg-[#041D21]/90 px-3.5 py-2.5 backdrop-blur-md">
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#2EE6A6] to-[#0E7A56] text-[#031915] shadow-lg">
                    <Bot className="h-6 w-6" aria-hidden="true" />
                    {(speaking || listening) && (
                      <span className="absolute inset-0 animate-ping rounded-full border-2 border-[#2EE6A6]/70" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#ECF9F6]">
                      MTC AI Representative · {effectiveLang}
                    </div>
                    <div className="text-[11px] text-[#8EB6B1]">
                      {listening
                        ? 'Słucham Twojego pytania...'
                        : `Model zero własnych lokali · ${activeCountry.name}`}
                    </div>
                    <div className="mt-1 flex items-center gap-0.5">
                      {[10, 18, 12, 22, 14, 16, 8, 20].map((h, idx) => (
                        <span
                          key={idx}
                          className={`w-1 rounded-full bg-[#2EE6A6] transition-all ${
                            speaking || listening ? 'opacity-100' : 'opacity-35'
                          }`}
                          style={{
                            height: speaking || listening ? `${Math.max(4, (h + (idx % 3) * 4) / 2)}px` : '4px',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onReservePackage(venue)}
                  className="rounded-xl bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] shadow-lg hover:bg-[#49F0B6]"
                >
                  Zarezerwuj licencję wstępną (20%)
                </button>
              </div>
            </div>

            {/* Visual Showcase Switcher synced with Bot visualFocus */}
            <div className="border-b border-[#12383D] bg-[#061A1E] px-4 py-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'OVERVIEW', label: 'Lokal', icon: Store },
                    { id: 'FURNITURE', label: 'Umeblowanie', icon: Armchair },
                    { id: 'ASSORTMENT', label: 'Asortyment', icon: Package },
                    { id: 'RISK', label: 'Ryzyko zakazanych', icon: ShieldAlert },
                    { id: 'LICENSE', label: 'Licencja wstępna', icon: FileCheck2 },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeVisual === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveVisual(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#2EE6A6] text-[#031915]'
                          : 'border border-[#18484D] bg-[#041418] text-[#9BC1BC] hover:border-[#2EE6A6]/60 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Details Card */}
            <div className="flex-1 p-4 text-xs sm:p-5">
              {activeVisual === 'OVERVIEW' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#ECF9F6]">{venue.title}</h3>
                    <span className="font-mono text-[11px] text-[#34E8B4]">
                      ~{venue.estimatedAreaM2} m² · {venue.stockMode === 'WITH_STOCK' ? 'Z zaopatrzeniem startowym' : 'Bez towaru startowego'}
                    </span>
                  </div>
                  <p className="leading-relaxed text-[#A4C7C2]">{venue.description}</p>
                  <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3 text-[11px] text-[#C6E2DE]">
                    <strong className="text-[#34E8B4]">Zgodność prawna ({venue.countryCode}):</strong>{' '}
                    {venue.complianceNotes}
                  </div>
                  {venue.gallery.length > 1 && (
                    <div className="grid grid-cols-3 gap-2">
                      {venue.gallery.slice(0, 6).map((src, i) => (
                        <button
                          key={src + i}
                          type="button"
                          onClick={() => setGalleryIdx(i)}
                          className={`overflow-hidden rounded-lg border ${
                            i === galleryIdx ? 'border-[#2EE6A6]' : 'border-[#164449]'
                          }`}
                        >
                          <img src={src} alt="" className="h-16 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeVisual === 'FURNITURE' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#ECF9F6]">
                    Spis umeblowania i zabudowy (BOM) — {venue.venueCode}
                  </h3>
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {venue.furnitureList.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-[#194A50] bg-[#061C20] px-3 py-2 text-[#C6E2DE]"
                      >
                        • {item}
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-lg border border-[#2EE6A6]/35 bg-[#07262B] px-3 py-2 text-[11px] text-[#A4C7C2]">
                    Szacunkowy koszt adaptacji i umeblowania:{' '}
                    <strong className="font-mono text-[#34E8B4]">
                      ~{formatMoneyFromPln(venue.fitoutEstimatePln ?? 0, currency)}
                    </strong>
                  </div>
                </div>
              )}

              {activeVisual === 'ASSORTMENT' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#ECF9F6]">
                    Wyposażenie techniczne i asortyment ({activeCountry.name})
                  </h3>
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {venue.equipmentList.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-[#194A50] bg-[#061C20] px-3 py-2 text-[#C6E2DE]"
                      >
                        • {item}
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3 text-[11px] text-[#A4C7C2]">
                    <strong className="text-[#ECF9F6]">Model zaopatrzenia:</strong> Wysyłka towaru
                    i zgodność przesyłki leży po stronie hurtowni i partnerów zaopatrzeniowych.
                    Dystrybucja lokalna oraz posiadanie wymaganych zezwoleń spoczywa na posiadaczu
                    licencji.
                  </div>
                </div>
              )}

              {activeVisual === 'RISK' && (
                <div className="space-y-3">
                  <div className={`rounded-lg border p-3.5 ${riskInfo.className}`}>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{riskInfo.badge}</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed">{riskInfo.summary}</p>
                  </div>
                  <ul className="space-y-2">
                    {riskInfo.points.map((pt, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-[#194A50] bg-[#061C20] px-3 py-2 text-[#C6E2DE]"
                      >
                        • {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeVisual === 'LICENSE' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#ECF9F6]">
                    Rekomendowana licencja wstępna — {venue.venueCode} ({activeCountry.code})
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Licencja całkowita (100%)</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                        {formatMoneyFromPln(venue.licenseFeePln ?? 0, currency)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#2EE6A6]/45 bg-[#07262B] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Zaliczka 20% (przedumowna)</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#2EE6A6]">
                        {formatMoneyFromPln(
                          venue.deposit20Pln ?? Math.round((venue.licenseFeePln ?? 0) * 0.2),
                          currency
                        )}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Opłata wstępna</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                        {formatMoneyFromPln(venue.entryFeePln ?? 0, currency)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Opłata miesięczna</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                        {formatMoneyFromPln(venue.monthlyFeePln ?? 0, currency)}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#2EE6A6]/45 bg-[#07262B] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Procent od obrotu</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#2EE6A6]">
                        {(venue.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3">
                      <div className="text-[10px] text-[#8EB6B1]">Czas uruchomienia</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#ECF9F6]">
                        {venue.leadTimeWeeks ?? '6–10 tyg.'}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8EB6B1]">
                    Każdy pełnoletni / uprawniony podmiot ma prawo zakupu licencji. MTC Grupa / MMT
                    udostępnia wyłącznie markę, dokumentację i gotowy model projektu. 100%
                    odpowiedzialności koncesyjnej i podatkowej ponosi licencjobiorca.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Multilingual Chat Panel */}
          <div className="flex min-h-[360px] flex-col bg-[#05181C] lg:col-span-5 lg:min-h-0">
            <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#2EE6A6] font-medium text-[#031915]'
                        : 'border border-[#194A50] bg-[#072024] text-[#E4F4F1]'
                    }`}
                  >
                    {m.text.replace(/\*\*/g, '')}
                  </div>
                  {m.role === 'bot' && (m.recommendedLicenseCode || (m.keyPoints && m.keyPoints.length > 0)) && (
                    <div className="mt-1.5 w-[92%] space-y-1 rounded-lg border border-[#17464B] bg-[#041418] px-3 py-2 text-[11px] text-[#A4C7C2]">
                      {m.recommendedLicenseCode && (
                        <div className="flex items-center gap-1.5 font-semibold text-[#34E8B4]">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>Rekomendowana licencja: {m.recommendedLicenseCode}</span>
                        </div>
                      )}
                      {m.keyPoints?.map((kp, i) => (
                        <div key={i}>• {kp}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#34E8B4]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Bot AI przygotowuje odpowiedź ({effectiveLang})...</span>
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-1.5 border-t border-[#12383D] bg-[#041418] px-3 py-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(qp)}
                  className="rounded-full border border-[#1E565C] bg-[#072024] px-2.5 py-1 text-[10px] font-medium text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#34E8B4] disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2 border-t border-[#164449] bg-[#061C20] p-3"
            >
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={listening ? 'Zatrzymaj mikrofon' : 'Mów do bota'}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  listening
                    ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                    : 'border-[#1E565C] bg-[#041418] text-[#9BC1BC] hover:border-[#2EE6A6] hover:text-[#34E8B4]'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Zapytaj w języku: ${effectiveLang}...`}
                className="min-w-0 flex-1 rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-xs text-[#ECF9F6] placeholder:text-[#658F8A] focus:border-[#2EE6A6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Wyślij"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
