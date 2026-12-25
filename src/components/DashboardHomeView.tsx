import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  FileKey2,
  FileText,
  Globe2,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MailCheck,
  Maximize2,
  Mic,
  MicOff,
  MonitorUp,
  Phone,
  PhoneOff,
  Plane,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Store,
  Truck,
  UserPlus,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import type { MmtUserSession } from '../data/adminAccess';
import {
  ASSET_DOCTOR_VIDEO,
  getInitialCouriersForCountry,
  PRODUCT_CLINICAL_INFO,
} from '../data/extendedData';
import type { SubJurisdictionRule } from '../data/federalRules';
import { formatMoneyFromPln } from '../data/globalizationData';
import { ALL_COUNTRIES, MARKETPLACE_CATALOG } from '../data/mmtData';
import {
  INITIAL_LICENSED_VENUES,
  type PublishedLicensedVenue,
  VENUE_FORMAT_LABELS,
} from '../data/mtcLicensingConfig';
import type {
  AppTab,
  CountryCannabisProfile,
  CurrencyCode,
  JurisdictionCode,
  LanguageCode,
  LiveCourier,
  MarketplaceItem,
} from '../types/mmt';
import { LiveMapWidget } from './LiveMapWidget';
import { VenueVideoBotModal } from './VenueVideoBotModal';

interface DashboardHomeViewProps {
  activeCountry: CountryCannabisProfile;
  activeSubRule: SubJurisdictionRule | null;
  currency: CurrencyCode;
  userAge: number;
  hasValidPrescription: boolean;
  seniorDiscountPercent: number;
  ordersCount: number;
  digitalLicensesCount: number;
  activeShareGrantsCount: number;
  quotaExceeded: boolean;
  userSession: MmtUserSession | null;
  licensedVenues?: PublishedLicensedVenue[];
  language?: LanguageCode;
  worldCountryCode?: string;
  onSignIn: (session: MmtUserSession, token: string) => void;
  onSignOut: () => void;
  onSelectCountry: (code: JurisdictionCode, subId?: string) => void;
  onNavigate: (tab: AppTab) => void;
  onCreateOrder: (item: MarketplaceItem, pharmacyName?: string) => void;
  onAssignCourier: (courier: LiveCourier) => void;
  onNotify: (msg: string) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          prompt: () => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const FEATURED_HUBS: Array<{
  id: string;
  code: JurisdictionCode;
  subId?: string;
  label: string;
  tag: string;
}> = [
  { id: 'NL', code: 'NL', label: 'Amsterdam', tag: 'NL · Coffeeshop' },
  { id: 'DE', code: 'DE', label: 'Berlin', tag: 'DE · KCanG' },
  { id: 'PL', code: 'PL', label: 'Warszawa', tag: 'PL · Medyczna' },
  { id: 'CZ', code: 'CZ', label: 'Praga', tag: 'CZ · Medyczna' },
  { id: 'NO', code: 'NO', label: 'Oslo', tag: 'NO · Schengen' },
  { id: 'AE', code: 'AE', label: 'Dubaj', tag: 'AE · Zero Tol.' },
  { id: 'US-CA', code: 'US', subId: 'US-CA', label: 'Los Angeles', tag: 'US-CA' },
  { id: 'CA-ON', code: 'CA', subId: 'CA-ON', label: 'Toronto', tag: 'CA-ON' },
];

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Słabe', score: 25, color: 'bg-rose-400' };
  if (score <= 2) return { label: 'Średnie', score: 50, color: 'bg-amber-400' };
  if (score <= 3) return { label: 'Dobre', score: 75, color: 'bg-teal-400' };
  return { label: 'Silne', score: 100, color: 'bg-[#2EE6A6]' };
}

