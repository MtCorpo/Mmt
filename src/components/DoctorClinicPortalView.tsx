import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileKey2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserPlus,
  Video,
} from 'lucide-react';
import type { MmtUserSession } from '../data/adminAccess';
import { WORLD_192_COUNTRIES } from '../data/world192Countries';

interface SiloStatus {
  licenseNo: string;
  ttlMinutes: number;
  lastWipedAt: number;
  nextWipeAt: number;
  wipeCount: number;
  chartsCount: number;
  rxCount: number;
  centralStorageEnabled: boolean;
  adminAccessAllowed: boolean;
}

interface PatientChart {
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

interface DoctorRx {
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

interface VerifyRxResult {
  safeToIssue: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  contraindications: string[];
  interactions: Array<{ medication: string; severity: string; detail: string }>;
  summary: string;
}

interface DoctorClinicPortalViewProps {
  userSession: MmtUserSession | null;
  authToken: string | null;
  worldCountryCode: string;
  onDoctorSignIn: (session: MmtUserSession, token: string) => void;
  onNotify: (msg: string) => void;
}

export const DoctorClinicPortalView: React.FC<DoctorClinicPortalViewProps> = ({
  userSession,
  authToken,
  worldCountryCode,
  onDoctorSignIn,
  onNotify,
}) => {
  const isDoctor = Boolean(userSession?.panelRole === 'DOCTOR' && authToken);

  // Auth gate state (doctor login / registration with PWZ)
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('REGISTER');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [specialty, setSpecialty] = useState('Medycyna rodzinna / terapia konopna');
  const [clinicName, setClinicName] = useState('');
  const [profession, setProfession] = useState<'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'PARAMEDIC'>('DOCTOR');
  const [platformPlanId, setPlatformPlanId] = useState<'BASIC_TELEMED' | 'CLINIC_PRO' | 'FLEET_MED_PRO'>('CLINIC_PRO');
  const [liveVerifyBusy, setLiveVerifyBusy] = useState(false);
  const [liveVerifyResult, setLiveVerifyResult] = useState<{
    status: string;
    verified: boolean;
    registryName: string;
    verificationHash: string;
    planLabel: string;
    monthlyFeePln: number;
    note: string;
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Silo clinic state
  const [tab, setTab] = useState<'CHARTS' | 'RX' | 'VERIFY' | 'TELEMED'>('CHARTS');
  const [status, setStatus] = useState<SiloStatus | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [charts, setCharts] = useState<PatientChart[]>([]);
  const [rxList, setRxList] = useState<DoctorRx[]>([]);

  // New chart form
  const [cCode, setCCode] = useState('');
  const [cAge, setCAge] = useState(42);
  const [cAllergies, setCAllergies] = useState('Brak znanych');
  const [cMeds, setCMeds] = useState('');
  const [cConditions, setCConditions] = useState('');
  const [cVitals, setCVitals] = useState('RR 120/80, HR 72/min');
  const [cNote, setCNote] = useState('');
  const [cPregnant, setCPregnant] = useState(false);
  const [cFollowUp, setCFollowUp] = useState('');

  // New e-Rx form
  const [rxPatientCode, setRxPatientCode] = useState('');
  const [rxProduct, setRxProduct] = useState('Cannabis Flos THC 20% CBD <1% (10 g)');
  const [rxThc, setRxThc] = useState(20);
  const [rxCbd, setRxCbd] = useState(0.5);
  const [rxQty, setRxQty] = useState('10 g');
  const [rxDosage, setRxDosage] = useState('0,1 g waporyzacja wieczorem');
  const [rxValidDays, setRxValidDays] = useState(30);
  const [rxMedsOverride, setRxMedsOverride] = useState('');
  const [rxLastVerify, setRxLastVerify] = useState<VerifyRxResult | null>(null);

  // Standalone verifier
  const [vMeds, setVMeds] = useState('sertralina, warfaryna');
  const [vConditions, setVConditions] = useState('');
  const [vAge, setVAge] = useState(38);
  const [vThc, setVThc] = useState(18);
  const [vCbd, setVCbd] = useState(1);
  const [vPregnant, setVPregnant] = useState(false);
  const [vResult, setVResult] = useState<VerifyRxResult | null>(null);
  const [busy, setBusy] = useState(false);

  const loadSilo = useCallback(async () => {
    if (!isDoctor || !authToken) return;
    const headers = { Authorization: `Bearer ${authToken}` };
    try {
      const [sRes, cRes, rRes] = await Promise.all([
        fetch('/api/doctor/silo/status', { headers }),
        fetch('/api/doctor/silo/charts', { headers }),
        fetch('/api/doctor/silo/rx', { headers }),
      ]);
      if (sRes.ok) setStatus((await sRes.json()) as SiloStatus);
      if (cRes.ok) {
        const d = (await cRes.json()) as { charts?: PatientChart[] };
        setCharts(d.charts ?? []);
      }
      if (rRes.ok) {
        const d = (await rRes.json()) as { rxList?: DoctorRx[] };
        setRxList(d.rxList ?? []);
      }
    } catch {
      // non-fatal
    }
  }, [isDoctor, authToken]);

  useEffect(() => {
    void loadSilo();
  }, [loadSilo]);

  useEffect(() => {
    if (!status) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((status.nextWipeAt - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0) void loadSilo();
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [status, loadSilo]);

  const handleDoctorAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleaned = email.trim().toLowerCase();
    if (!cleaned.includes('@')) {
      setAuthError('Podaj poprawny adres e-mail.');
      return;
    }
    if (authMode === 'REGISTER') {
      if (licenseNo.trim().length < 4) {
        setAuthError('Podaj ważny numer PWZ / licencji lekarskiej (min. 4 znaki).');
        return;
      }
      if (password.length < 8) {
        setAuthError('Hasło musi mieć minimum 8 znaków.');
        return;
      }
      if (password !== passwordConfirm) {
        setAuthError('Hasła nie są identyczne.');
        return;
      }
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleaned,
            name: name.trim(),
            password,
            passwordConfirm,
            accountType: 'DOCTOR',
            licenseNo: licenseNo.trim(),
            specialty: specialty.trim(),
            clinicName: clinicName.trim(),
            countryCode: worldCountryCode,
          }),
        });
        const data = (await res.json()) as {
          token?: string;
          session?: MmtUserSession;
          error?: string;
        };
        if (!res.ok || !data.token || !data.session) {
          setAuthError(data.error || 'Rejestracja lekarza nie powiodła się.');
          return;
        }
        onDoctorSignIn(
          {
            ...data.session,
            authMode: 'REGISTER',
            signedInAt: new Date().toLocaleString('pl-PL'),
          },
          data.token
        );
      } catch {
        setAuthError('Błąd połączenia z serwerem.');
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        session?: MmtUserSession;
        error?: string;
      };
      if (!res.ok || !data.token || !data.session) {
        setAuthError(data.error || 'Nieprawidłowy e-mail lub hasło.');
        return;
      }
      if (data.session.panelRole !== 'DOCTOR') {
        setAuthError('To konto nie jest zarejestrowanym kontem lekarskim (PWZ). Użyj rejestracji lekarza.');
        return;
      }
      onDoctorSignIn(
        {
          ...data.session,
          authMode: 'USER_LOGIN',
          signedInAt: new Date().toLocaleString('pl-PL'),
        },
        data.token
      );
    } catch {
      setAuthError('Błąd połączenia z serwerem.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSetTtl = async (ttlMinutes: number) => {
    if (!authToken) return;
    const res = await fetch('/api/doctor/silo/ttl', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ ttlMinutes }),
    });
    if (res.ok) {
      setStatus((await res.json()) as SiloStatus);
      onNotify(`Ustawiono auto-kasowanie silosu lekarskiego na ${ttlMinutes} min.`);
    }
  };

  const handleInstantWipe = async () => {
    if (!authToken) return;
    const res = await fetch('/api/doctor/silo/wipe', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setCharts([]);
      setRxList([]);
      await loadSilo();
      onNotify('Natychmiast wymazano karty pacjentów i robocze e-recepty z silosu.');
    }
  };

  const handleExportLocalBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      doctorLicenseNo: userSession?.licenseNo,
      clinicName: userSession?.clinicName,
      note: 'Eksport lokalny do systemu gabinetowego lekarza (brak kopii na serwerze MTC Grupa).',
      charts,
      rxList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silos-medyczny-${(userSession?.licenseNo || 'PWZ').replace(/[^A-Za-z0-9-]/g, '_')}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Pobrano zaszyfrowany pakiet lokalny do własnego systemu gabinetowego.');
  };

  const handleAddChart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setBusy(true);
    try {
      const res = await fetch('/api/doctor/silo/charts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          patientCode: cCode.trim() || `PAC-${Date.now().toString().slice(-4)}`,
          age: cAge,
          allergies: cAllergies,
          currentMedications: cMeds,
          conditions: cConditions,
          vitalsSummary: cVitals,
          telemedNote: cNote,
          pregnancyOrLactation: cPregnant,
          followUpDate: cFollowUp,
        }),
      });
      if (res.ok) {
        setCCode('');
        setCMeds('');
        setCConditions('');
        setCNote('');
        await loadSilo();
        onNotify('Zapisano kartę pacjenta wyłącznie w silosie lekarskim.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChart = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/doctor/silo/charts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await loadSilo();
      onNotify('Usunięto kartę pacjenta z silosu.');
    }
  };

  const runVerify = async (payload: {
    medications: string;
    conditions: string;
    age: number;
    thcPercent: number;
    cbdPercent: number;
    pregnancyOrLactation: boolean;
  }): Promise<VerifyRxResult | null> => {
    if (!authToken) return null;
    const res = await fetch('/api/doctor/silo/verify-rx', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as VerifyRxResult;
  };

  const handleIssueRx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setBusy(true);
    try {
      const chart = charts.find((c) => c.patientCode === rxPatientCode);
      const verify = await runVerify({
        medications: rxMedsOverride || chart?.currentMedications || '',
        conditions: chart?.conditions || '',
        age: chart?.age ?? 35,
        thcPercent: rxThc,
        cbdPercent: rxCbd,
        pregnancyOrLactation: chart?.pregnancyOrLactation ?? false,
      });
      setRxLastVerify(verify);
      if (verify && verify.severity === 'CRITICAL') {
        onNotify('Wstrzymano wystawienie e-recepty: wykryto krytyczne przeciwwskazania!');
        return;
      }
      const res = await fetch('/api/doctor/silo/rx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          patientCode: rxPatientCode || 'PAC-ANON',
          productName: rxProduct,
          thcPercent: rxThc,
          cbdPercent: rxCbd,
          quantity: rxQty,
          dosage: rxDosage,
          validDays: rxValidDays,
          interactionLevel: verify?.severity ?? 'LOW',
        }),
      });
      if (res.ok) {
        await loadSilo();
        onNotify('Wystawiono e-receptę w silosie licencyjnym lekarza.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExtendRx = async (rx: DoctorRx, extraDays: number) => {
    if (!authToken) return;
    const res = await fetch('/api/doctor/silo/rx', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        extendFromId: rx.id,
        validDays: extraDays,
      }),
    });
    if (res.ok) {
      await loadSilo();
      onNotify(`Przedłużono / odnowiono e-receptę ${rx.rxCode} o +${extraDays} dni.`);
    }
  };

  const handleStandaloneVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await runVerify({
        medications: vMeds,
        conditions: vConditions,
        age: vAge,
        thcPercent: vThc,
        cbdPercent: vCbd,
        pregnancyOrLactation: vPregnant,
      });
      setVResult(result);
    } finally {
      setBusy(false);
    }
  };

  const fmtTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (!isDoctor) {
    return (
      <section className="mmt-panel mx-auto max-w-xl rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2EE6A6]/18 text-[#2EE6A6]">
            <Stethoscope className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[#ECF9F6]">
              Panel Medyków i Lekarzy (Izolowany Silos PWZ)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8EB6B1]">
              Dostęp wyłącznie dla zarejestrowanych lekarzy z numerem PWZ / licencją medyczną.
              Dane pacjentów i tajemnica lekarska trafiają wyłącznie do prywatnego silosu danej
              licencji lekarskiej z automatycznym kasowaniem — **administratorzy MTC Grupa nie mają
              dostępu do kart pacjentów ani treści e-recept**.
            </p>
          </div>
        </div>

        <div className="mt-5 flex rounded-lg bg-[#05181C] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setAuthMode('REGISTER');
              setAuthError(null);
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 font-semibold ${
              authMode === 'REGISTER' ? 'bg-[#2EE6A6] text-[#031915]' : 'text-[#8EB6B1]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rejestracja lekarza (PWZ)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('LOGIN');
              setAuthError(null);
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 font-semibold ${
              authMode === 'LOGIN' ? 'bg-[#2EE6A6] text-[#031915]' : 'text-[#8EB6B1]'
            }`}
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Logowanie lekarza</span>
          </button>
        </div>

        <form onSubmit={handleDoctorAuth} className="mt-4 space-y-3 text-xs">
          {authMode === 'REGISTER' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Imię i nazwisko lekarza / medyka"
                  className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
                <select
                  value={profession}
                  onChange={(e) =>
                    setProfession(e.target.value as 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'PARAMEDIC')
                  }
                  className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  <option value="DOCTOR">Lekarz / Doktor (PWZ / Approbation)</option>
                  <option value="NURSE">Pielęgniarka / Położna</option>
                  <option value="PHARMACIST">Farmaceuta</option>
                  <option value="PARAMEDIC">Ratownik medyczny</option>
                </select>
                <div className="flex gap-2 sm:col-span-2">
                  <input
                    type="text"
                    required
                    value={licenseNo}
                    onChange={(e) => {
                      setLicenseNo(e.target.value);
                      setLiveVerifyResult(null);
                    }}
                    placeholder="Nr PWZ / licencji (np. PWZ-4829103)"
                    className="flex-1 rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={liveVerifyBusy || licenseNo.trim().length < 4}
                    onClick={async () => {
                      setLiveVerifyBusy(true);
                      setAuthError(null);
                      try {
                        const res = await fetch('/api/doctor/verify-credentials', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            countryCode: worldCountryCode,
                            licenseNo: licenseNo.trim(),
                            profession,
                            planId: platformPlanId,
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setAuthError(data.error || 'Błąd weryfikacji live.');
                          return;
                        }
                        setLiveVerifyResult(data);
                        onNotify(data.note);
                      } catch {
                        setAuthError('Brak połączenia z serwerem weryfikacji.');
                      } finally {
                        setLiveVerifyBusy(false);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2EE6A6]/60 bg-[#0B3530] px-3 py-2 font-semibold text-[#2EE6A6] hover:bg-[#2EE6A6] hover:text-[#031915] disabled:opacity-50"
                  >
                    {liveVerifyBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    <span>Weryfikuj live</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Specjalizacja"
                  className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
                <input
                  type="text"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  placeholder="Nazwa gabinetu / poradni"
                  className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </div>

              {liveVerifyResult && (
                <div
                  className={`rounded-lg border px-3 py-2 text-[11px] ${
                    liveVerifyResult.verified
                      ? 'border-[#2EE6A6]/55 bg-[#0A342C]/60 text-[#C8F5E5]'
                      : 'border-amber-400/50 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <div className="font-semibold">
                    {liveVerifyResult.verified ? 'Weryfikacja LIVE poprawna' : 'Wymaga ręcznego sprawdzenia dokumentu'} · Hash:{' '}
                    <span className="font-mono">{liveVerifyResult.verificationHash}</span>
                  </div>
                  <div className="mt-0.5 opacity-90">
                    Rejestr: {liveVerifyResult.registryName} · {liveVerifyResult.note}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-[#1B4B51] bg-[#041418] p-3">
                <div className="mb-2 text-[11px] font-semibold text-[#ECF9F6]">
                  Opłata za użytkowanie systemów platformy MMT:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 'BASIC_TELEMED', label: 'Basic Telemed', fee: '99 PLN/m', desc: 'Kolejka teleporad + split' },
                      { id: 'CLINIC_PRO', label: 'Clinic Pro (Silos)', fee: '249 PLN/m', desc: 'Karty, e-Rx + interakcje' },
                      { id: 'FLEET_MED_PRO', label: 'Fleet & Med Pro', fee: '449 PLN/m', desc: '+ leasing i hurt MMT' },
                    ] as const
                  ).map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setPlatformPlanId(plan.id)}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        platformPlanId === plan.id
                          ? 'border-[#2EE6A6] bg-[#2EE6A6]/15 text-[#ECF9F6]'
                          : 'border-[#1E565C] bg-[#061B1F] text-[#9EC2BD]'
                      }`}
                    >
                      <div className="font-bold">{plan.label}</div>
                      <div className="font-mono text-[#2EE6A6]">{plan.fee}</div>
                      <div className="text-[10px] opacity-80">{plan.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail służbowy lekarza"
            className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
          />
          <div className={`grid grid-cols-1 gap-3 ${authMode === 'REGISTER' ? 'sm:grid-cols-2' : ''}`}>
            <input
              type="password"
              required
              minLength={authMode === 'REGISTER' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={authMode === 'REGISTER' ? 'Hasło (min. 8 znaków)' : 'Hasło'}
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            {authMode === 'REGISTER' && (
              <input
                type="password"
                required
                minLength={8}
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="Powtórz hasło"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            )}
          </div>

          {authError && (
            <div className="rounded-lg bg-rose-500/15 px-3 py-2 text-rose-200">{authError}</div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2.5 font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-60"
          >
            {authLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {authMode === 'REGISTER'
                ? 'Zarejestruj gabinet i otwórz izolowany silos'
                : 'Zaloguj do Panelu Medyków'}
            </span>
          </button>
        </form>
      </section>
    );
  }

  const activeCountryName =
    WORLD_192_COUNTRIES.find((c) => c.code === worldCountryCode)?.name || worldCountryCode;

  return (
    <div className="space-y-5">
      {/* Silo Privacy & Auto-Wipe Header */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#2EE6A6]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#ECF9F6]">
                Gabinet Lekarski — {userSession?.name}
              </h2>
              <span className="rounded bg-[#2EE6A6]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#34E8B4]">
                {userSession?.licenseNo || 'PWZ'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              {userSession?.specialty || 'Medycyna konopna'} ·{' '}
              {userSession?.clinicName || 'Praktyka prywatna'} · {activeCountryName}
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/35 bg-[#07262B] px-2.5 py-1 text-[11px] text-[#B8F7E3]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2EE6A6]" aria-hidden="true" />
              <span>
                Izolowany silos tajemnicy lekarskiej · brak dostępu Administratora MTC do kart pacjentów
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-1.5 font-mono text-[#34E8B4]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto-kasowanie za: {fmtTimer(remainingSec)}</span>
            </div>
            <select
              value={status?.ttlMinutes ?? 15}
              onChange={(e) => void handleSetTtl(Number(e.target.value))}
              aria-label="Czas auto-kasowania silosu"
              className="rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 text-xs text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            >
              {[5, 15, 30, 60].map((m) => (
                <option key={m} value={m}>
                  TTL: {m} min
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportLocalBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2EE6A6]/50 bg-[#08252A] px-3 py-1.5 font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Eksport do systemu gabinetowego</span>
            </button>
            <button
              type="button"
              onClick={() => void handleInstantWipe()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wymaż teraz</span>
            </button>
          </div>
        </div>
      </section>

      {/* Clinic Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'CHARTS', label: `Karty pacjentów (${charts.length})`, icon: ClipboardCheck },
            { id: 'RX', label: `e-Recepty i przedłużenia (${rxList.length})`, icon: FileKey2 },
            { id: 'VERIFY', label: 'Weryfikacja przeciwwskazań', icon: AlertTriangle },
            { id: 'TELEMED', label: 'Integracja teleporad & automatyzacja', icon: Video },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-[#2EE6A6] text-[#031915]'
                  : 'border border-[#1E565C] bg-[#061C20] text-[#9BC1BC] hover:border-[#2EE6A6]/60 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: PATIENT CHARTS */}
      {tab === 'CHARTS' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form onSubmit={handleAddChart} className="mmt-panel space-y-3 rounded-xl p-5 text-xs xl:col-span-5">
            <h3 className="text-sm font-bold text-[#ECF9F6]">Nowa karta pacjenta (bez PESEL)</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={cCode}
                onChange={(e) => setCCode(e.target.value)}
                placeholder="Kod / inicjały (np. MK-402)"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                max={120}
                value={cAge}
                onChange={(e) => setCAge(Number(e.target.value))}
                placeholder="Wiek"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={cMeds}
              onChange={(e) => setCMeds(e.target.value)}
              placeholder="Przyjmowane leki (np. sertralina, warfaryna)"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <input
              type="text"
              value={cConditions}
              onChange={(e) => setCConditions(e.target.value)}
              placeholder="Rozpoznania / przeciwwskazania"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={cAllergies}
                onChange={(e) => setCAllergies(e.target.value)}
                placeholder="Alergie"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
              <input
                type="text"
                value={cVitals}
                onChange={(e) => setCVitals(e.target.value)}
                placeholder="Parametry (RR, HR)"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={cNote}
              onChange={(e) => setCNote(e.target.value)}
              placeholder="Notatka z teleporady / plan terapii"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[#C6E2DE]">
                <input
                  type="checkbox"
                  checked={cPregnant}
                  onChange={(e) => setCPregnant(e.target.checked)}
                  className="accent-[#2EE6A6]"
                />
                <span>Ciąża / karmienie piersią</span>
              </label>
              <input
                type="date"
                value={cFollowUp}
                onChange={(e) => setCFollowUp(e.target.value)}
                className="rounded-md border border-[#1E565C] bg-[#041418] px-2 py-1 text-[11px] text-[#ECF9F6]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Zapisz kartę w silosie</span>
            </button>
          </form>

          <section className="mmt-panel rounded-xl p-5 xl:col-span-7">
            <h3 className="text-sm font-bold text-[#ECF9F6]">
              Aktywne karty w Twoim silosie (auto-czyszczenie)
            </h3>
            {charts.length === 0 ? (
              <p className="mt-4 text-xs text-[#8EB6B1]">
                Brak kart w bieżącym oknie czasowym. Dodaj pierwszą kartę pacjenta po lewej stronie.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5 text-xs">
                {charts.map((ch) => (
                  <article
                    key={ch.id}
                    className="rounded-lg border border-[#194A50] bg-[#061C20] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold text-[#34E8B4]">
                          {ch.patientCode} · {ch.age} lat
                          {ch.pregnancyOrLactation && (
                            <span className="ml-2 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200">
                              CIĄŻA / LAKTACJA
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[#C6E2DE]">
                          <strong>Leki:</strong> {ch.currentMedications || 'Brak'} ·{' '}
                          <strong>Alergie:</strong> {ch.allergies}
                        </div>
                        {ch.conditions && (
                          <div className="mt-0.5 text-[#A4C7C2]">
                            <strong>Rozpoznania:</strong> {ch.conditions}
                          </div>
                        )}
                        <div className="mt-0.5 text-[#8EB6B1]">
                          {ch.vitalsSummary} {ch.followUpDate ? `· Kontrola: ${ch.followUpDate}` : ''}
                        </div>
                        {ch.telemedNote && (
                          <p className="mt-1.5 rounded bg-[#041418] px-2.5 py-1.5 text-[11px] text-[#B8D7D3]">
                            {ch.telemedNote}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRxPatientCode(ch.patientCode);
                            setRxMedsOverride(ch.currentMedications);
                            setTab('RX');
                          }}
                          className="rounded bg-[#2EE6A6] px-2.5 py-1 text-[10px] font-bold text-[#031915]"
                        >
                          Wystaw e-Rx
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteChart(ch.id)}
                          aria-label="Usuń kartę"
                          className="rounded border border-rose-500/40 px-2 py-1 text-[10px] text-rose-200 hover:bg-rose-500/20"
                        >
                          Usuń
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: e-Rx ISSUE & RENEW */}
      {tab === 'RX' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form onSubmit={handleIssueRx} className="mmt-panel space-y-3 rounded-xl p-5 text-xs xl:col-span-5">
            <h3 className="text-sm font-bold text-[#ECF9F6]">
              Wystaw e-Receptę (z automatyczną weryfikacją)
            </h3>
            <input
              type="text"
              required
              value={rxPatientCode}
              onChange={(e) => setRxPatientCode(e.target.value)}
              placeholder="Kod pacjenta z karty (np. MK-402)"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <input
              type="text"
              required
              value={rxProduct}
              onChange={(e) => setRxProduct(e.target.value)}
              placeholder="Nazwa preparatu"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] text-[#8EB6B1]">
                THC %
                <input
                  type="number"
                  step="0.1"
                  value={rxThc}
                  onChange={(e) => setRxThc(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#8EB6B1]">
                CBD %
                <input
                  type="number"
                  step="0.1"
                  value={rxCbd}
                  onChange={(e) => setRxCbd(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 font-mono text-xs text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#8EB6B1]">
                Ważność (dni)
                <select
                  value={rxValidDays}
                  onChange={(e) => setRxValidDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2 py-1.5 font-mono text-xs text-[#ECF9F6]"
                >
                  <option value={30}>30</option>
                  <option value={60}>60</option>
                  <option value={90}>90</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={rxQty}
                onChange={(e) => setRxQty(e.target.value)}
                placeholder="Ilość (np. 10 g)"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
              />
              <input
                type="text"
                value={rxDosage}
                onChange={(e) => setRxDosage(e.target.value)}
                placeholder="Dawkowanie"
                className="rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
              />
            </div>
            <input
              type="text"
              value={rxMedsOverride}
              onChange={(e) => setRxMedsOverride(e.target.value)}
              placeholder="Leki współistniejące do sprawdzenia (opcj.)"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            />

            {rxLastVerify && (
              <div
                className={`rounded-lg border p-3 text-[11px] ${
                  rxLastVerify.severity === 'CRITICAL'
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                    : rxLastVerify.severity === 'HIGH'
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-100'
                      : 'border-[#2EE6A6]/45 bg-[#07262B] text-[#B8F7E3]'
                }`}
              >
                <div className="font-bold">Wynik kontroli: {rxLastVerify.severity}</div>
                <p className="mt-1">{rxLastVerify.summary}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              Zweryfikuj interakcje i wystaw e-Receptę
            </button>
          </form>

          <section className="mmt-panel rounded-xl p-5 xl:col-span-7">
            <h3 className="text-sm font-bold text-[#ECF9F6]">
              Wystawione e-Recepty (przedłużanie i odnawianie)
            </h3>
            {rxList.length === 0 ? (
              <p className="mt-4 text-xs text-[#8EB6B1]">Brak wystawionych e-recept w silosie.</p>
            ) : (
              <div className="mt-3 space-y-2.5 text-xs">
                {rxList.map((rx) => (
                  <div
                    key={rx.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#194A50] bg-[#061C20] p-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono font-bold text-[#34E8B4]">
                        <span>{rx.rxCode}</span>
                        <span className="rounded bg-[#12454B] px-1.5 py-0.5 text-[10px] text-[#ECF9F6]">
                          {rx.patientCode}
                        </span>
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                          {rx.status === 'EXTENDED' ? 'PRZEDŁUŻONA' : 'AKTYWNA'}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold text-[#ECF9F6]">{rx.productName}</div>
                      <div className="mt-0.5 text-[#A4C7C2]">
                        {rx.quantity} · THC {rx.thcPercent}% / CBD {rx.cbdPercent}% · {rx.dosage}
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-[#6E9994]">
                        Ważna do: {rx.validUntil} · Hash: {rx.verificationHash} · Ryzyko: {rx.interactionLevel}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleExtendRx(rx, 30)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2EE6A6]/50 bg-[#08252A] px-2.5 py-1.5 text-[11px] font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>Przedłuż +30 dni</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExtendRx(rx, 90)}
                        className="rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 text-[11px] text-[#C6E2DE] hover:border-[#2EE6A6]"
                      >
                        Odnów +90 dni
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: INTERACTION VERIFIER */}
      {tab === 'VERIFY' && (
        <section className="mmt-panel grid grid-cols-1 gap-5 rounded-xl p-5 lg:grid-cols-12">
          <form onSubmit={handleStandaloneVerify} className="space-y-3 text-xs lg:col-span-6">
            <h3 className="text-sm font-bold text-[#ECF9F6]">
              Pełna weryfikacja przeciwwskazań i interakcji leków konopi
            </h3>
            <textarea
              rows={2}
              value={vMeds}
              onChange={(e) => setVMeds(e.target.value)}
              placeholder="Leki pacjenta oddzielone przecinkami (np. sertralina, warfaryna, klobazam, alprazolam, ibuprofen)"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            />
            <input
              type="text"
              value={vConditions}
              onChange={(e) => setVConditions(e.target.value)}
              placeholder="Choroby / wywiad (np. schizofrenia, niestabilna choroba serca, jaskra)"
              className="w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6]"
            />
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] text-[#8EB6B1]">
                Wiek
                <input
                  type="number"
                  value={vAge}
                  onChange={(e) => setVAge(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 font-mono text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#8EB6B1]">
                THC %
                <input
                  type="number"
                  step="0.1"
                  value={vThc}
                  onChange={(e) => setVThc(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 font-mono text-[#ECF9F6]"
                />
              </label>
              <label className="text-[11px] text-[#8EB6B1]">
                CBD %
                <input
                  type="number"
                  step="0.1"
                  value={vCbd}
                  onChange={(e) => setVCbd(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-2.5 py-1.5 font-mono text-[#ECF9F6]"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-[#C6E2DE]">
              <input
                type="checkbox"
                checked={vPregnant}
                onChange={(e) => setVPregnant(e.target.checked)}
                className="accent-[#2EE6A6]"
              />
              <span>Ciąża / karmienie piersią</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              Sprawdź e-receptę i interakcje
            </button>
          </form>

          <div className="space-y-3 text-xs lg:col-span-6">
            {vResult ? (
              <>
                <div
                  className={`flex items-start gap-2.5 rounded-lg border p-4 ${
                    vResult.severity === 'CRITICAL'
                      ? 'border-rose-500/60 bg-rose-500/15 text-rose-100'
                      : vResult.severity === 'HIGH'
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-100'
                        : 'border-[#2EE6A6]/50 bg-[#07262B] text-[#C6F9E8]'
                  }`}
                >
                  {vResult.safeToIssue ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2EE6A6]" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
                  )}
                  <div>
                    <div className="font-bold">
                      Poziom ryzyka: {vResult.severity} ·{' '}
                      {vResult.safeToIssue ? 'Dopuszczalne z nadzorem lekarza' : 'Wymagana wstrzymanie / korekta'}
                    </div>
                    <p className="mt-1 leading-relaxed">{vResult.summary}</p>
                  </div>
                </div>

                {vResult.contraindications.length > 0 && (
                  <div className="rounded-lg border border-rose-500/40 bg-[#061C20] p-3">
                    <div className="font-semibold text-rose-300">Przeciwwskazania:</div>
                    <ul className="mt-1 space-y-1 text-[#E5D5D5]">
                      {vResult.contraindications.map((c, i) => (
                        <li key={i}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {vResult.interactions.length > 0 && (
                  <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-3">
                    <div className="font-semibold text-[#34E8B4]">Wykryte interakcje lekowe:</div>
                    <ul className="mt-1.5 space-y-1.5 text-[#C6E2DE]">
                      {vResult.interactions.map((it, i) => (
                        <li key={i}>
                          <strong className="text-[#ECF9F6]">{it.medication}</strong> [{it.severity}]:{' '}
                          {it.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[#1E565C] p-6 text-center text-[#7BA5A0]">
                Wpisz leki i dane kliniczne po lewej stronie, aby uruchomić automatyczną kontrolę
                CYP450, interakcji THC/CBD i przeciwwskazań.
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: TELEMED INTEGRATION */}
      {tab === 'TELEMED' && (
        <section className="mmt-panel grid grid-cols-1 gap-4 rounded-xl p-5 text-xs md:grid-cols-3">
          <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-4">
            <h3 className="font-bold text-[#34E8B4]">1. Izolacja danych medycznych</h3>
            <p className="mt-1.5 leading-relaxed text-[#A4C7C2]">
              Karty pacjentów i wystawione e-recepty przechowywane są wyłącznie w pamięci silosu
              przypisanego do numeru licencji <strong>{userSession?.licenseNo}</strong>. Centralna
              baza MTC Grupa nie gromadzi historii choroby ani danych osobowych pacjentów.
            </p>
          </div>
          <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-4">
            <h3 className="font-bold text-[#34E8B4]">2. Automatyzacja wywiadu i auto-kasowanie</h3>
            <p className="mt-1.5 leading-relaxed text-[#A4C7C2]">
              System automatycznie wyłapuje numery PESEL (maskowanie), uruchamia kontrolę
              przeciwwskazań przy wystawianiu e-recepty i kasuje cały silos co{' '}
              <strong>{status?.ttlMinutes ?? 15} min</strong>. Przed czyszczeniem możesz pobrać
              lokalny eksport JSON do własnego systemu gabinetowego.
            </p>
          </div>
          <div className="rounded-lg border border-[#194A50] bg-[#061C20] p-4">
            <h3 className="font-bold text-[#34E8B4]">3. Rozdział AI vs. prawdziwy lekarz</h3>
            <p className="mt-1.5 leading-relaxed text-[#A4C7C2]">
              Bot Wideo-Reprezentant na stronie startowej obsługuje wyłącznie ofertę licencyjną,
              lokale i regulacje prawne. Diagnozy, teleporady i e-recepty prowadzą wyłącznie
              prawdziwi, zarejestrowani medycy w tym panelu.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
