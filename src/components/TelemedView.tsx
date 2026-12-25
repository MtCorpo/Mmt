import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileKey2,
  Lock,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
  Send,
  UserRound,
  Video,
  VideoOff,
} from 'lucide-react';
import { ASSET_DOCTOR_VIDEO, CLINICIANS_DIRECTORY } from '../data/extendedData';
import { ROLE_LABELS, TELECONSULT_TOPICS } from '../data/mmtData';
import type {
  ClinicianProfile,
  CountryCannabisProfile,
  TeleconsultEntry,
  UserRole,
} from '../types/mmt';

interface TelemedViewProps {
  title: string;
  activeCountry: CountryCannabisProfile;
  role: UserRole;
  seniorDiscountPercent: number;
  entries: TeleconsultEntry[];
  onAddEntry: (entry: TeleconsultEntry) => void;
  onUpdateStatus: (id: string, nextStatus: TeleconsultEntry['status']) => void;
  onNotify: (message: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'CLINICIAN' | 'USER' | 'SYSTEM';
  author: string;
  text: string;
  time: string;
}

const SERVICE_TYPE_LABELS: Record<TeleconsultEntry['serviceType'], string> = {
  VIDEO: 'Video Live Czat',
  HOME_VISIT: 'Wizyta domowa',
  SENIOR_TRANSPORT: 'Transport seniora',
  AGENCY_CARE: 'Agencja opieki',
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TelemedView: React.FC<TelemedViewProps> = ({
  title,
  activeCountry,
  role,
  seniorDiscountPercent,
  entries,
  onAddEntry,
  onUpdateStatus,
  onNotify,
}) => {
  // Live Video Call state
  const [selectedClinician, setSelectedClinician] = useState<ClinicianProfile>(
    CLINICIANS_DIRECTORY[0]
  );
  const [callActive, setCallActive] = useState<boolean>(false);
  const [micOn, setMicOn] = useState<boolean>(true);
  const [camOn, setCamOn] = useState<boolean>(false);
  const [erxSharedInCall, setErxSharedInCall] = useState<boolean>(false);
  const [callSeconds, setCallSeconds] = useState<number>(0);
  const [doctorImgFailed, setDoctorImgFailed] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'SYSTEM',
      author: 'System MMT',
      text: 'Kanał konsultacji szyfrowany (RODO · tajemnica lekarska). Wybierz lekarza lub opiekuna i kliknij „Połącz Live Video”.',
      time: '08:15',
    },
    {
      id: 'm2',
      sender: 'CLINICIAN',
      author: CLINICIANS_DIRECTORY[0].name,
      text: 'Dzień dobry. Jestem dostępna do konsultacji kwalifikacyjnej, przeglądu interakcji lekowych oraz wystawienia e-recepty.',
      time: '08:16',
    },
  ]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Registration Form state
  const [topic, setTopic] = useState<string>(TELECONSULT_TOPICS[0].value);
  const [note, setNote] = useState<string>('');
  const [identityVerified, setIdentityVerified] = useState<boolean>(true);
  const [rodoConfirmed, setRodoConfirmed] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<'ALL' | TeleconsultEntry['serviceType']>('ALL');