export const DashboardHomeView: React.FC<DashboardHomeViewProps> = ({
  activeCountry,
  activeSubRule,
  currency,
  userAge,
  hasValidPrescription,
  seniorDiscountPercent,
  ordersCount,
  digitalLicensesCount,
  activeShareGrantsCount,
  quotaExceeded,
  userSession,
  licensedVenues,
  language = 'PL',
  worldCountryCode,
  onSignIn,
  onSignOut,
  onSelectCountry,
  onNavigate,
  onCreateOrder,
  onAssignCourier,
  onNotify,
}) => {
  const [authTab, setAuthTab] = useState<'LOGIN' | 'REGISTER' | 'RESET'>('LOGIN');
  const [authAccountType, setAuthAccountType] = useState<'CLIENT' | 'PARTNER'>('CLIENT');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authName, setAuthName] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Email verification state after registration
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [verifyPreviewCode, setVerifyPreviewCode] = useState<string | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState<string>('');

  // Password reset state
  const [resetRequested, setResetRequested] = useState<boolean>(false);
  const [resetPreviewCode, setResetPreviewCode] = useState<string | null>(null);
  const [resetCodeInput, setResetCodeInput] = useState<string>('');

  // Google Sign-In state
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [callActive, setCallActive] = useState<boolean>(true);
  const [micOn, setMicOn] = useState<boolean>(true);
  const [camOn, setCamOn] = useState<boolean>(false);
  const [callSeconds, setCallSeconds] = useState<number>(252); // 04:12 active session
  const [infoModalItem, setInfoModalItem] = useState<MarketplaceItem | null>(null);
  const [botVenue, setBotVenue] = useState<PublishedLicensedVenue | null>(null);
  const venueSliderRef = useRef<HTMLDivElement | null>(null);
  const sliderVenues = useMemo(
    () => (licensedVenues && licensedVenues.length > 0 ? licensedVenues : INITIAL_LICENSED_VENUES),
    [licensedVenues]
  );
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, accountType: authAccountType }),
        });
        const data = (await res.json()) as {
          token?: string;
          session?: {
            email: string;
            name: string;
            role: 'ADMIN_COMPLIANCE' | 'PHARMACY_CLUB' | 'PATIENT';
            panelRole: 'ADMIN' | 'PARTNER' | 'CLIENT';
            isAdmin: boolean;
          };
          error?: string;
        };
        if (!res.ok || !data.token || !data.session) {
          setAuthError(data.error || 'Logowanie Google nie powiodło się.');
          return;
        }
        onSignIn(
          {
            ...data.session,
            authMode: data.session.isAdmin ? 'ADMIN_LOGIN' : 'USER_LOGIN',
            signedInAt: new Date().toLocaleString('pl-PL'),
          },
          data.token
        );
      } catch {
        setAuthError('Błąd połączenia podczas weryfikacji Google.');
      } finally {
        setAuthLoading(false);
      }
    },
    [authAccountType, onSignIn]
  );

  useEffect(() => {
    if (!googleClientId || userSession) return;
    const initGsi = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (resp) => {
          if (resp.credential) void handleGoogleCredential(resp.credential);
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'small',
        text: 'continue_with',
        shape: 'pill',
      });
    };
    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }
    const existing = document.querySelector('script[data-mmt-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', initGsi);
      return () => existing.removeEventListener('load', initGsi);
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.mmtGsi = '1';
    script.onload = initGsi;
    document.head.appendChild(script);
  }, [googleClientId, userSession, handleGoogleCredential]);

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerifyEmail) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: pendingVerifyEmail, code: verifyCodeInput.trim() }),
      });
      const data = (await res.json()) as { verified?: boolean; error?: string };
      if (!res.ok) {
        setAuthError(data.error || 'Nieprawidłowy kod weryfikacyjny.');
        return;
      }
      setPendingVerifyEmail(null);
      setVerifyPreviewCode(null);
      setVerifyCodeInput('');
      setAuthNotice('Adres e-mail zweryfikowany.');
      onNotify('Adres e-mail został pomyślnie zweryfikowany.');
    } catch {
      setAuthError('Błąd połączenia podczas weryfikacji e-mail.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleHomeAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = authEmail.trim().toLowerCase();
    setAuthError(null);
    setAuthNotice(null);

    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      setAuthError('Podaj poprawny adres e-mail.');
      return;
    }

    if (authTab === 'RESET') {
      if (!resetRequested) {
        setAuthLoading(true);
        try {
          const res = await fetch('/api/auth/request-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanedEmail }),
          });
          const data = (await res.json()) as { resetPreviewCode?: string; error?: string };
          if (!res.ok) {
            setAuthError(data.error || 'Nie udało się wysłać kodu resetu.');
            return;
          }
          setResetRequested(true);
          setResetPreviewCode(data.resetPreviewCode || null);
          setAuthNotice('Wygenerowano jednorazowy kod resetu hasła (ważny 15 min).');
        } catch {
          setAuthError('Błąd połączenia z serwerem.');
        } finally {
          setAuthLoading(false);
        }
        return;
      }

      if (authPassword.length < 8) {
        setAuthError('Nowe hasło musi mieć minimum 8 znaków.');
        return;
      }
      if (authPassword !== authPasswordConfirm) {
        setAuthError('Nowe hasła nie są identyczne.');
        return;
      }
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/confirm-reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanedEmail,
            code: resetCodeInput.trim(),
            newPassword: authPassword,
          }),
        });
        const data = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          setAuthError(data.error || 'Nieprawidłowy kod lub błąd resetu.');
          return;
        }
        setResetRequested(false);
        setResetPreviewCode(null);
        setResetCodeInput('');
        setAuthPassword('');
        setAuthPasswordConfirm('');
        setAuthTab('LOGIN');
        setAuthNotice(data.message || 'Hasło zostało zmienione. Możesz się zalogować.');
      } catch {
        setAuthError('Błąd połączenia z serwerem.');
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (authTab === 'REGISTER') {
      if (authPassword.length < 8) {
        setAuthError('Hasło musi mieć minimum 8 znaków.');
        return;
      }
      if (authPassword !== authPasswordConfirm) {
        setAuthError('Hasła nie są identyczne.');
        return;
      }
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanedEmail,
            name: authName.trim(),
            password: authPassword,
            passwordConfirm: authPasswordConfirm,
            accountType: authAccountType,
          }),
        });
        const data = (await res.json()) as {
          token?: string;
          verificationPreviewCode?: string;
          session?: {
            email: string;
            name: string;
            role: 'ADMIN_COMPLIANCE' | 'PHARMACY_CLUB' | 'PATIENT';
            panelRole: 'ADMIN' | 'PARTNER' | 'CLIENT';
            isAdmin: boolean;
          };
          error?: string;
        };
        if (!res.ok || !data.token || !data.session) {
          setAuthError(data.error || 'Nie udało się utworzyć konta.');
          return;
        }
        setPendingVerifyEmail(cleanedEmail);
        setVerifyPreviewCode(data.verificationPreviewCode || null);
        setAuthPassword('');
        setAuthPasswordConfirm('');
        onSignIn(
          {
            ...data.session,
            authMode: 'REGISTER',
            signedInAt: new Date().toLocaleString('pl-PL'),
          },
          data.token
        );
      } catch {
        setAuthError('Błąd połączenia podczas rejestracji.');
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    // LOGIN
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanedEmail, password: authPassword }),
      });
      const data = (await res.json()) as {
        token?: string;
        needsAdminSetup?: boolean;
        session?: {
          email: string;
          name: string;
          role: 'ADMIN_COMPLIANCE' | 'PHARMACY_CLUB' | 'PATIENT';
          panelRole: 'ADMIN' | 'PARTNER' | 'CLIENT';
          isAdmin: boolean;
        };
        error?: string;
      };
      if (data.needsAdminSetup) {
        setAuthError('Ustaw najpierw pierwsze hasło administratora (ikonka kłódki na stronie startowej lub w Panelu Admina).');
        return;
      }
      if (!res.ok || !data.token || !data.session) {
        setAuthError(data.error || 'Nieprawidłowy e-mail lub hasło.');
        return;
      }
      setAuthPassword('');
      onSignIn(
        {
          ...data.session,
          authMode: data.session.isAdmin ? 'ADMIN_LOGIN' : 'USER_LOGIN',
          signedInAt: new Date().toLocaleString('pl-PL'),
        },
        data.token
      );
    } catch {
      setAuthError('Błąd połączenia podczas logowania.');
    } finally {
      setAuthLoading(false);
    }
  };

  const couriers = useMemo(
    () => getInitialCouriersForCountry(activeCountry.code),
    [activeCountry.code]
  );

  // Total statutes indexed across all 17 countries
  const totalLawsIndexed = useMemo(
    () => ALL_COUNTRIES.reduce((sum, c) => sum + c.keyLaws.length, 0) + 10,
    []
  );

  useEffect(() => {
    if (!callActive) return;
    const timer = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleToggleCam = async () => {
    if (camOn) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
        localStreamRef.current = null;
      }
      setCamOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify('Kamera niedostępna w tej przeglądarce — aktywny podgląd audio-wideo lekarza.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      localStreamRef.current = stream;
      setCamOn(true);
      window.setTimeout(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }, 60);
      onNotify('Włączono podgląd kamery pacjenta (PiP).');
    } catch {
      onNotify('Brak uprawnień do kamery — sesja z dr. Kowalskim trwa w trybie odbioru wideo.');
    }
  };

  const handleToggleCall = () => {
    if (callActive) {
      setCallActive(false);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
        localStreamRef.current = null;
      }
      setCamOn(false);
      onNotify('Zakończono podgląd teleporady. Możesz wznowić połączenie w dowolnej chwili.');
    } else {
      setCallActive(true);
      setCallSeconds(0);
      onNotify('Połączono z dr. Markiem Kowalskim (teleporada szyfrowana RODO).');
    }
  };

  const featuredProducts = MARKETPLACE_CATALOG.slice(0, 4);

  const checkItemEligibility = (item: MarketplaceItem) => {
    const restricted = activeCountry.shippingRestrictedProducts.includes(item.category);
    const minAgeReq =
      activeSubRule && (item.category === 'THC_FLOWER' || item.category === 'EDIBLE')
        ? Math.max(item.minAge, activeSubRule.minAgeRec)
        : item.minAge;
    const tooYoung = userAge < minAgeReq;
    const missingRx = item.requiresPrescription && !hasValidPrescription;
    return {
      canOrder: !restricted && !tooYoung && !missingRx,
      restricted,
      tooYoung,
      missingRx,
      minAgeReq,
    };
  };

  const activeHubId = activeSubRule?.id ?? activeCountry.code;
  const countryLabel = activeSubRule
    ? `${activeCountry.countryName} · ${activeSubRule.abbr}`
    : activeCountry.countryName;

  return (
    <div className="space-y-5">
      {/* Inline Login / Registration / Reset / Google Auth Strip on Home Page */}
      <section className="mmt-panel space-y-3 rounded-xl px-4 py-3.5">
        {userSession ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2EE6A6]/20 text-[#34E8B4]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">{userSession.name}</span>{' '}
                  <span className="font-mono text-[11px] text-[#8EB6B1]">({userSession.email})</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    userSession.isAdmin
                      ? 'bg-[#2EE6A6] text-[#031915]'
                      : 'bg-[#12454B] text-[#34E8B4]'
                  }`}
                >
                  {userSession.isAdmin
                    ? 'ADMIN'
                    : userSession.panelRole === 'PARTNER'
                      ? 'PARTNER'
                      : 'KLIENT'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('PARTNER_PORTAL')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#082428] px-3 py-1.5 text-xs font-semibold text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Panel Partnera</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('CLIENT_PORTAL')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#082428] px-3 py-1.5 text-xs font-semibold text-[#C6E2DE] hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Panel Klienta</span>
                </button>
                {userSession.isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('ADMIN_PANEL')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3 py-1.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Panel Admina & Agenci</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPendingVerifyEmail(null);
                    setVerifyPreviewCode(null);
                    onSignOut();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-1.5 text-xs font-medium text-[#C2DCD8] hover:border-red-400 hover:text-red-200"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Wyloguj</span>
                </button>
              </div>
            </div>

            {pendingVerifyEmail && (
              <form
                onSubmit={handleVerifyEmail}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-[#2EE6A6]/40 bg-[#07262B] px-3 py-2 text-xs"
              >
                <MailCheck className="h-4 w-4 shrink-0 text-[#2EE6A6]" aria-hidden="true" />
                <span className="text-[#C6E2DE]">
                  Potwierdź e-mail <strong>{pendingVerifyEmail}</strong>
                  {verifyPreviewCode ? (
                    <>
                      {' '}
                      (podgląd kodu: <strong className="font-mono text-[#34E8B4]">{verifyPreviewCode}</strong>)
                    </>
                  ) : null}
                  :
                </span>
                <input
                  type="text"
                  required
                  value={verifyCodeInput}
                  onChange={(e) => setVerifyCodeInput(e.target.value)}
                  placeholder="6 cyfr"
                  className="w-24 rounded-md border border-[#225F66] bg-[#041418] px-2 py-1 font-mono text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="rounded-md bg-[#2EE6A6] px-3 py-1 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
                >
                  Zweryfikuj
                </button>
                {authError && <span className="text-[11px] text-rose-300">{authError}</span>}
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <form
              onSubmit={handleHomeAuthSubmit}
              className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between"
            >
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-[#05181C] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('LOGIN');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      authTab === 'LOGIN'
                        ? 'bg-[#2EE6A6] text-[#031915]'
                        : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                    }`}
                  >
                    Logowanie
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('REGISTER');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
                      authTab === 'REGISTER'
                        ? 'bg-[#2EE6A6] text-[#031915]'
                        : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                    }`}
                  >
                    <UserPlus className="h-3 w-3" aria-hidden="true" />
                    <span>Rejestracja</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('RESET');
                      setResetRequested(false);
                      setResetPreviewCode(null);
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
                      authTab === 'RESET'
                        ? 'bg-[#2EE6A6] text-[#031915]'
                        : 'text-[#8EB6B1] hover:text-[#ECF9F6]'
                    }`}
                  >
                    <KeyRound className="h-3 w-3" aria-hidden="true" />
                    <span>Reset hasła</span>
                  </button>
                </div>

                {authTab === 'REGISTER' && (
                  <div className="flex rounded-lg border border-[#1E555B] bg-[#041418] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAuthAccountType('CLIENT')}
                      className={`rounded px-2 py-0.5 font-semibold ${
                        authAccountType === 'CLIENT'
                          ? 'bg-[#12454B] text-[#34E8B4]'
                          : 'text-[#8EB6B1]'
                      }`}
                    >
                      Klient
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthAccountType('PARTNER')}
                      className={`rounded px-2 py-0.5 font-semibold ${
                        authAccountType === 'PARTNER'
                          ? 'bg-[#12454B] text-[#34E8B4]'
                          : 'text-[#8EB6B1]'
                      }`}
                    >
                      Partner
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {authTab === 'REGISTER' && (
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Imię / firma"
                    className="w-36 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-1.5 text-xs text-[#ECF9F6] placeholder:text-[#6B9590] focus:border-[#2EE6A6] focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => {
                    setAuthEmail(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder="Adres e-mail"
                  className="w-48 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-1.5 text-xs text-[#ECF9F6] placeholder:text-[#6B9590] focus:border-[#2EE6A6] focus:outline-none"
                />

                {authTab === 'RESET' && resetRequested && (
                  <input
                    type="text"
                    required
                    value={resetCodeInput}
                    onChange={(e) => setResetCodeInput(e.target.value)}
                    placeholder="Kod 6 cyfr"
                    className="w-24 rounded-lg border border-[#2EE6A6]/60 bg-[#061C20] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6] placeholder:text-[#6B9590] focus:border-[#2EE6A6] focus:outline-none"
                  />
                )}

                {(authTab !== 'RESET' || resetRequested) && (
                  <input
                    type="password"
                    required
                    minLength={authTab === 'LOGIN' ? 1 : 8}
                    value={authPassword}
                    onChange={(e) => {
                      setAuthPassword(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder={authTab === 'LOGIN' ? 'Hasło' : 'Hasło (min. 8)'}
                    className="w-32 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-1.5 text-xs text-[#ECF9F6] placeholder:text-[#6B9590] focus:border-[#2EE6A6] focus:outline-none"
                  />
                )}

                {(authTab === 'REGISTER' || (authTab === 'RESET' && resetRequested)) && (
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authPasswordConfirm}
                    onChange={(e) => {
                      setAuthPasswordConfirm(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder="Powtórz hasło"
                    className="w-32 rounded-lg border border-[#225F66] bg-[#061C20] px-2.5 py-1.5 text-xs text-[#ECF9F6] placeholder:text-[#6B9590] focus:border-[#2EE6A6] focus:outline-none"
                  />
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-1.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-60"
                >
                  {authLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>
                    {authTab === 'LOGIN'
                      ? 'Zaloguj'
                      : authTab === 'REGISTER'
                        ? 'Utwórz konto'
                        : resetRequested
                          ? 'Zmień hasło'
                          : 'Wyślij kod'}
                  </span>
                </button>

                {googleClientId ? (
                  <div ref={googleBtnRef} className="inline-flex min-h-[28px] items-center" />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setGoogleNotice(
                        'Aby aktywować logowanie / rejestrację Google, ustaw zmienne GOOGLE_CLIENT_ID i VITE_GOOGLE_CLIENT_ID w Settings → Secrets.'
                      )
                    }
                    className="rounded-lg border border-[#225F66] bg-[#072024] px-2.5 py-1.5 text-[11px] font-medium text-[#C6E2DE] hover:border-[#2EE6A6]"
                  >
                    Google
                  </button>
                )}
              </div>
            </form>

            {(authTab === 'REGISTER' || (authTab === 'RESET' && resetRequested)) &&
              authPassword.length > 0 && (() => {
                const strength = getPasswordStrength(authPassword);
                return (
                  <div className="flex items-center gap-2 text-[11px] text-[#8EB6B1]">
                    <span>Siła hasła:</span>
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#0A2529]">
                      <div
                        className={`h-full transition-all ${strength.color}`}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                    <span className="font-semibold text-[#ECF9F6]">{strength.label}</span>
                  </div>
                );
              })()}

            {resetPreviewCode && authTab === 'RESET' && (
              <div className="rounded-lg border border-[#2EE6A6]/35 bg-[#07262B] px-3 py-1.5 text-[11px] text-[#C6E2DE]">
                Podgląd kodu resetu (brak SMTP w środowisku demo):{' '}
                <strong className="font-mono text-[#34E8B4]">{resetPreviewCode}</strong>
              </div>
            )}

            {authNotice && (
              <div className="text-[11px] font-medium text-[#34E8B4]">{authNotice}</div>
            )}
            {googleNotice && (
              <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                {googleNotice}
              </div>
            )}
            {authError && (
              <div className="text-[11px] font-medium text-rose-300">{authError}</div>
            )}
          </div>
        )}
      </section>

      {/* Slim Quick-Hub Status Bar (echoes mockup top utility row) */}
      <div className="mmt-panel flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-display text-[11px] font-bold tracking-wider text-[#ECF9F6] uppercase">
            Lokalizacje aptek
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#34E8B4]">
            <span className="h-2 w-2 rounded-full bg-[#2EE6A6]" />
            {countryLabel} · {activeCountry.medicalStatus}
          </span>
          {activeSubRule && (
            <span className="hidden text-[11px] text-[#7BA5A0] md:inline">
              · {activeSubRule.federalRule}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FEATURED_HUBS.map((h) => {
            const isActive = activeHubId === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectCountry(h.code, h.subId)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[#2EE6A6] bg-[#2EE6A6]/18 text-[#34E8B4]'
                    : 'border-[#18484D] bg-[#061A1E] text-[#8EB6B1] hover:border-[#2EE6A6]/50 hover:text-[#ECF9F6]'
                }`}
              >
                {h.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Split Command Grid (matches attached graphic 1:1) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN: Tall Live Pharmacy & Courier Map */}
        <div className="xl:col-span-6">
          <LiveMapWidget
            countryCode={activeCountry.code}
            subJurisdictionId={activeSubRule?.id}
            countryName={countryLabel}
            quotaExceeded={quotaExceeded}
            compactHero={true}
            onAssignCourier={onAssignCourier}
            onSelectPharmacy={(pt) => {
              onNotify(`Wybrano punkt: ${pt.name} (${pt.distanceKm} km).`);
              onNavigate('MARKETPLACE_LOGISTICS');
            }}
            onOpenFullMap={() => onNavigate('COURIERS_MAP')}
            onNotify={onNotify}
          />
        </div>

        {/* RIGHT COLUMN: Venue Slider (Top) + Real Live Video Call (Middle) + Medical Marketplace Strip (Bottom) */}
        <div className="flex flex-col gap-4 xl:col-span-6">
          {/* VENUE PREVIEW SLIDER directly above live video consultation */}
          <section className="mmt-panel rounded-xl p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2EE6A6]/15 text-[#34E8B4]">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display truncate text-[11px] font-bold tracking-wider text-[#ECF9F6] uppercase">
                    Lokale licencyjne · Prezentacja Wideo AI (wszystkie języki)
                  </h2>
                  <p className="truncate text-[10px] text-[#7DA8A3]">
                    Kliknij lokal, aby uruchomić Bota AI (umeblowanie, asortyment, ryzyko prawa, licencja wstępna)
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    venueSliderRef.current?.scrollBy({ left: -260, behavior: 'smooth' })
                  }
                  aria-label="Poprzednie lokale"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B4B51] bg-[#061B1F] text-[#A4C7C2] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    venueSliderRef.current?.scrollBy({ left: 260, behavior: 'smooth' })
                  }
                  aria-label="Następne lokale"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B4B51] bg-[#061B1F] text-[#A4C7C2] transition-colors hover:border-[#2EE6A6] hover:text-[#34E8B4]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={venueSliderRef}
              className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:thin]"
            >
              {sliderVenues.map((venue) => {
                const fee = venue.licenseFeePln ?? 0;
                const entry = venue.entryFeePln ?? 0;
                const monthly = venue.monthlyFeePln ?? 0;
                const turnover = venue.turnoverPercent ?? 3;
                return (
                  <button
                    key={venue.id}
                    type="button"
                    onClick={() => setBotVenue(venue)}
                    className="group flex w-[230px] shrink-0 flex-col overflow-hidden rounded-lg border border-[#1A4B51] bg-[#061B1F] text-left transition-all hover:border-[#2EE6A6] hover:shadow-[0_0_18px_rgba(46,230,166,0.16)]"
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-[#041215]">
                      <img
                        src={venue.gallery[0]}
                        alt={venue.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041215]/85 via-transparent to-transparent" />
                      <span className="absolute top-1.5 left-1.5 rounded bg-[#07262A]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#34E8B4] border border-[#2EE6A6]/35">
                        {venue.venueCode} · {venue.estimatedAreaM2} m²
                      </span>
                      <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-[#2EE6A6] px-2 py-0.5 text-[9px] font-bold text-[#031915] shadow">
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                        Bot AI
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-2">
                      <div className="truncate text-[11px] font-semibold text-[#ECF9F6]">
                        {venue.title}
                      </div>
                      <div className="truncate text-[10px] text-[#7BA5A0]">
                        {VENUE_FORMAT_LABELS[venue.formatType]}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[9.5px] text-[#B8DDD7] tabular-nums">
                        <span className="font-semibold text-[#34E8B4]">
                          {fee > 0 ? formatMoneyFromPln(fee, currency) : 'Wycena'}
                        </span>
                        {entry > 0 && (
                          <span>wst. {formatMoneyFromPln(entry, currency)}</span>
                        )}
                        {monthly > 0 && (
                          <span>{formatMoneyFromPln(monthly, currency)}/m</span>
                        )}
                        <span>{turnover.toFixed(1).replace('.', ',')}%</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* REAL Live Telehealth Video Consultation Card (patients & registered doctors) */}
          <section className="mmt-panel overflow-hidden rounded-xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#061C20]">
              <img
                src={ASSET_DOCTOR_VIDEO}
                alt="Dr Marek Kowalski — teleporada medyczna na żywo"
                className={`h-full w-full object-cover object-top transition-all duration-300 ${
                  callActive ? 'opacity-100' : 'scale-105 opacity-30 blur-xs grayscale'
                }`}
              />

              {/* Subtle bottom gradient for crisp control contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#041215]/90 via-[#041215]/35 to-transparent"
              />

              {/* Top-left Live Call Label (matching reference emerald pill) */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-md border border-[#34E8B4]/50 bg-[#0A3B32]/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#ECF9F6] backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    callActive ? 'bg-[#34E8B4]' : 'bg-rose-400'
                  }`}
                />
                <span>
                  {callActive ? 'TELEPORADA NA ŻYWO · DR KOWALSKI' : 'POŁĄCZENIE WSTRZYMANE'}
                </span>
                {callActive && (
                  <span className="ml-1 font-mono text-[10px] text-[#B8F7E3] tabular-nums">
                    {formatDuration(callSeconds)}
                  </span>
                )}
              </div>

              {/* Top-right Panel Medyków (PWZ) button for real registered doctors */}
              <button
                type="button"
                onClick={() => onNavigate('DOCTOR_PORTAL')}
                className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-md border border-[#2EE6A6]/55 bg-[#07262A]/90 px-2.5 py-1 text-[11px] font-semibold text-[#ECF9F6] backdrop-blur-xs transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
                title="Izolowany panel lekarza (PWZ): karty pacjentów, e-recepty, weryfikacja interakcji"
              >
                <Stethoscope className="h-3.5 w-3.5 text-[#34E8B4]" aria-hidden="true" />
                <span>Panel Medyków (PWZ)</span>
              </button>

              {/* Optional local patient webcam PiP */}
              {camOn && callActive && (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute top-12 right-3.5 h-20 w-28 rounded-lg border border-[#2EE6A6]/70 bg-black object-cover shadow-lg"
                />
              )}

              {/* Call paused overlay */}
              {!callActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                  <div className="text-sm font-semibold text-[#ECF9F6]">
                    Dr Marek Kowalski · Gabinet Telemedycyny MMT
                  </div>
                  <p className="text-xs text-[#A4C7C2]">
                    Kliknij zieloną słuchawkę, aby wznowić wideokonsultację lub przejdź do pełnego
                    modułu Teleporad.
                  </p>
                </div>
              )}

              {/* Bottom Center Circular Controls (Camera, Mic, End/Start Call, Share e-Rx) */}
              <div className="absolute inset-x-0 bottom-3.5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleCam}
                  aria-label={camOn ? 'Wyłącz kamerę' : 'Włącz kamerę'}
                  title={camOn ? 'Wyłącz kamerę' : 'Włącz kamerę'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                    camOn
                      ? 'border-[#2EE6A6] bg-[#2EE6A6] text-[#031915]'
                      : 'border-white/25 bg-[#082226]/85 text-white hover:border-[#2EE6A6]'
                  }`}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMicOn((v) => !v);
                    onNotify(micOn ? 'Wyciszono mikrofon.' : 'Włączono mikrofon.');
                  }}
                  aria-label={micOn ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
                  title={micOn ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                    micOn
                      ? 'border-white/25 bg-[#082226]/85 text-white hover:border-[#2EE6A6]'
                      : 'border-amber-400/60 bg-amber-500/30 text-amber-100'
                  }`}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleToggleCall}
                  aria-label={callActive ? 'Zakończ połączenie' : 'Rozpocznij połączenie'}
                  title={callActive ? 'Zakończ połączenie' : 'Połącz ponownie'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-colors ${
                    callActive
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-[#2EE6A6] text-[#031915] hover:bg-[#49F0B6]'
                  }`}
                >
                  {callActive ? <PhoneOff className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNotify('Otwieram moduł weryfikacji e-recept i karty pacjenta.');
                    onNavigate('E_PRESCRIPTION');
                  }}
                  aria-label="Udostępnij e-receptę"
                  title="Udostępnij e-receptę i kartę pacjenta"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#082226]/85 text-white backdrop-blur-sm transition-colors hover:border-[#2EE6A6]"
                >
                  <MonitorUp className="h-4 w-4" />
                </button>
              </div>

              {/* Bottom-Right Expand to Full Teleporady Module */}
              <button
                type="button"
                onClick={() => onNavigate('OVERVIEW_TELEMED')}
                title="Otwórz pełny pokój teleporad"
                aria-label="Otwórz pełny pokój teleporad"
                className="absolute right-3.5 bottom-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#2EE6A6]/45 bg-[#072226]/85 text-[#34E8B4] backdrop-blur-sm transition-colors hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* BOTTOM RIGHT: Medical Marketplace 4-Card Row (white photo frames + mint buttons) */}
          <section className="mmt-panel flex flex-1 flex-col rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xs font-bold tracking-wider text-[#ECF9F6] uppercase">
                  Medyczny Marketplace
                </h2>
                <span className="text-[11px] text-[#6F9A95] tabular-nums">
                  · {ordersCount > 0 ? `${ordersCount} w zleceniach` : `${activeCountry.code}`}
                </span>
                {seniorDiscountPercent > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#34E8B4] tabular-nums">
                    · −{seniorDiscountPercent}% senior
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('MARKETPLACE_LOGISTICS')}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#34E8B4] hover:underline"
              >
                <span>Wszystkie</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
              {featuredProducts.map((item) => {
                const eligibility = checkItemEligibility(item);
                const finalPrice =
                  seniorDiscountPercent > 0
                    ? Math.round(item.pricePln * (1 - seniorDiscountPercent / 100))
                    : item.pricePln;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-lg border border-[#17464B] bg-[#061B1F] p-2.5 transition-colors hover:border-[#2EE6A6]/50"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setInfoModalItem(item)}
                        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-md bg-white p-1"
                        title={`Zobacz działanie i skład: ${item.name}`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          className="h-full w-full rounded-sm object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                      <h3 className="mt-2 line-clamp-2 min-h-[2rem] text-[12px] leading-snug font-semibold text-[#ECF9F6]">
                        {item.name}
                      </h3>
                      <div className="mt-1 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-[#34E8B4]">
                          {formatMoneyFromPln(finalPrice, currency)}
                        </span>
                        {seniorDiscountPercent > 0 && (
                          <span className="text-[10px] text-[#6F9A95] line-through">
                            {formatMoneyFromPln(item.pricePln, currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5">
                      {eligibility.canOrder ? (
                        <button
                          type="button"
                          onClick={() => onCreateOrder(item)}
                          className="w-full rounded-full bg-[#2EE6A6] px-2.5 py-1.5 text-[11px] font-semibold text-[#031915] transition-colors hover:bg-[#49F0B6]"
                        >
                          Dodaj
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInfoModalItem(item)}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-[#245F65] bg-[#082428] px-2.5 py-1.5 text-[11px] font-medium text-[#C6E2DE] transition-colors hover:border-[#2EE6A6] hover:text-[#ECF9F6]"
                        >
                          <Info className="h-3 w-3 text-[#34E8B4]" aria-hidden="true" />
                          <span>Szczegóły</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Quick Regulatory & Operational Navigation Deck (User's Core Tabs) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('COURIERS_MAP')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Truck className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Kurierzy EV i mapa</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {couriers.length} pojazdów 2–8°C w strefie · {activeShareGrantsCount} akt. tokenów e-Rx
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('LICENSING_GLOBAL')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Store className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Licencje cyfrowe (0 EUR)</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {digitalLicensesCount} wydane · apteki, kluby, coffeeshopy, smartshopy i kioski
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('LAWS_RESOLUTIONS')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Scale className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Przepisy i uchwały</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              {totalLawsIndexed} ustaw, rozporządzeń, uchwał i aktów federalnych USA / Kanada
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('CANNABIS_GLOBAL')}
          className="mmt-panel group flex flex-col justify-between rounded-xl p-4 text-left transition-colors hover:border-[#2EE6A6]/70"
        >
          <div className="flex items-center justify-between">
            <Globe2 className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
            <ArrowRight className="h-4 w-4 text-[#6F9A95] transition-transform group-hover:translate-x-0.5 group-hover:text-[#34E8B4]" />
          </div>
          <div className="mt-3">
            <div className="text-sm font-semibold text-[#ECF9F6]">Regulacje prawne</div>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1] tabular-nums">
              Automat transgraniczny {ALL_COUNTRIES.length} krajów · aktywny: {countryLabel}
            </p>
          </div>
        </button>
      </div>

      {/* Slim Secondary Clinical & Global Shortcuts */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#143D42] pt-3 text-xs text-[#8EB6B1]">
        <button
          type="button"
          onClick={() => onNavigate('ART75_PASSPORT')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <BadgeCheck className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Art. 75 WIF/GIF · Tłumacz e-recept · QR 192 kraje</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('GLOBAL_TRAVEL_AI')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Plane className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Przewodnik AI podróży (CZ→PL, PL→NO, kraje arabskie)</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('AGENCIES_ADVISORS')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Building2 className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Agencje opieki, sprzęt CE i doradcy AI</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('E_PRESCRIPTION')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <FileKey2 className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Weryfikacja e-recept i karta pacjenta</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('AI_CLINICAL')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Interakcje konopi z lekami</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('LEASING_COMPLIANCE')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#34E8B4] hover:text-[#7AF5CC]"
        >
          <Car className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Demo leasing EV · 6 marek (MB, Audi, VW, Peugeot, Volvo, Citroën)</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('STAFF_AND_SENIORS')}
          className="inline-flex items-center gap-1.5 hover:text-[#34E8B4]"
        >
          <FileText className="h-3.5 w-3.5 text-[#2EE6A6]" />
          <span>Kadra pielęgniarska i rabaty senioralne</span>
        </button>
      </div>

      {/* Product Clinical Details Modal (accessible even when shipping is blocked!) */}
      {infoModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Szczegóły produktu ${infoModalItem.name}`}
          onClick={() => setInfoModalItem(null)}
        >
          <div
            className="mmt-panel max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-xl p-6 text-[#ECF9F6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#34E8B4]">{infoModalItem.categoryLabel}</div>
                <h3 className="mt-0.5 text-lg font-bold">{infoModalItem.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoModalItem(null)}
                aria-label="Zamknij okno"
                className="rounded-md p-1 text-[#8EB6B1] hover:bg-[#113C42] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg bg-white p-2">
              <img
                src={infoModalItem.imageUrl}
                alt={infoModalItem.imageAlt}
                className="h-44 w-full rounded object-contain"
              />
            </div>

            {activeCountry.shippingRestrictedProducts.includes(infoModalItem.category) && (
              <div className="mt-4 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                Wysyłka zablokowana w jurysdykcji <strong>{countryLabel}</strong>. Karta
                informacyjna o składzie i działaniu pozostaje dostępna w celach edukacyjnych i
                globalnych.
              </div>
            )}

            {PRODUCT_CLINICAL_INFO[infoModalItem.id] && (
              <div className="mt-4 space-y-3 text-xs text-[#C6E2DE]">
                <div className="grid grid-cols-2 gap-3 border-y border-[#17464B] py-3">
                  <div>
                    <span className="text-[#6F9A95]">THC</span>
                    <div className="font-mono font-semibold text-[#ECF9F6]">
                      {PRODUCT_CLINICAL_INFO[infoModalItem.id].thcRange}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#6F9A95]">CBD</span>
                    <div className="font-mono font-semibold text-[#ECF9F6]">
                      {PRODUCT_CLINICAL_INFO[infoModalItem.id].cbdRange}
                    </div>
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Działanie: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].effects.join(' · ')}
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Terpeny: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].terpenes.join(', ')}
                </div>
                <div>
                  <span className="font-semibold text-[#ECF9F6]">Przeciwwskazania: </span>
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].contraindications.join(' · ')}
                </div>
                <p className="text-[#8EB6B1]">
                  {PRODUCT_CLINICAL_INFO[infoModalItem.id].globalInfoNote}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setInfoModalItem(null);
                  onNavigate('MARKETPLACE_LOGISTICS');
                }}
                className="rounded-lg border border-[#236168] px-3.5 py-2 text-xs font-medium text-[#ECF9F6] hover:border-[#2EE6A6]"
              >
                Przejdź do Marketplace
              </button>
              {checkItemEligibility(infoModalItem).canOrder && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateOrder(infoModalItem);
                    setInfoModalItem(null);
                  }}
                  className="rounded-lg bg-[#2EE6A6] px-4 py-2 text-xs font-semibold text-[#031915] hover:bg-[#49F0B6]"
                >
                  Zamów ({formatMoneyFromPln(infoModalItem.pricePln, currency)})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {botVenue && (
        <VenueVideoBotModal
          venue={botVenue}
          allVenues={sliderVenues}
          initialCountryCode={worldCountryCode || activeCountry.code}
          initialLanguage={language}
          currency={currency}
          onClose={() => setBotVenue(null)}
          onSelectVenue={(next) => setBotVenue(next)}
          onReservePackage={(selected) => {
            const fee = selected.licenseFeePln ?? 100000;
            const deposit = selected.deposit20Pln ?? Math.round(fee * 0.2);
            onCreateOrder(
              {
                id: `lic-pkg-${selected.venueCode.toLowerCase()}-${selected.id}`,
                name: `${selected.title} — Rezerwacja licencji (zaliczka 20%)`,
                category: 'MEDICAL_SUPPLY',
                categoryLabel: 'Pakiet Licencyjny',
                requiresPrescription: false,
                minAge: 18,
                pricePln: deposit,
                coldChainRequired: false,
                unitLabel: `Licencja: ${fee.toLocaleString('pl-PL')} PLN · Wstępna: ${(selected.entryFeePln ?? 0).toLocaleString('pl-PL')} PLN · Mies.: ${(selected.monthlyFeePln ?? 0).toLocaleString('pl-PL')} PLN · Obrót: ${(selected.turnoverPercent ?? 3).toFixed(1).replace('.', ',')}%`,
                imageUrl: selected.gallery[0] ?? '',
                imageAlt: selected.title,
              },
              `MTC Grupa — Rezerwacja licencji ${selected.venueCode} (${worldCountryCode || activeCountry.code})`
            );
            setBotVenue(null);
            onNotify(
              `Utworzono wstępną rezerwację pakietu ${selected.venueCode} (zaliczka 20%: ${formatMoneyFromPln(deposit, currency)}).`
            );
          }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
