import React, { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface ChatMsg {
  role: 'user' | 'agent' | 'translation';
  text: string;
  subText?: string;
  ttsLang?: string;
}

interface LegalSalesChatWidgetProps {
  countryCode: string;
  countryName: string;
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

const TRANSLATOR_LANGS = [
  { code: 'pl-PL', label: 'Polski', apiName: 'Polish' },
  { code: 'en-US', label: 'English', apiName: 'English' },
  { code: 'de-DE', label: 'Deutsch', apiName: 'German' },
  { code: 'nb-NO', label: 'Norsk', apiName: 'Norwegian' },
  { code: 'nl-NL', label: 'Nederlands', apiName: 'Dutch' },
  { code: 'es-ES', label: 'Español', apiName: 'Spanish' },
  { code: 'fr-FR', label: 'Français', apiName: 'French' },
  { code: 'cs-CZ', label: 'Čeština', apiName: 'Czech' },
  { code: 'uk-UA', label: 'Українська', apiName: 'Ukrainian' },
  { code: 'it-IT', label: 'Italiano', apiName: 'Italian' },
  { code: 'ar-AE', label: 'العربية', apiName: 'Arabic' },
  { code: 'zh-CN', label: '中文', apiName: 'Chinese' },
] as const;

export const LegalSalesChatWidget: React.FC<LegalSalesChatWidgetProps> = ({
  countryCode,
  countryName,
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'AGENT' | 'TRANSLATOR'>('AGENT');
  const [srcLang, setSrcLang] = useState<string>('pl-PL');
  const [tgtLang, setTgtLang] = useState<string>('en-US');

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'agent',
      text: `Dzień dobry! Jestem Agentem Informacyjno-Handlowo-Prawnym MTC / MMT (baza 192 kraje). Mogę wyjaśnić ofertę licencyjną, opłaty, leasing pojazdów oraz regulacje dla ${countryName} (${countryCode}). Przełącz u góry na „Tłumacz Live”, aby tłumaczyć czat i rozmowę głosową w czasie rzeczywistym.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const salesAgentBaseUrl = import.meta.env.VITE_MTC_SALES_AGENT_API_URL?.trim().replace(/\\/+$/, '');
  const recRef = useRef<BrowserSpeechRecognition | null>(null);

  const speakText = (text: string, langCode = 'pl-PL') => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
      u.lang = langCode;
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech synthesis errors
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading) return;
    setInput('');
    setLoading(true);

    if (mode === 'TRANSLATOR') {
      const srcMeta = TRANSLATOR_LANGS.find((l) => l.code === srcLang) ?? TRANSLATOR_LANGS[0];
      const tgtMeta = TRANSLATOR_LANGS.find((l) => l.code === tgtLang) ?? TRANSLATOR_LANGS[1];
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: prompt, subText: `${srcMeta.label} → ${tgtMeta.label}` },
      ]);
      try {
        const res = await fetch('/api/ai/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: prompt,
            sourceLang: srcMeta.apiName,
            targetLang: tgtMeta.apiName,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          translatedText?: string;
          error?: string;
        };
        if (res.ok && data.translatedText) {
          setMessages((prev) => [
            ...prev,
            {
              role: 'translation',
              text: data.translatedText!,
              subText: `Tłumaczenie (${tgtMeta.label})`,
              ttsLang: tgtMeta.code,
            },
          ]);
          speakText(data.translatedText, tgtMeta.code);
        } else {
          setMessages((prev) => [
            ...prev,
            { role: 'agent', text: data.error || 'Tłumacz chwilowo niedostępny.' },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          { role: 'agent', text: 'Błąd połączenia podczas tłumaczenia.' },
        ]);
      } finally {
        setLoading(false);
      }
      return;
    }

    // AGENT mode
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    try {
      const useExternalAgent = Boolean(salesAgentBaseUrl);
      const res = await fetch(
        useExternalAgent ? `${salesAgentBaseUrl}/api/chat` : '/api/admin-agent',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            useExternalAgent
              ? { message: prompt, countryCode, countryName }
              : {
                  agentType: 'LEGAL_SALES',
                  prompt,
                  context: `Aktywny kraj użytkownika: ${countryName} (${countryCode}). Baza: 192 kraje. Model zero własnych lokali, brak przechowywania danych telemedycznych.`,
                  countryCode,
                }
          ),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        output?: string;
        reply?: string;
        error?: string;
      };
      const agentReply = data.reply || data.output;
      const reply =
        res.ok && agentReply
          ? agentReply
          : data.error || 'Nie udało się połączyć z agentem informacyjnym.';
      setMessages((prev) => [...prev, { role: 'agent', text: reply, ttsLang: 'pl-PL' }]);
      if (res.ok && data.output) speakText(reply, 'pl-PL');
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'agent', text: 'Błąd połączenia z serwerem. Spróbuj ponownie.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'agent',
          text: 'Twoja przeglądarka nie obsługuje rozpoznawania mowy — skorzystaj z pola tekstowego.',
        },
      ]);
      return;
    }
    const rec = new Ctor();
    rec.lang = mode === 'TRANSLATOR' ? srcLang : 'pl-PL';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) void sendMessage(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="fixed right-5 bottom-16 z-40">
      {open ? (
        <div
          className="flex h-[480px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#2EE6A6]/60 bg-[#05181C] shadow-2xl"
          role="dialog"
          aria-label="Live czat i tłumacz rozmów biznesowych"
        >
          {/* Header */}
          <div className="border-b border-[#164448] bg-[#082429] px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {mode === 'TRANSLATOR' ? (
                  <Languages className="h-4.5 w-4.5 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
                ) : (
                  <Bot className="h-4.5 w-4.5 shrink-0 text-[#2EE6A6]" aria-hidden={true} />
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#ECF9F6]">
                    {mode === 'TRANSLATOR'
                      ? 'Tłumacz Biznesowy Live (Tekst + Głos)'
                      : 'Agent Handlowo-Prawny'}
                  </div>
                  <div className="font-mono text-[10px] text-[#34E8B4]">
                    {mode === 'TRANSLATOR'
                      ? 'Rozmowy & negocjacje B2B'
                      : `Teleczat · ${countryCode}`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                    setTtsEnabled((v) => !v);
                  }}
                  aria-label={ttsEnabled ? 'Wycisz głos' : 'Włącz głos'}
                  className="rounded p-1.5 text-[#9EC2BD] hover:bg-[#0E363C] hover:text-[#34E8B4]"
                >
                  {ttsEnabled ? (
                    <Volume2 className="h-4 w-4" aria-hidden={true} />
                  ) : (
                    <VolumeX className="h-4 w-4" aria-hidden={true} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Zamknij czat"
                  className="rounded p-1.5 text-[#9EC2BD] hover:bg-[#0E363C] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden={true} />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-[#041418] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setMode('AGENT')}
                className={`rounded-md py-1 transition-colors ${
                  mode === 'AGENT'
                    ? 'bg-[#2EE6A6] text-[#031915]'
                    : 'text-[#8EB6B1] hover:text-white'
                }`}
              >
                Agent AI
              </button>
              <button
                type="button"
                onClick={() => setMode('TRANSLATOR')}
                className={`rounded-md py-1 transition-colors ${
                  mode === 'TRANSLATOR'
                    ? 'bg-[#2EE6A6] text-[#031915]'
                    : 'text-[#8EB6B1] hover:text-white'
                }`}
              >
                Tłumacz Live
              </button>
            </div>

            {/* Language Pair Bar for Translator */}
            {mode === 'TRANSLATOR' && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                <select
                  value={srcLang}
                  onChange={(e) => setSrcLang(e.target.value)}
                  aria-label="Język źródłowy"
                  className="min-w-0 flex-1 rounded-md border border-[#225F66] bg-[#041418] px-2 py-1 text-[#ECF9F6]"
                >
                  {TRANSLATOR_LANGS.map((l) => (
                    <option key={`src-${l.code}`} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const prevSrc = srcLang;
                    setSrcLang(tgtLang);
                    setTgtLang(prevSrc);
                  }}
                  title="Zamień języki"
                  aria-label="Zamień języki"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#225F66] bg-[#061C20] text-[#34E8B4] hover:border-[#2EE6A6]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden={true} />
                </button>
                <select
                  value={tgtLang}
                  onChange={(e) => setTgtLang(e.target.value)}
                  aria-label="Język docelowy"
                  className="min-w-0 flex-1 rounded-md border border-[#225F66] bg-[#041418] px-2 py-1 text-[#ECF9F6]"
                >
                  {TRANSLATOR_LANGS.map((l) => (
                    <option key={`tgt-${l.code}`} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-8 bg-[#2EE6A6] font-medium text-[#031915]'
                    : m.role === 'translation'
                      ? 'mr-4 border border-[#2EE6A6]/50 bg-[#0A342C]/65 text-[#ECF9F6]'
                      : 'mr-6 border border-[#18484D] bg-[#082125] text-[#D7ECE9]'
                }`}
              >
                {m.subText && (
                  <div
                    className={`mb-0.5 flex items-center justify-between text-[9.5px] font-mono ${
                      m.role === 'user' ? 'text-[#053328]' : 'text-[#34E8B4]'
                    }`}
                  >
                    <span>{m.subText}</span>
                    {m.role === 'translation' && m.ttsLang && (
                      <button
                        type="button"
                        onClick={() => speakText(m.text, m.ttsLang)}
                        aria-label="Odtwórz tłumaczenie"
                        className="hover:underline"
                      >
                        🔊 Odtwórz
                      </button>
                    )}
                  </div>
                )}
                <div>{m.text}</div>
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#18484D] bg-[#082125] px-3 py-2 text-[#8EB6B1]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2EE6A6]" aria-hidden={true} />
                <span>
                  {mode === 'TRANSLATOR'
                    ? 'Tłumaczę na żywo...'
                    : 'Analizuję ofertę i przepisy...'}
                </span>
              </div>
            )}
          </div>

          {/* Input & Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-1.5 border-t border-[#164448] bg-[#061C20] p-2.5"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Zatrzymaj nagrywanie' : 'Mów do mikrofonu'}
              title={
                mode === 'TRANSLATOR'
                  ? 'Powiedz zdanie — zostanie przetłumaczone i odczytane na głos'
                  : 'Rozmowa głosowa z agentem'
              }
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                listening
                  ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                  : 'border-[#225F66] bg-[#082429] text-[#34E8B4] hover:border-[#2EE6A6]'
              }`}
            >
              {listening ? (
                <MicOff className="h-4 w-4" aria-hidden={true} />
              ) : (
                <Mic className="h-4 w-4" aria-hidden={true} />
              )}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'TRANSLATOR'
                  ? 'Wpisz lub powiedz tekst do tłumaczenia...'
                  : 'Zapytaj o ofertę, licencje, prawo...'
              }
              className="min-w-0 flex-1 rounded-lg border border-[#225F66] bg-[#041418] px-2.5 py-2 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Wyślij"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden={true} />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#2EE6A6]/60 bg-[#072429] px-4 py-2.5 text-xs font-bold text-[#ECF9F6] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:bg-[#2EE6A6] hover:text-[#031915]"
        >
          <Languages className="h-4 w-4 text-[#2EE6A6]" aria-hidden={true} />
          <span>Live Czat & Tłumacz B2B</span>
        </button>
      )}
    </div>
  );
};
