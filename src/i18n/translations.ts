import type { AppTab, LanguageCode } from '../types/mmt';

export const SUPPORTED_LANGUAGES: Array<{ code: LanguageCode; label: string; native: string }> = [
  { code: 'PL', label: 'Polski', native: 'PL · Polski' },
  { code: 'EN', label: 'English', native: 'EN · English' },
  { code: 'DE', label: 'Deutsch', native: 'DE · Deutsch' },
  { code: 'ES', label: 'Español', native: 'ES · Español' },
  { code: 'CS', label: 'Čeština', native: 'CS · Čeština' },
  { code: 'NL', label: 'Nederlands', native: 'NL · Nederlands' },
  { code: 'NO', label: 'Norsk', native: 'NO · Norsk' },
  { code: 'FR', label: 'Français', native: 'FR · Français' },
  { code: 'AR', label: 'العربية', native: 'AR · العربية' },
  { code: 'UKR', label: 'Українська', native: 'UKR · Українська' },
];

export interface UiCopy {
  sidebarGroups: {
    clinical: string;
    market: string;
    governance: string;
  };
  nav: Record<AppTab, { label: string; breadcrumb: string }>;
  toolbar: {
    activeCountry: string;
    role: string;
    age: string;
    seniorStatus: string;
    verifiedErx: string;
    language: string;
    exportCsv: string;
    seniorDiscountActive: string;
  };
  seniorOptions: {
    NONE: string;
    EMERYT: string;
    RENCISTA: string;
    KARTA_SENIORA: string;
  };
  footer: {
    left: string;
    right: string;
    sidebarNote: string;
    contactNote: string;
  };
  viewHeaders: {
    analyticsTitle: string;
    registryTitle: string;
    erxTitle: string;
    telemedTitle: string;
    marketplaceTitle: string;
    aiTitle: string;
    staffTitle: string;
    licensingTitle: string;
    leasingTitle: string;
    sanctionsTitle: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, UiCopy> = {
  PL: {
    sidebarGroups: {
      clinical: 'Klinika i Pacjent',
      market: 'Rynek, Mapa i Licencje',
      governance: 'Flota i Compliance',
    },
    nav: {
      HOME_DASHBOARD: {
        label: 'Strona główna',
        breadcrumb: 'Panel główny · Mapa, Teleporady i Marketplace',
      },
      ANALYTICS_DASHBOARD: {
        label: 'Analityka i KPI',
        breadcrumb: 'Analityka teleporad dziennych, zamówień Marketplace i floty wg jurysdykcji',
      },
      GLOBAL_TRAVEL_AI: {
        label: 'Podróże AI',
        breadcrumb: 'Globalny przewodnik AI przewozu leków, Schengen Art. 75 i kraje arabskie',
      },
      ART75_PASSPORT: {
        label: 'Art. 75 · e-Paszport',
        breadcrumb: 'Checklista WIF/GIF PL, tłumacz e-recept AI i karta QR (192 kraje · 0 B RODO)',
      },
      OVERVIEW_TELEMED: {
        label: 'Teleporady',
        breadcrumb: 'Konsultacje Live Video, wizyty domowe i seniorzy',
      },
      COURIERS_MAP: {
        label: 'Kurierzy',
        breadcrumb: 'Kurierzy EV na żywo, Google Maps i przekazanie e-recepty',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marketplace',
        breadcrumb: 'Marketplace, apteki, dostępność i blokady wysyłkowe',
      },
      AGENCIES_ADVISORS: {
        label: 'Agencje i Doradcy',
        breadcrumb: 'Agencje opieki, leasing flotowy, sprzęt domowy i doradcy AI',
      },
      LICENSING_GLOBAL: {
        label: 'Licencje',
        breadcrumb: 'Darmowe licencje cyfrowe MMT (0 EUR) i formaty placówek',
      },
      LAWS_RESOLUTIONS: {
        label: 'Przepisy i uchwały',
        breadcrumb: 'Rejestr ustaw, uchwał, rozporządzeń i aktów federalnych',
      },
      CANNABIS_GLOBAL: {
        label: 'Regulacje prawne',
        breadcrumb: 'Regulacje prawne 28 krajów świata i automat USA / Kanada',
      },
      E_PRESCRIPTION: {
        label: 'Karta i e-Recepty',
        breadcrumb: 'Weryfikacja e-recept, karta pacjenta i tokeny kurierskie',
      },
      AI_CLINICAL: {
        label: 'Interakcje leków',
        breadcrumb: 'AI kliniczne i screening interakcji lekowych',
      },
      STAFF_AND_SENIORS: {
        label: 'Seniorzy i kadra',
        breadcrumb: 'Usługi pielęgniarskie, weryfikacja licencji i rabaty',
      },
      LEASING_COMPLIANCE: {
        label: 'Leasing EV',
        breadcrumb: 'Uproszczony leasing białych pojazdów EV i medycznych',
      },
      SANCTIONS: {
        label: 'Sankcje',
        breadcrumb: 'System sankcji i blokad (5 kroków)',
      },
      PARTNER_PORTAL: {
        label: 'Panel Partnera',
        breadcrumb: 'Zaopatrzenie, leasing partnerzy i kontakt z Adminem / Klientami',
      },
      CLIENT_PORTAL: {
        label: 'Panel Klienta',
        breadcrumb: 'Zamówienia, cennik wizyt świat i kontakt z siecią',
      },
      DOCTOR_PORTAL: {
        label: 'Panel Medyków',
        breadcrumb: 'Izolowany silos lekarski PWZ · karty pacjentów, e-recepty & interakcje',
      },
      ESCROW_BILLING: {
        label: 'Rozliczenia & Escrow',
        breadcrumb: 'Subkonta BLIK/karta · kurierzy, teleporady split & wyłączność aptek',
      },
      ROLE_HUB: {
        label: 'Panele ról & grafik',
        breadcrumb: 'Pacjent, Medyk, Pielęgniarz, Kurier · status aktywny / nieaktywny',
      },
      ADMIN_PANEL: {
        label: 'Panel Admina',
        breadcrumb: 'MTC Grupa · Lokale Licencyjne AI Vision, Katalog i Licencje',
      },
    },
    toolbar: {
      activeCountry: 'Aktywny kraj',
      role: 'Rola (RBAC)',
      age: 'Wiek',
      seniorStatus: 'Status',
      verifiedErx: 'Zweryfikowana e-recepta',
      language: 'Język',
      exportCsv: 'Pobierz rejestr CSV',
      seniorDiscountActive: 'Rabat senioralny',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Emeryt',
      RENCISTA: 'Rencista',
      KARTA_SENIORA: 'Karta Seniora',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'System wielojęzyczny · Dane regulacyjne mają charakter informacyjny · RODO',
      sidebarNote: 'Separacja projektowa MMT. System niezależny — bez własnych placówek i aptek.',
      contactNote:
        'Kontakt w Twoim języku przez profil projektu z translatorem wiadomości i rozmów — główne miejsce rozmów: MTC Work & Crew. Sprawy wymagające decyzji człowieka eskalujemy do obsługi MTC; obsługa nie udziela porad medycznych.',
    },
    viewHeaders: {
      analyticsTitle: 'Centrum Analityki Operacyjnej · Teleporady, Zamówienia i Flota',
      registryTitle: 'Globalny rejestr konopi medycznych i rekreacyjnych',
      erxTitle: 'Weryfikacja e-recept, globalna karta pacjenta i udostępnianie kurierowi',
      telemedTitle: 'Konsultacje telemedyczne Live Video, wizyty domowe i opieka',
      marketplaceTitle: 'Marketplace konopny, dostępność w aptekach i kurierzy na żywo',
      aiTitle: 'AI kliniczne — weryfikacja przeciwwskazań i interakcji lekowych',
      staffTitle: 'Usługi pielęgniarsko-medyczne, weryfikacja zatrudnienia i rabaty senioralne',
      licensingTitle: 'Globalny rynek konopi — sprzedaż licencyjna projektów i sieć kurierów',
      leasingTitle: 'Uproszczony leasing pojazdów EV i uprzywilejowanych — bez odpowiedzialności MMT',
      sanctionsTitle: 'System sankcji, automatycznej blokady i odpowiedzialności',
    },
  },
  EN: {
    sidebarGroups: {
      clinical: 'Clinical & Patient',
      market: 'Market, Map & Licensing',
      governance: 'Fleet & Compliance',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Dashboard', breadcrumb: 'Command Center · Map, Telehealth & Marketplace' },
      ANALYTICS_DASHBOARD: {
        label: 'Analytics & KPI',
        breadcrumb: 'Daily teleconsultations, active marketplace orders & vehicle fleet by jurisdiction',
      },
      GLOBAL_TRAVEL_AI: { label: 'Travel AI Guide', breadcrumb: 'Global AI cross-border medication & cannabis travel guide' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Passport', breadcrumb: 'WIF/GIF checklist, AI e-Rx translator & QR ID pass (192 countries · Zero-Storage GDPR)' },
      AGENCIES_ADVISORS: { label: 'Agencies & Advisors', breadcrumb: 'Care staffing agencies, EV fleet leasing, kit check & AI desk' },
      COURIERS_MAP: { label: 'Couriers', breadcrumb: 'Live EV Couriers, Google Maps & e-Rx Dispatch' },
      LAWS_RESOLUTIONS: { label: 'Laws & Resolutions', breadcrumb: 'Statutes, Acts, Resolutions & Federal Rules' },
      CANNABIS_GLOBAL: {
        label: 'Cannabis Law Registry',
        breadcrumb: 'Medical & recreational cannabis registry',
      },
      E_PRESCRIPTION: {
        label: 'E-Rx & Patient Card',
        breadcrumb: 'E-prescription verification, global patient card & courier handoff',
      },
      OVERVIEW_TELEMED: {
        label: 'Live Video Telemed',
        breadcrumb: 'Live Video consultations, home visits & senior care',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marketplace & Live Map',
        breadcrumb: 'Marketplace, pharmacy stock & real-time couriers',
      },
      AI_CLINICAL: {
        label: 'Clinical AI & Drugs',
        breadcrumb: 'Clinical AI & drug interaction check',
      },
      STAFF_AND_SENIORS: {
        label: 'Staff & Senior Perks',
        breadcrumb: 'Nursing care, credential verification & age-based discounts',
      },
      LICENSING_GLOBAL: {
        label: 'Pharmacy & Kiosk Licenses',
        breadcrumb: 'Global licensing for cannabis pharmacies, clubs, coffeeshops & kiosks',
      },
      LEASING_COMPLIANCE: {
        label: 'EV & Priority Leasing',
        breadcrumb: 'Simplified direct EV & priority medical vehicle leasing',
      },
      SANCTIONS: {
        label: 'Sanctions Engine',
        breadcrumb: 'Automated 5-step sanctions & enforcement',
      },
      PARTNER_PORTAL: {
        label: 'Partner Portal',
        breadcrumb: 'Supply chain, leasing partners & messaging',
      },
      CLIENT_PORTAL: {
        label: 'Client Portal',
        breadcrumb: 'Orders, global visit rates & contact desk',
      },
      DOCTOR_PORTAL: {
        label: 'Doctors Panel',
        breadcrumb: 'Isolated medical silo · patient charts, e-Rx & interaction check',
      },
      ESCROW_BILLING: {
        label: 'Escrow & Billing',
        breadcrumb: 'Sub-accounts · courier payouts, telemed split & exclusive pharmacies',
      },
      ROLE_HUB: {
        label: 'Role Hubs & Roster',
        breadcrumb: 'Patient, Doctor, Nurse, Courier · live active / inactive toggle',
      },
      ADMIN_PANEL: {
        label: 'Admin Panel',
        breadcrumb: 'MTC Grupa · Licensed Venues AI Vision, Catalog & Licenses',
      },
    },
    toolbar: {
      activeCountry: 'Jurisdiction',
      role: 'Role (RBAC)',
      age: 'Age',
      seniorStatus: 'Tier',
      verifiedErx: 'Verified e-Rx',
      language: 'Lang',
      exportCsv: 'Export CSV',
      seniorDiscountActive: 'Senior discount',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Retiree',
      RENCISTA: 'Disability pension',
      KARTA_SENIORA: 'Senior Card',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Multilingual platform · Informational regulatory data · GDPR compliant',
      sidebarNote: 'Project separation MMT. Independent system — no company-owned clinics or pharmacies.',
      contactNote:
        'Contact in your language via the project profile with a message and conversation translator — main place for conversations: MTC Work & Crew. Matters requiring a human decision are escalated to MTC support; support does not provide medical advice.',
    },
    viewHeaders: {
      analyticsTitle: 'Operational Analytics · Teleconsultations, Marketplace Orders & Fleet',
      registryTitle: 'Global Medical & Recreational Cannabis Registry',
      erxTitle: 'E-Prescription Verification, Global Patient Card & Courier Sharing',
      telemedTitle: 'Live Video Telemedicine, Home Visits & Senior Care',
      marketplaceTitle: 'Cannabis Marketplace, Pharmacy Stock & Live Courier Map',
      aiTitle: 'Clinical AI — Contraindications & Drug Interactions',
      staffTitle: 'Nursing Services, Staff Credentialing & Age-Based Senior Discounts',
      licensingTitle: 'Global Cannabis Market — Turnkey Format Licensing & Courier Scope',
      leasingTitle: 'Simplified Direct Leasing for White Medical EV & Priority Vehicles',
      sanctionsTitle: 'Sanctions, Automatic Blocking & Liability System',
    },
  },
  DE: {
    sidebarGroups: {
      clinical: 'Klinik & Patient',
      market: 'Markt, Karte & Lizenzen',
      governance: 'Flotte & Compliance',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Startseite', breadcrumb: 'Dashboard · Karte, Telemedizin & Marktplatz' },
      ANALYTICS_DASHBOARD: {
        label: 'Analytik & KPI',
        breadcrumb: 'Tägliche Telekonsultationen, aktive Marktplatzbestellungen & Flotte je Land',
      },
      GLOBAL_TRAVEL_AI: { label: 'Reise-KI-Guide', breadcrumb: 'Globaler KI-Reiseführer für Cannabis, Schengen Art. 75 & Zoll' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Pass', breadcrumb: 'WIF/GIF-Checkliste, KI-E-Rezept-Übersetzer & QR-Ausweis (192 Länder · DSGVO 0 B)' },
      AGENCIES_ADVISORS: { label: 'Agenturen & Berater', breadcrumb: 'Pflegeagenturen, EV-Flottenleasing, Ausrüstung & KI-Berater' },
      COURIERS_MAP: { label: 'Kuriere', breadcrumb: 'Live EV-Kuriere, Google Maps & e-Rezept' },
      LAWS_RESOLUTIONS: { label: 'Gesetze & Beschlüsse', breadcrumb: 'Gesetze, Verordnungen & Bundesrecht' },
      CANNABIS_GLOBAL: {
        label: 'Cannabis-Rechtsregister',
        breadcrumb: 'Medizinisches & Freizeit-Cannabisregister',
      },
      E_PRESCRIPTION: {
        label: 'E-Rezept & Patientenkarte',
        breadcrumb: 'E-Rezept-Prüfung, globale Patientenkarte & Kurierfreigabe',
      },
      OVERVIEW_TELEMED: {
        label: 'Live-Video-Telemedizin',
        breadcrumb: 'Live-Video-Sprechstunde, Hausbesuche & Seniorenpflege',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marktplatz & Live-Karte',
        breadcrumb: 'Marktplatz, Apothekenbestand & Echtzeit-Kuriere',
      },
      AI_CLINICAL: {
        label: 'Klinische KI & Checks',
        breadcrumb: 'Klinische KI & Wechselwirkungen',
      },
      STAFF_AND_SENIORS: {
        label: 'Personal & Seniorenrabatt',
        breadcrumb: 'Pflegedienste, Lizenzprüfung & altersgerechte Rabatte',
      },
      LICENSING_GLOBAL: {
        label: 'Apotheken- & Kiosklizenzen',
        breadcrumb: 'Globale Lizenzierung: Apotheken, Clubs, Coffeeshops & Smartshops',
      },
      LEASING_COMPLIANCE: {
        label: 'EV- & Einsatz-Leasing',
        breadcrumb: 'Vereinfachtes Direktleasing für weiße Medizin-EVs',
      },
      SANCTIONS: {
        label: 'Sanktionssystem',
        breadcrumb: '5-Stufen-Sanktions- und Sperrsystem',
      },
      PARTNER_PORTAL: {
        label: 'Partnerportal',
        breadcrumb: 'Lieferkette, Leasingpartner & Nachrichten',
      },
      CLIENT_PORTAL: {
        label: 'Kundenportal',
        breadcrumb: 'Bestellungen, globale Gebühren & Kontakt',
      },
      DOCTOR_PORTAL: {
        label: 'Ärzteportal',
        breadcrumb: 'Isolierter Arztsilo · Patientenakten, e-Rezepte & Wechselwirkungen',
      },
      ESCROW_BILLING: {
        label: 'Escrow & Abrechnung',
        breadcrumb: 'Unterkonten · Kurier- & Apotheken-Split, Telemedizin & Exklusivität',
      },
      ROLE_HUB: {
        label: 'Rollen & Dienstplan',
        breadcrumb: 'Patient, Arzt, Pflege, Kurier · aktiv / inaktiv Umschalter',
      },
      ADMIN_PANEL: {
        label: 'Admin-Panel',
        breadcrumb: 'MTC Grupa · Lizenzlokale KI-Vision, Katalog & Lizenzen',
      },
    },
    toolbar: {
      activeCountry: 'Land',
      role: 'Rolle (RBAC)',
      age: 'Alter',
      seniorStatus: 'Status',
      verifiedErx: 'Geprüftes E-Rezept',
      language: 'Sprache',
      exportCsv: 'CSV exportieren',
      seniorDiscountActive: 'Seniorenrabatt',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Rentner',
      RENCISTA: 'Erwerbsminderung',
      KARTA_SENIORA: 'Seniorenkarte',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Mehrsprachige Plattform · Rechtshinweise unverbindlich · DSGVO',
      sidebarNote: 'Projekttrennung MMT. Unabhängiges System — keine eigenen Kliniken oder Apotheken.',
      contactNote:
        'Kontakt in Ihrer Sprache über das Projektprofil mit Nachrichten- und Gesprächsübersetzer — Hauptort der Gespräche: MTC Work & Crew. Angelegenheiten, die eine menschliche Entscheidung erfordern, werden an den MTC-Support eskaliert; der Support erteilt keine medizinische Beratung.',
    },
    viewHeaders: {
      analyticsTitle: 'Betriebsanalytik · Telekonsultationen, Marktplatz & Fahrzeugflotte',
      registryTitle: 'Globales Register für medizinisches & Freizeit-Cannabis',
      erxTitle: 'E-Rezept-Prüfung, globale Patientenkarte & Kurierfreigabe',
      telemedTitle: 'Live-Video-Telemedizin, Hausbesuche & Seniorenbetreuung',
      marketplaceTitle: 'Cannabis-Marktplatz, Apothekenbestand & Echtzeit-Kurierkarte',
      aiTitle: 'Klinische KI — Kontraindikationen & Wechselwirkungen',
      staffTitle: 'Pflegedienste, Personalprüfung & altersgerechte Seniorenrabatte',
      licensingTitle: 'Globaler Cannabismarkt — Lizenzprojekte & Kuriernetzwerk',
      leasingTitle: 'Vereinfachtes Leasing für weiße Elektro- & Sonderfahrzeuge',
      sanctionsTitle: 'Sanktions-, Sperr- und Haftungssystem',
    },
  },
  ES: {
    sidebarGroups: {
      clinical: 'Clínica y Paciente',
      market: 'Mercado, Mapa y Licencias',
      governance: 'Flota y Cumplimiento',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Inicio', breadcrumb: 'Panel · Mapa, Telemedicina y Marketplace' },
      ANALYTICS_DASHBOARD: {
        label: 'Analítica y KPI',
        breadcrumb: 'Teleconsultas diarias, pedidos activos y flota vehicular por jurisdicción',
      },
      GLOBAL_TRAVEL_AI: { label: 'Guía Viajes IA', breadcrumb: 'Guía IA transfronteriza de medicamentos, Schengen y aduanas' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Pasaporte', breadcrumb: 'Checklist WIF/GIF, traductor IA de receta-e y pase QR (192 países · RGPD 0 B)' },
      AGENCIES_ADVISORS: { label: 'Agencias y Asesores', breadcrumb: 'Agencias de cuidado senior, flota EV, equipo y asesores IA' },
      COURIERS_MAP: { label: 'Mensajeros', breadcrumb: 'Mensajeros EV en vivo y Google Maps' },
      LAWS_RESOLUTIONS: { label: 'Leyes y resoluciones', breadcrumb: 'Leyes, decretos y normas federales' },
      CANNABIS_GLOBAL: {
        label: 'Registro legal cannabis',
        breadcrumb: 'Registro de cannabis medicinal y recreativo',
      },
      E_PRESCRIPTION: {
        label: 'Receta-e y Ficha',
        breadcrumb: 'Verificación de receta electrónica y envío a mensajero',
      },
      OVERVIEW_TELEMED: {
        label: 'Telemedicina Video',
        breadcrumb: 'Video consulta en vivo, visitas a domicilio y mayores',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marketplace y Mapa',
        breadcrumb: 'Marketplace, stock en farmacias y mensajeros en vivo',
      },
      AI_CLINICAL: {
        label: 'IA Clínica y Fármacos',
        breadcrumb: 'IA clínica e interacciones medicamentosas',
      },
      STAFF_AND_SENIORS: {
        label: 'Personal y Mayores',
        breadcrumb: 'Enfermería, verificación laboral y descuentos por edad',
      },
      LICENSING_GLOBAL: {
        label: 'Licencias y Formatos',
        breadcrumb: 'Licencias globales de farmacias, clubes, coffeeshops y kioscos',
      },
      LEASING_COMPLIANCE: {
        label: 'Leasing EV Médico',
        breadcrumb: 'Leasing directo simplificado de vehículos EV médicos',
      },
      SANCTIONS: {
        label: 'Sistema de sanciones',
        breadcrumb: 'Sanciones y bloqueos en 5 pasos',
      },
      PARTNER_PORTAL: {
        label: 'Portal Socio',
        breadcrumb: 'Suministro, leasing y mensajería',
      },
      CLIENT_PORTAL: {
        label: 'Portal Cliente',
        breadcrumb: 'Pedidos, tarifas globales y contacto',
      },
      DOCTOR_PORTAL: {
        label: 'Panel Médico',
        breadcrumb: 'Silo médico aislado · historias clínicas, e-Rx e interacciones',
      },
      ESCROW_BILLING: {
        label: 'Escrow y Pagos',
        breadcrumb: 'Subcuentas · reparto telemedicina, mensajería y farmacias exclusivas',
      },
      ROLE_HUB: {
        label: 'Paneles de Rol',
        breadcrumb: 'Paciente, Médico, Enfermería, Repartidor · estado activo / inactivo',
      },
      ADMIN_PANEL: {
        label: 'Panel Admin',
        breadcrumb: 'MTC Grupa · Locales con licencia IA Vision, Catálogo y Licencias',
      },
    },
    toolbar: {
      activeCountry: 'País activo',
      role: 'Rol (RBAC)',
      age: 'Edad',
      seniorStatus: 'Estado',
      verifiedErx: 'Receta-e verificada',
      language: 'Idioma',
      exportCsv: 'Exportar CSV',
      seniorDiscountActive: 'Descuento mayor',
    },
    seniorOptions: {
      NONE: 'Estándar',
      EMERYT: 'Jubilado',
      RENCISTA: 'Pensionista',
      KARTA_SENIORA: 'Tarjeta Senior',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Plataforma multilingüe · Datos regulatorios informativos · RGPD',
      sidebarNote: 'Separación MMT. Sistema independiente sin clínicas ni farmacias propias.',
      contactNote:
        'Contacto en tu idioma a través del perfil del proyecto con traductor de mensajes y conversaciones — lugar principal de conversación: MTC Work & Crew. Los asuntos que requieren decisión humana se escalan al soporte de MTC; el soporte no ofrece consejo médico.',
    },
    viewHeaders: {
      analyticsTitle: 'Analítica Operativa · Teleconsultas, Pedidos y Flota por Jurisdicción',
      registryTitle: 'Registro global de cannabis medicinal y recreativo',
      erxTitle: 'Verificación de receta-e, ficha global y cesión a mensajero',
      telemedTitle: 'Telemedicina por Video en vivo, visitas y cuidado senior',
      marketplaceTitle: 'Marketplace, stock en farmacias cercanas y mapa en tiempo real',
      aiTitle: 'IA clínica — contraindicaciones e interacciones',
      staffTitle: 'Servicios de enfermería, credenciales y descuentos para mayores',
      licensingTitle: 'Mercado global — licencias de farmacias, clubes y kioscos',
      leasingTitle: 'Leasing simplificado de vehículos EV blancos médicos',
      sanctionsTitle: 'Sistema de sanciones, bloqueo y responsabilidad',
    },
  },
  CS: {
    sidebarGroups: {
      clinical: 'Klinika a Pacient',
      market: 'Trh, Mapa a Licence',
      governance: 'Flotila a Compliance',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Přehled', breadcrumb: 'Hlavní panel · Mapa, Telemedicína a Trh' },
      ANALYTICS_DASHBOARD: {
        label: 'Analytika a KPI',
        breadcrumb: 'Denní telekonzultace, aktivní objednávky a vozový park podle zemí',
      },
      GLOBAL_TRAVEL_AI: { label: 'Cestování AI', breadcrumb: 'Globální AI průvodce převozem léků, Schengen čl. 75 a cla' },
      ART75_PASSPORT: { label: 'Čl. 75 · e-Pas', breadcrumb: 'Checklist WIF/GIF, AI překladač eReceptů a QR průkaz (192 zemí · GDPR 0 B)' },
      AGENCIES_ADVISORS: { label: 'Agentury a poradci', breadcrumb: 'Agentury péče o seniory, EV leasing, výbava a AI poradci' },
      COURIERS_MAP: { label: 'Kurýři', breadcrumb: 'Živí EV kurýři, Google Maps a eRecept' },
      LAWS_RESOLUTIONS: { label: 'Zákony a usnesení', breadcrumb: 'Zákony, vyhlášky a federální předpisy' },
      CANNABIS_GLOBAL: {
        label: 'Registr konopí a zákonů',
        breadcrumb: 'Léčebné a rekreační konopí — registr',
      },
      E_PRESCRIPTION: {
        label: 'eRecept a karta pacienta',
        breadcrumb: 'Ověření eReceptu, karta pacienta a sdílení kurýrovi',
      },
      OVERVIEW_TELEMED: {
        label: 'Telemedicína Live Video',
        breadcrumb: 'Živé video konzultace, domácí návštěvy a senioři',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marketplace a mapa',
        breadcrumb: 'Marketplace, dostupnost v lékárnách a kurýři živě',
      },
      AI_CLINICAL: {
        label: 'Klinická AI a léky',
        breadcrumb: 'Klinická AI a lékové interakce',
      },
      STAFF_AND_SENIORS: {
        label: 'Personál a slevy seniorů',
        breadcrumb: 'Ošetřovatelská péče, ověření licencí a slevy pro seniory',
      },
      LICENSING_GLOBAL: {
        label: 'Licence lékáren a kiosků',
        breadcrumb: 'Globální licence lékáren, klubů, coffeeshopů a smartshopů',
      },
      LEASING_COMPLIANCE: {
        label: 'Leasing EV vozidel',
        breadcrumb: 'Zjednodušený přímý leasing bílých EV vozidel',
      },
      SANCTIONS: {
        label: 'Sankční systém',
        breadcrumb: 'Sankce a blokace (5 kroků)',
      },
      PARTNER_PORTAL: {
        label: 'Portál partnera',
        breadcrumb: 'Zásobování, leasing a zprávy',
      },
      CLIENT_PORTAL: {
        label: 'Portál klienta',
        breadcrumb: 'Objednávky, světový ceník a kontakt',
      },
      DOCTOR_PORTAL: {
        label: 'Panel lékařů',
        breadcrumb: 'Izolovaný lékařský silo · karty pacientů, e-Rx a interakce',
      },
      ESCROW_BILLING: {
        label: 'Escrow a vyúčtování',
        breadcrumb: 'Podúčty · výplaty kurýrů, telemedicína split a exkluzivní lékárny',
      },
      ROLE_HUB: {
        label: 'Panely rolí a rozvrh',
        breadcrumb: 'Pacient, Lékař, Sestra, Kurýr · přepínač aktivní / neaktivní',
      },
      ADMIN_PANEL: {
        label: 'Admin panel',
        breadcrumb: 'MTC Grupa · Licenční prostory AI Vision, Katalog a Licence',
      },
    },
    toolbar: {
      activeCountry: 'Aktivní země',
      role: 'Role (RBAC)',
      age: 'Věk',
      seniorStatus: 'Status',
      verifiedErx: 'Ověřený eRecept',
      language: 'Jazyk',
      exportCsv: 'Stáhnout CSV',
      seniorDiscountActive: 'Seniorská sleva',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Důchodce',
      RENCISTA: 'Invalidní důchod',
      KARTA_SENIORA: 'Karta seniora',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Vícejazyčná platforma · Informativní regulační data · GDPR',
      sidebarNote: 'Projektové oddělení MMT. Nezávislý systém bez vlastních klinik a lékáren.',
      contactNote:
        'Kontakt ve vašem jazyce přes profil projektu s překladačem zpráv a hovorů — hlavní místo rozhovorů: MTC Work & Crew. Záležitosti vyžadující lidské rozhodnutí eskalujeme na podporu MTC; podpora neposkytuje lékařské rady.',
    },
    viewHeaders: {
      analyticsTitle: 'Provozní analytika · Telekonzultace, objednávky a flotila podle jurisdikcí',
      registryTitle: 'Globální registr léčebného a rekreačního konopí',
      erxTitle: 'Ověření eReceptu, globální karta pacienta a předání kurýrovi',
      telemedTitle: 'Live Video telemedicína, domácí návštěvy a péče o seniory',
      marketplaceTitle: 'Marketplace, dostupnost v lékárnách a živá mapa kurýrů',
      aiTitle: 'Klinická AI — kontraindikace a lékové interakce',
      staffTitle: 'Ošetřovatelské služby, ověření personálu a slevy pro seniory',
      licensingTitle: 'Globální trh — licenční prodej lékáren, klubů a kiosků',
      leasingTitle: 'Zjednodušený leasing bílých EV a prioritních zdravotnických vozů',
      sanctionsTitle: 'Systém sankcí, blokací a odpovědnosti',
    },
  },
  NL: {
    sidebarGroups: {
      clinical: 'Kliniek & Patiënt',
      market: 'Markt, Kaart & Licenties',
      governance: 'Vloot & Compliance',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Startpagina', breadcrumb: 'Dashboard · Kaart, Telezorg & Marktplaats' },
      ANALYTICS_DASHBOARD: {
        label: 'Analyse & KPI',
        breadcrumb: 'Dagelijkse teleconsultaties, actieve bestellingen en vloot per jurisdictie',
      },
      GLOBAL_TRAVEL_AI: { label: 'Reisgids AI', breadcrumb: 'Wereldwijde AI-reisgids voor medicijnen, Schengen & douane' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Paspoort', breadcrumb: 'WIF/GIF-checklist, AI e-receptvertaler & QR-pas (192 landen · AVG 0 B)' },
      AGENCIES_ADVISORS: { label: 'Bureaus & Adviseurs', breadcrumb: 'Zorgbureaus, EV-vlootlease, kitcontrole & AI-adviseurs' },
      COURIERS_MAP: { label: 'Koeriers', breadcrumb: 'Live EV-koeriers, Google Maps & e-Recept' },
      LAWS_RESOLUTIONS: { label: 'Wetten & besluiten', breadcrumb: 'Wetten, besluiten en federale regels' },
      CANNABIS_GLOBAL: {
        label: 'Cannabis Wetregister',
        breadcrumb: 'Medicinale & recreatieve cannabiswetgeving',
      },
      E_PRESCRIPTION: {
        label: 'E-Recept & Patiëntkaart',
        breadcrumb: 'E-recept verificatie, patiëntkaart & koerierstoegang',
      },
      OVERVIEW_TELEMED: {
        label: 'Live Video Telegeneesk.',
        breadcrumb: 'Live video consult, huisbezoeken & ouderenzorg',
      },
      MARKETPLACE_LOGISTICS: {
        label: 'Marketplace & Kaart',
        breadcrumb: 'Marketplace, apotheekvoorraad & live koeriers',
      },
      AI_CLINICAL: {
        label: 'Klinische AI & Checks',
        breadcrumb: 'Klinische AI & medicijninteracties',
      },
      STAFF_AND_SENIORS: {
        label: 'Personeel & Senioren',
        breadcrumb: 'Verpleegzorg, diplomacheck & seniorenkorting',
      },
      LICENSING_GLOBAL: {
        label: 'Apotheek- & Kiosklicenties',
        breadcrumb: 'Wereldwijde licenties: apotheken, clubs, coffeeshops & smartshops',
      },
      LEASING_COMPLIANCE: {
        label: 'EV & Medisch Leasing',
        breadcrumb: 'Vereenvoudigde directe EV-lease voor medisch vervoer',
      },
      SANCTIONS: {
        label: 'Sanctiesysteem',
        breadcrumb: 'Sancties en blokkades (5 stappen)',
      },
      PARTNER_PORTAL: {
        label: 'Partnerportaal',
        breadcrumb: 'Leveringen, leasepartners & berichten',
      },
      CLIENT_PORTAL: {
        label: 'Klantportaal',
        breadcrumb: 'Bestellingen, globale tarieven & contact',
      },
      DOCTOR_PORTAL: {
        label: 'Artsenportaal',
        breadcrumb: 'Geïsoleerde medische silo · dossiers, e-Rx & interacties',
      },
      ESCROW_BILLING: {
        label: 'Escrow & Betaling',
        breadcrumb: 'Subrekeningen · koeriers, telezorg split & exclusieve apotheken',
      },
      ROLE_HUB: {
        label: 'Rolpanelen & Rooster',
        breadcrumb: 'Patiënt, Arts, Verpleegkundige, Koerier · actief / inactief',
      },
      ADMIN_PANEL: {
        label: 'Adminpaneel',
        breadcrumb: 'MTC Grupa · Licentieruimtes AI Vision, Catalogus & Licenties',
      },
    },
    toolbar: {
      activeCountry: 'Actief land',
      role: 'Rol (RBAC)',
      age: 'Leeftijd',
      seniorStatus: 'Status',
      verifiedErx: 'Geverifieerd e-recept',
      language: 'Taal',
      exportCsv: 'CSV exporteren',
      seniorDiscountActive: 'Seniorenkorting',
    },
    seniorOptions: {
      NONE: 'Standaard',
      EMERYT: 'Gepensioneerd',
      RENCISTA: 'Uitkering / Zorg',
      KARTA_SENIORA: 'Seniorenkaart',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Meertalig platform · Informatieve regelgeving · AVG / GDPR',
      sidebarNote: 'Projectscheiding MMT. Onafhankelijk systeem zonder eigen klinieken of apotheken.',
      contactNote:
        'Contact in uw taal via het projectprofiel met een vertaler voor berichten en gesprekken — belangrijkste gespreksplek: MTC Work & Crew. Zaken die een menselijke beslissing vereisen, worden geëscaleerd naar MTC-support; support geeft geen medisch advies.',
    },
    viewHeaders: {
      analyticsTitle: 'Operationele Analyse · Teleconsultaties, Bestellingen & Voertuigvloot',
      registryTitle: 'Wereldwijd register voor medicinale en recreatieve cannabis',
      erxTitle: 'E-recept verificatie, globale patiëntkaart & koeriersoverdracht',
      telemedTitle: 'Live Video telegeneeskunde, huisbezoeken & ouderenzorg',
      marketplaceTitle: 'Marketplace, apotheekvoorraad & live koerierskaart',
      aiTitle: 'Klinische AI — contra-indicaties en interacties',
      staffTitle: 'Verpleegkundige zorg, verificatie & seniorenkortingen',
      licensingTitle: 'Wereldwijde cannabismarkt — licentieprojecten & koeriers',
      leasingTitle: 'Vereenvoudigde directe lease van witte medische EV-voertuigen',
      sanctionsTitle: 'Sanctie-, blokkerings- en aansprakelijkheidssysteem',
    },
  },
  NO: {
    sidebarGroups: {
      clinical: 'Klinikk & Pasient',
      market: 'Marked, Kart & Lisenser',
      governance: 'Flåte & Etterlevelse',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Oversikt', breadcrumb: 'Kontrollsenter · Kart, Telemedisin & Marked' },
      ANALYTICS_DASHBOARD: {
        label: 'Analyse & KPI',
        breadcrumb: 'Daglige telekonsultasjoner, aktive ordre og bilflåte per jurisdiksjon',
      },
      GLOBAL_TRAVEL_AI: { label: 'Reise-AI Guide', breadcrumb: 'Global AI-guide for medisinreise, Schengen Art. 75 & Tolletaten' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Pass', breadcrumb: 'WIF/GIF-sjekkliste, AI e-reseptoversetter & QR-bevis (192 land · GDPR 0 B)' },
      AGENCIES_ADVISORS: { label: 'Byråer & Rådgivere', breadcrumb: 'Bemanningsbyråer, EV-leasing, utstyrssjekk & AI-rådgivere' },
      OVERVIEW_TELEMED: { label: 'Telemedisin', breadcrumb: 'Live videokonsultasjon, hjemmebesøk & seniorer' },
      COURIERS_MAP: { label: 'Budbiler EV', breadcrumb: 'Live EV-bud, Google Maps & e-resept' },
      MARKETPLACE_LOGISTICS: { label: 'Markedsplass', breadcrumb: 'Markedsplass, apoteklager & fraktregler' },
      LICENSING_GLOBAL: { label: 'Lisenser', breadcrumb: 'Gratis digitale lisenser MMT (0 EUR)' },
      LAWS_RESOLUTIONS: { label: 'Lover & vedtak', breadcrumb: 'Register over lover, forskrifter & DMP-regler' },
      CANNABIS_GLOBAL: { label: 'Lovregister', breadcrumb: 'Global regulering i 28 land & USA/Canada' },
      E_PRESCRIPTION: { label: 'e-Resept & Kort', breadcrumb: 'Verifisering av e-resept og pasientkort' },
      AI_CLINICAL: { label: 'Interaksjoner', breadcrumb: 'Klinisk AI og legemiddelinteraksjoner' },
      STAFF_AND_SENIORS: { label: 'Helsepersonell', breadcrumb: 'Sykepleie, lisenssjekk & seniorrabatter' },
      LEASING_COMPLIANCE: { label: 'EV-leasing', breadcrumb: 'Forenklet direkte leasing av hvite EV-biler' },
      SANCTIONS: { label: 'Sanksjoner', breadcrumb: 'Automatisk 5-trinns sanksjonssystem' },
      PARTNER_PORTAL: { label: 'Partnerportal', breadcrumb: 'Forsyning, leasingpartnere & meldinger' },
      CLIENT_PORTAL: { label: 'Kundeportal', breadcrumb: 'Bestillinger, globale priser & kontakt' },
      DOCTOR_PORTAL: { label: 'Legeportal', breadcrumb: 'Isolert legesilo · pasientjournaler, e-Rx & interaksjoner' },
      ESCROW_BILLING: { label: 'Escrow & Oppgjør', breadcrumb: 'Underkontoer · bud, telemedisin-splitt & eksklusive apotek' },
      ROLE_HUB: { label: 'Rollepaneler & Vakt', breadcrumb: 'Pasient, Lege, Sykepleier, Bud · aktiv / inaktiv' },
      ADMIN_PANEL: { label: 'Adminpanel', breadcrumb: 'MTC Grupa · Lisenslokaler AI Vision, Katalog & Lisenser' },
    },
    toolbar: {
      activeCountry: 'Aktivt land',
      role: 'Rolle (RBAC)',
      age: 'Alder',
      seniorStatus: 'Status',
      verifiedErx: 'Verifisert e-resept',
      language: 'Språk',
      exportCsv: 'Eksporter CSV',
      seniorDiscountActive: 'Seniorrabatt',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Pensjonist',
      RENCISTA: 'Uføretrygdet',
      KARTA_SENIORA: 'Honnørkort',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Flerspråklig plattform · Informative regelverksdata · GDPR',
      sidebarNote: 'Prosjektseparasjon MMT. Uavhengig programvare uten egne klinikker eller apotek.',
      contactNote:
        'Kontakt på ditt språk via prosjektprofilen med oversetter for meldinger og samtaler — hovedsted for samtaler: MTC Work & Crew. Saker som krever en menneskelig beslutning, eskaleres til MTC-support; support gir ikke medisinske råd.',
    },
    viewHeaders: {
      analyticsTitle: 'Driftsanalyse · Telekonsultasjoner, Markedsplassordre & Flåtefordeling',
      registryTitle: 'Globalt register for medisinsk og rekreasjons-cannabis',
      erxTitle: 'e-Resept-verifisering, pasientkort og budtilgang',
      telemedTitle: 'Live videotelemedisin, hjemmebesøk og eldreomsorg',
      marketplaceTitle: 'Markedsplass, apoteklager og live budkart',
      aiTitle: 'Klinisk AI — kontraindikasjoner og interaksjoner',
      staffTitle: 'Sykepleietjenester, godkjenning og seniorrabatter',
      licensingTitle: 'Globalt marked — digitale lisenser og formater',
      leasingTitle: 'Forenklet direkte leasing av hvite medisinske elbiler',
      sanctionsTitle: 'Sanksjons-, sperre- og ansvarssystem',
    },
  },
  FR: {
    sidebarGroups: {
      clinical: 'Clinique & Patient',
      market: 'Marché, Carte & Licences',
      governance: 'Flotte & Conformité',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Accueil', breadcrumb: 'Tableau de bord · Carte, Télémédecine & Marché' },
      ANALYTICS_DASHBOARD: {
        label: 'Analytique & KPI',
        breadcrumb: 'Téléconsultations quotidiennes, commandes actives et flotte par juridiction',
      },
      GLOBAL_TRAVEL_AI: { label: 'Voyages IA', breadcrumb: 'Guide IA mondial transport de médicaments, Schengen Art. 75' },
      ART75_PASSPORT: { label: 'Art. 75 · e-Passeport', breadcrumb: 'Checklist WIF/GIF, traducteur IA e-ordonnance & pass QR (192 pays · RGPD 0 B)' },
      AGENCIES_ADVISORS: { label: 'Agences & Conseillers', breadcrumb: 'Agences d’aide aux seniors, leasing EV, kit & conseillers IA' },
      OVERVIEW_TELEMED: { label: 'Téléconsultation', breadcrumb: 'Vidéo en direct, visites à domicile & seniors' },
      COURIERS_MAP: { label: 'Coursiers EV', breadcrumb: 'Coursiers EV en direct, Google Maps & e-ordonnance' },
      MARKETPLACE_LOGISTICS: { label: 'Marketplace', breadcrumb: 'Marketplace, pharmacies & restrictions d’envoi' },
      LICENSING_GLOBAL: { label: 'Licences', breadcrumb: 'Licences numériques gratuites MMT (0 EUR)' },
      LAWS_RESOLUTIONS: { label: 'Lois & décrets', breadcrumb: 'Registre des lois, arrêtés et règles fédérales' },
      CANNABIS_GLOBAL: { label: 'Réglementations', breadcrumb: 'Réglementation de 28 pays & automatisation US/CA' },
      E_PRESCRIPTION: { label: 'e-Ordonnance', breadcrumb: 'Vérification e-ordonnance & carte patient globale' },
      AI_CLINICAL: { label: 'Interactions IA', breadcrumb: 'IA clinique & interactions médicamenteuses' },
      STAFF_AND_SENIORS: { label: 'Soignants & Seniors', breadcrumb: 'Soins infirmiers, diplômes & tarifs seniors' },
      LEASING_COMPLIANCE: { label: 'Leasing EV', breadcrumb: 'Leasing direct simplifié de véhicules EV blancs' },
      SANCTIONS: { label: 'Sanctions', breadcrumb: 'Système de sanctions en 5 étapes' },
      PARTNER_PORTAL: { label: 'Portail Partenaire', breadcrumb: 'Approvisionnement, leasing & messages' },
      CLIENT_PORTAL: { label: 'Portail Client', breadcrumb: 'Commandes, tarifs mondiaux & contact' },
      DOCTOR_PORTAL: { label: 'Portail Médecins', breadcrumb: 'Silo médical isolé · dossiers, e-Rx & interactions' },
      ESCROW_BILLING: { label: 'Escrow & Paiements', breadcrumb: 'Sous-comptes · livreurs, partage télémédecine & pharmacies exclusives' },
      ROLE_HUB: { label: 'Espaces Rôles', breadcrumb: 'Patient, Médecin, Infirmier, Livreur · actif / inactif' },
      ADMIN_PANEL: { label: 'Admin', breadcrumb: 'MTC Grupa · Locaux sous licence IA Vision, Catalogue & Licences' },
    },
    toolbar: {
      activeCountry: 'Pays actif',
      role: 'Rôle (RBAC)',
      age: 'Âge',
      seniorStatus: 'Statut',
      verifiedErx: 'e-Ordonnance valide',
      language: 'Langue',
      exportCsv: 'Exporter CSV',
      seniorDiscountActive: 'Remise senior',
    },
    seniorOptions: {
      NONE: 'Standard',
      EMERYT: 'Retraité',
      RENCISTA: 'Pension invalidité',
      KARTA_SENIORA: 'Carte Senior',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Plateforme multilingue · Données réglementaires informatives · RGPD',
      sidebarNote: 'Séparation MMT. Logiciel indépendant sans cliniques ni pharmacies propres.',
      contactNote:
        'Contact dans votre langue via le profil du projet avec un traducteur de messages et de conversations — lieu principal des conversations : MTC Work & Crew. Les questions nécessitant une décision humaine sont escaladées au support MTC ; le support ne fournit pas de conseils médicaux.',
    },
    viewHeaders: {
      analyticsTitle: 'Analytique Opérationnelle · Téléconsultations, Commandes & Flotte',
      registryTitle: 'Registre mondial du cannabis médical et récréatif',
      erxTitle: 'Vérification e-ordonnance, carte patient & partage coursier',
      telemedTitle: 'Télémédecine vidéo en direct, visites & soins seniors',
      marketplaceTitle: 'Marketplace, stocks en pharmacie & carte en temps réel',
      aiTitle: 'IA clinique — contre-indications et interactions',
      staffTitle: 'Services infirmiers, vérification & remises seniors',
      licensingTitle: 'Marché mondial — licences numériques et formats',
      leasingTitle: 'Leasing direct simplifié de véhicules médicaux électriques',
      sanctionsTitle: 'Système de sanctions, blocage et responsabilité',
    },
  },
  AR: {
    sidebarGroups: {
      clinical: 'العيادة والمريض',
      market: 'السوق والخريطة والتراخيص',
      governance: 'الأسطول والامتثال',
    },
    nav: {
      HOME_DASHBOARD: { label: 'الرئيسية', breadcrumb: 'لوحة التحكم · الخريطة، الطب عن بُعد والسوق' },
      ANALYTICS_DASHBOARD: {
        label: 'التحليلات والمؤشرات',
        breadcrumb: 'الاستشارات اليومية والطلبات النشطة وتوزيع الأسطول حسب الاختصاص',
      },
      GLOBAL_TRAVEL_AI: { label: 'دليل السفر الذكي', breadcrumb: 'مساعد الذكاء الاصطناعي لنقل الأدوية وقوانين الجمارك العالمية' },
      ART75_PASSPORT: { label: 'المادة 75 · جواز إلكتروني', breadcrumb: 'قائمة تحقق WIF/GIF ومترجم الوصفات بالذكاء الاصطناعي وبطاقة QR (192 دولة · 0 B)' },
      AGENCIES_ADVISORS: { label: 'الوكالات والمستشارون', breadcrumb: 'وكالات رعاية المسنين، تأجير المركبات والمستشار الذكي' },
      OVERVIEW_TELEMED: { label: 'استشارات فيديو', breadcrumb: 'استشارات فيديو مباشرة وزيارات منزلية' },
      COURIERS_MAP: { label: 'المندوبون', breadcrumb: 'مندوبو المركبات الكهربائية وخرائط جوجل' },
      MARKETPLACE_LOGISTICS: { label: 'السوق الطبي', breadcrumb: 'السوق الطبي وتوافر الصيدليات وقيود الشحن' },
      LICENSING_GLOBAL: { label: 'التراخيص الرقمية', breadcrumb: 'تراخيص MMT الرقمية المجانية (0 يورو)' },
      LAWS_RESOLUTIONS: { label: 'القوانين والقرارات', breadcrumb: 'سجل القوانين واللوائح والقواعد الفيدرالية' },
      CANNABIS_GLOBAL: { label: 'الأنظمة العالمية', breadcrumb: 'الأنظمة القانونية في 28 دولة حول العالم' },
      E_PRESCRIPTION: { label: 'الوصفة والبطاقة', breadcrumb: 'التحقق من الوصفة الإلكترونية وبطاقة المريض' },
      AI_CLINICAL: { label: 'تداخل الأدوية', breadcrumb: 'فحص التداخلات الدوائية بالذكاء الاصطناعي' },
      STAFF_AND_SENIORS: { label: 'التمريض وكبار السن', breadcrumb: 'خدمات التمريض والتحقق من الشهادات والخصومات' },
      LEASING_COMPLIANCE: { label: 'تأجير المركبات', breadcrumb: 'تأجير مباشر مبسط للمركبات الطبية الكهربائية' },
      SANCTIONS: { label: 'العقوبات والحظر', breadcrumb: 'نظام العقوبات والحظر الآلي (5 خطوات)' },
      PARTNER_PORTAL: { label: 'بوابة الشركاء', breadcrumb: 'الإمداد والتأجير والتواصل' },
      CLIENT_PORTAL: { label: 'بوابة العملاء', breadcrumb: 'الطلبات وأسعار الزيارات العالمية والتواصل' },
      DOCTOR_PORTAL: { label: 'بوابة الأطباء', breadcrumb: 'نظام طبي معزول · ملفات المرضى، الوصفات الإلكترونية والتداخلات' },
      ESCROW_BILLING: { label: 'الضمان والتسويات', breadcrumb: 'حسابات فرعية · توزيع العمولات، الطب عن بُعد والصيدليات الحصرية' },
      ROLE_HUB: { label: 'لوحات الأدوار', breadcrumb: 'مريض، طبيب، ممرض، مندوب توصيل · نشط / غير نشط' },
      ADMIN_PANEL: { label: 'لوحة الإدارة', breadcrumb: 'MTC Grupa · المواقع المرخصة والكتالوج والتراخيص' },
    },
    toolbar: {
      activeCountry: 'الدولة النشطة',
      role: 'الدور',
      age: 'العمر',
      seniorStatus: 'الفئة',
      verifiedErx: 'وصفة إلكترونية موثقة',
      language: 'اللغة',
      exportCsv: 'تصدير CSV',
      seniorDiscountActive: 'خصم كبار السن',
    },
    seniorOptions: {
      NONE: 'قياسي',
      EMERYT: 'متقاعد',
      RENCISTA: 'معاش إعاقة',
      KARTA_SENIORA: 'بطاقة المسنين',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'منصة متعددة اللغات · البيانات التنظيمية للإرشاد فقط · GDPR',
      sidebarNote: 'نظام برمجي مستقل بالكامل دون عيادات أو صيدليات مملوكة.',
      contactNote:
        'تواصل بلغتك عبر ملف المشروع مع مترجم للرسائل والمحادثات — المكان الرئيسي للمحادثات: MTC Work & Crew. تُصعَّد الأمور التي تتطلب قرارًا بشريًا إلى دعم MTC؛ لا يقدم الدعم استشارات طبية.',
    },
    viewHeaders: {
      analyticsTitle: 'لوحة التحليلات التشغيلية · الاستشارات اليومية والطلبات والأسطول',
      registryTitle: 'السجل العالمي لأنظمة القنب الطبي والترفيهي',
      erxTitle: 'التحقق من الوصفة الإلكترونية وبطاقة المريض العالمية',
      telemedTitle: 'الاستشارات الطبية المباشرة والزيارات المنزلية',
      marketplaceTitle: 'السوق الطبي وتوافر الصيدليات والخريطة الحية',
      aiTitle: 'الذكاء الاصطناعي السريري — موانع الاستعمال والتداخلات',
      staffTitle: 'خدمات التمريض وتوثيق الكوادر وخصومات كبار السن',
      licensingTitle: 'السوق العالمي — التراخيص الرقمية ونماذج المنشآت',
      leasingTitle: 'التأجير المباشر المبسط للمركبات الطبية الكهربائية',
      sanctionsTitle: 'نظام العقوبات والحظر التلقائي والمسؤولية',
    },
  },
  UKR: {
    sidebarGroups: {
      clinical: 'Клініка та пацієнт',
      market: 'Ринок, карта і ліцензії',
      governance: 'Автопарк і комплаєнс',
    },
    nav: {
      HOME_DASHBOARD: { label: 'Головна', breadcrumb: 'Головна панель · Карта, Телемедицина і Маркет' },
      ANALYTICS_DASHBOARD: {
        label: 'Аналітика та KPI',
        breadcrumb: 'Щоденні телеконсультації, активні замовлення та автопарк за юрисдикціями',
      },
      GLOBAL_TRAVEL_AI: { label: 'Подорожі AI', breadcrumb: 'Глобальний AI-гід перевезення ліків, Шенген ст. 75' },
      ART75_PASSPORT: { label: 'Ст. 75 · е-Паспорт', breadcrumb: 'Чекліст WIF/GIF, AI-перекладач е-рецептів і QR-картка (192 країни · GDPR 0 B)' },
      AGENCIES_ADVISORS: { label: 'Агенції та радники', breadcrumb: 'Агенції догляду, лізинг EV, обладнання та AI-радники' },
      OVERVIEW_TELEMED: { label: 'Телемедицина', breadcrumb: 'Живі відеоконсультації, візити додому і сеньйори' },
      COURIERS_MAP: { label: 'Кур’єри EV', breadcrumb: 'Кур’єри EV наживо, Google Maps і е-рецепт' },
      MARKETPLACE_LOGISTICS: { label: 'Маркетплейс', breadcrumb: 'Маркетплейс, аптеки та блокування доставки' },
      LICENSING_GLOBAL: { label: 'Ліцензії', breadcrumb: 'Безкоштовні цифрові ліцензії MMT (0 EUR)' },
      LAWS_RESOLUTIONS: { label: 'Закони і постанови', breadcrumb: 'Реєстр законів, постанов і федеральних актів' },
      CANNABIS_GLOBAL: { label: 'Правові норми', breadcrumb: 'Регуляції 28 країн світу та автомат США / Канада' },
      E_PRESCRIPTION: { label: 'е-Рецепт і картка', breadcrumb: 'Перевірка е-рецептів і картка пацієнта' },
      AI_CLINICAL: { label: 'Взаємодія ліків', breadcrumb: 'Клінічний AI та перевірка взаємодій' },
      STAFF_AND_SENIORS: { label: 'Кадри і сеньйори', breadcrumb: 'Медсестринство, ліцензії та знижки за віком' },
      LEASING_COMPLIANCE: { label: 'Лізинг EV', breadcrumb: 'Спрощений прямий лізинг білих EV-авто' },
      SANCTIONS: { label: 'Санкції', breadcrumb: 'Система санкцій і блокувань (5 кроків)' },
      PARTNER_PORTAL: { label: 'Портал партнера', breadcrumb: 'Постачання, лізинг та зв’язок' },
      CLIENT_PORTAL: { label: 'Портал клієнта', breadcrumb: 'Замовлення, світові тарифи та контакт' },
      DOCTOR_PORTAL: { label: 'Портал лікарів', breadcrumb: 'Ізольований медичний силос · картки, е-Rx та взаємодії' },
      ESCROW_BILLING: { label: 'Ескроу і розрахунки', breadcrumb: 'Субрахунки · курʼєри, розподіл телемедицини та ексклюзивні аптеки' },
      ROLE_HUB: { label: 'Панелі ролей', breadcrumb: 'Пацієнт, Лікар, Медсестра, Курʼєр · активний / неактивний' },
      ADMIN_PANEL: { label: 'Адмін-панель', breadcrumb: 'MTC Grupa · Ліцензійні заклади AI Vision, Каталог та Ліцензії' },
    },
    toolbar: {
      activeCountry: 'Активна країна',
      role: 'Роль (RBAC)',
      age: 'Вік',
      seniorStatus: 'Статус',
      verifiedErx: 'Підтверджений е-рецепт',
      language: 'Мова',
      exportCsv: 'Завантажити CSV',
      seniorDiscountActive: 'Знижка сеньйора',
    },
    seniorOptions: {
      NONE: 'Стандарт',
      EMERYT: 'Пенсіонер',
      RENCISTA: 'Пенсія по інвалідності',
      KARTA_SENIORA: 'Картка сеньйора',
    },
    footer: {
      left: 'Miro Med Therapeticus (MMT) · Holding MTC / MicroTechCorp',
      right: 'Багатомовна платформа · Інформаційні регуляторні дані · GDPR',
      sidebarNote: 'Незалежне програмне забезпечення MMT без власних клінік та аптек.',
      contactNote:
        'Контакт вашою мовою через профіль проєкту з перекладачем повідомлень і розмов — головне місце розмов: MTC Work & Crew. Питання, що потребують людського рішення, ескалюємо до підтримки MTC; підтримка не надає медичних порад.',
    },
    viewHeaders: {
      analyticsTitle: 'Операційна аналітика · Телеконсультації, замовлення та флот за країнами',
      registryTitle: 'Глобальний реєстр медичного та рекреаційного канабісу',
      erxTitle: 'Перевірка е-рецептів, картка пацієнта і передача кур’єру',
      telemedTitle: 'Live Video телемедицина, домашні візити та догляд',
      marketplaceTitle: 'Маркетплейс, наявність в аптеках і карта кур’єрів',
      aiTitle: 'Клінічний AI — протипоказання та взаємодія ліків',
      staffTitle: 'Медсестринські послуги, перевірка кадрів і знижки',
      licensingTitle: 'Глобальний ринок — цифрові ліцензії та формати',
      leasingTitle: 'Спрощений лізинг білих медичних електромобілів',
      sanctionsTitle: 'Система санкцій, блокування та відповідальності',
    },
  },
};
