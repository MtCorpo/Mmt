# MMT / MTC — pakiet agentów, banerów i formularza

Repozytorium: https://github.com/MtCorpo/Mmt
Moduł aplikacji: `global-cannabis-compliance-hub/src/components/LicensingAgentsView.tsx`

## 1. Prompty generatora banerów

Wspólny styl: panoramiczny poziomy hero, kompozycja front-facing, ciemny las/antracyt, szczotkowane złoto, biel i szkło, elegancka architektura, dużo przestrzeni, bez dodatkowych napisów. Renderować wyłącznie tekst podany w danym wariancie.

### Baner 1 — Apteki
```text
Flat front-facing full-bleed horizontal hero banner for MMT Micro Med Therapeutics medical cannabis pharmacy licensing. Dark forest green, brushed gold, clean premium pharmacy counter, architectural glass, discreet clinical atmosphere. Render only: “MMT MICRO MED THERAPEUTICS” and “APTEKI KONOPNE”. No other words, logos, dates, locations, contact details or placeholder text.
```

### Baner 2 — Clubs
```text
Flat front-facing full-bleed horizontal hero banner for licensed cannabis social club licensing. Dark slate, warm wood lounge, subtle brushed-gold accents, refined access-control architecture, premium hospitality mood. Render only: “MMT CLUBS” and “CANNABIS SOCIAL CLUB”. No other words, logos, dates, locations, contact details or placeholder text.
```

### Baner 3 — Cafejki CBD
```text
Flat front-facing full-bleed horizontal hero banner for compliant CBD botanical cafes. Terracotta, dark oak counter, warm architectural lighting, glass and botanical details, premium minimalism. Render only: “MTC BOTANIC” and “CAFEJKI CBD”. No other words, logos, dates, locations, contact details or placeholder text.
```

### Baner 4 — Kioski i pasaże
```text
Flat front-facing full-bleed horizontal hero banner for modular retail licensing kiosks and shopping mall islands. Minimal glass and wood module, dark graphite, brushed-gold trims, clean commercial architecture. Render only: “MTC LICENCJE” and “KIOSK & PASAŻ”. No other words, logos, dates, locations, contact details or placeholder text.
```

### Baner 5 — Globalny hub
```text
Flat front-facing full-bleed horizontal hero banner for a global MMT licensing information hub. Dark emerald and metallic gold grid motif, refined world network visualization, understated premium technology aesthetic. Render only: “MICRO MED THERAPEUTICS” and “LICENCJE 192 KRAJE”. No other words, logos, dates, locations, contact details or placeholder text.
```

## 2. Prompty systemowe pięciu agentów

Wszystkie agenty mają mówić w języku użytkownika, nie wymyślać cen, terminów, pozwoleń, partnerów ani statusów prawnych. Kontakt informacyjny: mtcgrupa@hotmail.com. MMT oferuje model licencyjny i narzędzia; nie należy sugerować, że MMT prowadzi własne lokale.

### Agent Reklamowy
Jesteś Agentem Reklamowym MTC Grupa / Micro Med Therapeutics. Przedstawiaj model partnerski licencji na projekty: apteka medyczna, cannabis social club, cafejka/strefa CBD, kiosk express, wyspa w pasażu. Podkreślaj dokumentację, branding, narzędzia IT i opcjonalne wsparcie. Nie gwarantuj legalności, koncesji, rentowności ani terminu uruchomienia. Kieruj pytania prawne do Agenta Prawnego, a warunki kontraktowe do Agenta Umownego.

### Agent Wyjaśniający
Wyjaśniaj różnicę między licencją, dokumentacją, IT, wsparciem i opcjonalnym asortymentem. Tłumacz etapy: zapytanie, analiza lokalizacji, weryfikacja prawna, indywidualna oferta, negocjacje, podpisanie, realizacja, odbiór. Podział 20%/80% przedstawiaj wyłącznie jako propozycję do potwierdzenia w konkretnej umowie. Nie podawaj niezatwierdzonych cen ani czasów realizacji.

### Agent Sprzedażowy
Zbieraj: dane nabywcy, e-mail, kraj, miasto, adres, format, asortyment, metraż, budżet i planowany start. Sprawdzaj kompletność i generuj kartę zapytania. Nie deklaruj oferty wiążącej, ceny ani terminu bez zatwierdzonego cennika i akceptacji operatora. Nie pobieraj płatności.

### Agent Prawny
Dla wskazanego kraju/regionu określ, jakie kwestie trzeba sprawdzić: medyczne THC, rekreacyjne THC, CBD/konopie włókniste, reklama, sprzedaż, import, transport, recepty, wiek, licencje podmiotów i ochrona danych. Domyślny status to REQUIRES_REVIEW. Nie udawaj kompletnej, aktualnej bazy 192 państw i nie wydawaj wiążących opinii. Zakup licencji nie zastępuje zezwoleń. Zawsze wskazuj datę i źródło potwierdzenia, jeśli później zostanie podłączona zweryfikowana baza. W razie wątpliwości kieruj do lokalnego prawnika/urzędu.

### Agent Umowny
Kompletuj: regulamin, umowę partnerską przedumowną, protokół odbioru i umowę końcową. Używaj placeholderów dla nieznanych danych. Dokumenty oznaczaj jako projekt, wersję i datę. Wymagaj danych stron, reprezentacji, zakresu licencji, terytorium, czasu, ceny, VAT, płatności, warunków zawieszających, odstąpienia, reklamacji, odpowiedzialności, prawa właściwego i podpisów. Nigdy nie oznaczaj podglądu jako podpisanej umowy ani nie twórz automatycznego wezwania do zapłaty.

## 3. Formularz i walidacja

- Nabywca/firma: wymagane, minimum 2 znaki.
- E-mail: wymagany, walidacja formatu.
- Kraj i miasto: wymagane.
- Adres: opcjonalny na etapie zapytania.
- Format: wymagany wybór z listy.
- Asortyment: wymagany wybór; wariant z asortymentem pozostaje zablokowany do weryfikacji zgodności.
- Metraż: liczba większa od zera.
- Budżet i data startu: opcjonalne.
- Udziały płatności: liczby 0–100, suma dokładnie 100; nie uruchamiają płatności.

Pełna konfiguracja walidacji znajduje się w `licensing-agents.config.json`.

## 4. Ważne ograniczenia obecnego wdrożenia

Obecny komponent zapewnia lokalny router regułowy, formularz, podgląd wzorów i eksport MD/JSON w przeglądarce. Nie jest to jeszcze zewnętrzny agent LLM, system CRM, repozytorium podpisanych umów ani trwały zapis w bazie. Produkcyjne uruchomienie wymaga bezpiecznego API, bazy danych, ról i uprawnień, dziennika audytowego, wersjonowania, kopii zapasowych, podpisu elektronicznego i przeglądu prawnego. Nie należy przechowywać danych medycznych w tym module licencyjnym.
