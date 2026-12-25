import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  MTC_BRAND_CONFIG,
  type PublishedLicensedVenue,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import { WORLD_192_COUNTRIES, type WorldCountryEntry } from '../data/world192Countries';

export const RESPONSIBILITY_MODEL_CLAUSES = [
  'Odpowiedzialność za wysyłkę i zgodność przesyłki towaru spoczywa na hurtowniach i partnerach zaopatrzeniowych.',
  'Odpowiedzialność za dystrybucję, sprzedaż i obsługę klienta lokalnego spoczywa wyłącznie na posiadaczu licencji.',
  'Każdy pełnoletni / uprawniony podmiot ma prawo zakupu licencji MTC Grupa / MMT.',
  'Licencjobiorca ma obowiązek posiadania wszelkich wymaganych lokalnych licencji, koncesji i pozwoleń.',
  'MTC Grupa / MMT udostępnia markę, know-how oraz model gotowego projektu (zero własnych lokali).',
] as const;

const SOCIAL_PLATFORMS = ['LinkedIn', 'Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'Telegram', 'WhatsApp'] as const;
const TARGET_LANGS = ['polski', 'English', 'Deutsch', 'Nederlands', 'Norsk', 'Español', 'Français', 'Čeština', 'العربية', 'Українська', 'Português', 'Italiano'] as const;

function getBaselineHints(entry: WorldCountryEntry): {
  recommended: string[];
  markings: string[];
  warning: string;
} {
  if (entry.legalTier === 'ZERO_TOLERANCE') {
    return {
      recommended: [
        'Wyłącznie model B2B / konsultingowy lub oprogramowanie IT bez oferty THC/CBD',
        'Brak promocji suszu, olejków i spożywki konopnej',
      ],
      markings: [
        'Oznaczenie: „Zero promocji substancji kontrolowanych w tym kraju”',
        'Disclaimer: MTC udostępnia wyłącznie markę / model technologiczny',
      ],
      warning: `Kraj ${entry.name} (${entry.code}) stosuje politykę Zero Tolerance — zakaz reklamy i wwozu produktów THC/CBD.`,
    };
  }
  if (entry.legalTier === 'MEDICAL_OPEN') {
    return {
      recommended: [
        'P1 / P2 — Apteka & Telemedicine Hub (wymagane zezwolenie farmaceutyczne)',
        entry.code === 'DE'
          ? 'A2 — Cannabis Social Club (CSC zgodny z KCanG)'
          : entry.code === 'NL'
            ? 'C1 — Coffeeshop Lounge (koncesja gminna)'
            : 'S1 / K1 — Stoisko / Kiosk CBD i kosmetyki CPNP',
      ],
      markings: [
        `Weryfikacja wieku ${entry.code === 'US' ? '21+' : '18+'}`,
        'Wymóg: „Licencjobiorca odpowiada za posiadanie pozwoleń lokalnych”',
        'Informacja: „Wysyłka: hurtownie / Dystrybucja: posiadacz licencji”',
      ],
      warning: `W ${entry.name} (${entry.code}) oferta THC jest dozwolona wyłącznie w modelu medycznym lub ściśle licencjonowanym.`,
    };
  }
  return {
    recommended: [
      'S1 — Wyspa Pasażowa CBD i kosmetyki',
      'K1 — Kiosk Modułowy (asortyment bez THC, akcesoria 18+)',
    ],
    markings: [
      'Oznaczenie wieku 18+ i limitu THC zgodnego z normą lokalną',
      'Zakaz obietnic leczniczych w reklamie CBD',
      'Disclaimer: „MTC udostępnia markę i gotowy projekt; pozwolenia po stronie licencjobiorcy”',
    ],
    warning: `W ${entry.name} (${entry.code}) komunikacja powinna skupiać się wyłącznie na legalnych produktach CBD, kosmetykach, waporyzatorach i modelu licencyjnym.`,
  };
}

interface SocialOfferStudioProps {
  licensedVenues: PublishedLicensedVenue[];
  initialCountryCode?: string;
  onNotify: (msg: string) => void;
}

export const SocialOfferStudio: React.FC<SocialOfferStudioProps> = ({
  licensedVenues,
  initialCountryCode = 'PL',
  onNotify,
}) => {
  const [countryQuery, setCountryQuery] = useState('');
  const [targetCountryCode, setTargetCountryCode] = useState(initialCountryCode.toUpperCase());
  const [targetLang, setTargetLang] = useState<string>('English');
  const [platform, setPlatform] = useState<string>('LinkedIn');
  const [selectedVenueCode, setSelectedVenueCode] = useState<string>(
    licensedVenues[0]?.venueCode ?? 'P1'
  );
  const [customDetails, setCustomDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    translatedPost: string;
    recommendedLicenses: string[];
    requiredMarkings: string[];
    complianceWarning: string;
  } | null>(null);

  const selectedCountry = useMemo(
    () =>
      WORLD_192_COUNTRIES.find((c) => c.code === targetCountryCode) ?? WORLD_192_COUNTRIES[0],
    [targetCountryCode]
  );

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return WORLD_192_COUNTRIES.slice(0, 40);
    return WORLD_192_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    ).slice(0, 40);
  }, [countryQuery]);

  const selectedVenue = useMemo(
    () => licensedVenues.find((v) => v.venueCode === selectedVenueCode) ?? licensedVenues[0],
    [licensedVenues, selectedVenueCode]
  );

  const baselineHints = useMemo(() => getBaselineHints(selectedCountry), [selectedCountry]);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    const offerTitle = selectedVenue
      ? `${selectedVenue.title} (${VENUE_FORMAT_LABELS[selectedVenue.formatType]})`
      : 'Licencja MTC Grupa / Micro Med Therapeutics';
    const offerDetails = [
      selectedVenue
        ? `Licencja: ${selectedVenue.licenseFeePln ?? 0} PLN (zaliczka 20% + dopłata 80%), opłata wstępna: ${selectedVenue.entryFeePln ?? 0} PLN, miesięczna: ${selectedVenue.monthlyFeePln ?? 0} PLN, % od obrotu: ${selectedVenue.turnoverPercent ?? 3}%.`
        : '',
      customDetails.trim(),
      `Model odpowiedzialności: ${RESPONSIBILITY_MODEL_CLAUSES.join(' ')}`,
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const res = await fetch('/api/ai/social-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryName: selectedCountry.name,
          countryCode: selectedCountry.code,
          targetLanguage: targetLang,
          platform,
          offerTitle,
          offerDetails,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        translatedPost?: string;
        recommendedLicenses?: string[];
        requiredMarkings?: string[];
        complianceWarning?: string;
        error?: string;
      };
      if (!res.ok || !data.translatedPost) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setResult({
        translatedPost: data.translatedPost,
        recommendedLicenses: Array.isArray(data.recommendedLicenses)
          ? data.recommendedLicenses
          : baselineHints.recommended,
        requiredMarkings: Array.isArray(data.requiredMarkings)
          ? data.requiredMarkings
          : baselineHints.markings,
        complianceWarning: data.complianceWarning || baselineHints.warning,
      });
      onNotify(`Wygenerowano przetłumaczony post i wskazówki prawne dla ${selectedCountry.name} (${selectedCountry.code}).`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się wygenerować posta AI.';
      setError(msg);
      // Provide clean structured local fallback draft with all mandatory clauses
      const localDraft = [
        `[${platform} · ${selectedCountry.name} (${selectedCountry.code}) · ${targetLang}]`,
        `${offerTitle}`,
        selectedVenue
          ? `Model gotowego projektu: ~${selectedVenue.estimatedAreaM2} m², opłata wstępna ${selectedVenue.entryFeePln ?? 0} PLN, miesięczna ${selectedVenue.monthlyFeePln ?? 0} PLN, ${selectedVenue.turnoverPercent ?? 3}% od obrotu.`
          : '',
        `Kontakt: ${MTC_BRAND_CONFIG.operator} · ${MTC_BRAND_CONFIG.contact}`,
        ...RESPONSIBILITY_MODEL_CLAUSES.map((c) => `• ${c}`),
      ]
        .filter(Boolean)
        .join('\n');
      setResult({
        translatedPost: localDraft,
        recommendedLicenses: baselineHints.recommended,
        requiredMarkings: baselineHints.markings,
        complianceWarning: baselineHints.warning,
      });
    } finally {
      setLoading(false);
    }
  };

  const shareText = result?.translatedPost || `${selectedVenue?.title ?? 'MTC Grupa'} — ${MTC_BRAND_CONFIG.contact}`;
  const encodedText = encodeURIComponent(shareText);
  const shareUrl = encodeURIComponent(typeof window !== 'undefined' ? window.location.origin : 'https://mmt.example');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      onNotify('Skopiowano treść posta do schowka.');
    } catch {
      onNotify('Nie udało się skopiować automatycznie.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `MTC Grupa — ${selectedCountry.name}`,
          text: shareText,
        });
      } catch {
        // user cancelled share
      }
    } else {
      await handleCopy();
    }
  };

  const handleDownload = () => {
    const body = [
      `# Post Social Media — ${selectedCountry.name} (${selectedCountry.code}) · ${platform} · ${targetLang}`,
      '',
      result?.translatedPost ?? shareText,
      '',
      '## Rekomendowane licencje dla kraju',
      ...(result?.recommendedLicenses ?? baselineHints.recommended).map((x) => `- ${x}`),
      '',
      '## Obowiązkowe oznaczenia i model odpowiedzialności',
      ...(result?.requiredMarkings ?? baselineHints.markings).map((x) => `- ${x}`),
      ...RESPONSIBILITY_MODEL_CLAUSES.map((x) => `- ${x}`),
    ].join('\n');
    const blob = new Blob([body], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmt-social-${selectedCountry.code.toLowerCase()}-${selectedVenueCode.toLowerCase()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mmt-panel rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#164448] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#ECF9F6]">
            <Share2 className="h-4.5 w-4.5 text-[#2EE6A6]" aria-hidden={true} />
            <span>Social Media & Auto-Tłumaczenie Ofert (192 kraje)</span>
          </h2>
          <p className="mt-1 text-xs text-[#8EB6B1]">
            Automatyczne tłumaczenie oferty licencyjnej pod dowolny kraj świata z podpowiedziami, jakie licencje przedstawiać i jakie oznaczenia prawne dodać.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#2EE6A6]/40 bg-[#0A3430] px-2.5 py-1 font-mono text-[10px] font-bold text-[#34E8B4]">
          <Globe2 className="h-3 w-3" aria-hidden={true} />
          {selectedCountry.name} ({selectedCountry.code}) · {selectedCountry.legalTier}
        </span>
      </div>

      {/* Explicit Legal Responsibility Model */}
      <div className="rounded-xl border border-[#1E565C] bg-[#05181C] p-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#34E8B4]">
          <ShieldCheck className="h-4 w-4" aria-hidden={true} />
          <span>Model podziału odpowiedzialności MTC Grupa / MMT</span>
        </div>
        <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] text-[#C2DCD8] md:grid-cols-2">
          {RESPONSIBILITY_MODEL_CLAUSES.map((clause) => (
            <li key={clause} className="flex items-start gap-1.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
              <span>{clause}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <label className="block">
          <span className="font-semibold text-[#9EC2BD]">Szukaj kraju (baza 192)</span>
          <input
            type="search"
            value={countryQuery}
            onChange={(e) => setCountryQuery(e.target.value)}
            placeholder="np. Niemcy, DE, Brazylia..."
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="font-semibold text-[#9EC2BD]">Kraj docelowy</span>
          <select
            value={targetCountryCode}
            onChange={(e) => setTargetCountryCode(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {filteredCountries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code}) — {c.region}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-semibold text-[#9EC2BD]">Język posta</span>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {TARGET_LANGS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-semibold text-[#9EC2BD]">Platforma social media</span>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {SOCIAL_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        <label className="block">
          <span className="font-semibold text-[#9EC2BD]">Pakiet licencyjny / oferta</span>
          <select
            value={selectedVenueCode}
            onChange={(e) => setSelectedVenueCode(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          >
            {licensedVenues.map((v) => (
              <option key={v.id} value={v.venueCode}>
                {v.venueCode} — {VENUE_FORMAT_LABELS[v.formatType]}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="font-semibold text-[#9EC2BD]">Dodatkowe informacje (opcjonalnie)</span>
          <input
            type="text"
            value={customDetails}
            onChange={(e) => setCustomDetails(e.target.value)}
            placeholder="np. szukamy partnerów lokalowych w centrum miasta, leasing EV dostępny..."
            className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden={true} />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden={true} />
          )}
          <span>{loading ? 'Tłumaczenie i analiza prawa...' : 'Przetłumacz ofertę i dobierz oznaczenia (AI)'}</span>
        </button>
        {error && <span className="text-[11px] text-amber-300">Uwaga (tryb lokalny): {error}</span>}
      </div>

      {/* Hints + Generated Post */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5 text-xs">
          <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-amber-100">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden={true} />
              <span>Wskazówka prawna ({selectedCountry.code})</span>
            </div>
            <p className="mt-1 leading-relaxed">{result?.complianceWarning ?? baselineHints.warning}</p>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="font-bold text-[#34E8B4]">Jakie licencje przedstawiać:</div>
            <ul className="mt-1.5 space-y-1 text-[#C2DCD8]">
              {(result?.recommendedLicenses ?? baselineHints.recommended).map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-[#18484D] bg-[#05181C] p-3">
            <div className="font-bold text-[#34E8B4]">Obowiązkowe oznaczenia w poście:</div>
            <ul className="mt-1.5 space-y-1 text-[#C2DCD8]">
              {(result?.requiredMarkings ?? baselineHints.markings).map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col rounded-lg border border-[#1E565C] bg-[#05181C] p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-2">
            <span className="font-mono text-[11px] font-bold text-[#34E8B4]">
              Gotowy post ({platform} · {targetLang})
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded border border-[#225F66] bg-[#082429] px-2.5 py-1 text-[11px] text-[#ECF9F6] hover:border-[#2EE6A6]"
              >
                <Copy className="h-3 w-3" aria-hidden={true} />
                <span>Kopiuj</span>
              </button>
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1 rounded border border-[#225F66] bg-[#082429] px-2.5 py-1 text-[11px] text-[#ECF9F6] hover:border-[#2EE6A6]"
              >
                <Share2 className="h-3 w-3" aria-hidden={true} />
                <span>Udostępnij</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 rounded bg-[#175B4B] px-2.5 py-1 text-[11px] font-semibold text-[#ECF9F6] hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                <Download className="h-3 w-3" aria-hidden={true} />
                <span>.md</span>
              </button>
            </div>
          </div>
          <pre className="mt-3 flex-1 max-h-64 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#E4F7F3]">
            {shareText}
          </pre>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#164448] pt-3 text-[11px]">
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#082429] px-2.5 py-1 font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <span>LinkedIn</span>
              <ExternalLink className="h-3 w-3" aria-hidden={true} />
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}&quote=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#082429] px-2.5 py-1 font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <span>Facebook</span>
              <ExternalLink className="h-3 w-3" aria-hidden={true} />
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#082429] px-2.5 py-1 font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <span>X / Twitter</span>
              <ExternalLink className="h-3 w-3" aria-hidden={true} />
            </a>
            <a
              href={`https://t.me/share/url?url=${shareUrl}&text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#082429] px-2.5 py-1 font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <span>Telegram</span>
              <ExternalLink className="h-3 w-3" aria-hidden={true} />
            </a>
            <a
              href={`https://wa.me/?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#225F66] bg-[#082429] px-2.5 py-1 font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <span>WhatsApp</span>
              <ExternalLink className="h-3 w-3" aria-hidden={true} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
