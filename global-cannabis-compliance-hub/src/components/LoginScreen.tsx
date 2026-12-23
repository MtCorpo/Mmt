import React, { useEffect, useState } from 'react';
import { CheckCircle2, EyeOff, KeyRound, Mail, UserPlus, X } from 'lucide-react';
import type { UserRole } from '../types/mmt';

export interface MmtAuthSession {
  mode: 'AUTHENTICATED' | 'GUEST' | 'SOCIAL';
  provider?: 'Facebook' | 'WhatsApp' | 'X';
  displayName: string;
  identifier: string;
  role: UserRole;
  signedInAt: string;
}

interface LoginScreenProps {
  onCompleteAuth: (session: MmtAuthSession) => void;
}

const LOGIN_GRAPHIC_SRC = './assets/aistudio/1797870498118_0ff01399.jpg';

type ActiveModal =
  | null
  | { kind: 'FORGOT_PASSWORD' }
  | { kind: 'REGISTER' }
  | { kind: 'SOCIAL'; provider: 'Facebook' | 'WhatsApp' | 'X' };

export const LoginScreen: React.FC<LoginScreenProps> = ({ onCompleteAuth }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Forgot password modal state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Register modal state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Social modal state
  const [socialHandle, setSocialHandle] = useState('');

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 4000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idClean = identifier.trim();
    const pwClean = password.trim();
    if (!idClean) {
      setErrorMsg('Wpisz swój e-mail lub ID użytkownika.');
      return;
    }
    if (!pwClean) {
      setErrorMsg('Wpisz hasło.');
      return;
    }
    setErrorMsg(null);
    const derivedName = idClean.includes('@') ? idClean.split('@')[0] : idClean;
    onCompleteAuth({
      mode: 'AUTHENTICATED',
      displayName: derivedName,
      identifier: idClean,
      role: 'PATIENT',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleGuestEnter = () => {
    setErrorMsg(null);
    onCompleteAuth({
      mode: 'GUEST',
      displayName: 'Gość MMT',
      identifier: 'guest@mmt.local',
      role: 'PATIENT',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = regEmail.trim();
    if (!emailClean) {
      setRegError('Podaj adres e-mail lub ID użytkownika.');
      return;
    }
    if (regPassword.length < 4) {
      setRegError('Hasło powinno mieć co najmniej 4 znaki.');
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError('Podane hasła nie są identyczne.');
      return;
    }
    setRegError(null);
    onCompleteAuth({
      mode: 'AUTHENTICATED',
      displayName: regName.trim() || (emailClean.includes('@') ? emailClean.split('@')[0] : emailClean),
      identifier: emailClean,
      role: 'PATIENT',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleSocialConfirm = (provider: 'Facebook' | 'WhatsApp' | 'X') => {
    const cleanHandle = socialHandle.trim() || `Konto ${provider}`;
    onCompleteAuth({
      mode: 'SOCIAL',
      provider,
      displayName: cleanHandle,
      identifier: `${provider.toLowerCase()}:${cleanHandle}`,
      role: 'PATIENT',
      signedInAt: new Date().toISOString(),
    });
  };

  const maskEmailBg = emailFocused || identifier.length > 0;
  const maskPassBg = passFocused || password.length > 0;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#04100d]">
      {/* Ambient blurred backdrop matching the exact graphic palette for wide screens */}
      <img
        src={LOGIN_GRAPHIC_SRC}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(6,28,22,0.15)_0%,rgba(4,16,13,0.82)_100%)]"
      />

      {/* Exact 2:3 graphic container with interactive tiles mapped 1:1 over the image */}
      <div
        className="relative z-10 w-full max-w-[min(100vw,calc(100vh*2988/4484))] shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
        style={{ aspectRatio: '2988 / 4484' }}
      >
        <img
          src={LOGIN_GRAPHIC_SRC}
          alt="MMT Micro Med Therapeutics — Logowanie"
          draggable={false}
          className="h-full w-full select-none object-fill"
        />

        <form onSubmit={handleLoginSubmit} noValidate className="absolute inset-0">
          {/* E-mail lub ID użytkownika input */}
          <input
            type="text"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
            autoComplete="username"
            aria-label="E-mail lub ID użytkownika"
            placeholder={emailFocused ? 'Wpisz swój e-mail' : ''}
            className="absolute border-0 text-[clamp(11px,2.1vw,17px)] font-normal text-[#ECF9F6] placeholder-[#8CA39E] focus:outline-none focus-visible:outline-none"
            style={{
              left: '25.2%',
              top: '51.25%',
              width: '56.4%',
              height: '4.0%',
              paddingLeft: '0.6%',
              paddingRight: '1.2%',
              borderRadius: '4px',
              backgroundColor: maskEmailBg ? '#132322' : 'transparent',
            }}
          />

          {/* Hasło input */}
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            onFocus={() => setPassFocused(true)}
            onBlur={() => setPassFocused(false)}
            autoComplete="current-password"
            aria-label="Hasło"
            placeholder={passFocused ? '••••••••' : ''}
            className="absolute border-0 text-[clamp(11px,2.1vw,17px)] font-normal text-[#ECF9F6] placeholder-[#8CA39E] focus:outline-none focus-visible:outline-none"
            style={{
              left: '25.2%',
              top: '60.35%',
              width: '50.2%',
              height: '4.0%',
              paddingLeft: '0.6%',
              paddingRight: '0.8%',
              borderRadius: '4px',
              backgroundColor: maskPassBg ? '#132322' : 'transparent',
            }}
          />

          {/* Eye toggle button (show / hide password) */}
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
            title={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
            className="absolute flex items-center justify-center rounded-md transition-opacity hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '76.2%',
              top: '60.2%',
              width: '5.8%',
              height: '4.3%',
              backgroundColor: showPassword ? '#132322' : 'transparent',
            }}
          >
            {showPassword && <EyeOff className="h-[60%] w-[60%] text-[#C5D8D4]" />}
          </button>

          {/* Zapomniałeś hasła? */}
          <button
            type="button"
            onClick={() => {
              setResetEmail(identifier);
              setResetSent(false);
              setActiveModal({ kind: 'FORGOT_PASSWORD' });
            }}
            aria-label="Zapomniałeś hasła?"
            className="absolute rounded transition-colors hover:bg-[#2EE6A6]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '59.2%',
              top: '65.7%',
              width: '24.4%',
              height: '2.5%',
            }}
          />

          {/* Zaloguj się (primary green tile) */}
          <button
            type="submit"
            aria-label="Zaloguj się"
            className="absolute rounded-[10px] transition-all hover:bg-white/10 active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ECF9F6]"
            style={{
              left: '18.0%',
              top: '69.7%',
              width: '65.0%',
              height: '5.05%',
            }}
          />

          {/* Wejdź jako gość / tymczasowy */}
          <button
            type="button"
            onClick={handleGuestEnter}
            aria-label="Wejdź jako gość / tymczasowy"
            className="absolute rounded-[10px] transition-all hover:bg-white/8 active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '18.0%',
              top: '76.15%',
              width: '65.0%',
              height: '4.95%',
            }}
          />

          {/* Social tile: Facebook */}
          <button
            type="button"
            onClick={() => {
              setSocialHandle('');
              setActiveModal({ kind: 'SOCIAL', provider: 'Facebook' });
            }}
            aria-label="Połącz przez Facebook"
            className="absolute rounded-[10px] transition-all hover:bg-white/10 active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '18.0%',
              top: '86.45%',
              width: '20.1%',
              height: '5.1%',
            }}
          />

          {/* Social tile: WhatsApp */}
          <button
            type="button"
            onClick={() => {
              setSocialHandle('');
              setActiveModal({ kind: 'SOCIAL', provider: 'WhatsApp' });
            }}
            aria-label="Połącz przez WhatsApp"
            className="absolute rounded-[10px] transition-all hover:bg-white/10 active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '40.4%',
              top: '86.45%',
              width: '20.2%',
              height: '5.1%',
            }}
          />

          {/* Social tile: X */}
          <button
            type="button"
            onClick={() => {
              setSocialHandle('');
              setActiveModal({ kind: 'SOCIAL', provider: 'X' });
            }}
            aria-label="Połącz przez X"
            className="absolute rounded-[10px] transition-all hover:bg-white/10 active:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '62.9%',
              top: '86.45%',
              width: '20.1%',
              height: '5.1%',
            }}
          />

          {/* Zarejestruj się */}
          <button
            type="button"
            onClick={() => {
              setRegError(null);
              setRegEmail(identifier);
              setActiveModal({ kind: 'REGISTER' });
            }}
            aria-label="Zarejestruj się"
            className="absolute rounded transition-colors hover:bg-[#2EE6A6]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2EE6A6]"
            style={{
              left: '51.4%',
              top: '93.2%',
              width: '17.6%',
              height: '2.7%',
            }}
          />
        </form>

        {/* Transient validation alert (only appears after submitting empty form) */}
        {errorMsg && (
          <div
            role="alert"
            className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-rose-400/60 bg-[#0d2220]/95 px-4 py-2.5 text-xs font-medium text-rose-200 shadow-2xl backdrop-blur-sm"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* Modal for Forgot Password */}
      {activeModal?.kind === 'FORGOT_PASSWORD' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Odzyskiwanie hasła"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-[#2EE6A6]/40 bg-[#0b2320] p-6 text-[#ECF9F6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Zamknij"
              className="absolute top-3.5 right-3.5 rounded-lg p-1 text-[#8EB6B1] hover:bg-[#133834] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#2EE6A6]" />
              <h2 className="text-base font-bold">Resetowanie hasła</h2>
            </div>

            {resetSent ? (
              <div className="mt-4 space-y-3 text-xs text-[#C6E2DE]">
                <div className="flex items-center gap-2 font-semibold text-[#34E8B4]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Wysłano instrukcję resetu hasła</span>
                </div>
                <p>
                  Jeśli konto <strong className="text-white">{resetEmail}</strong> istnieje, link
                  resetujący trafi na podany adres e-mail.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="mt-2 w-full rounded-lg bg-[#2EE6A6] py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
                >
                  Wróć do logowania
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="mt-4 space-y-3">
                <p className="text-xs text-[#9EC2BD]">
                  Podaj e-mail lub ID użytkownika przypisany do konta MMT.
                </p>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6F9A95]" />
                  <input
                    type="text"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Wpisz swój e-mail"
                    className="w-full rounded-lg border border-[#1E524D] bg-[#132322] py-2 pr-3 pl-9 text-xs text-[#ECF9F6] placeholder-[#7BA5A0] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#2EE6A6] py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
                >
                  Wyślij link resetujący
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal for Register */}
      {activeModal?.kind === 'REGISTER' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Rejestracja konta MMT"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-[#2EE6A6]/40 bg-[#0b2320] p-6 text-[#ECF9F6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Zamknij"
              className="absolute top-3.5 right-3.5 rounded-lg p-1 text-[#8EB6B1] hover:bg-[#133834] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <UserPlus className="h-5 w-5 text-[#2EE6A6]" />
              <h2 className="text-base font-bold">Zarejestruj się</h2>
            </div>

            <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-[#9EC2BD]">Imię i nazwisko / nazwa</label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="np. Jan Kowalski"
                  className="w-full rounded-lg border border-[#1E524D] bg-[#132322] px-3 py-2 text-[#ECF9F6] placeholder-[#6F9A95] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#9EC2BD]">E-mail lub ID użytkownika</label>
                <input
                  type="text"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Wpisz swój e-mail"
                  className="w-full rounded-lg border border-[#1E524D] bg-[#132322] px-3 py-2 text-[#ECF9F6] placeholder-[#6F9A95] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#9EC2BD]">Hasło</label>
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#1E524D] bg-[#132322] px-3 py-2 text-[#ECF9F6] placeholder-[#6F9A95] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#9EC2BD]">Powtórz hasło</label>
                <input
                  type="password"
                  required
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#1E524D] bg-[#132322] px-3 py-2 text-[#ECF9F6] placeholder-[#6F9A95] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>
              {regError && (
                <p className="font-medium text-rose-300" role="alert">
                  {regError}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-[#2EE6A6] py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
              >
                Utwórz konto i zaloguj się
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Social Connect (Facebook / WhatsApp / X) */}
      {activeModal?.kind === 'SOCIAL' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Połącz przez ${activeModal.provider}`}
          onClick={() => setActiveModal(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-[#2EE6A6]/40 bg-[#0b2320] p-6 text-[#ECF9F6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Zamknij"
              className="absolute top-3.5 right-3.5 rounded-lg p-1 text-[#8EB6B1] hover:bg-[#133834] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="text-base font-bold">Połącz przez {activeModal.provider}</h2>
            <p className="mt-1.5 text-xs text-[#9EC2BD]">
              Potwierdź nazwę lub numer identyfikatora {activeModal.provider}, aby przejść do
              portalu MMT.
            </p>
            <input
              type="text"
              value={socialHandle}
              onChange={(e) => setSocialHandle(e.target.value)}
              placeholder={
                activeModal.provider === 'WhatsApp'
                  ? 'np. +48 600 000 000'
                  : `np. @uzytkownik_${activeModal.provider.toLowerCase()}`
              }
              className="mt-3 w-full rounded-lg border border-[#1E524D] bg-[#132322] px-3 py-2 text-xs text-[#ECF9F6] placeholder-[#6F9A95] focus:border-[#2EE6A6] focus:outline-none"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex-1 rounded-lg border border-[#235954] bg-[#0f2f2b] py-2 text-xs font-medium text-[#C6E2DE] hover:border-[#2EE6A6]"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => handleSocialConfirm(activeModal.provider)}
                className="flex-1 rounded-lg bg-[#2EE6A6] py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
              >
                Kontynuuj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
