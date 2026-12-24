# MMT Procurement, Marketplace and Leasing Agents

## UI entry points
- Licensing tab: five licensing agents plus procurement/leasing workspace.
- Marketplace tab: existing clinical marketplace remains intact; sourcing workspace is appended below it.
- Leasing tab: existing lease configurator remains intact; sourcing/lessor discovery workspace is appended below it.

## Procurement agent
API: POST /api/ai/procurement-sourcing

Inputs: categoryId, categoryLabel, query, country, city, quantity, budget, specifications, stockMode, manufacturerPreference, language.

Tasks:
1. Search for real manufacturers/OEM factories, wholesalers and distributors.
2. Return company names, official websites, locations, product scope and verifiable public contact routes.
3. Compare MOQ, samples, lead times, Incoterms, certificates, warranty, customization and payment terms.
4. Draft an RFQ for admin review.
5. Never send RFQs or place orders automatically.

Marketplace category families include medical equipment, pharmacy fit-out, cold chain, regulated CBD/medicines, food and beverage, cafe equipment, retail fixtures, packaging, clothing, NFC/printing, IT/POS, EV fleet, cargo bikes, warehousing, construction, cleaning/BHP, office and custom OEM production.

Regulated categories must remain gated. AI research is not proof of product authorization or supplier licensing. Before purchase, verify product authorization, buyer/supplier licenses, local law, advertising, import/export and transport rules.

## Leasing agent
API: POST /api/ai/leasing-offers

Inputs: assetType, assetValue, country, city, downPaymentPct, termMonths, annualKm, purpose, language.

Tasks:
1. Search public lessor, bank, OEM finance and broker offers in the target jurisdiction.
2. Compare only published/grounded terms; do not invent rates or monthly installments.
3. Highlight down payment, term, buyout, fees, insurance, service, mileage and required documents.
4. Draft a non-binding request for quotation to selected financiers.
5. Never submit credit applications, accept financing or sign a contract.

## AI configuration
Both endpoints use the existing server-side Gemini client and Google Search grounding. Set GEMINI_API_KEY only in server environment; never expose it in the browser.

## Not yet connected
- Persistent supplier and lessor CRM/database.
- Admin approval queue and status history.
- Email dispatch and supplier response inbox.
- Payment gateways and electronic signatures (planned later).
- Production-grade user roles, audit trail and data retention controls.

The UI currently creates RFQ and lease request files locally. The AI endpoints return sourced research reports; the operator must confirm supplier details, availability, pricing, licenses and legal compliance directly.
