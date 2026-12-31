import type {
  DeliveryStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductSize,
  ProductionStatus,
  QuoteStatus,
  WorkshopSettings,
} from '../types/jeemko';
import type { Lang } from '../i18n/lang';

export function formatFcfa(amount: number): string {
  const safe = Math.max(0, Math.round(amount || 0));
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

/**
 * Single deposit rule from V1: depositPercent (default 50%) rounded UP to the nearest 100 FCFA.
 * Example: 7 500 FCFA * 50% = 3 750 -> 3 800 FCFA; balance = 3 700 FCFA.
 */
export function computeDeposit(total: number, depositPercent: number): number {
  if (total <= 0) return 0;
  const raw = (total * depositPercent) / 100;
  return Math.min(total, Math.ceil(raw / 100) * 100);
}

/**
 * V1 Workshop pricing formula for STL and custom quotes:
 * (grams * materialPerGram + hours * machinePerHour) * coefficient, rounded UP to nearest 500 FCFA.
 */
export function computeQuoteEstimate(
  grams: number,
  hours: number,
  pricing: WorkshopSettings['pricing'],
): number {
  const coeff = hours <= 1 ? pricing.coeffUnder1h : pricing.coeffOver1h;
  const base = grams * pricing.materialPerGram + hours * pricing.machinePerHour;
  const total = base * coeff + pricing.kitAdjustment;
  return Math.max(1000, Math.ceil(total / 500) * 500);
}

export function sizeMultiplier(size: ProductSize): number {
  if (size === 'M') return 1.25;
  if (size === 'L') return 1.5;
  return 1;
}

export function computeProductPrice(basePrice: number, size: ProductSize): number {
  return Math.round((basePrice * sizeMultiplier(size)) / 500) * 500;
}

export function sizeDimensions(baseCm: string, size: ProductSize): string {
  const mult = size === 'M' ? 1.25 : size === 'L' ? 1.5 : 1;
  const parts = baseCm.match(/[\d.]+/g);
  if (!parts || parts.length < 2) return baseCm;
  const scaled = parts.map((p) => {
    const val = parseFloat(p) * mult;
    return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
  });
  return `${scaled.join(' × ')} cm`;
}

/**
 * Converts a cm dimension string (e.g. "7 × 2.5 × 0.6 cm") to crisp millimeters (e.g. "70 × 25 × 6 mm").
 */
export function formatDimensionsMm(baseCm: string): string {
  if (/mm/i.test(baseCm)) return baseCm;
  const parts = baseCm.match(/[\d.]+/g);
  if (!parts || parts.length < 2) return baseCm;
  const mm = parts.map((p) => String(Math.round(parseFloat(p) * 10)));
  return `${mm.join(' × ')} mm`;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^221/, '');
}

export function formatPhoneSn(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 9) {
    return `+221 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
  }
  return phone.startsWith('+') ? phone : `+221 ${phone}`;
}

export function nowShortFr(): string {
  const d = new Date();
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]}, ${hh}:${mm}`;
}

export function futureDateLabel(hoursAhead: number): string {
  const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function orderStatusLabel(status: OrderStatus, lang: Lang = 'fr'): string {
  const map: Record<OrderStatus, [string, string]> = {
    in_progress: ['En cours', 'In progress'],
    completed: ['Terminée', 'Completed'],
    cancelled: ['Annulée', 'Cancelled'],
  };
  return map[status][lang === 'en' ? 1 : 0];
}

export function paymentStatusLabel(status: PaymentStatus, lang: Lang = 'fr'): string {
  const map: Record<PaymentStatus, [string, string]> = {
    to_verify: ['À vérifier', 'Pending check'],
    deposit_paid: ['Acompte payé', 'Deposit paid'],
    paid: ['Payé', 'Paid'],
    deposit_unpaid: ['Acompte non payé', 'Deposit unpaid'],
    refunded: ['Remboursé', 'Refunded'],
  };
  return map[status][lang === 'en' ? 1 : 0];
}

export function productionStatusLabel(status: ProductionStatus, lang: Lang = 'fr'): string {
  const map: Record<ProductionStatus, [string, string]> = {
    to_validate: ['À valider', 'To validate'],
    to_launch: ['À lancer', 'Ready to print'],
    printing: ['En fabrication', 'Printing'],
    quality_check: ['Contrôle qualité', 'Quality check'],
    ready: ['Fabriquée', 'Ready'],
  };
  return map[status][lang === 'en' ? 1 : 0];
}

export function deliveryStatusLabel(status: DeliveryStatus, lang: Lang = 'fr'): string {
  const map: Record<DeliveryStatus, [string, string]> = {
    to_prepare: ['À préparer', 'To prepare'],
    to_hand_over: ['À remettre au livreur', 'Ready for courier'],
    in_delivery: ['En livraison', 'Out for delivery'],
    delivered: ['Livrée', 'Delivered'],
  };
  return map[status][lang === 'en' ? 1 : 0];
}

export function quoteStatusLabel(status: QuoteStatus, lang: Lang = 'fr'): string {
  const map: Record<QuoteStatus, [string, string]> = {
    received: ['Demande reçue', 'Received'],
    studying: ['En étude', 'Reviewing'],
    quoted: ['Devis envoyé', 'Quote sent'],
    accepted: ['Devis accepté', 'Accepted'],
    refused: ['Refusé', 'Declined'],
    converted: ['Commande créée', 'Converted'],
  };
  return map[status][lang === 'en' ? 1 : 0];
}

export function paymentMethodLabel(method: PaymentMethod): string {
  if (method === 'wave') return 'Wave';
  if (method === 'orange_money') return 'Orange Money';
  if (method === 'cash') return 'Espèces';
  return 'Carte bancaire';
}

export function buildWhatsappUrl(phone: string, text: string): string {
  const clean = `221${normalizePhone(phone)}`;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

/** Lien de suivi personnel : la clé secrète suffit pour ouvrir la commande, sur n’importe quel appareil. */
export const trackingUrl = (o: { code: string; trackingToken: string }) => `${window.location.origin}${window.location.pathname}#/suivi/${o.code}?cle=${o.trackingToken}`;
