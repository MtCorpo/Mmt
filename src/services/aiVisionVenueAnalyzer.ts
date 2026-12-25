import type {
  PublishedLicensedVenue,
  VenueFormatType,
  VenueStockMode,
} from '../data/mtcLicensingConfig';

export interface UploadedVenueImage {
  name: string;
  dataUrl: string;
}

export interface AnalyzeVenueImagesParams {
  images: UploadedVenueImage[];
  venueCode: string;
  countryCode: string;
  stockMode: VenueStockMode;
  visionEndpoint?: string;
  authToken?: string | null;
}

interface VisionApiResponse {
  title?: string;
  formatType?: VenueFormatType;
  estimatedAreaM2?: number;
  description?: string;
  furnitureList?: string[];
  equipmentList?: string[];
  complianceNotes?: string;
  error?: string;
}

/**
 * Connects images uploaded in the Admin Panel to the server-side Gemini Vision endpoint (/api/vision-venue).
 * Returns a structured venue object (description, furniture list, equipment list, compliance notes)
 * ready for publication in the Venue Gallery and Marketplace -> Lokale Licencyjne.
 */
export async function analyzeVenueImages({
  images,
  venueCode,
  countryCode,
  stockMode,
  visionEndpoint = '/api/vision-venue',
  authToken,
}: AnalyzeVenueImagesParams): Promise<PublishedLicensedVenue> {
  if (!images.length) {
    throw new Error('Dodaj co najmniej jedno zdjęcie lokalu przed uruchomieniem analizy AI.');
  }

  const payload = {
    venueCode,
    countryCode,
    stockMode,
    imagesBase64: images.map((img) => ({ name: img.name, dataUrl: img.dataUrl })),
    schema: {
      title: 'string',
      formatType: 'pharmacy | coffeeshop | csc | smartshop | kiosk | passage',
      estimatedAreaM2: 'number',
      description: 'string',
      furnitureList: ['string'],
      equipmentList: ['string'],
      complianceNotes: 'string',
    },
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(visionEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as VisionApiResponse;

  if (!res.ok) {
    throw new Error(data.error || `AI Vision analysis failed: ${res.status}`);
  }

  const validFormats: VenueFormatType[] = [
    'pharmacy',
    'coffeeshop',
    'csc',
    'smartshop',
    'kiosk',
    'passage',
  ];
  const formatType: VenueFormatType =
    data.formatType && validFormats.includes(data.formatType) ? data.formatType : 'kiosk';

  return {
    id: `venue-${Date.now()}`,
    venueCode,
    countryCode,
    stockMode,
    title: data.title?.trim() || `Lokal ${venueCode} (${countryCode})`,
    formatType,
    estimatedAreaM2:
      typeof data.estimatedAreaM2 === 'number' && data.estimatedAreaM2 > 0
        ? Math.round(data.estimatedAreaM2)
        : 60,
    description: data.description?.trim() || '',
    furnitureList: Array.isArray(data.furnitureList)
      ? data.furnitureList.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [],
    equipmentList: Array.isArray(data.equipmentList)
      ? data.equipmentList.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [],
    complianceNotes: data.complianceNotes?.trim() || '',
    gallery: images.map((i) => i.dataUrl),
    publishedTo: ['venue_gallery', 'marketplace_lokale_licencyjne'],
    createdAt: new Date().toISOString().slice(0, 10),
    aiAnalyzed: true,
  };
}