  // Call timer
  useEffect(() => {
    if (!callActive) return;
    const t = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [callActive]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setCamOn(false);
  };

  const handleToggleCamera = async () => {
    if (camOn) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamOn(true);
      onNotify('Podgląd kamery lokalnej niedostępny w tej przeglądarce — aktywny tryb bezpieczny.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamOn(true);
    } catch {
      setCamOn(false);
      onNotify('Brak zgody na kamerę — konsultacja kontynuowana w trybie audio + czat.');
    }
  };

  const handleStartCall = (clinician: ClinicianProfile) => {
    setSelectedClinician(clinician);
    setCallActive(true);
    setCallSeconds(0);
    const nowTime = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setChatMessages((prev) => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        sender: 'SYSTEM',
        author: 'System MMT',
        text: `Połączono szyfrowaną sesję Live Video z: ${clinician.name} (${clinician.licenseId}) · ${activeCountry.countryName}.`,
        time: nowTime,
      },
    ]);
    const id = `VID-${String(Math.floor(200 + Math.random() * 799))}`;
    const finalFee =
      seniorDiscountPercent > 0
        ? Math.round(clinician.baseFeePln * (1 - seniorDiscountPercent / 100))
        : clinician.baseFeePln;
    onAddEntry({
      id,
      topic: `Live Video Czat — ${clinician.name}`,
      serviceType: 'VIDEO',
      countryName: activeCountry.countryName,
      jurisdictionCode: activeCountry.code,
      roleLabel: `${ROLE_LABELS[role].shortLabel} ↔ ${clinician.roleTitle.split('·')[0].trim()}`,
      timestamp: new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      note: `Licencja: ${clinician.licenseId}. Opłata: ${finalFee} PLN${seniorDiscountPercent > 0 ? ` (rabat −${seniorDiscountPercent}%)` : ''}.`,
      pricePln: finalFee,
      discountPercent: seniorDiscountPercent,
      status: 'Aktywna',
    });
    onNotify(`Rozpoczęto Live Video Czat z ${clinician.name} (${id}).`);
  };

  const handleEndCall = () => {
    stopCamera();
    setCallActive(false);
    setErxSharedInCall(false);
    const nowTime = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setChatMessages((prev) => [
      ...prev,
      {
        id: `end-${Date.now()}`,
        sender: 'SYSTEM',
        author: 'System MMT',
        text: `Zakończono połączenie (${formatDuration(callSeconds)}). Notatka z sesji zapisana w dzienniku szyfrowanym.`,
        time: nowTime,
      },
    ]);
    onNotify('Zakończono sesję Live Video.');
  };

  const handleShareErxInChat = () => {
    setErxSharedInCall(true);
    const nowTime = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setChatMessages((prev) => [
      ...prev,
      {
        id: `erx-${Date.now()}`,
        sender: 'USER',
        author: ROLE_LABELS[role].shortLabel,
        text: 'Udostępniono do wglądu kartę pacjenta (MMT-PAT-4821) oraz listę przyjmowanych leków.',
        time: nowTime,
      },
      {
        id: `erx-r-${Date.now() + 1}`,
        sender: 'CLINICIAN',
        author: selectedClinician.name,
        text: 'Dziękuję, widzę kartę pacjenta i wynik przesiewowy interakcji. Sprawdzam dawkowanie i przeciwwskazania.',
        time: nowTime,
      },
    ]);
    onNotify('Udostępniono kartę pacjenta w bieżącej konsultacji Live Video.');
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const nowTime = new Date().toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setChatMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: 'USER',
        author: ROLE_LABELS[role].shortLabel,
        text: trimmed,
        time: nowTime,
      },
    ]);
    setChatInput('');

    window.setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          sender: 'CLINICIAN',
          author: selectedClinician.name,
          text: `Przyjęto informację w dokumentacji sesji (${activeCountry.code}). W razie potrzeby możemy przejść do wystawienia e-recepty lub zlecenia wizyty domowej.`,
          time: new Date().toLocaleTimeString('pl-PL', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    }, 550);
  };

  const filteredEntries = useMemo(() => {
    if (filterType === 'ALL') return entries;
    return entries.filter((e) => e.serviceType === filterType);
  }, [entries, filterType]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const topicMeta = TELECONSULT_TOPICS.find((t) => t.value === topic) ?? TELECONSULT_TOPICS[0];
    const prefixMap: Record<TeleconsultEntry['serviceType'], string> = {
      VIDEO: 'SES',
      HOME_VISIT: 'WIZ',
      SENIOR_TRANSPORT: 'TRN',
      AGENCY_CARE: 'OPK',
    };
    const now = new Date();
    const id = `${prefixMap[topicMeta.serviceType]}-${String(Math.floor(200 + Math.random() * 799))}`;
    onAddEntry({
      id,
      topic: topicMeta.value,
      serviceType: topicMeta.serviceType,
      countryName: activeCountry.countryName,
      jurisdictionCode: activeCountry.code,
      roleLabel: ROLE_LABELS[role].shortLabel,
      timestamp: now.toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      note:
        note.trim() ||
        'Zarejestrowano w dzienniku szyfrowanym (RODO i tajemnica lekarska).',
      status: topicMeta.serviceType === 'VIDEO' ? 'Aktywna' : 'Zaplanowana',
    });
    setNote('');
    onNotify(`Zarejestrowano zgłoszenie ${id} (${activeCountry.countryName}).`);
  };

  const getNextStatus = (status: TeleconsultEntry['status']): TeleconsultEntry['status'] => {
    if (status === 'Zaplanowana') return 'Aktywna';
    if (status === 'Aktywna') return 'Zakończona';
    return 'Aktywna';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B15]">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#43544B]">
          Bezpośrednie konsultacje Live Video z lekarzami, pielęgniarkami i opiekunami medycznymi
          powiązanymi z aplikacją MMT (bez budowy własnych szpitali/przychodni). Pełna tajemnica
          lekarska, RODO, wizyty domowe i transport seniorów.
        </p>
      </div>

      {/* Interactive Live Video Consultation Room */}
      <section className="overflow-hidden rounded-lg border border-[#C4D0CA] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#DCE3DF] bg-[#F2F8F5] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs text-[#43544B]">
              Szyfrowany pokój konsultacji · {activeCountry.countryName} ({activeCountry.code})
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-[#0F1B15]">
              Live Video Czat — {selectedClinician.name}
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {callActive && (
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-emerald-800 tabular-nums">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                LIVE · {formatDuration(callSeconds)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#0F5A38]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>RODO / E2E</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Video Stage */}
          <div className="relative flex flex-col justify-between bg-[#0B1F17] lg:col-span-7">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              {doctorImgFailed ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#0F291E] text-white/80">
                  <UserRound className="h-12 w-12" aria-hidden="true" />
                  <span className="mt-2 text-sm font-medium">{selectedClinician.name}</span>
                </div>
              ) : (
                <img
                  src={ASSET_DOCTOR_VIDEO}
                  alt={`Podgląd specjalisty: ${selectedClinician.name}`}
                  referrerPolicy="no-referrer"
                  onError={() => setDoctorImgFailed(true)}
                  className={`h-full w-full object-cover transition-opacity duration-200 ${
                    callActive ? 'opacity-100' : 'opacity-65'
                  }`}
                />
              )}

              {/* Bottom gradient scrim for legible overlay */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

              {!callActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1F17]/40 p-4 text-center text-white">
                  <button
                    type="button"
                    onClick={() => handleStartCall(selectedClinician)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F5A38] px-5 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#147147]"
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                    <span>Połącz Live Video z {selectedClinician.name.split(' ').slice(-1)[0]}</span>
                  </button>
                  <p className="mt-2 text-xs text-white/85">
                    {selectedClinician.roleTitle} · {selectedClinician.licenseId}
                  </p>
                </div>
              )}

              {/* Local PiP Camera when toggled */}
              {camOn && (
                <div className="absolute right-3 bottom-3 h-24 w-36 overflow-hidden rounded-md border border-white/30 bg-[#0F291E]">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="absolute bottom-3 left-4 text-xs text-white">
                <div className="font-semibold">{selectedClinician.name}</div>
                <div className="font-mono text-[11px] text-white/80 tabular-nums">
                  {selectedClinician.licenseId} · Języki: {selectedClinician.languages.join(', ')}
                </div>
              </div>
            </div>

            {/* Video Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0F291E] px-4 py-3 text-xs text-white">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMicOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                    micOn ? 'bg-white/12 hover:bg-white/20' : 'bg-red-700 hover:bg-red-800'
                  }`}
                >
                  {micOn ? (
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{micOn ? 'Mikrofon wł.' : 'Wyciszony'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                    camOn ? 'bg-[#1C7C50] hover:bg-[#147147]' : 'bg-white/12 hover:bg-white/20'
                  }`}
                >
                  {camOn ? (
                    <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VideoOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{camOn ? 'Kamera wł.' : 'Włącz kamerę'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareErxInChat}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                    erxSharedInCall
                      ? 'bg-[#1C7C50] text-white'
                      : 'bg-white/12 hover:bg-white/20'
                  }`}
                >
                  <FileKey2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{erxSharedInCall ? 'Karta udostępniona' : 'Udostępnij kartę / e-Rx'}</span>
                </button>
              </div>

              {callActive ? (
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#B91C1C] px-3.5 py-1.5 font-semibold text-white hover:bg-[#991B1B]"
                >
                  <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Zakończ</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartCall(selectedClinician)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1C7C50] px-3.5 py-1.5 font-semibold text-white hover:bg-[#147147]"
                >
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Połącz</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Text Chat Panel */}
          <div className="flex h-[360px] flex-col border-t border-[#DCE3DF] bg-white lg:col-span-5 lg:h-auto lg:border-t-0 lg:border-l">
            <div className="border-b border-[#E7ECE9] px-4 py-2.5 text-xs font-semibold text-[#0F1B15]">
              Czat tekstowy w trakcie sesji
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.sender === 'SYSTEM'
                      ? 'rounded border border-[#E7ECE9] bg-[#F5F7F6] px-3 py-2 text-[11px] text-[#43544B]'
                      : msg.sender === 'USER'
                        ? 'ml-6 rounded-lg bg-[#0F5A38] px-3 py-2 text-white'
                        : 'mr-6 rounded-lg border border-[#DCE3DF] bg-[#FAFBFB] px-3 py-2 text-[#0F1B15]'
                  }
                >
                  <div
                    className={`flex items-center justify-between gap-2 text-[10px] ${
                      msg.sender === 'USER' ? 'text-emerald-100' : 'text-[#64756C]'
                    }`}
                  >
                    <span className="font-semibold">{msg.author}</span>
                    <span className="font-mono tabular-nums">{msg.time}</span>
                  </div>
                  <p className="mt-1 leading-relaxed">{msg.text}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={handleSendChatMessage}
              className="flex items-center gap-2 border-t border-[#E7ECE9] p-3"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Napisz wiadomość do lekarza / opiekuna..."
                className="min-w-0 flex-1 rounded-md border border-[#C4D0CA] px-3 py-2 text-xs text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Wyślij wiadomość"
                className="inline-flex items-center justify-center rounded-md bg-[#0F5A38] p-2 text-white hover:bg-[#0B452B]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>

        {/* Connected Clinicians & Caregivers Strip */}
        <div className="border-t border-[#DCE3DF] bg-[#FAFBFB] px-6 py-4">
          <div className="text-xs font-semibold text-[#0F1B15]">
            Powiązani lekarze, pielęgniarki i opiekunowie medyczni
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {CLINICIANS_DIRECTORY.map((doc) => {
              const isSelected = selectedClinician.id === doc.id;
              const fee =
                seniorDiscountPercent > 0
                  ? Math.round(doc.baseFeePln * (1 - seniorDiscountPercent / 100))
                  : doc.baseFeePln;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedClinician(doc)}
                  className={`flex flex-col rounded-lg border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#0F5A38] bg-[#ECF5F0]'
                      : 'border-[#DCE3DF] bg-white hover:border-[#9EB2A7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[#64756C]">{doc.licenseId}</span>
                    <span
                      className={`font-semibold ${
                        doc.availableNow ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {doc.nextSlot}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#0F1B15]">{doc.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#43544B]">{doc.roleTitle}</div>
                  <div className="mt-auto flex items-baseline justify-between pt-2.5 text-[11px]">
                    <span className="font-mono text-[#64756C]">{doc.languages.join(' · ')}</span>
                    <span className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                      {fee} PLN
                      {seniorDiscountPercent > 0 && (
                        <span className="ml-1 text-[10px] text-emerald-800">
                          (−{seniorDiscountPercent}%)
                        </span>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Jurisdiction Rule Strip */}
      <div className="rounded-lg border border-[#DCE3DF] bg-[#F0F4F1] px-5 py-3.5 text-xs leading-relaxed text-[#25352D]">
        <strong className="text-[#0F1B15]">
          Standard telemedyczny ({activeCountry.countryName} · {activeCountry.code}):{' '}
        </strong>
        {activeCountry.telemedicineRules}
      </div>

      {/* Registration Form + Encrypted Session Log */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-[#DCE3DF] bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-[#0F1B15]">Nowe zgłoszenie lub wizyta</h2>
          <p className="mt-1 text-xs text-[#64756C]">
            Aktywna rola: {ROLE_LABELS[role].label} · {activeCountry.countryName}
          </p>

          <form onSubmit={handleSubmitForm} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="teleconsult-topic"
                className="block text-xs font-medium text-[#25352D]"
              >
                Rodzaj świadczenia
              </label>
              <select
                id="teleconsult-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-sm text-[#0F1B15] focus:border-[#0F5A38] focus:outline-none"
              >
                {TELECONSULT_TOPICS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="teleconsult-note"
                className="block text-xs font-medium text-[#25352D]"
              >
                Notatka operacyjna (opcjonalnie)
              </label>
              <textarea
                id="teleconsult-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Np. wymagany schowek kodowany, preferowana godzina połączenia..."
                className="mt-1.5 w-full rounded-lg border border-[#C4D0CA] bg-white px-3 py-2 text-sm text-[#0F1B15] placeholder:text-[#64756C] focus:border-[#0F5A38] focus:outline-none"
              />
            </div>

            <div className="space-y-2 border-t border-[#E7ECE9] pt-3 text-xs text-[#25352D]">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={identityVerified}
                  onChange={(e) => setIdentityVerified(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
                />
                <span>Potwierdzono weryfikację tożsamości pacjenta / uprawnień specjalisty</span>
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={rodoConfirmed}
                  onChange={(e) => setRodoConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0F5A38]"
                />
                <span>Zgoda RODO i zachowanie tajemnicy lekarskiej</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={!identityVerified || !rodoConfirmed}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F5A38] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0B452B] disabled:cursor-not-allowed disabled:bg-[#9EB2A7]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Zarejestruj zgłoszenie / sesję</span>
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded-lg border border-[#DCE3DF] bg-white lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#DCE3DF] px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[#0F1B15]">Dziennik sesji i zgłoszeń</h2>
              <span className="font-mono text-xs text-[#64756C] tabular-nums">
                {filteredEntries.length} pozycji
              </span>
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#E9EFEC] p-1">
              {(
                [
                  ['ALL', 'Wszystkie'],
                  ['VIDEO', 'Video Live'],
                  ['HOME_VISIT', 'Wizyty domowe'],
                  ['SENIOR_TRANSPORT', 'Transport'],
                  ['AGENCY_CARE', 'Agencje'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterType(key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filterType === key
                      ? 'bg-white text-[#0F1B15] shadow-xs'
                      : 'text-[#43544B] hover:text-[#0F1B15]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-[#64756C]">
              Brak zarejestrowanych zgłoszeń w wybranej kategorii.
            </div>
          ) : (
            <ul className="divide-y divide-[#E7ECE9]">
              {filteredEntries.map((entry) => (
                <li key={entry.id} className="px-6 py-4 transition-colors hover:bg-[#FAFBFB]">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64756C]">
                        <span className="font-mono font-semibold text-[#0F1B15] tabular-nums">
                          {entry.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{SERVICE_TYPE_LABELS[entry.serviceType]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{entry.timestamp}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {entry.countryName} ({entry.jurisdictionCode})
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#0F1B15]">{entry.topic}</div>
                      {entry.note && (
                        <p className="text-xs leading-relaxed text-[#43544B]">{entry.note}</p>
                      )}
                      <div className="text-xs text-[#64756C]">Podmiot / rola: {entry.roleLabel}</div>
                    </div>

                    <div className="flex items-center gap-3 self-start shrink-0 sm:flex-col sm:items-end">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          entry.status === 'Aktywna'
                            ? 'text-emerald-800'
                            : entry.status === 'Zaplanowana'
                              ? 'text-amber-800'
                              : 'text-[#64756C]'
                        }`}
                      >
                        {entry.status === 'Aktywna' && (
                          <Video className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {entry.status === 'Zaplanowana' && (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {entry.status === 'Zakończona' && (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{entry.status}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => onUpdateStatus(entry.id, getNextStatus(entry.status))}
                        className="rounded-md border border-[#DCE3DF] bg-white px-2.5 py-1 text-xs font-medium text-[#25352D] transition-colors hover:border-[#0F5A38] hover:text-[#0F5A38] whitespace-nowrap"
                      >
                        {entry.status === 'Zaplanowana'
                          ? 'Rozpocznij'
                          : entry.status === 'Aktywna'
                            ? 'Zakończ'
                            : 'Wznów'}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
