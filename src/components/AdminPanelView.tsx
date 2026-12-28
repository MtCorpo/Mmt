import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Store,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  DOCUMENT_TIERS,
  type ExtendedMarketplaceItem,
  getAvailableDocuments,
  LICENSING_REGULATION_POINTS,
  MTC_BRAND_CONFIG,
  MTC_CATEGORIES,
  type MtcCategoryId,
  type PricingRuleSet,
  type PublishedLicensedVenue,
  type ShippingOverrideRule,
  VENUE_FORMAT_LABELS,
  type VenueFormatType,
  type VenueStockMode,
} from '../data/mtcLicensingConfig';
import { type PartnerStockItem } from '../data/adminAccess';
import { ASSET_PHARMACY_INTERIOR, ASSET_WHITE_EV_VAN } from '../data/extendedData';
import { publicAsset } from '../pagesAsset';
import { analyzeVenueImages, type UploadedVenueImage } from '../services/aiVisionVenueAnalyzer';
import type { AppTab, CountryCannabisProfile, ProductCategory } from '../types/mmt';
import { AdminAgentsPanel } from './AdminAgentsPanel';
import { AdminOperationsHub } from './AdminOperationsHub';
import { SocialOfferStudio } from './SocialOfferStudio';

interface AdminPanelViewProps {
  authToken: string | null;
  activeCountry: CountryCannabisProfile;
  licensedVenues: PublishedLicensedVenue[];
  stockItems: PartnerStockItem[];
  shippingOverrides: ShippingOverrideRule[];
  pricingRules: PricingRuleSet;
  depositPaid: boolean;
  fullPaid: boolean;
  onOverridesChange: (next: ShippingOverrideRule[]) => void;
  onPricingRulesChange: (next: PricingRuleSet) => void;
  onToggleDepositPaid: (next: boolean) => void;
  onToggleFullPaid: (next: boolean) => void;
  onPublishVenue: (venue: PublishedLicensedVenue) => void;
  onDeleteVenue: (venueId: string) => void;
  onToggleVenueStockMode: (venueId: string) => void;
  onAddCatalogItem: (item: ExtendedMarketplaceItem) => void;
  onRestockItem: (itemId: string) => void;
  onRestockAllLow: () => void;
  onSimulateSale: (itemId: string) => void;
  onOpenMarketplaceTab: (tab: 'katalog' | 'lokale-licencyjne' | 'licencje') => void;
  onOpenPortalTab?: (tab: AppTab) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_TO_PRODUCT_CATEGORY: Record<MtcCategoryId, ProductCategory> = {
  'susz-cbd': 'CBD_OIL',
  'susz-thc': 'THC_FLOWER',
  'spozywka-cbd': 'EDIBLE',
  'spozywka-thc': 'THC_FLOWER',
  waporyzatory: 'MEDICAL_SUPPLY',
  'olejki-cbd': 'CBD_OIL',
  'olejki-thc': 'THC_FLOWER',
  'wyroby-thc-cbd': 'THC_FLOWER',
  kosmetyki: 'COSMETIC',
  'akcesoria-palaczy': 'CANNABIS_WEAR',
  'wyposazenie-medyczno-pielegniarskie': 'MEDICAL_SUPPLY',
  'wyposazenie-gabinetow': 'MEDICAL_SUPPLY',
  'sprzet-medyczno-pielegniarski': 'MEDICAL_SUPPLY',
  'akcesoria-medyczne': 'MEDICAL_SUPPLY',
  'wysylka-i-obsluga-erecept': 'MEDICAL_SUPPLY',
  'leki-otc-bez-recepty': 'MEDICAL_SUPPLY',
  'leki-receptowe-rx': 'THC_FLOWER',
  'pakiety-licencyjne': 'MEDICAL_SUPPLY',
  'leasing-i-odziez': 'CANNABIS_WEAR',
};

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  authToken,
  activeCountry,
  licensedVenues,
  stockItems,
  shippingOverrides,
  pricingRules,
  depositPaid,
  fullPaid,
  onOverridesChange,
  onPricingRulesChange,
  onToggleDepositPaid,
  onToggleFullPaid,
  onPublishVenue,
  onDeleteVenue,
  onToggleVenueStockMode,
  onAddCatalogItem,
  onRestockItem,
  onRestockAllLow,
  onSimulateSale,
  onOpenMarketplaceTab,
  onOpenPortalTab,
  onNotify,
}) => {
  // Venue uploader & AI Vision analyzer state
  const [venueCode, setVenueCode] = useState('A2');
  const [countryCode, setCountryCode] = useState<string>(activeCountry.code || 'NL');
  const [stockMode, setStockMode] = useState<VenueStockMode>('WITHOUT_STOCK');
  const [formatType, setFormatType] = useState<VenueFormatType>('coffeeshop');
  const [title, setTitle] = useState('');
  const [estimatedAreaM2, setEstimatedAreaM2] = useState<number>(85);
  const [images, setImages] = useState<UploadedVenueImage[]>([]);
  const [description, setDescription] = useState('');
  const [furnitureText, setFurnitureText] = useState('');
  const [equipmentText, setEquipmentText] = useState('');
  const [complianceNotes, setComplianceNotes] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);

  // Add Catalog SKU state
  const [itemName, setItemName] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState<MtcCategoryId>('susz-cbd');
  const [itemPricePln, setItemPricePln] = useState<number>(149);
  const [itemUnitLabel, setItemUnitLabel] = useState('Opakowanie plombowane · kod partii');
  const [itemMinAge, setItemMinAge] = useState<number>(18);
  const [itemRequiresRx, setItemRequiresRx] = useState<boolean>(false);
  const [itemColdChain, setItemColdChain] = useState<boolean>(false);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;
    setAiError(null);
    Promise.all(
      files.map(
        (file) =>
          new Promise<UploadedVenueImage>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                name: file.name,
                dataUrl: typeof reader.result === 'string' ? reader.result : '',
              });
            reader.readAsDataURL(file);
          })
      )
    ).then((loaded) => {
      const valid = loaded.filter((x) => x.dataUrl.startsWith('data:image/'));
      setImages((prev) => [...prev, ...valid].slice(0, 6));
    });
    e.target.value = '';
  };

  const runAutoRecognize = async () => {
    if (!images.length) {
      setAiError('Wgraj najpierw co najmniej jedno zdjęcie lokalu.');
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    setAiSuccess(null);
    try {
      const result = await analyzeVenueImages({
        images,
        venueCode: venueCode.trim() || 'A2',
        countryCode: countryCode.trim().toUpperCase() || activeCountry.code,
        stockMode,
        visionEndpoint: '/api/vision-venue',
        authToken,
      });
      setTitle(result.title || '');
      setFormatType(result.formatType);
      setEstimatedAreaM2(result.estimatedAreaM2 || 85);
      setDescription(result.description || '');
      setFurnitureText((result.furnitureList || []).join('\n'));
      setEquipmentText((result.equipmentList || []).join('\n'));
      setComplianceNotes(result.complianceNotes || '');
      setAiSuccess(
        `Rozpoznano zdjęcia lokalu ${result.venueCode} (${VENUE_FORMAT_LABELS[result.formatType]}, ok. ${result.estimatedAreaM2} m²). Sprawdź opis i opublikuj.`
      );
      onNotify(`Gemini Vision AI uzupełnił opis, meble i wyposażenie lokalu ${result.venueCode}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się przeanalizować zdjęć.';
      setAiError(msg);
      onNotify(`Błąd analizy Vision AI: ${msg}`);
    } finally {
      setLoadingAi(false);
    }
  };

  const handlePublishVenue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = venueCode.trim().toUpperCase() || `L${licensedVenues.length + 1}`;
    const cleanCountry = countryCode.trim().toUpperCase() || activeCountry.code;
    const furnitureList = furnitureText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const equipmentList = equipmentText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const published: PublishedLicensedVenue = {
      id: `venue-${Date.now()}`,
      venueCode: cleanCode,
      countryCode: cleanCountry,
      stockMode,
      title:
        title.trim() ||
        `Format ${cleanCode} — ${VENUE_FORMAT_LABELS[formatType]} (${cleanCountry})`,
      formatType,
      estimatedAreaM2: Math.max(8, Number(estimatedAreaM2) || 60),
      description:
        description.trim() ||
        `Lokal licencyjny ${cleanCode} (${cleanCountry}) — model zero własnych lokali MMT / MTC Grupa.`,
      furnitureList,
      equipmentList,
      complianceNotes:
        complianceNotes.trim() ||
        `100% odpowiedzialności prawnej, koncesyjnej i podatkowej ponosi Nabywca licencji. Filtrowanie SKU pod prawo kraju ${cleanCountry}.`,
      gallery: images.length > 0 ? images.map((i) => i.dataUrl) : [ASSET_PHARMACY_INTERIOR],
      publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne'],
      createdAt: new Date().toISOString().slice(0, 10),
      aiAnalyzed: Boolean(aiSuccess),
    };

    onPublishVenue(published);
    setTitle('');
    setDescription('');
    setFurnitureText('');
    setEquipmentText('');
    setComplianceNotes('');
    setImages([]);
    setAiSuccess(null);
    setAiError(null);
    onNotify(
      `Opublikowano lokal ${published.venueCode} (${published.countryCode}) w Galerii Lokali i Marketplace.`
    );
  };

  const handleAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      onNotify('Wpisz nazwę produktu przed dodaniem do katalogu.');
      return;
    }
    const spec = MTC_CATEGORIES.find((c) => c.id === itemCategoryId) ?? MTC_CATEGORIES[0];
    const newItem: ExtendedMarketplaceItem = {
      id: `mtc-custom-${Date.now()}`,
      name: itemName.trim(),
      category: CATEGORY_TO_PRODUCT_CATEGORY[itemCategoryId],
      mtcCategoryId: itemCategoryId,
      categoryLabel: spec.label,
      requiresPrescription:
        itemCategoryId === 'susz-thc' || itemCategoryId === 'olejki-thc' || itemCategoryId === 'spozywka-thc'
          ? true
          : itemRequiresRx,
      minAge: Math.max(18, Number(itemMinAge) || 18),
      pricePln: Math.max(1, Number(itemPricePln) || 1),
      coldChainRequired: itemColdChain,
      unitLabel: itemUnitLabel.trim() || 'Opakowanie standard',
      imageUrl:
        itemCategoryId === 'waporyzatory' ? ASSET_WHITE_EV_VAN : ASSET_PHARMACY_INTERIOR,
      imageAlt: itemName.trim(),
    };
    onAddCatalogItem(newItem);
    setItemName('');
    onNotify(`Dodano pozycję „${newItem.name}” do katalogu (${spec.label}).`);
  };

  const unlockedDocs = getAvailableDocuments({ depositPaid, fullPaid });
  const unlockedIds = new Set(unlockedDocs.map((d) => d.id));
  const allDocs = [
    ...DOCUMENT_TIERS.FREE,
    ...DOCUMENT_TIERS.DEPOSIT_20,
    ...DOCUMENT_TIERS.FULL_100,
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold text-[#34E8B4]">
              <Building2 className="h-3.5 w-3.5" />
              <span>{MTC_BRAND_CONFIG.brand.toUpperCase()}</span>
              <span>·</span>
              <span>Operator: {MTC_BRAND_CONFIG.operator}</span>
              <span>·</span>
              <span>{MTC_BRAND_CONFIG.contact}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#ECF9F6]">
              Panel Admina — Lokale Licencyjne & Katalog
            </h1>
            <p className="mt-1 text-xs text-[#8EB6B1]">
              Wgrywaj zdjęcia lokali, rozpoznawaj opis, meble i wyposażenie przez Gemini Vision AI
              i publikuj bezpośrednio w Galerii Lokali oraz zakładce Marketplace → Lokale
              Licencyjne (baza {MTC_BRAND_CONFIG.databaseCountriesCount} krajów).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenMarketplaceTab('lokale-licencyjne')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EE6A6] px-3.5 py-2 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Otwórz Lokale Licencyjne ({licensedVenues.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenMarketplaceTab('licencje')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#061C20] px-3.5 py-2 text-xs font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
            >
              <FileText className="h-3.5 w-3.5 text-[#34E8B4]" />
              <span>Dokumenty i Licencje</span>
            </button>
            {onOpenPortalTab && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPortalTab('PARTNER_PORTAL')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
                >
                  <span>Podgląd Partnera</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPortalTab('CLIENT_PORTAL')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#225F66] bg-[#061C20] px-3 py-2 text-xs font-semibold text-[#ECF9F6] hover:border-[#2EE6A6]"
                >
                  <span>Podgląd Klienta</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Auto-wiping DB, Leasing/Supplier Partners, Auto Pricing, Shipping ON/OFF & Messaging */}
      <AdminOperationsHub
        authToken={authToken}
        activeCountry={activeCountry}
        licensedVenues={licensedVenues}
        shippingOverrides={shippingOverrides}
        pricingRules={pricingRules}
        onOverridesChange={onOverridesChange}
        onPricingRulesChange={onPricingRulesChange}
        onNotify={onNotify}
      />

      {/* Social Media Offer Sharing & Auto-Translation across 192 Countries */}
      <SocialOfferStudio
        licensedVenues={licensedVenues}
        initialCountryCode={activeCountry.code}
        onNotify={onNotify}
      />

      {/* 4 Operational & AI Agents (Handlowy, Umów i Licencji, Marketingowy, Zaopatrzenia) */}
      <AdminAgentsPanel
        authToken={authToken}
        activeCountry={activeCountry}
        licensedVenues={licensedVenues}
        stockItems={stockItems}
        onRestockItem={onRestockItem}
        onRestockAllLow={onRestockAllLow}
        onSimulateSale={onSimulateSale}
        onNotify={onNotify}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT: AI Vision Venue Uploader & Publisher */}
        <section className="mmt-panel rounded-xl p-5 xl:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#164448] pb-3">
            <Sparkles className="h-4 w-4 text-[#2EE6A6]" />
            <h2 className="text-base font-bold text-[#ECF9F6]">
              Dodaj i przeanalizuj lokal (AI Vision → Galeria i Marketplace)
            </h2>
          </div>

          <form onSubmit={handlePublishVenue} className="mt-4 space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-[#9EC2BD]">Kod lokalu</span>
                <input
                  type="text"
                  value={venueCode}
                  onChange={(e) => setVenueCode(e.target.value)}
                  placeholder="Kod (np. A2, C1, X1)"
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[#9EC2BD]">Kraj (192)</span>
                <input
                  type="text"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  placeholder="np. NL, PL, DE"
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[#9EC2BD]">Wariant asortymentu</span>
                <select
                  value={stockMode}
                  onChange={(e) => setStockMode(e.target.value as VenueStockMode)}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  <option value="WITHOUT_STOCK">Opcja BEZ asortymentu</option>
                  <option value="WITH_STOCK">Opcja Z asortymentem</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block sm:col-span-1">
                <span className="text-[#9EC2BD]">Format lokalu</span>
                <select
                  value={formatType}
                  onChange={(e) => setFormatType(e.target.value as VenueFormatType)}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                >
                  {(Object.keys(VENUE_FORMAT_LABELS) as VenueFormatType[]).map((ft) => (
                    <option key={ft} value={ft}>
                      {VENUE_FORMAT_LABELS[ft]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-1">
                <span className="text-[#9EC2BD]">Powierzchnia (m²)</span>
                <input
                  type="number"
                  min={8}
                  value={estimatedAreaM2}
                  onChange={(e) => setEstimatedAreaM2(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
              <label className="block sm:col-span-1">
                <span className="text-[#9EC2BD]">Tytuł w galerii</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Auto z AI lub własny"
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
            </div>

            {/* Image Upload & AI Vision Trigger */}
            <div className="rounded-xl border border-dashed border-[#266970] bg-[#05181C] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2EE6A6]/60 bg-[#0A3430] px-3.5 py-2 font-semibold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]">
                  <ImagePlus className="h-4 w-4" />
                  <span>Wybierz zdjęcia lokalu (max 6)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFiles}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={runAutoRecognize}
                  disabled={loadingAi || !images.length}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2 font-bold text-[#031915] hover:bg-[#49F0B6] disabled:opacity-50"
                >
                  {loadingAi ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>
                    {loadingAi
                      ? 'Analiza AI...'
                      : 'Auto-rozpoznaj zdjęcia (opis, meble, wyposażenie)'}
                  </span>
                </button>
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.name}-${idx}`}
                      className="group relative overflow-hidden rounded-lg border border-[#1E565C] bg-[#041418]"
                    >
                      <img src={img.dataUrl} alt={img.name} className="h-16 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Usuń zdjęcie ${img.name}`}
                        className="absolute top-1 right-1 rounded bg-black/75 p-0.5 text-rose-300 hover:bg-rose-600 hover:text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {aiError && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}
              {aiSuccess && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#2EE6A6]/50 bg-[#2EE6A6]/15 px-3 py-2 text-[#34E8B4]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{aiSuccess}</span>
                </div>
              )}
            </div>

            <label className="block">
              <span className="text-[#9EC2BD]">Opis lokalu</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Opis lokalu (uzupełniany automatycznie po analizie zdjęć lub ręcznie)"
                className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[#9EC2BD]">Spis umeblowania (1 linia = 1 pozycja)</span>
                <textarea
                  rows={4}
                  value={furnitureText}
                  onChange={(e) => setFurnitureText(e.target.value)}
                  placeholder={'Lada ekspozycyjna\nRegały zamykane CBD\nStolik konsultacyjny'}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[#9EC2BD]">Wyposażenie (1 linia = 1 pozycja)</span>
                <textarea
                  rows={4}
                  value={equipmentText}
                  onChange={(e) => setEquipmentText(e.target.value)}
                  placeholder={'Czytnik NFC 18+\nTerminal POS z blokadą SKU\nWentylacja HEPA'}
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[#9EC2BD]">Uwagi zgodności prawnej (compliance)</span>
              <input
                type="text"
                value={complianceNotes}
                onChange={(e) => setComplianceNotes(e.target.value)}
                placeholder="np. Model zero własnych lokali MMT; zgody koncesyjne po stronie Nabywcy."
                className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2EE6A6] px-4 py-2.5 text-xs font-bold text-[#031915] hover:bg-[#49F0B6]"
            >
              <Store className="h-4 w-4" />
              <span>Publikuj w Galerii Lokali i Marketplace</span>
            </button>
          </form>
        </section>

        {/* RIGHT: Add Catalog SKU + Document Tiers */}
        <div className="space-y-6 xl:col-span-5">
          {/* Add Catalog Item Form */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex items-center gap-2 border-b border-[#164448] pb-3">
              <Plus className="h-4 w-4 text-[#2EE6A6]" />
              <h2 className="text-base font-bold text-[#ECF9F6]">Dodaj pozycję do Katalogu</h2>
            </div>
            <form onSubmit={handleAddSku} className="mt-4 space-y-3 text-xs">
              <label className="block">
                <span className="text-[#9EC2BD]">Nazwa produktu (SKU)</span>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="np. Susz CBD Lemon 5 g / Waporyzator Pro"
                  className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[#9EC2BD]">Kategoria (reguła kraju)</span>
                  <select
                    value={itemCategoryId}
                    onChange={(e) => setItemCategoryId(e.target.value as MtcCategoryId)}
                    className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  >
                    {MTC_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} ({c.ruleLabel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[#9EC2BD]">Cena (PLN)</span>
                  <input
                    type="number"
                    min={1}
                    value={itemPricePln}
                    onChange={(e) => setItemPricePln(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="text-[#9EC2BD]">Opis opakowania / jednostki</span>
                  <input
                    type="text"
                    value={itemUnitLabel}
                    onChange={(e) => setItemUnitLabel(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[#9EC2BD]">Min. wiek</span>
                  <input
                    type="number"
                    min={18}
                    max={25}
                    value={itemMinAge}
                    onChange={(e) => setItemMinAge(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#1E565C] bg-[#041418] px-3 py-2 font-mono text-[#ECF9F6] focus:border-[#2EE6A6] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-[#C6E2DE]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={
                      itemCategoryId === 'susz-thc' ||
                      itemCategoryId === 'olejki-thc' ||
                      itemCategoryId === 'spozywka-thc'
                        ? true
                        : itemRequiresRx
                    }
                    disabled={
                      itemCategoryId === 'susz-thc' ||
                      itemCategoryId === 'olejki-thc' ||
                      itemCategoryId === 'spozywka-thc'
                    }
                    onChange={(e) => setItemRequiresRx(e.target.checked)}
                    className="accent-[#2EE6A6]"
                  />
                  <span>Wymaga e-recepty</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemColdChain}
                    onChange={(e) => setItemColdChain(e.target.checked)}
                    className="accent-[#2EE6A6]"
                  />
                  <span>Chłodnia 2–8°C</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg border border-[#2EE6A6] bg-[#0A3430] px-4 py-2 font-bold text-[#34E8B4] hover:bg-[#2EE6A6] hover:text-[#031915]"
              >
                + Dodaj do Katalogu Marketplace
              </button>
            </form>
          </section>

          {/* Document Tiers & Regulation Quick Control */}
          <section className="mmt-panel rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-[#164448] pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#ECF9F6]">
                <FileText className="h-4 w-4 text-[#2EE6A6]" />
                <span>Pakiety dokumentów (FREE / 20% / 100%)</span>
              </h2>
              <span className="font-mono text-[11px] text-[#34E8B4]">
                {unlockedDocs.length} / {allDocs.length} odblokowane
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              <label className="inline-flex items-center gap-2 rounded-lg border border-[#194D53] bg-[#05181C] px-3 py-2 text-[#ECF9F6]">
                <input
                  type="checkbox"
                  checked={depositPaid}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onToggleDepositPaid(checked);
                    if (!checked) onToggleFullPaid(false);
                  }}
                  className="accent-[#2EE6A6]"
                />
                <span>Zaliczka 20% opłacona</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-[#194D53] bg-[#05181C] px-3 py-2 text-[#ECF9F6]">
                <input
                  type="checkbox"
                  checked={fullPaid}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onToggleFullPaid(checked);
                    if (checked) onToggleDepositPaid(true);
                  }}
                  className="accent-[#2EE6A6]"
                />
                <span>Dopłata 80% (razem 100%)</span>
              </label>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs">
              {allDocs.map((doc) => {
                const isOpen = unlockedIds.has(doc.id);
                return (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#153E43] bg-[#05181C] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {isOpen ? (
                        <Unlock className="h-3.5 w-3.5 shrink-0 text-[#2EE6A6]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#6F9A95]" />
                      )}
                      <span className={`truncate ${isOpen ? 'text-[#ECF9F6]' : 'text-[#6F9A95]'}`}>
                        {doc.title}
                      </span>
                    </div>
                    {isOpen ? (
                      <a
                        href={publicAsset(doc.path)}
                        download
                        className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-semibold text-[#34E8B4] hover:underline"
                      >
                        <Download className="h-3 w-3" />
                        <span>Pobierz</span>
                      </a>
                    ) : (
                      <span className="shrink-0 font-mono text-[10px] text-[#6F9A95]">
                        {doc.tier === 'DEPOSIT_20' ? 'Po 20%' : 'Po 100%'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            <p className="mt-3 text-[10.5px] leading-relaxed text-[#7BA5A0]">
              {LICENSING_REGULATION_POINTS[0]} {LICENSING_REGULATION_POINTS[3]}
            </p>
          </section>
        </div>
      </div>

      {/* Published Venues Management List */}
      <section className="mmt-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#164448] pb-3">
          <h2 className="text-base font-bold text-[#ECF9F6]">
            Opublikowane lokale w Galerii ({licensedVenues.length})
          </h2>
          <button
            type="button"
            onClick={() => onOpenMarketplaceTab('lokale-licencyjne')}
            className="text-xs font-semibold text-[#34E8B4] hover:underline"
          >
            Podgląd w Marketplace →
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {licensedVenues.map((v) => (
            <article
              key={v.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#194D53] bg-[#05181C]"
            >
              {v.gallery[0] && (
                <img src={v.gallery[0]} alt={v.title} className="h-36 w-full object-cover" />
              )}
              <div className="flex flex-1 flex-col p-4 text-xs">
                <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                  <span className="text-[#34E8B4]">
                    {v.venueCode} · {v.countryCode} · {v.estimatedAreaM2} m²
                  </span>
                  <span className="text-[#8EB6B1]">{VENUE_FORMAT_LABELS[v.formatType]}</span>
                </div>
                <h3 className="mt-1 font-bold text-[#ECF9F6]">{v.title}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] text-[#8EB6B1]">{v.description}</p>
                <div className="mt-2 font-mono text-[10.5px] text-[#9EC2BD]">
                  Meble: {v.furnitureList.length} · Wyposażenie: {v.equipmentList.length}
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#143D42] pt-3">
                  <button
                    type="button"
                    onClick={() => onToggleVenueStockMode(v.id)}
                    className={`rounded px-2 py-1 text-[10.5px] font-semibold ${
                      v.stockMode === 'WITH_STOCK'
                        ? 'bg-[#2EE6A6]/20 text-[#34E8B4]'
                        : 'bg-sky-500/20 text-sky-200'
                    }`}
                  >
                    {v.stockMode === 'WITH_STOCK' ? 'Z asortymentem' : 'BEZ asortymentu'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteVenue(v.id)}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10.5px] text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Usuń</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
