import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Globe,
  KeyRound,
  Leaf,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { MmtUserSession } from '../data/adminAccess';
import {
  LICENSING_REGULATION_POINTS,
  MTC_BRAND_CONFIG,
} from '../data/mtcLicensingConfig';
import type { AppTab, LanguageCode } from '../types/mmt';
import { publicAsset } from '../pagesAsset';

interface WelcomeStartScreenProps {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onEnterApp: (
    targetTab?: AppTab,
    openMarketplaceSubTab?: 'katalog' | 'lokale-licencyjne' | 'licencje'
  ) => void;
  onAdminLogin: (session: MmtUserSession, token: string) => void;
}

export const WelcomeStartScreen: React.FC<WelcomeStartScreenProps> = ({
  language,
  onChangeLanguage,
  onEnterApp,
  onAdminLogin,
}) => {
  const [legalModal, setLegalModal] = useState<'TERMS' | 'PRIVACY' | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminMode, setAdminMode] = useState<'LOGIN' | 'SETUP' | 'RESET'>('LOGIN');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetPreview, setResetPreview] = useState<string | null>(null);
  const [resetRequested, setResetRequested] = useState(false);
  const [usingEnvSecret, setUsingEnvSecret] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);
  const isEn = language === 'EN';

  useEffect(() => {
    if (!adminModalOpen) return;
    let active = true;
    setAdminError(null);
    setAdminSuccess(null);
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data: { adminPasswordConfigured?: boolean; usingEnvSecret?: boolean }) => {
        if (!active) return;
        setUsingEnvSecret(Boolean(data.usingEnvSecret));
        setAdminMode(data.adminPasswordConfigured ? 'LOGIN' : 'SETUP');
      })
      .catch(() => {
        if (active) setAdminMode('LOGIN');
      });
    return () => {
      active = false;
    };
  }, [adminModalOpen]);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = adminEmail.trim().toLowerCase();
    setAdminError(null);
    setAdminSuccess(null);

    if (adminMode === 'SETUP') {
      if (adminPassword.length < 8) {
        setAdminError('Hasło administratora musi mieć minimum 8 znaków.');
        return;
      }
      if (adminPassword !== adminPasswordConfirm) {
        setAdminError('Wprowadzone hasła nie są identyczne.');
        return;
      }
      setAdminLoading(true);
      try {
        const res = await fetch('/api/auth/setup-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleaned, password: adminPassword }),
        });
        const data = (await res.json()) as {
          token?: string;
          session?: { email: string; name: string; role: 'ADMIN_COMPLIANCE'; panelRole: 'ADMIN'; isAdmin: boolean };
          error?: string;
        };
        if (!res.ok || !data.token || !data.session) {
          setAdminError(data.error || 'Nie udało się skonfigurować konta administratora.');
          return;
        }
        onAdminLogin(
          {
            ...data.session,
            authMode: 'ADMIN_LOGIN',
            signedInAt: new Date().toLocaleString('pl-PL'),
          },
          data.token
        );
      } catch {
        setAdminError('Błąd połączenia z serwerem autoryzacji.');
      } finally {
        setAdminLoading(false);
      }
      return;
    }

    if (adminMode === 'RESET') {
      if (!resetRequested) {
        setAdminLoading(true);
        try {
          const res = await fetch('/api/auth/request-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleaned }),
          });
          const data = (await res.json()) as { resetPreviewCode?: string; error?: string };
          if (!res.ok) {
            setAdminError(data.error || 'Nie udało się wygenerować kodu resetu.');
            return;
          }
          setResetRequested(true);
          setResetPreview(data.resetPreviewCode || null);
          setAdminSuccess('Wygenerowano jednorazowy kod resetu (ważny 15 min).');
        } catch {
          setAdminError('Błąd połączenia z serwerem.');
        } finally {
          setAdminLoading(false);
        }
        return;
      }

      if (adminPassword.length < 8) {
        setAdminError('Nowe hasło musi mieć minimum 8 znaków.');
        return;
      }
      if (adminPassword !== adminPasswordConfirm) {
        setAdminError('Nowe hasła nie są identyczne.');
        return;
      }
      setAdminLoading(true);
      try {
        const res = await fetch('/api/auth/confirm-reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleaned, code: resetCode.trim(), newPassword: adminPassword }),
        });
        const data = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          setAdminError(data.error || 'Nie udało się zresetować hasła.');
          return;
        }
        setAdminMode('LOGIN');
        setResetRequested(false);
        setResetPreview(null);
        setResetCode('');
        setAdminPassword('');
        setAdminPasswordConfirm('');
        setAdminSuccess(data.message || 'Hasło zresetowane. Możesz się zalogować.');
      } catch {
        setAdminError('Błąd połączenia z serwerem.');
      } finally {
        setAdminLoading(false);
      }
      return;
    }

    // LOGIN
    setAdminLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned, password: adminPassword }),
      });
      const data = (await res.json()) as {
        token?: string;
        session?: { email: string; name: string; role: 'ADMIN_COMPLIANCE' | 'PHARMACY_CLUB' | 'PATIENT'; panelRole: 'ADMIN' | 'PARTNER' | 'CLIENT'; isAdmin: boolean };
        needsAdminSetup?: boolean;
        error?: string;
      };
      if (data.needsAdminSetup) {
        setAdminMode('SETUP');
        setAdminError('Ustaw najpierw pierwsze hasło administratora (min. 8 znaków).');
        return;
      }
      if (!res.ok || !data.token || !data.session) {
        setAdminError(data.error || 'Nieprawidłowe dane logowania.');
        return;
      }
      if (!data.session.isAdmin) {
        setAdminError('To konto nie posiada uprawnień administratora.');
        return;
      }
      onAdminLogin(
        {
          ...data.session,
          authMode: 'ADMIN_LOGIN',
          signedInAt: new Date().toLocaleString('pl-PL'),
        },
        data.token
      );
    } catch {
      setAdminError('Błąd połączenia z serwerem autoryzacji.');
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-[#F2FBF6] text-[#0D2E20]">
      {/* Full-bleed luminous botanical medical backdrop */}
      <img
        src={publicAsset('assets/start/mmt_welcome_bg.jpg')}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-95"
      />
      {/* Subtle radial glow for crystal-clear typography legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.78)_0%,rgba(242,251,246,0.38)_58%,rgba(232,248,239,0.22)_100%)]"
      />

      {/* Top utility bar (AI / SL / PL-EN / small Admin icon) */}
      <header className="relative z-10 flex w-full items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEnterApp('AI_CLINICAL')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8DC4A8]/70 bg-white/80 px-3 py-1 text-xs font-semibold text-[#134B32] shadow-xs backdrop-blur-md transition-colors hover:bg-white"
          >
            <Bot className="h-3.5 w-3.5 text-[#178A54]" aria-hidden="true" />
            <span>AI</span>
          </button>
          <button
            type="button"
            onClick={() => onEnterApp('LICENSING_GLOBAL')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8DC4A8]/70 bg-white/80 px-3 py-1 text-xs font-semibold text-[#134B32] shadow-xs backdrop-blur-md transition-colors hover:bg-white"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#178A54]" aria-hidden="true" />
            <span>SL</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeLanguage(isEn ? 'PL' : 'EN')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8DC4A8]/70 bg-white/85 px-3.5 py-1 text-xs font-semibold text-[#134B32] shadow-xs backdrop-blur-md transition-colors hover:bg-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#178A54]" aria-hidden="true" />
            <span>{isEn ? 'EN / PL' : 'PL / EN'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminError(null);
              setAdminModalOpen(true);
            }}
            title="Logowanie Administratora"
            aria-label="Logowanie Administratora"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#8DC4A8]/70 bg-white/85 text-[#134B32] shadow-xs backdrop-blur-md transition-colors hover:border-[#129B56] hover:bg-white hover:text-[#129B56]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Center hero stack */}
      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-5 py-8 text-center">
        {/* Emblem: Medical Cross + Botanical Leaf + Caduceus */}
        <div className="relative mb-3 flex h-24 w-24 items-center justify-center rounded-[28px] border border-white/90 bg-gradient-to-br from-white/90 via-[#E4F8EC]/90 to-[#CBEED8]/90 shadow-[0_14px_40px_-10px_rgba(20,138,82,0.35)] backdrop-blur-md">
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-2xl border border-[#22A863]/20"
          />
          <Leaf className="h-12 w-12 text-[#169C57] drop-shadow-xs" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white bg-[#179B58] text-xs font-bold text-white shadow-sm"
          >
            +
          </span>
        </div>

        {/* Wordmark */}
        <div className="text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#0F7B47] to-[#1DB86B] sm:text-6xl">
          MMT
        </div>
        <div className="mt-1 text-sm font-bold tracking-[0.14em] text-[#113D29] sm:text-base">
          MICRO MED THERAPEUTICS
        </div>
        <div className="mt-0.5 text-[11px] font-semibold tracking-[0.18em] text-[#286348]">
          {isEn ? 'HEALTH · NATURE · INNOVATION' : 'ZDROWIE · NATURA · INNOWACJA'}
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#CBE4D6] bg-white/85 px-4 py-1 text-[11px] font-bold tracking-wide text-[#174E35] shadow-xs backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-[#179B58]" aria-hidden="true" />
          <span>POWERED BY MTC AI HEALTH</span>
        </div>

        {/* Main Frosted Glass Welcome Card */}
        <section className="mt-6 w-full rounded-3xl border border-white/90 bg-white/75 p-6 shadow-[0_24px_60px_-20px_rgba(14,72,46,0.22)] backdrop-blur-xl sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#0D3222] sm:text-3xl">
            {isEn ? 'Welcome to MMT' : 'Witamy w MMT'}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#254D3A] sm:text-[15px]">
            {isEn
              ? 'Natural therapies and modern medicine powered by AI'
              : 'Naturalne terapie i nowoczesna medycyna wspierana przez AI'}
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onEnterApp('HOME_DASHBOARD')}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#129B56] to-[#20B866] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(18,155,86,0.55)] transition-transform hover:scale-[1.01] hover:from-[#0F8448] hover:to-[#1AA258] active:scale-[0.99]"
            >
              <span>{isEn ? 'Explore Offer' : 'Poznaj ofertę'}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onEnterApp('AI_CLINICAL')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#84C6A4] bg-white/90 px-6 py-3.5 text-sm font-bold text-[#146C42] shadow-xs transition-colors hover:bg-[#EAF8F0]"
            >
              <Sparkles className="h-4 w-4 text-[#169C57]" aria-hidden="true" />
              <span>{isEn ? 'Consult with AI' : 'Skonsultuj się z AI'}</span>
            </button>
          </div>
        </section>

        {/* 3 Feature Tiles */}
        <div className="mt-5 grid w-full grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onEnterApp('MARKETPLACE_LOGISTICS', 'katalog')}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/90 bg-white/75 px-2 py-3.5 text-center shadow-sm backdrop-blur-lg transition-colors hover:bg-white/95"
          >
            <Leaf className="h-5 w-5 text-[#178A54]" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-tight text-[#123A28] sm:text-xs">
              {isEn ? 'Natural therapies' : 'Terapie naturalne'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterApp('GLOBAL_TRAVEL_AI')}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/90 bg-white/75 px-2 py-3.5 text-center shadow-sm backdrop-blur-lg transition-colors hover:bg-white/95"
          >
            <Bot className="h-5 w-5 text-[#178A54]" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-tight text-[#123A28] sm:text-xs">
              {isEn ? 'AI Support' : 'Wsparcie AI'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterApp('MARKETPLACE_LOGISTICS', 'licencje')}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/90 bg-white/75 px-2 py-3.5 text-center shadow-sm backdrop-blur-lg transition-colors hover:bg-white/95"
          >
            <ShieldCheck className="h-5 w-5 text-[#178A54]" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-tight text-[#123A28] sm:text-xs">
              {isEn ? 'EU Safety' : 'Bezpieczeństwo UE'}
            </span>
          </button>
        </div>
      </main>

      {/* Footer pill */}
      <footer className="relative z-10 flex justify-center px-4 pb-5">
        <div className="rounded-2xl border border-white/90 bg-white/80 px-5 py-2 text-center text-[11px] text-[#355A49] shadow-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-medium">
            <button
              type="button"
              onClick={() => setLegalModal('TERMS')}
              className="hover:text-[#0F5A38] hover:underline"
            >
              {isEn ? 'Terms' : 'Regulamin'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('PRIVACY')}
              className="hover:text-[#0F5A38] hover:underline"
            >
              {isEn ? 'Privacy Policy' : 'Polityka prywatności'}
            </button>
          </div>
          <div className="mt-0.5">
            MTC MicroTechCorpo · tel.{' '}
            <a href={MTC_BRAND_CONFIG.phoneHref} className="underline hover:text-[#0F5A38]">
              {MTC_BRAND_CONFIG.phone} (PL)
            </a>{' '}
            ·{' '}
            <a
              href={`mailto:${MTC_BRAND_CONFIG.contact}`}
              className="underline hover:text-[#0F5A38]"
            >
              {MTC_BRAND_CONFIG.contact}
            </a>
          </div>
          <div className="mt-0.5 max-w-xl">
            {isEn
              ? 'Contact in your language via the project profile with a message and conversation translator — main place for conversations: MTC Work & Crew. Matters requiring a human decision are escalated to MTC support; support does not provide medical advice.'
              : 'Kontakt w Twoim języku przez profil projektu z translatorem wiadomości i rozmów — główne miejsce rozmów: MTC Work & Crew. Sprawy wymagające decyzji człowieka eskalujemy do obsługi MTC; obsługa nie udziela porad medycznych.'}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-[#4C7362]">
            v1.4.0 · EU Standard
          </div>
        </div>
      </footer>

      {/* In-page Terms / Privacy Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCE3DF] bg-white p-6 text-left shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E7ECE9] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0D3222]">
                  {legalModal === 'TERMS'
                    ? 'Regulamin Licencyjny MMT / MTC Grupa'
                    : 'Polityka Prywatności i Ochrony Danych'}
                </h2>
                <p className="mt-0.5 text-xs text-[#4C7362]">
                  {MTC_BRAND_CONFIG.brand} · {MTC_BRAND_CONFIG.operator} · {MTC_BRAND_CONFIG.contact}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Zamknij"
                className="rounded-lg p-1 text-[#4C7362] hover:bg-[#F2F8F5] hover:text-[#0D3222]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {legalModal === 'TERMS' ? (
              <ol className="mt-4 space-y-2 text-xs leading-relaxed text-[#25352D]">
                {LICENSING_REGULATION_POINTS.map((pt) => (
                  <li key={pt} className="rounded-lg bg-[#F5F9F7] px-3 py-2">
                    {pt}
                  </li>
                ))}
              </ol>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#25352D]">
                <p>
                  Platforma przetwarza wyłącznie dane niezbędne do obsługi konta, weryfikacji
                  zgodności regulacyjnej oraz generowania dokumentacji licencyjnej zgodnie z
                  standardem RODO (UE).
                </p>
                <p>
                  Klucze API usług zewnętrznych przechowywane są wyłącznie po stronie serwera.
                  Dane lokalne (szkice galerii oraz preferencje) mogą być zapisywane w pamięci
                  przeglądarki użytkownika.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="mt-5 w-full rounded-xl bg-[#129B56] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F8448]"
            >
              Zamknij
            </button>
          </div>
        </div>
      )}
      {/* Admin Quick Login / Setup / Reset Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Logowanie Administratora"
          onClick={() => setAdminModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#DCE3DF] bg-white p-6 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E7ECE9] pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0D3222]">
                  {adminMode === 'RESET' ? (
                    <KeyRound className="h-4 w-4 text-[#129B56]" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#129B56]" aria-hidden="true" />
                  )}
                  <span>
                    {adminMode === 'SETUP'
                      ? 'Pierwsza konfiguracja Admina'
                      : adminMode === 'RESET'
                        ? 'Reset hasła Administratora'
                        : 'Panel Administratora'}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-[#4C7362]">
                  {adminMode === 'SETUP'
                    ? 'Ustaw silne hasło (min. 8 znaków) dla uprawnionego e-maila.'
                    : adminMode === 'RESET'
                      ? 'Wygeneruj 6-cyfrowy kod i ustaw nowe hasło.'
                      : 'Dostęp wyłącznie dla uprawnionych kont zarządzających.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                aria-label="Zamknij"
                className="rounded-lg p-1 text-[#4C7362] hover:bg-[#F2F8F5] hover:text-[#0D3222]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#123A28]">
                  Adres e-mail administratora
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => {
                    setAdminEmail(e.target.value);
                    setAdminError(null);
                  }}
                  placeholder="np. mtcgrupa@hotmail.com"
                  className="mt-1 w-full rounded-xl border border-[#C8DAD0] bg-white px-3 py-2 text-sm text-[#0D3222] focus:border-[#129B56] focus:outline-none"
                />
              </div>

              {adminMode === 'RESET' && resetRequested && (
                <div>
                  <label className="block text-xs font-semibold text-[#123A28]">
                    Kod resetu (6 cyfr)
                  </label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => {
                      setResetCode(e.target.value);
                      setAdminError(null);
                    }}
                    placeholder="np. 123456"
                    className="mt-1 w-full rounded-xl border border-[#C8DAD0] bg-white px-3 py-2 font-mono text-sm text-[#0D3222] focus:border-[#129B56] focus:outline-none"
                  />
                  {resetPreview && (
                    <p className="mt-1 rounded-lg bg-[#EAF8F0] px-2.5 py-1.5 text-[11px] text-[#0F5A38]">
                      Podgląd kodu (brak serwera poczty w podglądzie):{' '}
                      <strong className="font-mono">{resetPreview}</strong>
                    </p>
                  )}
                </div>
              )}

              {(adminMode !== 'RESET' || resetRequested) && (
                <div>
                  <label className="block text-xs font-semibold text-[#123A28]">
                    {adminMode === 'LOGIN' ? 'Hasło' : 'Nowe hasło (min. 8 znaków)'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={adminMode === 'LOGIN' ? 1 : 8}
                    value={adminPassword}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      setAdminError(null);
                    }}
                    placeholder="••••••••"
                    className="mt-1 w-full rounded-xl border border-[#C8DAD0] bg-white px-3 py-2 text-sm text-[#0D3222] focus:border-[#129B56] focus:outline-none"
                  />
                </div>
              )}

              {(adminMode === 'SETUP' || (adminMode === 'RESET' && resetRequested)) && (
                <div>
                  <label className="block text-xs font-semibold text-[#123A28]">
                    Powtórz hasło
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPasswordConfirm}
                    onChange={(e) => {
                      setAdminPasswordConfirm(e.target.value);
                      setAdminError(null);
                    }}
                    placeholder="••••••••"
                    className="mt-1 w-full rounded-xl border border-[#C8DAD0] bg-white px-3 py-2 text-sm text-[#0D3222] focus:border-[#129B56] focus:outline-none"
                  />
                </div>
              )}

              {adminSuccess && (
                <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                  {adminSuccess}
                </div>
              )}

              {adminError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {adminError}
                </div>
              )}

              <button
                type="submit"
                disabled={adminLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#129B56] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F8448] disabled:opacity-60"
              >
                {adminLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>
                  {adminMode === 'SETUP'
                    ? 'Ustaw hasło i zaloguj'
                    : adminMode === 'RESET'
                      ? resetRequested
                        ? 'Zapisz nowe hasło'
                        : 'Wygeneruj kod resetu'
                      : 'Zaloguj jako Administrator'}
                </span>
              </button>

              <div className="flex items-center justify-between pt-1 text-[11px] text-[#355A49]">
                {adminMode === 'LOGIN' && !usingEnvSecret && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('RESET');
                      setResetRequested(false);
                      setResetPreview(null);
                      setAdminError(null);
                      setAdminSuccess(null);
                    }}
                    className="font-semibold text-[#129B56] hover:underline"
                  >
                    Resetuj hasło
                  </button>
                )}
                {adminMode === 'RESET' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('LOGIN');
                      setResetRequested(false);
                      setResetPreview(null);
                      setAdminError(null);
                      setAdminSuccess(null);
                    }}
                    className="font-semibold text-[#129B56] hover:underline"
                  >
                    Wróć do logowania
                  </button>
                )}
                {usingEnvSecret && (
                  <span className="text-[#4C7362]">Hasło zarządzane przez MMT_ADMIN_PASSWORD</span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
