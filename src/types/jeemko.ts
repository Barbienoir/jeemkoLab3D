export type UniverseId = 'bureau' | 'enfants' | 'cadeaux' | 'maison';

export type Model3DKind =
  | 'keychain-name'
  | 'keychain-heart'
  | 'phone-stand'
  | 'laptop-stand'
  | 'spiral-vase'
  | 'desk-organizer'
  | 'pen-pot'
  | 'math-kit'
  | 'letter-decor'
  | 'magnet-name'
  | 'bookmark-name'
  | 'cable-holder'
  | 'luggage-tag'
  | 'arch-decor'
  | 'phone-triangle'
  | 'ball-name'
  | 'stl-custom';

export type PrintFinish = 'matte' | 'satin' | 'glossy';
export type TextFontStyle = 'Bricolage' | 'Manrope';
export type TextReliefStyle = 'relief' | 'engraved';
export type ProductSize = 'S' | 'M' | 'L';
export type LogoPreset = 'none' | 'jeemko' | 'heart' | 'star' | 'moon' | 'crown' | 'custom';

export interface Product {
  id: string;
  name: string;
  nameEn: string;
  category: string;
  categoryEn: string;
  universe: UniverseId;
  description: string;
  descriptionEn: string;
  basePrice: number;
  leadTimeHours: number;
  weightGrams: number;
  printHours: number;
  maxTextLength: number;
  dimensionsCm: string;
  material: string;
  model3d: Model3DKind;
  imageUrl?: string;
  badge?: string;
  badgeEn?: string;
  customizable: boolean;
  visible: boolean;
  isPack?: boolean;
  packItems?: string[];
  packDiscountPercent?: number;
  packProductIds?: string[];
  compatibleProductIds?: string[];
  /** Accroche et usage affichés sur les pages de packs */
  tagline?: string;
  taglineEn?: string;
  usage?: string;
  usageEn?: string;
  packGroup?: 'bureau' | 'enfants' | 'noel';
  popularity: number;
}

export interface FilamentColor {
  id: string;
  name: string;
  nameEn: string;
  hex: string;
  available: boolean;
  stockGrams: number;
  guidedVisible: boolean;
  finish: PrintFinish;
}

export interface CustomizationConfig {
  colorId: string;
  textColorId?: string;
  text: string;
  fontStyle: TextFontStyle;
  reliefStyle: TextReliefStyle;
  finish: PrintFinish;
  size: ProductSize;
  logoPreset: LogoPreset;
  customLogoDataUrl?: string;
  customLogoName?: string;
  stlFileName?: string;
  stlDimensionsMm?: string;
  stlSizeBytes?: number;
  stlVolumeCm3?: number;
  stlId?: string;
  /** Vrai : le texte et le logo vont sur une étiquette offerte, attachée à l’objet. */
  tag?: boolean;
  tagColorId?: string;
  /** « Une autre idée ? » : demande libre, confirmée par l’atelier avant fabrication. */
  idea?: string;
  ideaPhotoUrl?: string;
  ideaPhotoName?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  config: CustomizationConfig;
  imageUrl?: string;
  model3d: Model3DKind;
}

// 4 strictly decoupled business states
export type OrderStatus = 'in_progress' | 'completed' | 'cancelled';
export type PaymentStatus =
  | 'to_verify'
  | 'deposit_paid'
  | 'paid'
  | 'deposit_unpaid'
  | 'refunded';
export type ProductionStatus =
  | 'to_validate'
  | 'to_launch'
  | 'printing'
  | 'quality_check'
  | 'ready';
export type DeliveryStatus =
  | 'to_prepare'
  | 'to_hand_over'
  | 'in_delivery'
  | 'delivered';

export type PaymentMethod = 'wave' | 'orange_money' | 'cash' | 'card_soon';
export type NotifyChannel = 'whatsapp' | 'sms';

export interface OrderMessage {
  id: string;
  sender: 'client' | 'atelier';
  text: string;
  timestamp: string;
}

export interface OrderHistoryEvent {
  id: string;
  text: string;
  actor: 'client' | 'atelier' | 'system';
  timestamp: string;
}

export interface Order {
  id: string;
  code: string;
  trackingToken: string;
  createdAt: string;
  dueDate: string;
  isLate?: boolean;
  archived?: boolean;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryZoneId: string;
  deliveryZoneLabel: string;
  notifyChannel: NotifyChannel;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  depositRequired: number;
  paidAmount: number;
  remainingBalance: number;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  productionStatus: ProductionStatus;
  deliveryStatus: DeliveryStatus;
  internalNote: string;
  gift?: boolean;
  messages: OrderMessage[];
  history: OrderHistoryEvent[];
  sourceQuoteCode?: string;
  /** L’atelier n’a pas retrouvé l’acompte annoncé. */
  depositNotFound?: boolean;
  reviewSubmitted?: boolean;
  timelineDates: Partial<
    Record<'received' | 'validated' | 'printing' | 'quality_check' | 'ready' | 'delivered', string>
  >;
}

export type QuoteType = 'idea' | 'photo' | 'stl' | 'b2b';
export type QuoteStatus = 'received' | 'studying' | 'quoted' | 'accepted' | 'refused' | 'converted';

export interface QuoteRequest {
  id: string;
  code: string;
  type: QuoteType;
  status: QuoteStatus;
  createdAt: string;
  title: string;
  details: string;
  universe?: UniverseId;
  desiredDeadlineOrBudget?: string;
  customerName: string;
  customerOrg?: string;
  customerPhone: string;
  quantity: number;
  colorId?: string;
  fileName?: string;
  filePreviewDataUrl?: string;
  stlDimensionsMm?: string;
  stlVolumeCm3?: number;
  stlId?: string;
  estimatedGrams?: number;
  estimatedHours?: number;
  calculatedPrice?: number;
  quotedPrice?: number;
  quotedLeadTime?: string;
  manualPrice?: boolean;
  deliveryZoneId?: string;
  deliveryAddress?: string;
  orderCode?: string;
  history: OrderHistoryEvent[];
}

export interface Review {
  id: string;
  orderCode?: string;
  author: string;
  role: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'hidden';
}

export interface NotificationItem {
  id: string;
  audience: 'client' | 'atelier';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: {
    space: 'client' | 'admin';
    view: string;
    entityId?: string;
  };
}

export interface SavedCreation {
  id: string;
  productId: string;
  productName: string;
  config: CustomizationConfig;
  estimatedPrice: number;
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  pin: string;
  address: string;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  label: string;
  labelEn: string;
  fee: number;
}

export interface WorkshopSettings {
  displayName: string;
  tagline: string;
  whatsappPhone: string;
  email: string;
  pickupAddress: string;
  paymentMethods: {
    wave: boolean;
    orange_money: boolean;
    balanceOnDelivery: boolean;
  };
  depositPercent: number;
  pricing: {
    materialPerGram: number;
    machinePerHour: number;
    coeffUnder1h: number;
    coeffOver1h: number;
    kitAdjustment: number;
  };
  deliveryZones: DeliveryZone[];
  limits: {
    maxLogoMb: number;
    maxStlMb: number;
    buildPlate: string;
  };
  pilotTarget: number;
  adminLogin: string;
  adminPassword: string;
}

export type ClientView =
  | 'home' | 'welcome' | 'search' | 'catalog' | 'product'
  | 'studio' | 'review-creation' | 'custom'
  | 'gallery' | 'business' | 'packs' | 'pack' | 'pack-builder' | 'assistant'
  | 'favorites' | 'cart' | 'delivery' | 'payment' | 'payment-state'
  | 'confirmation' | 'receipt'
  | 'track-search' | 'track-detail' | 'quote-detail'
  | 'account' | 'login' | 'account-create' | 'account-code' | 'account-ready' | 'account-info'
  | 'my-order' | 'my-quote' | 'creations' | 'creation'
  | 'notifications' | 'help' | 'contact' | 'not-found';

export type Navigate = (view: ClientView, params?: Record<string, string>) => void;

export type AdminView =
  | 'dashboard' | 'menu'
  | 'orders' | 'order-detail'
  | 'quotes' | 'quote-detail'
  | 'deliveries' | 'delivery-detail'
  | 'catalog' | 'product-edit'
  | 'packs' | 'pack-edit'
  | 'creations'
  | 'filaments' | 'filament-detail'
  | 'files' | 'file-detail'
  | 'clients' | 'client-detail'
  | 'reviews' | 'review-detail'
  | 'notifications' | 'settings';

export type NavigateAdmin = (view: AdminView, id?: string) => void;
